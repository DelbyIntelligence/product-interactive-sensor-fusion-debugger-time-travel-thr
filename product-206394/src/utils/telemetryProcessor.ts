/**
 * Telemetry Processor - Sensor Fusion Pipeline
 * Integrates Kalman filtering with shot quality analysis
 */

import { KalmanFilter, KalmanState } from '../algorithms/kalmanFilter';
import { UNetTransformer, ShotFeatures } from '../algorithms/unetTransformer';
import { CameraTelemetry } from './cameraSimulator';

export interface ProcessedTelemetry {
  raw: CameraTelemetry;
  filtered: {
    pan: number;
    tilt: number;
    zoom: number;
    panVelocity: number;
    tiltVelocity: number;
    zoomVelocity: number;
  };
  predicted: {
    pan: number;
    tilt: number;
    zoom: number;
  };
  shotQuality: number;
  pattern: {
    type: string;
    confidence: number;
    characteristics: string[];
  };
}

export class TelemetryProcessor {
  private kalmanFilters = new Map<string, { filter: KalmanFilter; state: KalmanState }>();
  private transformer = new UNetTransformer();
  private historyBuffer = new Map<string, ShotFeatures[]>();
  private previousTelemetry = new Map<string, CameraTelemetry>();
  private bufferSize = 30; // 1 second at 30fps

  /**
   * Process incoming telemetry frame
   */
  process(telemetry: CameraTelemetry[]): ProcessedTelemetry[] {
    return telemetry.map(telem => this.processSingleCamera(telem));
  }

  /**
   * Process telemetry for a single camera
   */
  private processSingleCamera(telemetry: CameraTelemetry): ProcessedTelemetry {
    const cameraId = telemetry.id;

    // Initialize Kalman filter if first frame
    if (!this.kalmanFilters.has(cameraId)) {
      const filter = new KalmanFilter(0.033); // 30fps
      const state = filter.initialize([telemetry.pan, telemetry.tilt, telemetry.zoom]);
      this.kalmanFilters.set(cameraId, { filter, state });
    }

    // Get filter and update with new measurement
    const { filter, state } = this.kalmanFilters.get(cameraId)!;
    const measurement = [telemetry.pan, telemetry.tilt, telemetry.zoom];
    const updatedState = filter.step(state, measurement);
    this.kalmanFilters.set(cameraId, { filter, state: updatedState });

    // Extract filtered state
    const filtered = {
      pan: updatedState.x[0],
      tilt: updatedState.x[1],
      zoom: updatedState.x[2],
      panVelocity: updatedState.x[3],
      tiltVelocity: updatedState.x[4],
      zoomVelocity: updatedState.x[5]
    };

    // Predict next frame
    const predictedState = filter.predict(updatedState);
    const predicted = {
      pan: predictedState.x[0],
      tilt: predictedState.x[1],
      zoom: predictedState.x[2]
    };

    // Calculate accelerations for shot quality analysis
    const previous = this.previousTelemetry.get(cameraId);
    const features = this.extractFeatures(telemetry, filtered, previous);

    // Update history buffer
    let history = this.historyBuffer.get(cameraId) || [];
    history.push(features);
    if (history.length > this.bufferSize) {
      history = history.slice(-this.bufferSize);
    }
    this.historyBuffer.set(cameraId, history);

    // Predict shot quality using temporal sequence
    const shotQuality = this.transformer.predict(history);

    // Analyze shot pattern
    const pattern = this.transformer.analyzePattern(features);

    // Store for next frame
    this.previousTelemetry.set(cameraId, telemetry);

    return {
      raw: telemetry,
      filtered,
      predicted,
      shotQuality,
      pattern
    };
  }

  /**
   * Extract features for transformer model
   */
  private extractFeatures(
    current: CameraTelemetry,
    filtered: ProcessedTelemetry['filtered'],
    previous?: CameraTelemetry
  ): ShotFeatures {
    // Calculate accelerations
    let panAccel = 0;
    let tiltAccel = 0;
    let zoomAccel = 0;

    if (previous) {
      const prevVel = this.calculateVelocities(previous, current);
      panAccel = filtered.panVelocity - prevVel.pan;
      tiltAccel = filtered.tiltVelocity - prevVel.tilt;
      zoomAccel = filtered.zoomVelocity - prevVel.zoom;
    }

    // Infer game state from camera behavior (simplified)
    const gameState = this.inferGameState(filtered);

    // Calculate time in current shot (simplified)
    const timeInPlay = Math.min(30, (current.timestamp % 30000) / 1000);

    return {
      pan: filtered.pan,
      tilt: filtered.tilt,
      zoom: filtered.zoom,
      panVelocity: filtered.panVelocity,
      tiltVelocity: filtered.tiltVelocity,
      zoomVelocity: filtered.zoomVelocity,
      panAcceleration: panAccel,
      tiltAcceleration: tiltAccel,
      zoomAcceleration: zoomAccel,
      gameState,
      timeInPlay
    };
  }

  /**
   * Calculate velocities from consecutive frames
   */
  private calculateVelocities(
    previous: CameraTelemetry,
    current: CameraTelemetry
  ): { pan: number; tilt: number; zoom: number } {
    const dt = (current.timestamp - previous.timestamp) / 1000; // Convert to seconds

    return {
      pan: (current.pan - previous.pan) / dt,
      tilt: (current.tilt - previous.tilt) / dt,
      zoom: (current.zoom - previous.zoom) / dt
    };
  }

  /**
   * Infer game state from camera motion patterns
   */
  private inferGameState(filtered: ProcessedTelemetry['filtered']): number {
    const totalMotion = Math.abs(filtered.panVelocity) + Math.abs(filtered.tiltVelocity);
    const zoomSpeed = Math.abs(filtered.zoomVelocity);

    // Simple heuristic classification
    if (zoomSpeed > 10 && totalMotion > 15) {
      return 1; // Touchdown/exciting play
    } else if (totalMotion > 20) {
      return 2; // Active play/tracking
    } else if (zoomSpeed > 5) {
      return 3; // Close-up/celebration
    } else if (totalMotion < 2) {
      return 4; // Huddle/static
    }

    return 0; // Normal play
  }

  /**
   * Get historical data for a camera
   */
  getHistory(cameraId: string, duration: number = 1000): ShotFeatures[] {
    const history = this.historyBuffer.get(cameraId) || [];
    const frameCount = Math.min(Math.floor(duration / 33), history.length); // 30fps
    return history.slice(-frameCount);
  }

  /**
   * Search for shots matching semantic query
   */
  searchShots(query: string, minConfidence: number = 0.5): {
    cameraId: string;
    timestamp: number;
    pattern: string;
    confidence: number;
    shotQuality: number;
  }[] {
    const results: any[] = [];
    const queryTerms = query.toLowerCase().split(' ');

    // Search through all camera histories
    for (const [cameraId, history] of this.historyBuffer.entries()) {
      for (let i = 0; i < history.length; i++) {
        const features = history[i];
        const pattern = this.transformer.analyzePattern(features);

        // Check if pattern matches query
        const patternText = [pattern.type, ...pattern.characteristics].join(' ').toLowerCase();
        const matchScore = queryTerms.filter(term => patternText.includes(term)).length / queryTerms.length;

        if (matchScore > 0.5 && pattern.confidence >= minConfidence) {
          const shotQuality = this.transformer.predict(history.slice(Math.max(0, i - 30), i + 1));

          results.push({
            cameraId,
            timestamp: i * 33, // Approximate timestamp
            pattern: pattern.type,
            confidence: pattern.confidence,
            shotQuality
          });
        }
      }
    }

    // Sort by shot quality and confidence
    results.sort((a, b) => (b.shotQuality * b.confidence) - (a.shotQuality * a.confidence));

    return results;
  }

  /**
   * Get real-time statistics across all cameras
   */
  getStatistics(): {
    averageShotQuality: number;
    activeCameras: number;
    totalFramesProcessed: number;
    topPatterns: { pattern: string; count: number }[];
  } {
    let totalQuality = 0;
    let frameCount = 0;
    const patternCounts = new Map<string, number>();

    for (const history of this.historyBuffer.values()) {
      for (const features of history) {
        const quality = this.transformer.predict([features]);
        totalQuality += quality;
        frameCount++;

        const pattern = this.transformer.analyzePattern(features);
        patternCounts.set(pattern.type, (patternCounts.get(pattern.type) || 0) + 1);
      }
    }

    const topPatterns = Array.from(patternCounts.entries())
      .map(([pattern, count]) => ({ pattern, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);

    return {
      averageShotQuality: frameCount > 0 ? totalQuality / frameCount : 0,
      activeCameras: this.kalmanFilters.size,
      totalFramesProcessed: frameCount,
      topPatterns
    };
  }
}
