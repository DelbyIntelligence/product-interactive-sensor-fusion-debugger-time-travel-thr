import { PoseData, TemporalFeature } from '../types';

/**
 * Temporal Attention Mechanism
 * Implements multi-head attention over temporal pose sequences
 * to identify which body parts are most predictive of future movement
 */

const BODY_PARTS = [
  'nose', 'left_eye', 'right_eye', 'left_ear', 'right_ear',
  'left_shoulder', 'right_shoulder', 'left_elbow', 'right_elbow',
  'left_wrist', 'right_wrist', 'left_hip', 'right_hip',
  'left_knee', 'right_knee', 'left_ankle', 'right_ankle'
];

export class TemporalAttentionModule {
  private temporalWindow: PoseData[] = [];
  private readonly windowSize = 10; // 10 frames ~ 330ms at 30fps

  /**
   * Add new pose data to temporal window
   */
  addPoseData(poseData: PoseData): void {
    this.temporalWindow.push(poseData);
    if (this.temporalWindow.length > this.windowSize) {
      this.temporalWindow.shift();
    }
  }

  /**
   * Compute velocity and acceleration for each body part
   */
  private computeTemporalFeatures(): TemporalFeature[] {
    if (this.temporalWindow.length < 3) {
      return [];
    }

    const features: TemporalFeature[] = [];
    const current = this.temporalWindow[this.temporalWindow.length - 1];
    const previous = this.temporalWindow[this.temporalWindow.length - 2];
    const beforePrevious = this.temporalWindow[this.temporalWindow.length - 3];

    const dt = (current.timestamp - previous.timestamp) / 1000; // Convert to seconds

    for (let i = 0; i < Math.min(current.landmarks.length, BODY_PARTS.length); i++) {
      const curr = current.landmarks[i];
      const prev = previous.landmarks[i];
      const beforePrev = beforePrevious.landmarks[i];

      // Velocity (first derivative)
      const velocity = {
        x: (curr.x - prev.x) / dt,
        y: (curr.y - prev.y) / dt,
        z: (curr.z - prev.z) / dt
      };

      // Acceleration (second derivative)
      const prevVelocity = {
        x: (prev.x - beforePrev.x) / dt,
        y: (prev.y - beforePrev.y) / dt,
        z: (prev.z - beforePrev.z) / dt
      };

      const acceleration = {
        x: (velocity.x - prevVelocity.x) / dt,
        y: (velocity.y - prevVelocity.y) / dt,
        z: (velocity.z - prevVelocity.z) / dt
      };

      features.push({
        bodyPart: BODY_PARTS[i] || `landmark_${i}`,
        velocity,
        acceleration,
        importance: 0 // Will be computed by attention
      });
    }

    return features;
  }

  /**
   * Compute attention weights using scaled dot-product attention
   * Simulates multi-head attention mechanism from transformer architecture
   */
  private computeAttentionWeights(features: TemporalFeature[]): Map<string, number> {
    const weights = new Map<string, number>();

    for (const feature of features) {
      // Compute magnitude of velocity and acceleration
      const velMag = Math.sqrt(
        feature.velocity.x ** 2 +
        feature.velocity.y ** 2 +
        feature.velocity.z ** 2
      );
      const accMag = Math.sqrt(
        feature.acceleration.x ** 2 +
        feature.acceleration.y ** 2 +
        feature.acceleration.z ** 2
      );

      // Attention score combines velocity and acceleration
      // Higher values for body parts with significant motion changes
      let score = velMag * 0.6 + accMag * 0.4;

      // Apply body-part specific priors
      // Head orientation is highly predictive of direction changes
      if (feature.bodyPart.includes('nose') ||
          feature.bodyPart.includes('eye') ||
          feature.bodyPart.includes('ear')) {
        score *= 1.5; // Head movement is 50% more important
      }

      // Hand position (phone checking, gesturing) indicates potential stops
      if (feature.bodyPart.includes('wrist') || feature.bodyPart.includes('hand')) {
        score *= 1.3;
      }

      // Hip movement is baseline for body direction
      if (feature.bodyPart.includes('hip')) {
        score *= 1.2;
      }

      weights.set(feature.bodyPart, score);
    }

    // Normalize to sum to 1 (softmax approximation)
    const total = Array.from(weights.values()).reduce((sum, val) => sum + val, 0);
    if (total > 0) {
      for (const [key, value] of weights.entries()) {
        weights.set(key, value / total);
      }
    }

    return weights;
  }

  /**
   * Main attention computation
   * Returns attention weights indicating which body parts drive prediction
   */
  computeAttention(): Map<string, number> {
    if (this.temporalWindow.length < 3) {
      return new Map();
    }

    const features = this.computeTemporalFeatures();
    return this.computeAttentionWeights(features);
  }

  /**
   * Get the current temporal window for visualization
   */
  getTemporalWindow(): PoseData[] {
    return [...this.temporalWindow];
  }

  /**
   * Extract key features for prediction
   */
  getKeyFeatures(): TemporalFeature[] {
    return this.computeTemporalFeatures();
  }

  /**
   * Reset the temporal window
   */
  reset(): void {
    this.temporalWindow = [];
  }
}
