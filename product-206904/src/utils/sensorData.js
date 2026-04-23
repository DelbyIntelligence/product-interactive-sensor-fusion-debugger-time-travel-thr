/**
 * Glove Sensor Data Generator
 * Generates realistic telemetry from Delby's 16-zone pressure sensor + 9-axis IMU per finger
 */

// Finger configuration
const FINGERS = ['thumb', 'index', 'middle', 'ring', 'pinky'];
const ZONES_PER_FINGER = 3; // tip, middle, base
const PALM_ZONES = 1;
const TOTAL_ZONES = FINGERS.length * ZONES_PER_FINGER + PALM_ZONES;

// Physical constants
const MAX_PRESSURE = 150.0; // kPa
const IMU_SAMPLE_RATE = 100; // Hz

/**
 * Generate quaternion from Euler angles
 */
function eulerToQuaternion(roll, pitch, yaw) {
  const cy = Math.cos(yaw * 0.5);
  const sy = Math.sin(yaw * 0.5);
  const cp = Math.cos(pitch * 0.5);
  const sp = Math.sin(pitch * 0.5);
  const cr = Math.cos(roll * 0.5);
  const sr = Math.sin(roll * 0.5);

  return {
    w: cr * cp * cy + sr * sp * sy,
    x: sr * cp * cy - cr * sp * sy,
    y: cr * sp * cy + sr * cp * sy,
    z: cr * cp * sy - sr * sp * cy
  };
}

/**
 * Perlin-like noise for smooth sensor variations
 */
class SimplexNoise {
  constructor(seed = 12345) {
    this.seed = seed;
    this.perm = new Array(512);
    for (let i = 0; i < 256; i++) {
      this.perm[i] = i;
    }
    // Fisher-Yates shuffle
    for (let i = 255; i > 0; i--) {
      const j = Math.floor(this.seededRandom() * (i + 1));
      [this.perm[i], this.perm[j]] = [this.perm[j], this.perm[i]];
    }
    for (let i = 0; i < 256; i++) {
      this.perm[256 + i] = this.perm[i];
    }
  }

  seededRandom() {
    this.seed = (this.seed * 9301 + 49297) % 233280;
    return this.seed / 233280;
  }

  noise(x, y) {
    const X = Math.floor(x) & 255;
    const Y = Math.floor(y) & 255;

    x -= Math.floor(x);
    y -= Math.floor(y);

    const u = x * x * (3 - 2 * x);
    const v = y * y * (3 - 2 * y);

    const a = this.perm[X] + Y;
    const b = this.perm[X + 1] + Y;

    return (1 - u) * (1 - v) * this.grad(this.perm[a], x, y) +
           u * (1 - v) * this.grad(this.perm[b], x - 1, y) +
           (1 - u) * v * this.grad(this.perm[a + 1], x, y - 1) +
           u * v * this.grad(this.perm[b + 1], x - 1, y - 1);
  }

  grad(hash, x, y) {
    const h = hash & 3;
    const u = h < 2 ? x : y;
    const v = h < 2 ? y : x;
    return ((h & 1) ? -u : u) + ((h & 2) ? -2 * v : 2 * v);
  }
}

/**
 * Task-specific grasp patterns
 */
const GRASP_PATTERNS = {
  'cable-insertion': {
    name: 'Cable Routing',
    primaryFingers: ['thumb', 'index', 'middle'],
    pressureProfile: [0.8, 0.9, 0.7, 0.3, 0.2],
    motionAmplitude: 0.3,
    motionFrequency: 0.5,
    description: 'Precision pinch grasp with dynamic wrist rotation'
  },
  'fabric-folding': {
    name: 'Fabric Handling',
    primaryFingers: ['thumb', 'index', 'middle', 'ring', 'pinky'],
    pressureProfile: [0.5, 0.6, 0.6, 0.5, 0.4],
    motionAmplitude: 0.5,
    motionFrequency: 0.3,
    description: 'Distributed contact across all fingers with sliding motion'
  },
  'gasket-insertion': {
    name: 'Rubber Component Assembly',
    primaryFingers: ['thumb', 'index', 'middle'],
    pressureProfile: [0.9, 0.8, 0.7, 0.4, 0.3],
    motionAmplitude: 0.2,
    motionFrequency: 0.8,
    description: 'High-force precision grasp with compression feedback'
  }
};

/**
 * Generate realistic glove telemetry data
 */
export class GloveSensorSimulator {
  constructor(taskType = 'cable-insertion') {
    this.taskType = taskType;
    this.task = GRASP_PATTERNS[taskType];
    this.time = 0;
    this.noise = new SimplexNoise();
    this.baseOrientation = Array(FINGERS.length).fill(null).map((_, i) => ({
      roll: (i - 2) * 0.1,
      pitch: 0.2,
      yaw: 0
    }));
  }

  /**
   * Generate single frame of sensor data at 100Hz
   */
  generateFrame() {
    this.time += 1.0 / IMU_SAMPLE_RATE;

    const pressureZones = this._generatePressure();
    const imuData = this._generateIMU();
    const energyHarvested = this._calculateEnergyHarvest(imuData);

    return {
      timestamp: this.time,
      pressure: pressureZones,
      imu: imuData,
      energy: energyHarvested,
      task: this.task.name
    };
  }

  /**
   * Generate pressure data for all zones
   */
  _generatePressure() {
    const zones = [];

    // Finger zones
    for (let fingerIdx = 0; fingerIdx < FINGERS.length; fingerIdx++) {
      const finger = FINGERS[fingerIdx];
      const baseIntensity = this.task.pressureProfile[fingerIdx];

      for (let segment = 0; segment < ZONES_PER_FINGER; segment++) {
        // Add temporal variation with noise
        const noiseVal = this.noise.noise(
          fingerIdx * 2 + segment,
          this.time * this.task.motionFrequency
        );

        // Simulate contact event
        const contactCycle = Math.sin(this.time * this.task.motionFrequency * 2 * Math.PI);
        const contactActive = contactCycle > -0.5 ? 1.0 : 0.2;

        // Distance-based falloff from fingertip
        const tipFalloff = 1.0 - segment * 0.3;

        const pressure = MAX_PRESSURE * baseIntensity * tipFalloff *
                        (0.7 + 0.3 * noiseVal) * contactActive;

        zones.push({
          finger: finger,
          segment: segment,
          pressure: Math.max(0, pressure),
          location: {
            x: fingerIdx - 2,
            y: -segment,
            z: 0
          }
        });
      }
    }

    // Palm zone
    const palmPressure = MAX_PRESSURE * 0.3 *
                        (0.8 + 0.2 * this.noise.noise(10, this.time * 0.5));
    zones.push({
      finger: 'palm',
      segment: 0,
      pressure: palmPressure,
      location: { x: 0, y: 1, z: 0 }
    });

    return zones;
  }

  /**
   * Generate 9-axis IMU data per finger (accel + gyro + mag)
   */
  _generateIMU() {
    return FINGERS.map((finger, idx) => {
      const base = this.baseOrientation[idx];

      // Simulate finger motion
      const t = this.time * this.task.motionFrequency;
      const roll = base.roll + this.task.motionAmplitude * Math.sin(t * 2 * Math.PI);
      const pitch = base.pitch + this.task.motionAmplitude * Math.cos(t * 2 * Math.PI * 0.7);
      const yaw = base.yaw + this.task.motionAmplitude * 0.5 * Math.sin(t * 2 * Math.PI * 1.3);

      // Compute angular velocity
      const omega = this.task.motionAmplitude * this.task.motionFrequency * 2 * Math.PI;

      return {
        finger: finger,
        orientation: eulerToQuaternion(roll, pitch, yaw),
        acceleration: {
          x: omega * omega * Math.sin(roll) + this.noise.noise(idx, t) * 0.5,
          y: -9.81 * Math.cos(roll) * Math.cos(pitch),
          z: omega * omega * Math.sin(pitch) + this.noise.noise(idx + 5, t) * 0.5
        },
        angularVelocity: {
          x: omega * Math.cos(t * 2 * Math.PI),
          y: omega * 0.7 * Math.cos(t * 2 * Math.PI * 0.7),
          z: omega * 0.5 * Math.cos(t * 2 * Math.PI * 1.3)
        }
      };
    });
  }

  /**
   * Calculate energy harvested from piezoelectric elements
   * Based on integral of acceleration magnitude
   */
  _calculateEnergyHarvest(imuData) {
    let totalEnergy = 0;

    for (const sensor of imuData) {
      const acc = sensor.acceleration;
      const accMag = Math.sqrt(acc.x * acc.x + acc.y * acc.y + acc.z * acc.z);

      // Piezoelectric power model: P = k * a^2 (simplified)
      const k_piezo = 0.001; // Watts per (m/s^2)^2
      const power = k_piezo * accMag * accMag;

      totalEnergy += power / IMU_SAMPLE_RATE; // Energy per timestep
    }

    return {
      instantaneousPower: totalEnergy * IMU_SAMPLE_RATE, // Watts
      cumulativeEnergy: totalEnergy, // Joules per frame
      batteryLevel: 100 // Percentage (would decay in full sim)
    };
  }

  /**
   * Get current task configuration
   */
  getTaskInfo() {
    return this.task;
  }

  /**
   * Switch to different task
   */
  setTask(taskType) {
    if (GRASP_PATTERNS[taskType]) {
      this.taskType = taskType;
      this.task = GRASP_PATTERNS[taskType];
      this.time = 0;
    }
  }

  /**
   * Reset simulation
   */
  reset() {
    this.time = 0;
  }
}

export { GRASP_PATTERNS, FINGERS, TOTAL_ZONES };
