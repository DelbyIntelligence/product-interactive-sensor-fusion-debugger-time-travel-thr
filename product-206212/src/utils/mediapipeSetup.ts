import { Pose, Results } from '@mediapipe/pose';
import { Camera } from '@mediapipe/camera_utils';

/**
 * MediaPipe Pose setup utilities
 * Configures pose tracking with optimal settings for real-time prediction
 */

export interface MediaPipeConfig {
  modelComplexity: 0 | 1 | 2;
  smoothLandmarks: boolean;
  enableSegmentation: boolean;
  smoothSegmentation: boolean;
  minDetectionConfidence: number;
  minTrackingConfidence: number;
}

export const DEFAULT_CONFIG: MediaPipeConfig = {
  modelComplexity: 1, // Balance between speed and accuracy
  smoothLandmarks: true,
  enableSegmentation: false, // Disabled for performance
  smoothSegmentation: false,
  minDetectionConfidence: 0.5,
  minTrackingConfidence: 0.5
};

export class MediaPipeSetup {
  private pose: Pose | null = null;
  private camera: Camera | null = null;

  /**
   * Initialize MediaPipe Pose
   */
  async initializePose(
    config: MediaPipeConfig = DEFAULT_CONFIG,
    onResults: (results: Results) => void
  ): Promise<Pose> {
    const pose = new Pose({
      locateFile: (file) => {
        return `https://cdn.jsdelivr.net/npm/@mediapipe/pose/${file}`;
      }
    });

    pose.setOptions(config);
    pose.onResults(onResults);

    this.pose = pose;
    return pose;
  }

  /**
   * Setup webcam with MediaPipe camera utils
   */
  setupCamera(
    videoElement: HTMLVideoElement,
    pose: Pose
  ): Camera {
    const camera = new Camera(videoElement, {
      onFrame: async () => {
        if (pose && videoElement.readyState >= 2) {
          await pose.send({ image: videoElement });
        }
      },
      width: 640,
      height: 480
    });

    this.camera = camera;
    return camera;
  }

  /**
   * Start camera feed
   */
  async startCamera(): Promise<void> {
    if (this.camera) {
      await this.camera.start();
    }
  }

  /**
   * Stop camera feed
   */
  stopCamera(): void {
    if (this.camera) {
      this.camera.stop();
    }
  }

  /**
   * Clean up resources
   */
  cleanup(): void {
    this.stopCamera();
    if (this.pose) {
      this.pose.close();
    }
    this.pose = null;
    this.camera = null;
  }
}

/**
 * Convert MediaPipe landmarks to our PoseData format
 */
export function convertMediaPipeLandmarks(results: Results): {
  landmarks: Array<{ x: number; y: number; z: number; visibility?: number }>;
  timestamp: number;
} {
  if (!results.poseLandmarks) {
    return { landmarks: [], timestamp: Date.now() };
  }

  return {
    landmarks: results.poseLandmarks.map(lm => ({
      x: lm.x,
      y: lm.y,
      z: lm.z,
      visibility: lm.visibility
    })),
    timestamp: Date.now()
  };
}
