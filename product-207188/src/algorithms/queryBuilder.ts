/**
 * Query AST Builder
 * Translates gesture parameters into structured queries for AV sensor data
 */

import { GestureParameters, QueryAST } from '../types';
import { clamp, lerp } from '../utils/math';

/**
 * Build query AST from gesture parameters
 */
export function buildQueryAST(params: GestureParameters): QueryAST {
  // Temporal parameters from thumb-index distance and rotation
  const temporal = buildTemporalQuery(
    params.thumbIndexDistance ?? 0.5,
    params.palmRotation ?? 0
  );

  // Spatial parameters from finger spread and palm orientation
  const spatial = buildSpatialQuery(
    params.fingerSpread ?? 0.5,
    params.palmOrientation ?? { pitch: 0, yaw: 0, roll: 0 }
  );

  // Filter parameters from grip strength and finger curl
  const filters = buildFilterQuery(
    params.gripStrength ?? 0,
    params.fingerCurlAverage ?? 0
  );

  return {
    temporal,
    spatial,
    filters
  };
}

/**
 * Build temporal query parameters
 * - thumbIndexDistance controls time window size
 * - palmRotation controls playback speed
 */
function buildTemporalQuery(
  thumbIndexDistance: number,
  palmRotation: number
): QueryAST['temporal'] {
  // Map thumb-index distance to time window (0.1s to 10s)
  const timeWindow = lerp(0.1, 10, thumbIndexDistance);

  // Current time as reference
  const now = Date.now() / 1000;

  // Map palm rotation to playback speed (0.1x to 3x)
  const playbackSpeed = lerp(0.1, 3, palmRotation);

  return {
    startTime: now - timeWindow / 2,
    endTime: now + timeWindow / 2,
    playbackSpeed: clamp(playbackSpeed, 0.1, 3)
  };
}

/**
 * Build spatial query parameters
 * - fingerSpread controls spatial bounds
 * - palmOrientation controls camera view angle
 */
function buildSpatialQuery(
  fingerSpread: number,
  palmOrientation: { pitch: number; yaw: number; roll: number }
): QueryAST['spatial'] {
  // Map finger spread to spatial bounds (5m to 100m cube)
  const boundSize = lerp(5, 100, fingerSpread);

  // Center at origin, expand based on spread
  const halfSize = boundSize / 2;
  const bounds = {
    min: [-halfSize, -halfSize, -halfSize] as [number, number, number],
    max: [halfSize, halfSize, halfSize] as [number, number, number]
  };

  // Map palm orientation to camera angles (radians)
  const cameraAngle = {
    pitch: clamp(palmOrientation.pitch, -Math.PI / 2, Math.PI / 2),
    yaw: palmOrientation.yaw % (2 * Math.PI)
  };

  return {
    bounds,
    cameraAngle
  };
}

/**
 * Build filter query parameters
 * - gripStrength controls object type filtering
 * - fingerCurl controls confidence threshold
 */
function buildFilterQuery(
  gripStrength: number,
  fingerCurl: number
): QueryAST['filters'] {
  // Map grip strength to object type selection
  // Stronger grip = more specific filtering
  let objectTypes: string[] = [];

  if (gripStrength < 0.3) {
    // Relaxed: all object types
    objectTypes = ['vehicle', 'pedestrian', 'cyclist', 'traffic_sign', 'traffic_light', 'obstacle'];
  } else if (gripStrength < 0.6) {
    // Medium: focus on moving objects
    objectTypes = ['vehicle', 'pedestrian', 'cyclist'];
  } else {
    // Strong: only vehicles
    objectTypes = ['vehicle'];
  }

  // Map finger curl to confidence threshold (0.5 to 0.95)
  const confidenceThreshold = lerp(0.5, 0.95, fingerCurl);

  // Select sensor types based on grip strength
  let sensorTypes: ('lidar' | 'camera' | 'imu')[] = ['lidar', 'camera', 'imu'];

  if (gripStrength > 0.7) {
    // High grip: only LiDAR
    sensorTypes = ['lidar'];
  } else if (gripStrength > 0.4) {
    // Medium grip: LiDAR + camera
    sensorTypes = ['lidar', 'camera'];
  }

  return {
    objectTypes,
    confidenceThreshold: clamp(confidenceThreshold, 0.5, 0.95),
    sensorTypes
  };
}

/**
 * Generate vector embedding from query AST
 * This simulates encoding the query into a vector for similarity search
 */
export function generateQueryEmbedding(query: QueryAST): number[] {
  const embedding: number[] = [];

  // Temporal features (10 dimensions)
  const timeRange = query.temporal.endTime - query.temporal.startTime;
  embedding.push(
    Math.log(timeRange + 1) / 10, // Temporal scale
    query.temporal.playbackSpeed / 3, // Playback speed
    Math.sin(query.temporal.startTime / 1000), // Time of day cycle
    Math.cos(query.temporal.startTime / 1000),
    ...Array(6).fill(0).map(() => Math.random() * 0.1) // Noise/padding
  );

  // Spatial features (10 dimensions)
  const spatialVolume =
    (query.spatial.bounds.max[0] - query.spatial.bounds.min[0]) ** 3;
  embedding.push(
    Math.log(spatialVolume + 1) / 20, // Spatial scale
    (query.spatial.cameraAngle.pitch + Math.PI / 2) / Math.PI, // Normalized pitch
    (query.spatial.cameraAngle.yaw + Math.PI) / (2 * Math.PI), // Normalized yaw
    ...Array(7).fill(0).map(() => Math.random() * 0.1)
  );

  // Filter features (12 dimensions)
  const objectTypeVec = [
    query.filters.objectTypes.includes('vehicle') ? 1 : 0,
    query.filters.objectTypes.includes('pedestrian') ? 1 : 0,
    query.filters.objectTypes.includes('cyclist') ? 1 : 0,
    query.filters.objectTypes.includes('traffic_sign') ? 1 : 0,
    query.filters.objectTypes.includes('traffic_light') ? 1 : 0,
    query.filters.objectTypes.includes('obstacle') ? 1 : 0
  ];

  embedding.push(
    ...objectTypeVec,
    query.filters.confidenceThreshold,
    query.filters.sensorTypes.length / 3, // Normalized sensor count
    query.filters.sensorTypes.includes('lidar') ? 1 : 0,
    query.filters.sensorTypes.includes('camera') ? 1 : 0,
    query.filters.sensorTypes.includes('imu') ? 1 : 0,
    Math.random() * 0.1 // Noise
  );

  // Normalize to unit length
  const magnitude = Math.sqrt(embedding.reduce((sum, val) => sum + val * val, 0));
  return embedding.map(val => val / magnitude);
}

/**
 * Calculate cosine similarity between two vectors
 */
export function cosineSimilarity(vec1: number[], vec2: number[]): number {
  if (vec1.length !== vec2.length) {
    throw new Error('Vectors must have same length');
  }

  const dotProduct = vec1.reduce((sum, val, i) => sum + val * vec2[i], 0);
  const mag1 = Math.sqrt(vec1.reduce((sum, val) => sum + val * val, 0));
  const mag2 = Math.sqrt(vec2.reduce((sum, val) => sum + val * val, 0));

  return dotProduct / (mag1 * mag2);
}
