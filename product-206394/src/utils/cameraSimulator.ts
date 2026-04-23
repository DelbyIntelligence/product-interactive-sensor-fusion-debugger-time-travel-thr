/**
 * Realistic Camera Telemetry Simulator
 * Generates PTZ data with operator behavior patterns
 */

export interface CameraTelemetry {
  id: string;
  timestamp: number;
  pan: number;        // -180 to 180 degrees
  tilt: number;       // -90 to 90 degrees
  zoom: number;       // 0 to 100 (focal length multiplier)
  focus: number;      // 0 to 100
  iris: number;       // f-stop value
  position: [number, number, number]; // 3D position in stadium
  target: [number, number, number];   // Look-at point
}

export interface GameEvent {
  type: 'snap' | 'run' | 'pass' | 'tackle' | 'touchdown' | 'celebration' | 'huddle';
  timestamp: number;
  position: [number, number];  // Field position
  players: number;              // Number of players involved
}

export class CameraSimulator {
  private cameraPresets: Array<{ name: string; position: [number, number, number]; pan: number; tilt: number }> = [
    { name: 'Main', position: [0, 15, 50], pan: 0, tilt: -20 },     // Center elevated
    { name: 'Sideline-1', position: [-40, 8, 25], pan: 45, tilt: -10 },
    { name: 'Sideline-2', position: [40, 8, 25], pan: -45, tilt: -10 },
    { name: 'Endzone-1', position: [0, 12, 0], pan: 0, tilt: -15 },
    { name: 'Endzone-2', position: [0, 12, 100], pan: 180, tilt: -15 },
    { name: 'High-Angle', position: [0, 35, 50], pan: 0, tilt: -60 },
    { name: 'Skycam', position: [0, 25, 50], pan: 0, tilt: -90 },
    { name: 'Tight-Sideline', position: [-30, 5, 50], pan: 30, tilt: 0 }
  ];

  private previousState = new Map<string, CameraTelemetry>();
  private noiseAmplitude = 0.5; // Operator jitter

  /**
   * Generate realistic telemetry for multiple cameras
   */
  generateFrame(gameEvents: GameEvent[], timestamp: number): CameraTelemetry[] {
    const telemetry: CameraTelemetry[] = [];
    const currentEvent = this.getCurrentEvent(gameEvents, timestamp);

    for (let i = 0; i < this.cameraPresets.length; i++) {
      const preset = this.cameraPresets[i];
      const cameraId = `cam-${i}`;

      // Determine target based on game event
      const target = this.getTargetForEvent(currentEvent);

      // Calculate ideal PTZ for target
      const idealPTZ = this.calculatePTZ(preset.position, target);

      // Add operator lag and smoothing
      const previous = this.previousState.get(cameraId);
      const ptz = previous
        ? this.applyOperatorDynamics(previous, idealPTZ, currentEvent)
        : idealPTZ;

      // Add realistic noise
      const noisyPTZ = {
        pan: ptz.pan + this.gaussian(0, this.noiseAmplitude),
        tilt: ptz.tilt + this.gaussian(0, this.noiseAmplitude * 0.5),
        zoom: ptz.zoom + this.gaussian(0, this.noiseAmplitude * 2)
      };

      const telemetryData: CameraTelemetry = {
        id: cameraId,
        timestamp,
        ...noisyPTZ,
        focus: this.calculateFocus(noisyPTZ.zoom),
        iris: this.calculateIris(preset.position[1]), // Based on height/lighting
        position: preset.position,
        target
      };

      telemetry.push(telemetryData);
      this.previousState.set(cameraId, telemetryData);
    }

    return telemetry;
  }

  /**
   * Calculate PTZ angles to point at target
   */
  private calculatePTZ(
    cameraPos: [number, number, number],
    target: [number, number, number]
  ): { pan: number; tilt: number; zoom: number } {
    const [cx, cy, cz] = cameraPos;
    const [tx, ty, tz] = target;

    // Calculate direction vector
    const dx = tx - cx;
    const dy = ty - cy;
    const dz = tz - cz;

    // Calculate pan (horizontal angle)
    let pan = Math.atan2(dx, dz) * (180 / Math.PI);

    // Calculate tilt (vertical angle)
    const horizontalDist = Math.sqrt(dx * dx + dz * dz);
    let tilt = Math.atan2(dy, horizontalDist) * (180 / Math.PI);

    // Calculate zoom based on distance
    const distance = Math.sqrt(dx * dx + dy * dy + dz * dz);
    let zoom = Math.max(10, Math.min(100, 1000 / distance));

    return { pan, tilt, zoom };
  }

  /**
   * Apply operator response characteristics
   */
  private applyOperatorDynamics(
    previous: CameraTelemetry,
    ideal: { pan: number; tilt: number; zoom: number },
    event: GameEvent | null
  ): { pan: number; tilt: number; zoom: number } {
    // Operator response time and smoothing
    const responseSpeed = event?.type === 'touchdown' ? 0.3 : 0.15; // Faster on exciting plays
    const smoothing = 0.7; // Exponential smoothing factor

    // Interpolate toward ideal with lag
    const pan = previous.pan + (ideal.pan - previous.pan) * responseSpeed;
    const tilt = previous.tilt + (ideal.tilt - previous.tilt) * responseSpeed;
    const zoom = previous.zoom + (ideal.zoom - previous.zoom) * responseSpeed * 0.8; // Slower zoom

    // Apply smoothing
    return {
      pan: previous.pan * smoothing + pan * (1 - smoothing),
      tilt: previous.tilt * smoothing + tilt * (1 - smoothing),
      zoom: previous.zoom * smoothing + zoom * (1 - smoothing)
    };
  }

  /**
   * Determine camera target based on game event
   */
  private getTargetForEvent(
    event: GameEvent | null
  ): [number, number, number] {
    if (!event) {
      // Default: center field
      return [0, 2, 50];
    }

    const [x, z] = event.position;
    let y = 2; // Player height

    // Adjust target based on event type
    switch (event.type) {
      case 'pass':
        y = 5; // Track ball in air
        break;
      case 'celebration':
      case 'touchdown':
        y = 3; // Players jumping
        break;
      case 'huddle':
        // Multiple players, wider target
        return [x + this.gaussian(0, 3), 2, z + this.gaussian(0, 2)] as [number, number, number];
    }

    // Add slight randomness for realistic tracking
    return [
      x + this.gaussian(0, 0.5),
      y,
      z + this.gaussian(0, 0.5)
    ] as [number, number, number];
  }

  /**
   * Find active game event at timestamp
   */
  private getCurrentEvent(events: GameEvent[], timestamp: number): GameEvent | null {
    // Find most recent event
    for (let i = events.length - 1; i >= 0; i--) {
      if (events[i].timestamp <= timestamp) {
        // Event active for 2 seconds
        if (timestamp - events[i].timestamp < 2000) {
          return events[i];
        }
        break;
      }
    }
    return null;
  }

  /**
   * Calculate focus distance based on zoom
   */
  private calculateFocus(zoom: number): number {
    // Higher zoom = closer focus distance
    return 100 - zoom * 0.8 + this.gaussian(0, 2);
  }

  /**
   * Calculate iris (f-stop) based on lighting conditions
   */
  private calculateIris(height: number): number {
    // Higher cameras need smaller aperture (higher f-stop)
    const baseIris = 2.8;
    const heightFactor = height / 20;
    return baseIris + heightFactor * 3;
  }

  /**
   * Gaussian random number generator (Box-Muller transform)
   */
  private gaussian(mean: number, stdDev: number): number {
    const u1 = Math.random();
    const u2 = Math.random();
    const z0 = Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
    return z0 * stdDev + mean;
  }

  /**
   * Generate realistic game event sequence
   */
  static generateGameEvents(duration: number = 60000): GameEvent[] {
    const events: GameEvent[] = [];
    let time = 0;

    while (time < duration) {
      // Snap every 20-40 seconds
      const snapInterval = 20000 + Math.random() * 20000;
      time += snapInterval;

      if (time >= duration) break;

      // Snap
      const lineOfScrimmage = Math.random() * 80 + 10;
      events.push({
        type: 'snap',
        timestamp: time,
        position: [0, lineOfScrimmage],
        players: 22
      });

      // Play develops
      time += 1000 + Math.random() * 500;
      const playType = Math.random();

      if (playType < 0.6) {
        // Run play
        events.push({
          type: 'run',
          timestamp: time,
          position: [Math.random() * 20 - 10, lineOfScrimmage + Math.random() * 10],
          players: 8
        });
        time += 2000 + Math.random() * 2000;
      } else if (playType < 0.9) {
        // Pass play
        events.push({
          type: 'pass',
          timestamp: time,
          position: [Math.random() * 30 - 15, lineOfScrimmage + Math.random() * 20],
          players: 3
        });
        time += 3000 + Math.random() * 2000;
      } else {
        // Touchdown!
        events.push({
          type: 'touchdown',
          timestamp: time,
          position: [Math.random() * 10 - 5, 5],
          players: 4
        });
        time += 1000;

        // Celebration
        events.push({
          type: 'celebration',
          timestamp: time,
          position: [Math.random() * 15 - 7.5, 8],
          players: 11
        });
        time += 5000;
      }

      // Tackle/whistle
      if (events[events.length - 1].type !== 'touchdown') {
        events.push({
          type: 'tackle',
          timestamp: time,
          position: events[events.length - 1].position,
          players: 4
        });
        time += 2000;
      }

      // Huddle
      events.push({
        type: 'huddle',
        timestamp: time,
        position: [0, lineOfScrimmage],
        players: 11
      });
    }

    return events;
  }
}
