/**
 * Kalman Filter for Camera Trajectory Prediction and Sensor Fusion
 * Smooths noisy PTZ telemetry and predicts future camera positions
 * State vector: [pan, tilt, zoom, pan_velocity, tilt_velocity, zoom_velocity]
 */

export interface KalmanState {
  x: number[];  // State vector [pan, tilt, zoom, vPan, vTilt, vZoom]
  P: number[][]; // State covariance matrix
}

export class KalmanFilter {
  private dim: number;
  private F: number[][]; // State transition matrix
  private H: number[][]; // Measurement matrix
  private Q: number[][]; // Process noise covariance
  private R: number[][]; // Measurement noise covariance

  constructor(dt: number = 0.033) { // 30 fps default
    this.dim = 6; // [pan, tilt, zoom, vPan, vTilt, vZoom]

    // State transition matrix - constant velocity model
    this.F = [
      [1, 0, 0, dt, 0, 0],
      [0, 1, 0, 0, dt, 0],
      [0, 0, 1, 0, 0, dt],
      [0, 0, 0, 1, 0, 0],
      [0, 0, 0, 0, 1, 0],
      [0, 0, 0, 0, 0, 1]
    ];

    // Measurement matrix - we measure positions only
    this.H = [
      [1, 0, 0, 0, 0, 0],
      [0, 1, 0, 0, 0, 0],
      [0, 0, 1, 0, 0, 0]
    ];

    // Process noise - account for operator input changes
    const q = 0.1;
    this.Q = this.createDiagonalMatrix([q, q, q, q*10, q*10, q*10]);

    // Measurement noise - sensor accuracy
    const r = 0.5;
    this.R = this.createDiagonalMatrix([r, r, r]);
  }

  /**
   * Initialize Kalman state
   */
  initialize(initialMeasurement: number[]): KalmanState {
    return {
      x: [...initialMeasurement, 0, 0, 0], // Add zero velocities
      P: this.createDiagonalMatrix([1, 1, 1, 10, 10, 10])
    };
  }

  /**
   * Prediction step - project state forward in time
   */
  predict(state: KalmanState): KalmanState {
    // x_pred = F * x
    const x_pred = this.matrixVectorMultiply(this.F, state.x);

    // P_pred = F * P * F^T + Q
    const FP = this.matrixMultiply(this.F, state.P);
    const FPFt = this.matrixMultiply(FP, this.transpose(this.F));
    const P_pred = this.matrixAdd(FPFt, this.Q);

    return { x: x_pred, P: P_pred };
  }

  /**
   * Update step - correct prediction with new measurement
   */
  update(state: KalmanState, measurement: number[]): KalmanState {
    // Innovation: y = z - H * x
    const Hx = this.matrixVectorMultiply(this.H, state.x);
    const y = measurement.map((z, i) => z - Hx[i]);

    // Innovation covariance: S = H * P * H^T + R
    const HP = this.matrixMultiply(this.H, state.P);
    const HPHt = this.matrixMultiply(HP, this.transpose(this.H));
    const S = this.matrixAdd(HPHt, this.R);

    // Kalman gain: K = P * H^T * S^-1
    const PHt = this.matrixMultiply(state.P, this.transpose(this.H));
    const S_inv = this.invert3x3(S);
    const K = this.matrixMultiply(PHt, S_inv);

    // Updated state: x = x + K * y
    const Ky = this.matrixVectorMultiply(K, y);
    const x_updated = state.x.map((xi, i) => xi + Ky[i]);

    // Updated covariance: P = (I - K * H) * P
    const KH = this.matrixMultiply(K, this.H);
    const I_KH = this.matrixSubtract(this.identity(this.dim), KH);
    const P_updated = this.matrixMultiply(I_KH, state.P);

    return { x: x_updated, P: P_updated };
  }

  /**
   * Single step: predict then update
   */
  step(state: KalmanState, measurement: number[]): KalmanState {
    const predicted = this.predict(state);
    return this.update(predicted, measurement);
  }

  // Matrix operations
  private createDiagonalMatrix(diag: number[]): number[][] {
    const n = diag.length;
    const matrix: number[][] = Array(n).fill(0).map(() => Array(n).fill(0));
    diag.forEach((val, i) => { matrix[i][i] = val; });
    return matrix;
  }

  private identity(n: number): number[][] {
    return this.createDiagonalMatrix(Array(n).fill(1));
  }

  private matrixVectorMultiply(A: number[][], v: number[]): number[] {
    return A.map(row => row.reduce((sum, aij, j) => sum + aij * v[j], 0));
  }

  private matrixMultiply(A: number[][], B: number[][]): number[][] {
    const rows = A.length;
    const cols = B[0].length;
    const inner = B.length;
    const result: number[][] = Array(rows).fill(0).map(() => Array(cols).fill(0));

    for (let i = 0; i < rows; i++) {
      for (let j = 0; j < cols; j++) {
        for (let k = 0; k < inner; k++) {
          result[i][j] += A[i][k] * B[k][j];
        }
      }
    }
    return result;
  }

  private transpose(A: number[][]): number[][] {
    return A[0].map((_, j) => A.map(row => row[j]));
  }

  private matrixAdd(A: number[][], B: number[][]): number[][] {
    return A.map((row, i) => row.map((val, j) => val + B[i][j]));
  }

  private matrixSubtract(A: number[][], B: number[][]): number[][] {
    return A.map((row, i) => row.map((val, j) => val - B[i][j]));
  }

  // Simplified 3x3 matrix inversion for innovation covariance
  private invert3x3(m: number[][]): number[][] {
    const det =
      m[0][0] * (m[1][1] * m[2][2] - m[1][2] * m[2][1]) -
      m[0][1] * (m[1][0] * m[2][2] - m[1][2] * m[2][0]) +
      m[0][2] * (m[1][0] * m[2][1] - m[1][1] * m[2][0]);

    if (Math.abs(det) < 1e-10) {
      // Singular matrix, return identity
      return this.identity(3);
    }

    const invDet = 1 / det;
    return [
      [
        (m[1][1] * m[2][2] - m[1][2] * m[2][1]) * invDet,
        (m[0][2] * m[2][1] - m[0][1] * m[2][2]) * invDet,
        (m[0][1] * m[1][2] - m[0][2] * m[1][1]) * invDet
      ],
      [
        (m[1][2] * m[2][0] - m[1][0] * m[2][2]) * invDet,
        (m[0][0] * m[2][2] - m[0][2] * m[2][0]) * invDet,
        (m[0][2] * m[1][0] - m[0][0] * m[1][2]) * invDet
      ],
      [
        (m[1][0] * m[2][1] - m[1][1] * m[2][0]) * invDet,
        (m[0][1] * m[2][0] - m[0][0] * m[2][1]) * invDet,
        (m[0][0] * m[1][1] - m[0][1] * m[1][0]) * invDet
      ]
    ];
  }
}
