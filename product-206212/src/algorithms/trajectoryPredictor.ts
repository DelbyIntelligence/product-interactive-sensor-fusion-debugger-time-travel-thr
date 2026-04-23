import { PoseData, TrajectoryPoint, PedestrianIntent } from '../types';

/**
 * Trajectory Prediction using Kalman Filter + Intent Classification
 * Predicts pedestrian path over next 2 seconds with confidence estimates
 */

export class TrajectoryPredictor {
  private positions: { x: number; y: number; z: number; t: number }[] = [];
  private readonly maxHistory = 20;

  // Kalman filter state
  private state = { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0 };
  private covariance = this.initCovariance();

  // Process and measurement noise
  private readonly Q = 0.1; // Process noise
  private readonly R = 0.5; // Measurement noise

  private initCovariance(): number[][] {
    const P = Array(6).fill(0).map(() => Array(6).fill(0));
    for (let i = 0; i < 6; i++) {
      P[i][i] = 1.0;
    }
    return P;
  }

  /**
   * Update with new pose data
   */
  update(poseData: PoseData): void {
    // Use center of hips as position proxy
    const leftHip = poseData.landmarks[23] || { x: 0, y: 0, z: 0 };
    const rightHip = poseData.landmarks[24] || { x: 0, y: 0, z: 0 };

    const centerX = (leftHip.x + rightHip.x) / 2;
    const centerY = (leftHip.y + rightHip.y) / 2;
    const centerZ = (leftHip.z + rightHip.z) / 2;

    this.positions.push({
      x: centerX,
      y: centerY,
      z: centerZ,
      t: poseData.timestamp
    });

    if (this.positions.length > this.maxHistory) {
      this.positions.shift();
    }

    this.kalmanUpdate(centerX, centerY, centerZ);
  }

  /**
   * Kalman filter prediction step
   */
  private kalmanPredict(dt: number): void {
    // State transition: x' = x + vx*dt, vx' = vx (constant velocity model)
    this.state.x += this.state.vx * dt;
    this.state.y += this.state.vy * dt;
    this.state.z += this.state.vz * dt;

    // Covariance prediction: P' = F*P*F^T + Q
    // Simplified for constant velocity model
    const F = [
      [1, 0, 0, dt, 0, 0],
      [0, 1, 0, 0, dt, 0],
      [0, 0, 1, 0, 0, dt],
      [0, 0, 0, 1, 0, 0],
      [0, 0, 0, 0, 1, 0],
      [0, 0, 0, 0, 0, 1]
    ];

    const newP = this.matrixMultiply(this.matrixMultiply(F, this.covariance), this.transpose(F));

    // Add process noise
    for (let i = 0; i < 6; i++) {
      newP[i][i] += this.Q;
    }

    this.covariance = newP;
  }

  /**
   * Kalman filter update step
   */
  private kalmanUpdate(measX: number, measY: number, measZ: number): void {
    if (this.positions.length < 2) {
      this.state = { x: measX, y: measY, z: measZ, vx: 0, vy: 0, vz: 0 };
      return;
    }

    const dt = (this.positions[this.positions.length - 1].t -
                this.positions[this.positions.length - 2].t) / 1000;

    this.kalmanPredict(dt);

    // Innovation: difference between measurement and prediction
    const innovation = {
      x: measX - this.state.x,
      y: measY - this.state.y,
      z: measZ - this.state.z
    };

    // Kalman gain calculation (simplified)
    const S = this.covariance[0][0] + this.R; // Innovation covariance
    const K = this.covariance[0][0] / S; // Kalman gain

    // State update
    this.state.x += K * innovation.x;
    this.state.y += K * innovation.y;
    this.state.z += K * innovation.z;

    // Velocity update
    if (dt > 0) {
      this.state.vx = (this.state.vx + innovation.x / dt) * 0.5; // Smooth velocity
      this.state.vy = (this.state.vy + innovation.y / dt) * 0.5;
      this.state.vz = (this.state.vz + innovation.z / dt) * 0.5;
    }

    // Covariance update: P' = (I - K*H)*P
    const updateFactor = 1 - K;
    for (let i = 0; i < 6; i++) {
      for (let j = 0; j < 6; j++) {
        this.covariance[i][j] *= updateFactor;
      }
    }
  }

  /**
   * Predict future trajectory
   */
  predictTrajectory(
    horizonSeconds: number = 2.0,
    attentionWeights?: Map<string, number>
  ): TrajectoryPoint[] {
    if (this.positions.length < 2) {
      return [];
    }

    const trajectory: TrajectoryPoint[] = [];
    const steps = 20; // 20 points over horizon
    const dt = horizonSeconds / steps;

    let state = { ...this.state };
    let confidence = 1.0;
    const confidenceDecay = 0.95; // Confidence decreases over time

    // Apply intent-based trajectory modification
    const intent = this.classifyIntent(attentionWeights);
    const intentModifier = this.getIntentModifier(intent);

    for (let i = 0; i < steps; i++) {
      state.x += state.vx * dt + intentModifier.ax * dt * dt / 2;
      state.y += state.vy * dt + intentModifier.ay * dt * dt / 2;
      state.z += state.vz * dt + intentModifier.az * dt * dt / 2;

      state.vx += intentModifier.ax * dt;
      state.vy += intentModifier.ay * dt;
      state.vz += intentModifier.az * dt;

      confidence *= confidenceDecay;

      trajectory.push({
        x: state.x,
        y: state.y,
        z: state.z,
        timestamp: Date.now() + i * dt * 1000,
        confidence: confidence
      });
    }

    return trajectory;
  }

  /**
   * Classify pedestrian intent based on movement patterns
   */
  classifyIntent(attentionWeights?: Map<string, number>): PedestrianIntent {
    if (this.positions.length < 5) {
      return PedestrianIntent.WALKING_STRAIGHT;
    }

    const recent = this.positions.slice(-5);
    const velocities = recent.slice(1).map((pos, i) => ({
      vx: pos.x - recent[i].x,
      vy: pos.y - recent[i].y,
      vz: pos.z - recent[i].z
    }));

    const avgVel = velocities.reduce(
      (acc, v) => ({ vx: acc.vx + v.vx, vy: acc.vy + v.vy, vz: acc.vz + v.vz }),
      { vx: 0, vy: 0, vz: 0 }
    );
    avgVel.vx /= velocities.length;
    avgVel.vy /= velocities.length;
    avgVel.vz /= velocities.length;

    const speed = Math.sqrt(avgVel.vx ** 2 + avgVel.vy ** 2 + avgVel.vz ** 2);

    // Check for stopping (low speed)
    if (speed < 0.001) {
      return PedestrianIntent.STOPPING;
    }

    // Check for acceleration
    const latestSpeed = Math.sqrt(
      velocities[velocities.length - 1].vx ** 2 +
      velocities[velocities.length - 1].vy ** 2
    );
    const prevSpeed = Math.sqrt(
      velocities[0].vx ** 2 + velocities[0].vy ** 2
    );

    if (latestSpeed > prevSpeed * 1.2) {
      return PedestrianIntent.ACCELERATING;
    }

    // Check for turning based on direction change
    const initialDir = Math.atan2(velocities[0].vy, velocities[0].vx);
    const currentDir = Math.atan2(
      velocities[velocities.length - 1].vy,
      velocities[velocities.length - 1].vx
    );

    const dirChange = currentDir - initialDir;

    if (dirChange > 0.3) {
      return PedestrianIntent.TURNING_LEFT;
    } else if (dirChange < -0.3) {
      return PedestrianIntent.TURNING_RIGHT;
    }

    // Check for distraction (high attention on hands)
    if (attentionWeights) {
      const handAttention = (attentionWeights.get('left_wrist') || 0) +
                           (attentionWeights.get('right_wrist') || 0);
      if (handAttention > 0.3) {
        return PedestrianIntent.DISTRACTED;
      }
    }

    return PedestrianIntent.WALKING_STRAIGHT;
  }

  /**
   * Get trajectory modifier based on intent
   */
  private getIntentModifier(intent: PedestrianIntent): { ax: number; ay: number; az: number } {
    switch (intent) {
      case PedestrianIntent.STOPPING:
        return { ax: -this.state.vx * 0.5, ay: -this.state.vy * 0.5, az: -this.state.vz * 0.5 };
      case PedestrianIntent.ACCELERATING:
        return { ax: this.state.vx * 0.3, ay: this.state.vy * 0.3, az: 0 };
      case PedestrianIntent.TURNING_LEFT:
        return { ax: -this.state.vy * 0.4, ay: this.state.vx * 0.4, az: 0 };
      case PedestrianIntent.TURNING_RIGHT:
        return { ax: this.state.vy * 0.4, ay: -this.state.vx * 0.4, az: 0 };
      case PedestrianIntent.DISTRACTED:
        return { ax: -this.state.vx * 0.2, ay: -this.state.vy * 0.2, az: 0 };
      default:
        return { ax: 0, ay: 0, az: 0 };
    }
  }

  /**
   * Matrix utilities
   */
  private matrixMultiply(A: number[][], B: number[][]): number[][] {
    const result: number[][] = Array(A.length).fill(0).map(() => Array(B[0].length).fill(0));
    for (let i = 0; i < A.length; i++) {
      for (let j = 0; j < B[0].length; j++) {
        for (let k = 0; k < B.length; k++) {
          result[i][j] += A[i][k] * B[k][j];
        }
      }
    }
    return result;
  }

  private transpose(A: number[][]): number[][] {
    return A[0].map((_, i) => A.map(row => row[i]));
  }

  /**
   * Get current velocity for visualization
   */
  getVelocity(): { x: number; y: number; z: number } {
    return { x: this.state.vx, y: this.state.vy, z: this.state.vz };
  }

  /**
   * Reset predictor state
   */
  reset(): void {
    this.positions = [];
    this.state = { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0 };
    this.covariance = this.initCovariance();
  }
}
