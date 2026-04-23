// Material properties database for soft robotics

export const SOFT_MATERIALS = {
  silicone_soft: {
    name: 'Soft Silicone (Ecoflex 00-30)',
    youngsModulus: 68000, // Pa (68 kPa)
    poissonRatio: 0.49,
    density: 1070, // kg/m³
    color: '#ff6b9d'
  },
  silicone_medium: {
    name: 'Medium Silicone (Dragon Skin 10)',
    youngsModulus: 206000, // Pa (206 kPa)
    poissonRatio: 0.48,
    density: 1070,
    color: '#4ecdc4'
  },
  silicone_stiff: {
    name: 'Stiff Silicone (Dragon Skin 30)',
    youngsModulus: 476000, // Pa (476 kPa)
    poissonRatio: 0.47,
    density: 1070,
    color: '#95e1d3'
  },
  tpu_soft: {
    name: 'Soft TPU',
    youngsModulus: 10000, // Pa (10 kPa)
    poissonRatio: 0.45,
    density: 1200,
    color: '#f38181'
  },
  tpu_stiff: {
    name: 'Stiff TPU',
    youngsModulus: 1000000, // Pa (1 MPa)
    poissonRatio: 0.42,
    density: 1200,
    color: '#aa96da'
  }
};

export const OBJECT_MATERIALS = {
  cable: {
    name: 'Electrical Cable',
    youngsModulus: 5e6, // 5 MPa
    density: 950,
    damageThreshold: 0.15, // Max strain before damage
    color: '#2d3561'
  },
  gasket: {
    name: 'Rubber Gasket',
    youngsModulus: 2e6, // 2 MPa
    density: 1100,
    damageThreshold: 0.25,
    color: '#c44569'
  },
  fabric: {
    name: 'Woven Fabric Sheet',
    youngsModulus: 1e6, // 1 MPa
    density: 400,
    damageThreshold: 0.10,
    color: '#786fa6'
  }
};

export const PNEUMATIC_SPECS = {
  maxPressure: 50000, // 50 kPa
  minPressure: 0,
  responseTime: 0.1, // seconds
  volumeRange: [0.001, 0.005] // m³
};

export const GRIPPER_GEOMETRIES = {
  standard: {
    name: 'Standard Gripper',
    width: 1.0,
    height: 0.5,
    depth: 0.3,
    chambers: 2
  },
  wide: {
    name: 'Wide Gripper',
    width: 1.5,
    height: 0.5,
    depth: 0.3,
    chambers: 3
  },
  precision: {
    name: 'Precision Gripper',
    width: 0.6,
    height: 0.4,
    depth: 0.2,
    chambers: 2
  }
};
