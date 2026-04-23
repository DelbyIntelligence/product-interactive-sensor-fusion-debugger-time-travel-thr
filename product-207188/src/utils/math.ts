// Mathematical utilities for gesture recognition and 3D transformations

import { HandLandmark } from '../types';

/**
 * Calculate Euclidean distance between two 3D points
 */
export function distance3D(
  p1: HandLandmark | [number, number, number],
  p2: HandLandmark | [number, number, number]
): number {
  const [x1, y1, z1] = Array.isArray(p1) ? p1 : [p1.x, p1.y, p1.z];
  const [x2, y2, z2] = Array.isArray(p2) ? p2 : [p2.x, p2.y, p2.z];

  return Math.sqrt(
    Math.pow(x2 - x1, 2) +
    Math.pow(y2 - y1, 2) +
    Math.pow(z2 - z1, 2)
  );
}

/**
 * Calculate angle between three points (in radians)
 */
export function angleBetweenPoints(
  p1: HandLandmark,
  p2: HandLandmark,
  p3: HandLandmark
): number {
  const v1 = { x: p1.x - p2.x, y: p1.y - p2.y, z: p1.z - p2.z };
  const v2 = { x: p3.x - p2.x, y: p3.y - p2.y, z: p3.z - p2.z };

  const dot = v1.x * v2.x + v1.y * v2.y + v1.z * v2.z;
  const mag1 = Math.sqrt(v1.x * v1.x + v1.y * v1.y + v1.z * v1.z);
  const mag2 = Math.sqrt(v2.x * v2.x + v2.y * v2.y + v2.z * v2.z);

  return Math.acos(dot / (mag1 * mag2));
}

/**
 * Calculate rotation of palm based on wrist and finger landmarks
 */
export function calculatePalmRotation(landmarks: HandLandmark[]): {
  pitch: number;
  yaw: number;
  roll: number;
} {
  // Use wrist (0), middle finger base (9), and pinky base (17)
  const wrist = landmarks[0];
  const middleBase = landmarks[9];
  const pinkyBase = landmarks[17];

  // Calculate normal vector of palm plane
  const v1 = {
    x: middleBase.x - wrist.x,
    y: middleBase.y - wrist.y,
    z: middleBase.z - wrist.z
  };

  const v2 = {
    x: pinkyBase.x - wrist.x,
    y: pinkyBase.y - wrist.y,
    z: pinkyBase.z - wrist.z
  };

  // Cross product for normal
  const normal = {
    x: v1.y * v2.z - v1.z * v2.y,
    y: v1.z * v2.x - v1.x * v2.z,
    z: v1.x * v2.y - v1.y * v2.x
  };

  // Calculate Euler angles
  const pitch = Math.atan2(normal.y, Math.sqrt(normal.x * normal.x + normal.z * normal.z));
  const yaw = Math.atan2(normal.x, normal.z);
  const roll = Math.atan2(v1.y, v1.x);

  return { pitch, yaw, roll };
}

/**
 * Calculate finger curl amount (0 = straight, 1 = fully curled)
 */
export function calculateFingerCurl(
  landmarks: HandLandmark[],
  fingerIndex: number
): number {
  // Finger landmark indices:
  // Thumb: 1-4, Index: 5-8, Middle: 9-12, Ring: 13-16, Pinky: 17-20
  const fingerStarts = [1, 5, 9, 13, 17];
  const startIdx = fingerStarts[fingerIndex];

  const base = landmarks[startIdx];
  const tip = landmarks[startIdx + 3];
  const wrist = landmarks[0];

  // Distance from tip to base
  const tipToBase = distance3D(tip, base);

  // Maximum possible distance (fully extended)
  const baseToWrist = distance3D(base, wrist);
  const maxDistance = baseToWrist * 0.8; // Approximate max finger length

  // Curl is inverse of extension
  return 1 - Math.min(tipToBase / maxDistance, 1);
}

/**
 * Normalize value to [0, 1] range
 */
export function normalize(value: number, min: number, max: number): number {
  return Math.max(0, Math.min(1, (value - min) / (max - min)));
}

/**
 * Smooth values using exponential moving average
 */
export class EMAFilter {
  private value: number | null = null;
  private alpha: number;

  constructor(alpha: number = 0.3) {
    this.alpha = alpha;
  }

  update(newValue: number): number {
    if (this.value === null) {
      this.value = newValue;
    } else {
      this.value = this.alpha * newValue + (1 - this.alpha) * this.value;
    }
    return this.value;
  }

  reset(): void {
    this.value = null;
  }
}

/**
 * Kalman filter for smoothing noisy measurements
 */
export class KalmanFilter {
  private x: number; // State estimate
  private P: number; // Estimate uncertainty
  private Q: number; // Process noise
  private R: number; // Measurement noise

  constructor(Q: number = 0.001, R: number = 0.1, initialValue: number = 0) {
    this.x = initialValue;
    this.P = 1;
    this.Q = Q;
    this.R = R;
  }

  update(measurement: number): number {
    // Prediction
    this.P = this.P + this.Q;

    // Update
    const K = this.P / (this.P + this.R); // Kalman gain
    this.x = this.x + K * (measurement - this.x);
    this.P = (1 - K) * this.P;

    return this.x;
  }

  reset(value: number = 0): void {
    this.x = value;
    this.P = 1;
  }
}

/**
 * Generate random point on unit sphere (for synthetic data)
 */
export function randomPointOnSphere(): [number, number, number] {
  const u = Math.random();
  const v = Math.random();
  const theta = 2 * Math.PI * u;
  const phi = Math.acos(2 * v - 1);

  return [
    Math.sin(phi) * Math.cos(theta),
    Math.sin(phi) * Math.sin(theta),
    Math.cos(phi)
  ];
}

/**
 * Linear interpolation
 */
export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

/**
 * Clamp value between min and max
 */
export function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

/**
 * Generate Perlin-like noise for natural variation
 */
export function simpleNoise(x: number, y: number = 0): number {
  const n = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453;
  return n - Math.floor(n);
}
