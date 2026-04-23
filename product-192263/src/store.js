import { create } from 'zustand';
import { generateCouplingMatrix, analyzeTendonRouting } from './utils/couplingMatrix';
import { CONNECTOR_LIBRARY } from './data/connectors';

const useStore = create((set, get) => ({
  // Coupling architecture
  couplingArchitecture: 'synergy',
  couplingMatrix: generateCouplingMatrix('synergy'),
  customCouplingMatrix: null,

  // Hand state
  jointAngles: Array(20).fill(0.3), // Initial semi-flexed pose
  actuatorInputs: Array(4).fill(0.5),

  // Selected connector
  selectedConnector: CONNECTOR_LIBRARY[0],
  selectedConnectorIndex: 0,

  // Grasp quality metrics
  graspQuality: 0,
  forceClosure: false,
  contactPoints: [],
  manipulabilityEllipsoid: null,

  // Sim2Real
  simSuccessProbability: 0,
  realSuccessProbability: 0,
  sim2realGap: 0,

  // UI state
  showManipulabilityEllipsoid: true,
  showTendonRouting: false,
  showForceVectors: true,
  activeTab: 'grasp', // 'grasp', 'coupling', 'sim2real', 'library'

  // Actions
  setCouplingArchitecture: (architecture) => {
    const matrix = generateCouplingMatrix(architecture);
    set({
      couplingArchitecture: architecture,
      couplingMatrix: matrix
    });
  },

  setCustomCouplingMatrix: (matrix) => {
    set({
      customCouplingMatrix: matrix,
      couplingMatrix: matrix,
      couplingArchitecture: 'custom'
    });
  },

  setJointAngles: (angles) => {
    set({ jointAngles: angles });
  },

  setActuatorInputs: (inputs) => {
    const { couplingMatrix } = get();

    // Apply coupling: θ_joint = C * u_actuator
    const jointAngles = [];
    for (let i = 0; i < couplingMatrix.length; i++) {
      let angle = 0;
      for (let j = 0; j < couplingMatrix[i].length; j++) {
        angle += couplingMatrix[i][j] * inputs[j];
      }
      // Enforce joint limits [0, π/2]
      jointAngles.push(Math.max(0, Math.min(Math.PI / 2, angle)));
    }

    set({ actuatorInputs: inputs, jointAngles });
  },

  setSelectedConnector: (index) => {
    set({
      selectedConnector: CONNECTOR_LIBRARY[index],
      selectedConnectorIndex: index
    });
  },

  updateGraspMetrics: (metrics) => {
    set({
      graspQuality: metrics.quality,
      forceClosure: metrics.forceClosure,
      contactPoints: metrics.contactPoints,
      manipulabilityEllipsoid: metrics.manipulability
    });
  },

  updateSim2RealMetrics: (metrics) => {
    set({
      simSuccessProbability: metrics.simProbability,
      realSuccessProbability: metrics.realProbability,
      sim2realGap: metrics.gap
    });
  },

  toggleManipulabilityEllipsoid: () => {
    set((state) => ({
      showManipulabilityEllipsoid: !state.showManipulabilityEllipsoid
    }));
  },

  toggleTendonRouting: () => {
    set((state) => ({
      showTendonRouting: !state.showTendonRouting
    }));
  },

  toggleForceVectors: () => {
    set((state) => ({
      showForceVectors: !state.showForceVectors
    }));
  },

  setActiveTab: (tab) => {
    set({ activeTab: tab });
  }
}));

export default useStore;
