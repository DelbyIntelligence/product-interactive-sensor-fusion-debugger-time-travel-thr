/**
 * Hand Tracking Integration
 * Simulates MediaPipe hand tracking for demo purposes
 * In production, this would use @mediapipe/hands or @tensorflow-models/handpose
 */

import { HandData, HandLandmark } from '../types';

/**
 * Hand tracking manager - generates synthetic hand data for demo
 */
export class HandTracker {
  private isTracking = false;
  private animationFrameId: number | null = null;
  private mousePosition = { x: 0.5, y: 0.5 };
  private mouseDown = false;
  private gestureState = 0; // 0: open, 1: pinch, 2: fist

  /**
   * Start hand tracking
   */
  async start(): Promise<void> {
    this.isTracking = true;
    console.log('Hand tracking started (demo mode)');

    // Set up mouse tracking
    if (typeof window !== 'undefined') {
      window.addEventListener('mousemove', this.handleMouseMove);
      window.addEventListener('mousedown', this.handleMouseDown);
      window.addEventListener('mouseup', this.handleMouseUp);
      window.addEventListener('keydown', this.handleKeyDown);
    }
  }

  /**
   * Stop hand tracking
   */
  stop(): void {
    this.isTracking = false;

    if (this.animationFrameId) {
      cancelAnimationFrame(this.animationFrameId);
      this.animationFrameId = null;
    }

    if (typeof window !== 'undefined') {
      window.removeEventListener('mousemove', this.handleMouseMove);
      window.removeEventListener('mousedown', this.handleMouseDown);
      window.removeEventListener('mouseup', this.handleMouseUp);
      window.removeEventListener('keydown', this.handleKeyDown);
    }

    console.log('Hand tracking stopped');
  }

  /**
   * Get current hand data
   */
  getCurrentHand(): HandData | null {
    if (!this.isTracking) return null;

    return this.generateSyntheticHandData();
  }

  /**
   * Mouse move handler
   */
  private handleMouseMove = (e: MouseEvent): void => {
    this.mousePosition = {
      x: e.clientX / window.innerWidth,
      y: e.clientY / window.innerHeight
    };
  };

  /**
   * Mouse down handler
   */
  private handleMouseDown = (): void => {
    this.mouseDown = true;
  };

  /**
   * Mouse up handler
   */
  private handleMouseUp = (): void => {
    this.mouseDown = false;
  };

  /**
   * Keyboard handler for gesture switching
   */
  private handleKeyDown = (e: KeyboardEvent): void => {
    switch (e.key) {
      case '1':
        this.gestureState = 0; // Open palm
        break;
      case '2':
        this.gestureState = 1; // Pinch
        break;
      case '3':
        this.gestureState = 2; // Fist
        break;
      case '4':
        this.gestureState = 3; // Spread
        break;
    }
  };

  /**
   * Generate synthetic hand landmarks based on mouse position
   * Simulates MediaPipe's 21-landmark hand model
   */
  private generateSyntheticHandData(): HandData {
    const landmarks: HandLandmark[] = [];
    const { x, y } = this.mousePosition;
    const time = Date.now() / 1000;

    // Base position from mouse
    const baseX = x;
    const baseY = y;
    const baseZ = 0;

    // Wrist (landmark 0)
    landmarks.push({ x: baseX, y: baseY, z: baseZ, visibility: 1 });

    // Generate finger landmarks based on gesture state
    for (let finger = 0; finger < 5; finger++) {
      const fingerBase = this.generateFingerLandmarks(
        finger,
        baseX,
        baseY,
        baseZ,
        this.gestureState,
        time
      );
      landmarks.push(...fingerBase);
    }

    return {
      landmarks,
      timestamp: Date.now(),
      handedness: 'Right'
    };
  }

  /**
   * Generate landmarks for a single finger
   */
  private generateFingerLandmarks(
    fingerIndex: number,
    baseX: number,
    baseY: number,
    baseZ: number,
    gestureState: number,
    time: number
  ): HandLandmark[] {
    const landmarks: HandLandmark[] = [];

    // Finger base positions (spread from wrist)
    const fingerAngles = [-0.6, -0.3, 0, 0.3, 0.6]; // Thumb to pinky
    const fingerLengths = [0.08, 0.12, 0.13, 0.12, 0.1];

    const angle = fingerAngles[fingerIndex];
    const length = fingerLengths[fingerIndex];

    // Gesture-specific modifications
    let curl = 0;
    let spread = 1;

    switch (gestureState) {
      case 0: // Open palm
        curl = 0;
        spread = 1;
        break;
      case 1: // Pinch
        if (fingerIndex === 0 || fingerIndex === 1) {
          curl = 0.7; // Thumb and index curl
        }
        spread = 0.8;
        break;
      case 2: // Fist
        curl = 0.9;
        spread = 0.5;
        break;
      case 3: // Spread
        curl = 0;
        spread = 1.5;
        break;
    }

    // Add animation
    curl += Math.sin(time * 2 + fingerIndex) * 0.05;

    // Generate 4 joints per finger
    for (let joint = 0; joint < 4; joint++) {
      const t = (joint + 1) / 4;
      const curlAmount = curl * t * 0.5;

      const x = baseX + Math.cos(angle * spread) * length * t;
      const y = baseY - length * t + curlAmount;
      const z = baseZ + Math.sin(angle * spread) * length * t * 0.3;

      landmarks.push({
        x,
        y,
        z,
        visibility: 1
      });
    }

    return landmarks;
  }

  /**
   * Check if tracking is active
   */
  isActive(): boolean {
    return this.isTracking;
  }
}

/**
 * Create hand tracker instance
 */
export function createHandTracker(): HandTracker {
  return new HandTracker();
}
