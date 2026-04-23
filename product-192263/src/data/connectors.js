/**
 * Industrial connector library for grasp testing
 * Based on common automotive and aerospace connectors
 */

export const CONNECTOR_LIBRARY = [
  {
    id: 'molex-microfit-30',
    name: 'Molex Micro-Fit 3.0',
    category: 'Wire-to-Board',
    geometry: {
      type: 'connector',
      bodyRadius: 0.015,
      bodyHeight: 0.025,
      flangeRadius: 0.020,
      position: { x: 0, y: 0.05, z: 0 }
    },
    properties: {
      pinCount: 12,
      currentRating: '5A',
      voltage: '600V',
      mass: 0.008 // kg
    },
    graspDifficulty: 'medium',
    optimalGraspType: 'precision'
  },
  {
    id: 'te-ampseal-16',
    name: 'TE Connectivity AMPSEAL 16',
    category: 'Automotive',
    geometry: {
      type: 'connector',
      bodyRadius: 0.020,
      bodyHeight: 0.035,
      flangeRadius: 0.028,
      position: { x: 0, y: 0.05, z: 0 }
    },
    properties: {
      pinCount: 16,
      currentRating: '13A',
      voltage: '600V',
      mass: 0.015
    },
    graspDifficulty: 'easy',
    optimalGraspType: 'power'
  },
  {
    id: 'delphi-gt150',
    name: 'Delphi GT 150',
    category: 'Automotive',
    geometry: {
      type: 'connector',
      bodyRadius: 0.012,
      bodyHeight: 0.030,
      flangeRadius: 0.018,
      position: { x: 0, y: 0.05, z: 0 }
    },
    properties: {
      pinCount: 8,
      currentRating: '25A',
      voltage: '1000V',
      mass: 0.012
    },
    graspDifficulty: 'medium',
    optimalGraspType: 'precision'
  },
  {
    id: 'deutsch-dt-series',
    name: 'Deutsch DT Series',
    category: 'Aerospace',
    geometry: {
      type: 'connector',
      bodyRadius: 0.018,
      bodyHeight: 0.040,
      flangeRadius: 0.024,
      position: { x: 0, y: 0.05, z: 0 }
    },
    properties: {
      pinCount: 12,
      currentRating: '13A',
      voltage: '250V',
      mass: 0.018
    },
    graspDifficulty: 'easy',
    optimalGraspType: 'power'
  },
  {
    id: 'harwin-m80',
    name: 'Harwin M80 High-Density',
    category: 'High-Density',
    geometry: {
      type: 'connector',
      bodyRadius: 0.010,
      bodyHeight: 0.020,
      flangeRadius: 0.014,
      position: { x: 0, y: 0.05, z: 0 }
    },
    properties: {
      pinCount: 50,
      currentRating: '3A',
      voltage: '500V',
      mass: 0.006
    },
    graspDifficulty: 'hard',
    optimalGraspType: 'precision'
  },
  {
    id: 'samtec-qsh',
    name: 'Samtec QSH High-Speed',
    category: 'High-Speed',
    geometry: {
      type: 'connector',
      bodyRadius: 0.014,
      bodyHeight: 0.018,
      flangeRadius: 0.019,
      position: { x: 0, y: 0.05, z: 0 }
    },
    properties: {
      pinCount: 40,
      currentRating: '1.5A',
      voltage: '100V',
      mass: 0.005
    },
    graspDifficulty: 'hard',
    optimalGraspType: 'precision'
  },
  {
    id: 'phoenix-contact-combicon',
    name: 'Phoenix Contact COMBICON',
    category: 'Industrial',
    geometry: {
      type: 'connector',
      bodyRadius: 0.025,
      bodyHeight: 0.045,
      flangeRadius: 0.032,
      position: { x: 0, y: 0.05, z: 0 }
    },
    properties: {
      pinCount: 8,
      currentRating: '17.5A',
      voltage: '630V',
      mass: 0.025
    },
    graspDifficulty: 'easy',
    optimalGraspType: 'power'
  },
  {
    id: 'hirose-df13',
    name: 'Hirose DF13 Micro-Coaxial',
    category: 'Micro-Coaxial',
    geometry: {
      type: 'connector',
      bodyRadius: 0.008,
      bodyHeight: 0.015,
      flangeRadius: 0.011,
      position: { x: 0, y: 0.05, z: 0 }
    },
    properties: {
      pinCount: 20,
      currentRating: '1A',
      voltage: '50V',
      mass: 0.003
    },
    graspDifficulty: 'very-hard',
    optimalGraspType: 'precision'
  }
];

export const CONNECTOR_CATEGORIES = [
  'All',
  'Wire-to-Board',
  'Automotive',
  'Aerospace',
  'High-Density',
  'High-Speed',
  'Industrial',
  'Micro-Coaxial'
];

export const GRASP_DIFFICULTY_COLORS = {
  'easy': '#4ade80',
  'medium': '#fbbf24',
  'hard': '#fb923c',
  'very-hard': '#ef4444'
};

/**
 * Get optimal coupling architecture for connector
 */
export function getOptimalCouplingForConnector(connector) {
  const { graspDifficulty, optimalGraspType } = connector;

  if (optimalGraspType === 'precision') {
    if (graspDifficulty === 'very-hard' || graspDifficulty === 'hard') {
      return 'independent'; // Need full dexterity
    } else {
      return 'hybrid'; // Thumb independent + synergies
    }
  } else {
    // Power grasp
    return 'synergy'; // Postural synergies work well
  }
}

/**
 * Predict grasp success rate for connector with given coupling
 */
export function predictConnectorGraspSuccess(connector, couplingArchitecture) {
  const optimal = getOptimalCouplingForConnector(connector);

  // Base success rate by difficulty
  const baseRates = {
    'easy': 0.95,
    'medium': 0.85,
    'hard': 0.70,
    'very-hard': 0.50
  };

  let successRate = baseRates[connector.graspDifficulty] || 0.75;

  // Adjust for coupling match
  if (couplingArchitecture === optimal) {
    successRate *= 1.0; // Optimal
  } else if (
    (couplingArchitecture === 'hybrid' && optimal === 'independent') ||
    (couplingArchitecture === 'hybrid' && optimal === 'synergy')
  ) {
    successRate *= 0.90; // Hybrid is versatile
  } else if (couplingArchitecture === 'independent') {
    successRate *= 0.85; // Independent works but may be overkill
  } else {
    successRate *= 0.70; // Suboptimal match
  }

  // Add realistic variation
  const variation = (Math.random() - 0.5) * 0.1;
  return Math.max(0.1, Math.min(1.0, successRate + variation));
}
