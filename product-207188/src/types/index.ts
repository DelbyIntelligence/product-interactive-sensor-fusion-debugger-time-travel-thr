// Core type definitions for GestureQL

export interface HandLandmark {
  x: number;
  y: number;
  z: number;
  visibility?: number;
}

export interface HandData {
  landmarks: HandLandmark[];
  timestamp: number;
  handedness: 'Left' | 'Right';
}

export interface GestureRecognition {
  gestureType: GestureType;
  confidence: number;
  parameters: GestureParameters;
}

export type GestureType =
  | 'pinch'
  | 'spread'
  | 'fist'
  | 'rotation'
  | 'open_palm'
  | 'point'
  | 'idle';

export interface GestureParameters {
  // Pinch: thumb-index distance controls temporal window
  thumbIndexDistance?: number;

  // Spread: finger spread controls spatial bounds
  fingerSpread?: number;

  // Fist: grip strength controls filter intensity
  gripStrength?: number;

  // Rotation: palm rotation controls playback speed
  palmRotation?: number;

  // Palm orientation: controls camera view angle
  palmOrientation?: { pitch: number; yaw: number; roll: number };

  // Finger curl: controls confidence threshold
  fingerCurlAverage?: number;
}

export interface QueryAST {
  temporal: {
    startTime: number;
    endTime: number;
    playbackSpeed: number;
  };
  spatial: {
    bounds: { min: [number, number, number]; max: [number, number, number] };
    cameraAngle: { pitch: number; yaw: number };
  };
  filters: {
    objectTypes: string[];
    confidenceThreshold: number;
    sensorTypes: ('lidar' | 'camera' | 'imu')[];
  };
}

export interface Point3D {
  x: number;
  y: number;
  z: number;
  intensity?: number;
  color?: [number, number, number];
}

export interface LiDARFrame {
  timestamp: number;
  points: Point3D[];
  sensorId: string;
  frameId: number;
}

export interface CameraFrame {
  timestamp: number;
  imageData?: string; // base64 or data URL
  objects: DetectedObject[];
  sensorId: string;
  frameId: number;
}

export interface DetectedObject {
  id: string;
  type: 'vehicle' | 'pedestrian' | 'cyclist' | 'traffic_sign' | 'traffic_light' | 'obstacle';
  bbox: { x: number; y: number; width: number; height: number };
  position3D: [number, number, number];
  confidence: number;
  velocity?: [number, number, number];
}

export interface IMUReading {
  timestamp: number;
  acceleration: [number, number, number];
  gyroscope: [number, number, number];
  magnetometer?: [number, number, number];
  sensorId: string;
}

export interface AVDataset {
  lidarFrames: LiDARFrame[];
  cameraFrames: CameraFrame[];
  imuReadings: IMUReading[];
  metadata: {
    scenarioId: string;
    duration: number;
    location: string;
    weather: string;
    timeOfDay: string;
  };
}

export interface QueryResult {
  matchedFrames: {
    lidar: LiDARFrame[];
    camera: CameraFrame[];
    imu: IMUReading[];
  };
  queryVector: number[];
  similarity: number;
  executionTime: number;
}

export interface VectorEmbedding {
  scenarioId: string;
  embedding: number[];
  metadata: Record<string, any>;
}

export interface AppState {
  handTracking: {
    isActive: boolean;
    currentHand: HandData | null;
    gesture: GestureRecognition | null;
  };
  query: {
    currentAST: QueryAST;
    isExecuting: boolean;
    results: QueryResult | null;
  };
  visualization: {
    currentFrame: number;
    playbackSpeed: number;
    cameraPosition: [number, number, number];
    isPlaying: boolean;
  };
  performance: {
    fps: number;
    latency: number;
    dataLoaded: number;
  };
}
