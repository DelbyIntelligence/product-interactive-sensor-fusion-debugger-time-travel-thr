/**
 * Gesture Recognition Engine
 * Maps 21 hand landmarks to gesture types and extracts query parameters
 */

import {
  HandData,
  HandLandmark,
  GestureRecognition,
  GestureType,
  GestureParameters
} from '../types';
import {
  distance3D,
  calculatePalmRotation,
  calculateFingerCurl,
  normalize,
  KalmanFilter
} from '../utils/math';

// Landmark indices (MediaPipe hand model)
const LANDMARKS = {
  WRIST: 0,
  THUMB_TIP: 4,
  INDEX_TIP: 8,
  MIDDLE_TIP: 12,
  RING_TIP: 16,
  PINKY_TIP: 20,
  INDEX_BASE: 5,
  MIDDLE_BASE: 9,
  RING_BASE: 13,
  PINKY_BASE: 17
};

/**
 * Main gesture recognition class with Kalman filtering for smooth parameters
 */
export class GestureRecognizer {
  private filters: Map<string, KalmanFilter>;
  private lastGesture: GestureType = 'idle';
  private gestureHoldTime = 0;
  private readonly HOLD_THRESHOLD = 150; // ms to confirm gesture

  constructor() {
    this.filters = new Map([
      ['thumbIndexDistance', new KalmanFilter(0.001, 0.05)],
      ['fingerSpread', new KalmanFilter(0.001, 0.05)],
      ['gripStrength', new KalmanFilter(0.001, 0.05)],
      ['palmRotation', new KalmanFilter(0.001, 0.05)],
      ['fingerCurl', new KalmanFilter(0.001, 0.05)]
    ]);
  }

  /**
   * Recognize gesture from hand data
   */
  recognize(handData: HandData): GestureRecognition {
    const landmarks = handData.landmarks;

    // Calculate all gesture parameters
    const params = this.extractParameters(landmarks);

    // Detect gesture type based on hand configuration
    const gestureType = this.detectGestureType(landmarks, params);

    // Apply temporal smoothing
    if (gestureType === this.lastGesture) {
      this.gestureHoldTime += 16; // Assume ~60fps
    } else {
      this.gestureHoldTime = 0;
    }
    this.lastGesture = gestureType;

    // Calculate confidence based on gesture clarity and hold time
    const confidence = this.calculateConfidence(gestureType, params);

    return {
      gestureType,
      confidence,
      parameters: params
    };
  }

  /**
   * Extract all gesture parameters from landmarks
   */
  private extractParameters(landmarks: HandLandmark[]): GestureParameters {
    // 1. Thumb-index distance (temporal window control)
    const thumbIndexDist = distance3D(
      landmarks[LANDMARKS.THUMB_TIP],
      landmarks[LANDMARKS.INDEX_TIP]
    );
    const thumbIndexNormalized = normalize(thumbIndexDist, 0.02, 0.2);
    const smoothedThumbIndex = this.filters.get('thumbIndexDistance')!.update(thumbIndexNormalized);

    // 2. Finger spread (spatial bounds control)
    const fingerSpread = this.calculateFingerSpread(landmarks);
    const spreadNormalized = normalize(fingerSpread, 0.05, 0.25);
    const smoothedSpread = this.filters.get('fingerSpread')!.update(spreadNormalized);

    // 3. Grip strength (filter intensity)
    const gripStrength = this.calculateGripStrength(landmarks);
    const smoothedGrip = this.filters.get('gripStrength')!.update(gripStrength);

    // 4. Palm rotation (playback speed)
    const rotation = calculatePalmRotation(landmarks);
    const rotationMag = Math.abs(rotation.roll);
    const smoothedRotation = this.filters.get('palmRotation')!.update(rotationMag);

    // 5. Palm orientation (camera view angle)
    const palmOrientation = rotation;

    // 6. Average finger curl (confidence threshold)
    const fingerCurls = [0, 1, 2, 3, 4].map(i => calculateFingerCurl(landmarks, i));
    const avgCurl = fingerCurls.reduce((a, b) => a + b) / fingerCurls.length;
    const smoothedCurl = this.filters.get('fingerCurl')!.update(avgCurl);

    return {
      thumbIndexDistance: smoothedThumbIndex,
      fingerSpread: smoothedSpread,
      gripStrength: smoothedGrip,
      palmRotation: smoothedRotation,
      palmOrientation,
      fingerCurlAverage: smoothedCurl
    };
  }

  /**
   * Calculate spread between fingers
   */
  private calculateFingerSpread(landmarks: HandLandmark[]): number {
    const tips = [
      LANDMARKS.INDEX_TIP,
      LANDMARKS.MIDDLE_TIP,
      LANDMARKS.RING_TIP,
      LANDMARKS.PINKY_TIP
    ];

    let totalSpread = 0;
    for (let i = 0; i < tips.length - 1; i++) {
      totalSpread += distance3D(landmarks[tips[i]], landmarks[tips[i + 1]]);
    }

    return totalSpread / (tips.length - 1);
  }

  /**
   * Calculate grip strength (how closed the fist is)
   */
  private calculateGripStrength(landmarks: HandLandmark[]): number {
    const fingerCurls = [1, 2, 3, 4].map(i => calculateFingerCurl(landmarks, i));
    return fingerCurls.reduce((a, b) => a + b) / fingerCurls.length;
  }

  /**
   * Detect gesture type from hand configuration
   */
  private detectGestureType(
    landmarks: HandLandmark[],
    params: GestureParameters
  ): GestureType {
    const thumbIndexDist = params.thumbIndexDistance!;
    const fingerSpread = params.fingerSpread!;
    const gripStrength = params.gripStrength!;

    // Pinch: thumb and index close together
    if (thumbIndexDist < 0.3) {
      return 'pinch';
    }

    // Fist: all fingers curled
    if (gripStrength > 0.7) {
      return 'fist';
    }

    // Spread: fingers extended and separated
    if (fingerSpread > 0.7 && gripStrength < 0.3) {
      return 'spread';
    }

    // Open palm: fingers extended but together
    if (gripStrength < 0.3 && fingerSpread < 0.5) {
      return 'open_palm';
    }

    // Point: only index finger extended
    const indexCurl = calculateFingerCurl(landmarks, 1);
    const otherCurls = [0, 2, 3, 4].map(i => calculateFingerCurl(landmarks, i));
    const avgOtherCurl = otherCurls.reduce((a, b) => a + b) / otherCurls.length;

    if (indexCurl < 0.3 && avgOtherCurl > 0.6) {
      return 'point';
    }

    // Rotation: significant palm roll
    if (params.palmRotation! > 0.5) {
      return 'rotation';
    }

    return 'idle';
  }

  /**
   * Calculate gesture confidence
   */
  private calculateConfidence(
    gestureType: GestureType,
    params: GestureParameters
  ): number {
    let baseConfidence = 0.5;

    // Increase confidence for clear gestures
    switch (gestureType) {
      case 'pinch':
        baseConfidence = 1.0 - params.thumbIndexDistance!;
        break;
      case 'fist':
        baseConfidence = params.gripStrength!;
        break;
      case 'spread':
        baseConfidence = params.fingerSpread!;
        break;
      case 'rotation':
        baseConfidence = Math.min(1.0, params.palmRotation! * 1.5);
        break;
      default:
        baseConfidence = 0.6;
    }

    // Boost confidence if gesture is held
    const holdBoost = Math.min(0.3, this.gestureHoldTime / 500);

    return Math.min(1.0, baseConfidence + holdBoost);
  }

  /**
   * Reset all filters
   */
  reset(): void {
    this.filters.forEach(filter => filter.reset());
    this.lastGesture = 'idle';
    this.gestureHoldTime = 0;
  }
}

/**
 * Create gesture recognizer instance
 */
export function createGestureRecognizer(): GestureRecognizer {
  return new GestureRecognizer();
}
