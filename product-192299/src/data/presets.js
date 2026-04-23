// Preset stiffness patterns for gripper design

export const STIFFNESS_PRESETS = {
  uniform: {
    name: 'Uniform Stiffness',
    description: 'Same stiffness throughout',
    generate: (width, height) => {
      const map = [];
      for (let i = 0; i < height; i++) {
        const row = [];
        for (let j = 0; j < width; j++) {
          row.push(0.5);
        }
        map.push(row);
      }
      return map;
    }
  },

  gradient: {
    name: 'Stiffness Gradient',
    description: 'Soft at tips, stiff at base',
    generate: (width, height) => {
      const map = [];
      for (let i = 0; i < height; i++) {
        const row = [];
        const stiffness = i / (height - 1);
        for (let j = 0; j < width; j++) {
          row.push(stiffness);
        }
        map.push(row);
      }
      return map;
    }
  },

  fingertips: {
    name: 'Soft Fingertips',
    description: 'Soft contact regions, stiff structure',
    generate: (width, height) => {
      const map = [];
      for (let i = 0; i < height; i++) {
        const row = [];
        for (let j = 0; j < width; j++) {
          const x = j / (width - 1);
          const y = i / (height - 1);

          // Soft at top edges (fingertips)
          const distToTip = Math.min(x, 1 - x);
          const tipFactor = y > 0.7 ? Math.exp(-distToTip * 5) : 0;

          const stiffness = 0.7 - tipFactor * 0.6;
          row.push(Math.max(0.1, Math.min(0.9, stiffness)));
        }
        map.push(row);
      }
      return map;
    }
  },

  striped: {
    name: 'Striped Pattern',
    description: 'Alternating stiff and soft stripes',
    generate: (width, height) => {
      const map = [];
      for (let i = 0; i < height; i++) {
        const row = [];
        for (let j = 0; j < width; j++) {
          const stripe = Math.floor(j / (width / 5)) % 2;
          row.push(stripe === 0 ? 0.3 : 0.7);
        }
        map.push(row);
      }
      return map;
    }
  },

  radial: {
    name: 'Radial Pattern',
    description: 'Stiff core, soft outer',
    generate: (width, height) => {
      const map = [];
      const cx = width / 2;
      const cy = height / 2;
      const maxDist = Math.sqrt(cx * cx + cy * cy);

      for (let i = 0; i < height; i++) {
        const row = [];
        for (let j = 0; j < width; j++) {
          const dist = Math.sqrt((j - cx) ** 2 + (i - cy) ** 2);
          const stiffness = 0.8 - (dist / maxDist) * 0.6;
          row.push(Math.max(0.2, Math.min(0.8, stiffness)));
        }
        map.push(row);
      }
      return map;
    }
  },

  chambers: {
    name: 'Pneumatic Chambers',
    description: 'Separate chambers for control',
    generate: (width, height) => {
      const map = [];
      const chamberWidth = width / 3;

      for (let i = 0; i < height; i++) {
        const row = [];
        for (let j = 0; j < width; j++) {
          const chamber = Math.floor(j / chamberWidth);
          const isWall = (j % chamberWidth < 2) || (j % chamberWidth > chamberWidth - 3);

          const stiffness = isWall ? 0.8 : 0.3;
          row.push(stiffness);
        }
        map.push(row);
      }
      return map;
    }
  }
};

export const RL_TRAINING_CONFIGS = {
  quick: {
    name: 'Quick Test',
    episodes: 50,
    stepsPerEpisode: 100,
    updateFrequency: 10
  },
  standard: {
    name: 'Standard Training',
    episodes: 200,
    stepsPerEpisode: 150,
    updateFrequency: 20
  },
  thorough: {
    name: 'Thorough Training',
    episodes: 500,
    stepsPerEpisode: 200,
    updateFrequency: 25
  }
};

export const TASK_SCENARIOS = [
  {
    id: 'cable_straight',
    name: 'Cable - Straight Pick',
    objectType: 'cable',
    initialPosition: [0, 0.2, 0],
    targetPosition: [0, 0.5, 0],
    difficulty: 'medium'
  },
  {
    id: 'cable_coiled',
    name: 'Cable - Coiled',
    objectType: 'cable',
    initialPosition: [0, 0.2, 0],
    targetPosition: [0, 0.5, 0],
    difficulty: 'hard',
    initialDeformation: 'coiled'
  },
  {
    id: 'gasket_flat',
    name: 'Gasket - Flat Pickup',
    objectType: 'gasket',
    initialPosition: [0, 0.1, 0],
    targetPosition: [0, 0.4, 0],
    difficulty: 'easy'
  },
  {
    id: 'gasket_tilted',
    name: 'Gasket - Tilted',
    objectType: 'gasket',
    initialPosition: [0, 0.1, 0],
    targetPosition: [0, 0.4, 0],
    difficulty: 'medium',
    initialRotation: [45, 0, 0]
  },
  {
    id: 'fabric_folded',
    name: 'Fabric - Folded Sheet',
    objectType: 'fabric',
    initialPosition: [0, 0.15, 0],
    targetPosition: [0, 0.45, 0],
    difficulty: 'hard',
    initialDeformation: 'folded'
  },
  {
    id: 'fabric_crumpled',
    name: 'Fabric - Crumpled',
    objectType: 'fabric',
    initialPosition: [0, 0.15, 0],
    targetPosition: [0, 0.45, 0],
    difficulty: 'very_hard',
    initialDeformation: 'crumpled'
  }
];
