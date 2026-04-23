import { PoseData, PredictionResult, UNetState } from '../types';
import { TemporalAttentionModule } from './temporalAttention';
import { TrajectoryPredictor } from './trajectoryPredictor';

/**
 * U-Net Transformer Pose Predictor
 * Simulates the architecture described in the Nature table tennis paper
 * with encoder-decoder structure + temporal attention
 */

export class PosePredictor {
  private attentionModule: TemporalAttentionModule;
  private trajectoryPredictor: TrajectoryPredictor;
  private unetState: UNetState;
  private lastPredictionTime: number = 0;

  constructor() {
    this.attentionModule = new TemporalAttentionModule();
    this.trajectoryPredictor = new TrajectoryPredictor();
    this.unetState = this.initUNetState();
  }

  private initUNetState(): UNetState {
    return {
      encoderFeatures: Array(4).fill(0).map(() => Array(64).fill(0).map(() => Math.random() * 0.1)),
      decoderFeatures: Array(4).fill(0).map(() => Array(64).fill(0).map(() => Math.random() * 0.1)),
      attentionMaps: Array(8).fill(0).map(() => Array(33).fill(0).map(() => Math.random())),
      temporalWindow: []
    };
  }

  /**
   * Main prediction pipeline
   * Processes pose data through U-Net architecture with temporal attention
   */
  async predict(poseData: PoseData): Promise<PredictionResult> {
    const startTime = performance.now();

    // Step 1: Add to temporal window
    this.attentionModule.addPoseData(poseData);
    this.trajectoryPredictor.update(poseData);
    this.unetState.temporalWindow.push(poseData);
    if (this.unetState.temporalWindow.length > 10) {
      this.unetState.temporalWindow.shift();
    }

    // Step 2: Encoder - Extract hierarchical features
    // Simulates convolutional layers with temporal pooling
    this.simulateEncoder(poseData);

    // Step 3: Temporal Attention - Identify key predictive features
    const attentionWeights = this.attentionModule.computeAttention();

    // Step 4: Decoder - Generate prediction
    this.simulateDecoder(attentionWeights);

    // Step 5: Trajectory prediction with Kalman filtering
    const trajectory = this.trajectoryPredictor.predictTrajectory(2.0, attentionWeights);

    // Step 6: Intent classification (computed but not yet used in UI)
    this.trajectoryPredictor.classifyIntent(attentionWeights);

    // Step 7: Compute intended direction from trajectory
    const intendedDirection = this.computeIntendedDirection(trajectory);

    // Step 8: Calculate confidence based on attention consistency
    const confidence = this.calculateConfidence(attentionWeights, trajectory);

    const latency = performance.now() - startTime;
    this.lastPredictionTime = latency;

    return {
      intendedDirection,
      confidence,
      attentionWeights,
      microAdjustments: trajectory.slice(0, 5), // First 0.5 seconds
      latency
    };
  }

  /**
   * Simulate U-Net encoder
   * Hierarchical feature extraction with temporal convolutions
   */
  private simulateEncoder(poseData: PoseData): void {
    // Layer 1: Extract local joint features (64 channels)
    this.unetState.encoderFeatures[0] = poseData.landmarks.slice(0, 64).map(lm => {
      return lm.x * 0.5 + lm.y * 0.3 + lm.z * 0.2 + Math.random() * 0.01;
    });

    // Layer 2: Spatial convolution (128 channels, simulated)
    this.unetState.encoderFeatures[1] = this.unetState.encoderFeatures[0].map((val, i) => {
      const next = this.unetState.encoderFeatures[0][(i + 1) % 64] || 0;
      return (val + next) / 2 + Math.random() * 0.01;
    });

    // Layer 3: Temporal convolution over window
    const temporalFeatures = this.attentionModule.getKeyFeatures();
    this.unetState.encoderFeatures[2] = temporalFeatures.slice(0, 64).map(f => {
      const velMag = Math.sqrt(f.velocity.x ** 2 + f.velocity.y ** 2 + f.velocity.z ** 2);
      return velMag + Math.random() * 0.01;
    });

    // Layer 4: Bottleneck features
    this.unetState.encoderFeatures[3] = this.unetState.encoderFeatures[2].map((val, i) => {
      const prev = this.unetState.encoderFeatures[1][i] || 0;
      return (val + prev) / 2 + Math.random() * 0.01;
    });
  }

  /**
   * Simulate U-Net decoder
   * Upsampling with skip connections to generate predictions
   */
  private simulateDecoder(attentionWeights: Map<string, number>): void {
    // Apply attention weights to encoder features
    const attentionArray = Array.from(attentionWeights.values()).slice(0, 64);

    // Layer 1: Upsample from bottleneck
    this.unetState.decoderFeatures[0] = this.unetState.encoderFeatures[3].map((val, i) => {
      const attention = attentionArray[i] || 0;
      return val * (1 + attention) + Math.random() * 0.01;
    });

    // Layer 2: Skip connection + upsample
    this.unetState.decoderFeatures[1] = this.unetState.decoderFeatures[0].map((val, i) => {
      const skip = this.unetState.encoderFeatures[2][i] || 0;
      return (val + skip) / 2 + Math.random() * 0.01;
    });

    // Layer 3: Another skip connection
    this.unetState.decoderFeatures[2] = this.unetState.decoderFeatures[1].map((val, i) => {
      const skip = this.unetState.encoderFeatures[1][i] || 0;
      return (val + skip) / 2 + Math.random() * 0.01;
    });

    // Layer 4: Final prediction layer
    this.unetState.decoderFeatures[3] = this.unetState.decoderFeatures[2].map((val, i) => {
      const skip = this.unetState.encoderFeatures[0][i] || 0;
      return (val + skip) / 2 + Math.random() * 0.01;
    });

    // Update attention maps for visualization
    this.updateAttentionMaps(attentionWeights);
  }

  /**
   * Update attention maps for visualization
   */
  private updateAttentionMaps(attentionWeights: Map<string, number>): void {
    const weights = Array.from(attentionWeights.values());

    for (let head = 0; head < 8; head++) {
      for (let i = 0; i < 33; i++) {
        const idx = (i + head * 4) % weights.length;
        this.unetState.attentionMaps[head][i] = weights[idx] || 0;
      }
    }
  }

  /**
   * Compute intended direction from trajectory
   */
  private computeIntendedDirection(
    trajectory: { x: number; y: number; z: number }[]
  ): { x: number; y: number; z: number } {
    if (trajectory.length < 2) {
      return { x: 0, y: 0, z: 0 };
    }

    const start = trajectory[0];
    const end = trajectory[Math.min(5, trajectory.length - 1)]; // Look 0.5s ahead

    const direction = {
      x: end.x - start.x,
      y: end.y - start.y,
      z: end.z - start.z
    };

    // Normalize
    const mag = Math.sqrt(direction.x ** 2 + direction.y ** 2 + direction.z ** 2);
    if (mag > 0) {
      direction.x /= mag;
      direction.y /= mag;
      direction.z /= mag;
    }

    return direction;
  }

  /**
   * Calculate prediction confidence
   * Based on attention weight consistency and trajectory variance
   */
  private calculateConfidence(
    attentionWeights: Map<string, number>,
    trajectory: { x: number; y: number; z: number; confidence: number }[]
  ): number {
    // Confidence factor 1: Attention concentration
    // Higher concentration = more confident prediction
    const weights = Array.from(attentionWeights.values());
    const maxWeight = Math.max(...weights);
    const avgWeight = weights.reduce((sum, w) => sum + w, 0) / weights.length;
    const concentration = maxWeight / (avgWeight + 0.001);
    const attentionConfidence = Math.min(concentration / 5, 1.0);

    // Confidence factor 2: Trajectory smoothness
    // Less variance = more confident
    if (trajectory.length < 3) {
      return attentionConfidence * 0.5;
    }

    let variance = 0;
    for (let i = 1; i < Math.min(10, trajectory.length); i++) {
      const dx = trajectory[i].x - trajectory[i - 1].x;
      const dy = trajectory[i].y - trajectory[i - 1].y;
      variance += Math.sqrt(dx * dx + dy * dy);
    }
    variance /= Math.min(10, trajectory.length - 1);

    const trajectoryConfidence = Math.max(0, 1 - variance * 10);

    // Combined confidence
    return (attentionConfidence * 0.6 + trajectoryConfidence * 0.4);
  }

  /**
   * Get current U-Net state for visualization
   */
  getUNetState(): UNetState {
    return { ...this.unetState };
  }

  /**
   * Get last prediction latency
   */
  getLatency(): number {
    return this.lastPredictionTime;
  }

  /**
   * Reset predictor state
   */
  reset(): void {
    this.attentionModule.reset();
    this.trajectoryPredictor.reset();
    this.unetState = this.initUNetState();
    this.lastPredictionTime = 0;
  }
}
