/**
 * Dataset Generator for Physical AI Training
 * Exports synchronized (glove_pressure, glove_imu, object_mesh, gripper_design, success_label) tuples
 */

/**
 * Dataset entry structure
 */
class DatasetEntry {
  constructor(timestamp, gloveData, gripperMesh, objectInfo, successLabel) {
    this.timestamp = timestamp;
    this.glovePressure = gloveData.pressure.map(z => ({
      finger: z.finger,
      segment: z.segment,
      pressure: z.pressure,
      location: { ...z.location }
    }));
    this.gloveIMU = gloveData.imu.map(imu => ({
      finger: imu.finger,
      orientation: { ...imu.orientation },
      acceleration: { ...imu.acceleration },
      angularVelocity: { ...imu.angularVelocity }
    }));
    this.energy = { ...gloveData.energy };
    this.gripperDesign = {
      elementDensities: gripperMesh.elements.map(e => e.density),
      chamberPressures: objectInfo.chamberPressures,
      nodePositions: gripperMesh.nodes.map(n => ({
        x: n.position.x,
        y: n.position.y,
        z: n.position.z
      }))
    };
    this.objectInfo = {
      task: objectInfo.task,
      contactForces: objectInfo.contactForces
    };
    this.successLabel = successLabel;
  }

  toJSON() {
    return {
      timestamp: this.timestamp,
      glove_pressure: this.glovePressure,
      glove_imu: this.gloveIMU,
      energy_harvesting: this.energy,
      gripper_design: this.gripperDesign,
      object_info: this.objectInfo,
      success_label: this.successLabel
    };
  }
}

/**
 * Dataset Generator
 */
export class DatasetGenerator {
  constructor() {
    this.entries = [];
    this.metadata = {
      version: '1.0',
      description: 'Delby Tactile Cortex: Dexterous Manipulation Dataset',
      sensorPlatform: 'Delby Energy-Harvesting Smart Glove',
      features: [
        '16-zone pressure sensors (kPa)',
        '9-axis IMU per finger segment',
        'Energy harvesting telemetry',
        'Soft gripper topology (SIMP optimization)',
        'Contact force predictions (U-Net Transformer)'
      ],
      tasks: [],
      totalSamples: 0,
      samplingRate: 100, // Hz
      created: new Date().toISOString()
    };
  }

  /**
   * Add a single timestep
   */
  addSample(gloveData, gripperMesh, objectInfo, successLabel) {
    const entry = new DatasetEntry(
      this.entries.length / this.metadata.samplingRate,
      gloveData,
      gripperMesh,
      objectInfo,
      successLabel
    );

    this.entries.push(entry);
    this.metadata.totalSamples = this.entries.length;

    // Track tasks
    if (!this.metadata.tasks.includes(objectInfo.task)) {
      this.metadata.tasks.push(objectInfo.task);
    }
  }

  /**
   * Compute dataset statistics
   */
  computeStatistics() {
    if (this.entries.length === 0) return null;

    const stats = {
      duration: this.entries.length / this.metadata.samplingRate,
      averagePressure: 0,
      maxPressure: 0,
      averageIMUAcceleration: 0,
      totalEnergyHarvested: 0,
      successRate: 0,
      gripperComplexity: 0
    };

    let totalPressure = 0;
    let maxPressure = 0;
    let totalAccel = 0;
    let successCount = 0;
    let totalDensity = 0;

    for (const entry of this.entries) {
      // Pressure stats
      for (const zone of entry.glovePressure) {
        totalPressure += zone.pressure;
        maxPressure = Math.max(maxPressure, zone.pressure);
      }

      // IMU stats
      for (const imu of entry.gloveIMU) {
        const accMag = Math.sqrt(
          imu.acceleration.x ** 2 +
          imu.acceleration.y ** 2 +
          imu.acceleration.z ** 2
        );
        totalAccel += accMag;
      }

      // Energy
      stats.totalEnergyHarvested += entry.energy.cumulativeEnergy;

      // Success rate
      if (entry.successLabel) successCount++;

      // Gripper complexity (average density)
      const avgDensity = entry.gripperDesign.elementDensities.reduce((a, b) => a + b, 0) /
                        entry.gripperDesign.elementDensities.length;
      totalDensity += avgDensity;
    }

    const n = this.entries.length;
    stats.averagePressure = totalPressure / (n * 16);
    stats.maxPressure = maxPressure;
    stats.averageIMUAcceleration = totalAccel / (n * 5);
    stats.successRate = successCount / n;
    stats.gripperComplexity = totalDensity / n;

    return stats;
  }

  /**
   * Export to JSON format
   */
  exportJSON() {
    const dataset = {
      metadata: this.metadata,
      statistics: this.computeStatistics(),
      data: this.entries.map(e => e.toJSON())
    };

    return JSON.stringify(dataset, null, 2);
  }

  /**
   * Export to CSV format (flattened)
   */
  exportCSV() {
    if (this.entries.length === 0) return '';

    // Header
    const header = [
      'timestamp',
      'task',
      'success',
      ...Array(16).fill(0).map((_, i) => `pressure_zone_${i}`),
      ...Array(5).fill(0).map((_, i) => `imu_${i}_qw`),
      ...Array(5).fill(0).map((_, i) => `imu_${i}_qx`),
      ...Array(5).fill(0).map((_, i) => `imu_${i}_qy`),
      ...Array(5).fill(0).map((_, i) => `imu_${i}_qz`),
      ...Array(5).fill(0).map((_, i) => `imu_${i}_acc_x`),
      ...Array(5).fill(0).map((_, i) => `imu_${i}_acc_y`),
      ...Array(5).fill(0).map((_, i) => `imu_${i}_acc_z`),
      'energy_power',
      'energy_cumulative',
      'gripper_complexity'
    ].join(',');

    // Rows
    const rows = this.entries.map(entry => {
      const row = [
        entry.timestamp.toFixed(3),
        entry.objectInfo.task,
        entry.successLabel ? 1 : 0,
        ...entry.glovePressure.map(z => z.pressure.toFixed(2)),
        ...entry.gloveIMU.map(imu => imu.orientation.w.toFixed(4)),
        ...entry.gloveIMU.map(imu => imu.orientation.x.toFixed(4)),
        ...entry.gloveIMU.map(imu => imu.orientation.y.toFixed(4)),
        ...entry.gloveIMU.map(imu => imu.orientation.z.toFixed(4)),
        ...entry.gloveIMU.map(imu => imu.acceleration.x.toFixed(3)),
        ...entry.gloveIMU.map(imu => imu.acceleration.y.toFixed(3)),
        ...entry.gloveIMU.map(imu => imu.acceleration.z.toFixed(3)),
        entry.energy.instantaneousPower.toFixed(6),
        entry.energy.cumulativeEnergy.toFixed(6),
        (entry.gripperDesign.elementDensities.reduce((a, b) => a + b, 0) /
         entry.gripperDesign.elementDensities.length).toFixed(4)
      ];

      return row.join(',');
    });

    return [header, ...rows].join('\n');
  }

  /**
   * Export to HDF5-like structure (JSON representation)
   */
  exportHDF5Structure() {
    const structure = {
      '/metadata': this.metadata,
      '/statistics': this.computeStatistics(),
      '/glove/pressure': this.entries.map(e => e.glovePressure.map(z => z.pressure)),
      '/glove/imu/orientation': this.entries.map(e =>
        e.gloveIMU.map(imu => [imu.orientation.w, imu.orientation.x, imu.orientation.y, imu.orientation.z])
      ),
      '/glove/imu/acceleration': this.entries.map(e =>
        e.gloveIMU.map(imu => [imu.acceleration.x, imu.acceleration.y, imu.acceleration.z])
      ),
      '/glove/imu/angular_velocity': this.entries.map(e =>
        e.gloveIMU.map(imu => [imu.angularVelocity.x, imu.angularVelocity.y, imu.angularVelocity.z])
      ),
      '/gripper/topology': this.entries.map(e => e.gripperDesign.elementDensities),
      '/gripper/chamber_pressures': this.entries.map(e => e.gripperDesign.chamberPressures),
      '/labels/success': this.entries.map(e => e.successLabel ? 1 : 0),
      '/labels/task': this.entries.map(e => e.objectInfo.task)
    };

    return structure;
  }

  /**
   * Download dataset file
   */
  download(format = 'json') {
    let content, filename, mimeType;

    switch (format) {
      case 'json':
        content = this.exportJSON();
        filename = 'delby_tactile_dataset.json';
        mimeType = 'application/json';
        break;
      case 'csv':
        content = this.exportCSV();
        filename = 'delby_tactile_dataset.csv';
        mimeType = 'text/csv';
        break;
      case 'hdf5':
        content = JSON.stringify(this.exportHDF5Structure(), null, 2);
        filename = 'delby_tactile_dataset_hdf5.json';
        mimeType = 'application/json';
        break;
      default:
        console.error('Unknown format:', format);
        return;
    }

    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  }

  /**
   * Clear dataset
   */
  clear() {
    this.entries = [];
    this.metadata.totalSamples = 0;
    this.metadata.tasks = [];
  }

  /**
   * Get current size
   */
  getSize() {
    return {
      samples: this.entries.length,
      duration: this.entries.length / this.metadata.samplingRate,
      tasks: this.metadata.tasks.length,
      estimatedSizeKB: JSON.stringify(this.entries).length / 1024
    };
  }
}
