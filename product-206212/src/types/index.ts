export interface Landmark {
  x: number;
  y: number;
  z: number;
  visibility?: number;
}

export interface PoseData {
  landmarks: Landmark[];
  timestamp: number;
}

export interface PredictionResult {
  intendedDirection: { x: number; y: number; z: number };
  confidence: number;
  attentionWeights: Map<string, number>;
  microAdjustments: TrajectoryPoint[];
  latency: number;
}

export interface TrajectoryPoint {
  x: number;
  y: number;
  z: number;
  timestamp: number;
  confidence: number;
}

export interface TemporalFeature {
  bodyPart: string;
  velocity: { x: number; y: number; z: number };
  acceleration: { x: number; y: number; z: number };
  importance: number;
}

export interface UNetState {
  encoderFeatures: number[][];
  decoderFeatures: number[][];
  attentionMaps: number[][];
  temporalWindow: PoseData[];
}

export enum PedestrianIntent {
  WALKING_STRAIGHT = 'walking_straight',
  TURNING_LEFT = 'turning_left',
  TURNING_RIGHT = 'turning_right',
  STOPPING = 'stopping',
  ACCELERATING = 'accelerating',
  DISTRACTED = 'distracted'
}

export interface SystemState {
  isWebcamActive: boolean;
  isPredicting: boolean;
  showComparison: boolean;
  showTechnicalPanel: boolean;
  currentLatency: number;
  avgLatency: number;
  predictionCount: number;
}
