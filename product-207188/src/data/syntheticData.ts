/**
 * Synthetic AV Data Generator
 * Generates realistic LiDAR point clouds, camera detections, and IMU readings
 */

import {
  AVDataset,
  LiDARFrame,
  CameraFrame,
  IMUReading,
  DetectedObject,
  Point3D,
  VectorEmbedding
} from '../types';
import { simpleNoise, lerp, clamp } from '../utils/math';

/**
 * Generate a complete synthetic AV dataset
 */
export function generateSyntheticDataset(
  duration: number = 10,
  fps: number = 10
): AVDataset {
  const frameCount = duration * fps;
  const startTime = Date.now() / 1000;

  const lidarFrames: LiDARFrame[] = [];
  const cameraFrames: CameraFrame[] = [];
  const imuReadings: IMUReading[] = [];

  // Generate moving objects for the scenario
  const movingObjects = generateMovingObjects(5, duration);

  for (let i = 0; i < frameCount; i++) {
    const timestamp = startTime + i / fps;
    const frameId = i;

    // Generate LiDAR frame
    lidarFrames.push(
      generateLiDARFrame(timestamp, frameId, movingObjects, i / fps)
    );

    // Generate camera frame
    cameraFrames.push(
      generateCameraFrame(timestamp, frameId, movingObjects, i / fps)
    );

    // Generate IMU reading (higher frequency - 100Hz)
    for (let j = 0; j < 10; j++) {
      imuReadings.push(
        generateIMUReading(timestamp + j / 100, i * 10 + j)
      );
    }
  }

  return {
    lidarFrames,
    cameraFrames,
    imuReadings,
    metadata: {
      scenarioId: `scenario_${Math.floor(Math.random() * 10000)}`,
      duration,
      location: 'San Francisco, CA',
      weather: Math.random() > 0.7 ? 'rainy' : 'clear',
      timeOfDay: Math.random() > 0.5 ? 'day' : 'night'
    }
  };
}

/**
 * Generate moving objects for the scenario
 */
interface MovingObject {
  id: string;
  type: 'vehicle' | 'pedestrian' | 'cyclist';
  startPosition: [number, number, number];
  velocity: [number, number, number];
  size: [number, number, number];
}

function generateMovingObjects(count: number, duration: number): MovingObject[] {
  const objects: MovingObject[] = [];

  for (let i = 0; i < count; i++) {
    const type = ['vehicle', 'pedestrian', 'cyclist'][
      Math.floor(Math.random() * 3)
    ] as 'vehicle' | 'pedestrian' | 'cyclist';

    // Size based on type
    let size: [number, number, number];
    let velocityMag: number;

    switch (type) {
      case 'vehicle':
        size = [4.5, 2, 1.8];
        velocityMag = lerp(5, 15, Math.random()); // 5-15 m/s
        break;
      case 'pedestrian':
        size = [0.5, 0.5, 1.7];
        velocityMag = lerp(1, 2, Math.random()); // 1-2 m/s
        break;
      case 'cyclist':
        size = [0.6, 1.8, 1.5];
        velocityMag = lerp(3, 8, Math.random()); // 3-8 m/s
        break;
    }

    // Random starting position around the ego vehicle
    const angle = Math.random() * 2 * Math.PI;
    const distance = lerp(10, 50, Math.random());

    const startPosition: [number, number, number] = [
      Math.cos(angle) * distance,
      Math.sin(angle) * distance,
      0
    ];

    // Velocity mostly perpendicular to radius (lateral movement)
    const velocityAngle = angle + Math.PI / 2 + (Math.random() - 0.5) * 0.5;
    const velocity: [number, number, number] = [
      Math.cos(velocityAngle) * velocityMag,
      Math.sin(velocityAngle) * velocityMag,
      0
    ];

    objects.push({
      id: `obj_${i}`,
      type,
      startPosition,
      velocity,
      size
    });
  }

  return objects;
}

/**
 * Get object position at specific time
 */
function getObjectPosition(
  obj: MovingObject,
  time: number
): [number, number, number] {
  return [
    obj.startPosition[0] + obj.velocity[0] * time,
    obj.startPosition[1] + obj.velocity[1] * time,
    obj.startPosition[2] + obj.velocity[2] * time
  ];
}

/**
 * Generate LiDAR point cloud frame
 */
function generateLiDARFrame(
  timestamp: number,
  frameId: number,
  objects: MovingObject[],
  time: number
): LiDARFrame {
  const points: Point3D[] = [];

  // Generate ground plane points
  for (let i = 0; i < 500; i++) {
    const angle = (Math.random() * 2 * Math.PI);
    const distance = lerp(1, 80, Math.random());

    points.push({
      x: Math.cos(angle) * distance,
      y: Math.sin(angle) * distance,
      z: simpleNoise(distance * 0.1, angle) * 0.3 - 0.1, // Ground variation
      intensity: 0.3 + Math.random() * 0.2,
      color: [80, 80, 80]
    });
  }

  // Generate points for each object
  objects.forEach(obj => {
    const position = getObjectPosition(obj, time);
    const distance = Math.sqrt(position[0] ** 2 + position[1] ** 2);

    // Skip if too far
    if (distance > 80) return;

    // Point density based on object size
    const pointCount = Math.floor(
      (obj.size[0] * obj.size[1] * obj.size[2]) * 50
    );

    for (let i = 0; i < pointCount; i++) {
      const localX = (Math.random() - 0.5) * obj.size[0];
      const localY = (Math.random() - 0.5) * obj.size[1];
      const localZ = Math.random() * obj.size[2];

      // Color based on type
      let color: [number, number, number];
      switch (obj.type) {
        case 'vehicle':
          color = [200, 100, 100];
          break;
        case 'pedestrian':
          color = [100, 200, 100];
          break;
        case 'cyclist':
          color = [100, 100, 200];
          break;
      }

      points.push({
        x: position[0] + localX,
        y: position[1] + localY,
        z: position[2] + localZ,
        intensity: 0.7 + Math.random() * 0.3,
        color
      });
    }
  });

  // Add some ambient noise points
  for (let i = 0; i < 100; i++) {
    const angle = Math.random() * 2 * Math.PI;
    const distance = lerp(1, 100, Math.random());

    points.push({
      x: Math.cos(angle) * distance,
      y: Math.sin(angle) * distance,
      z: lerp(-2, 5, Math.random()),
      intensity: Math.random() * 0.3,
      color: [50, 50, 50]
    });
  }

  return {
    timestamp,
    points,
    sensorId: 'lidar_main',
    frameId
  };
}

/**
 * Generate camera detection frame
 */
function generateCameraFrame(
  timestamp: number,
  frameId: number,
  objects: MovingObject[],
  time: number
): CameraFrame {
  const detectedObjects: DetectedObject[] = [];

  objects.forEach(obj => {
    const position = getObjectPosition(obj, time);
    const distance = Math.sqrt(position[0] ** 2 + position[1] ** 2);

    // Skip if too far or behind
    if (distance > 80 || position[0] < 0) return;

    // Simplified 3D to 2D projection
    const focalLength = 800;
    const imageWidth = 1920;
    const imageHeight = 1080;

    const projX = (position[1] / position[0]) * focalLength + imageWidth / 2;
    const projY = imageHeight / 2 - (position[2] / position[0]) * focalLength;

    // Bounding box size based on distance and object size
    const scale = focalLength / position[0];
    const bboxWidth = obj.size[1] * scale;
    const bboxHeight = obj.size[2] * scale;

    // Confidence decreases with distance
    const confidence = clamp(1.0 - distance / 100, 0.5, 0.99);

    detectedObjects.push({
      id: obj.id,
      type: obj.type === 'cyclist' ? 'cyclist' : obj.type === 'pedestrian' ? 'pedestrian' : 'vehicle',
      bbox: {
        x: projX - bboxWidth / 2,
        y: projY - bboxHeight / 2,
        width: bboxWidth,
        height: bboxHeight
      },
      position3D: position,
      confidence,
      velocity: obj.velocity
    });
  });

  // Add some random traffic signs/lights
  if (Math.random() > 0.7) {
    const signAngle = Math.random() * Math.PI / 3 - Math.PI / 6; // Front 60 degrees
    const signDistance = lerp(10, 40, Math.random());

    const signPosition: [number, number, number] = [
      signDistance,
      Math.tan(signAngle) * signDistance,
      2.5
    ];

    const projX = (signPosition[1] / signPosition[0]) * 800 + 960;
    const projY = 540 - (signPosition[2] / signPosition[0]) * 800;

    detectedObjects.push({
      id: `sign_${frameId}`,
      type: Math.random() > 0.5 ? 'traffic_sign' : 'traffic_light',
      bbox: {
        x: projX - 20,
        y: projY - 40,
        width: 40,
        height: 80
      },
      position3D: signPosition,
      confidence: 0.92
    });
  }

  return {
    timestamp,
    objects: detectedObjects,
    sensorId: 'camera_front',
    frameId
  };
}

/**
 * Generate IMU reading with realistic vehicle dynamics
 */
function generateIMUReading(timestamp: number, readingId: number): IMUReading {
  // Simulate vehicle motion
  const t = timestamp;

  // Acceleration: forward motion with noise
  const baseAccelX = 0.5 + Math.sin(t * 0.5) * 0.3; // Forward acceleration
  const baseAccelY = Math.cos(t * 0.7) * 0.2; // Lateral (turning)
  const baseAccelZ = 9.81 + Math.sin(t * 2) * 0.1; // Gravity + vibration

  const acceleration: [number, number, number] = [
    baseAccelX + (Math.random() - 0.5) * 0.1,
    baseAccelY + (Math.random() - 0.5) * 0.1,
    baseAccelZ + (Math.random() - 0.5) * 0.05
  ];

  // Gyroscope: rotation rates
  const gyroscope: [number, number, number] = [
    (Math.random() - 0.5) * 0.02, // Pitch rate
    Math.sin(t * 0.3) * 0.05 + (Math.random() - 0.5) * 0.01, // Yaw rate (turning)
    (Math.random() - 0.5) * 0.01 // Roll rate
  ];

  // Magnetometer: pointing roughly north
  const magnetometer: [number, number, number] = [
    0.3 + (Math.random() - 0.5) * 0.05,
    0.6 + (Math.random() - 0.5) * 0.05,
    -0.7 + (Math.random() - 0.5) * 0.05
  ];

  return {
    timestamp,
    acceleration,
    gyroscope,
    magnetometer,
    sensorId: 'imu_main'
  };
}

/**
 * Generate pre-computed vector embeddings for scenarios
 */
export function generateScenarioEmbeddings(count: number = 100): VectorEmbedding[] {
  const embeddings: VectorEmbedding[] = [];

  for (let i = 0; i < count; i++) {
    // Generate random scenario embedding (32 dimensions)
    const embedding = Array(32)
      .fill(0)
      .map(() => (Math.random() - 0.5) * 2);

    // Normalize to unit length
    const magnitude = Math.sqrt(embedding.reduce((sum, val) => sum + val * val, 0));
    const normalized = embedding.map(val => val / magnitude);

    embeddings.push({
      scenarioId: `scenario_${i}`,
      embedding: normalized,
      metadata: {
        duration: lerp(5, 30, Math.random()),
        objectCount: Math.floor(lerp(1, 10, Math.random())),
        complexity: Math.random()
      }
    });
  }

  return embeddings;
}
