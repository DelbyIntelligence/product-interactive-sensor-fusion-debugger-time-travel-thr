/**
 * Global state management with Zustand
 */

import { create } from 'zustand';
import { generateBezierCurve, createGripperMesh, createFabricMesh } from '../algorithms/geometryUtils.js';
import { durometerToNeoHookean, FABRIC_MATERIALS } from '../algorithms/materialModels.js';
import { FEMSolver, simulateGrasp } from '../algorithms/femSolver.js';
import { evaluateGraspQuality } from '../algorithms/graspMetrics.js';
import { GraspPredictor } from '../algorithms/neuralPredictor.js';

const useStore = create((set, get) => ({
  // UI State
  mode: 'design', // 'design' | 'simulate' | 'tournament'
  isSimulating: false,
  simulationProgress: 0,

  // Gripper Design Parameters
  gripperParams: {
    fingerLength: 5,
    fingerWidth: 1.5,
    durometer: 30,
    curvature: 0.5,
    fingerSpacing: 2,
    controlPoints: [
      [0, 0],
      [1, 2],
      [3, 4],
      [5, 5]
    ]
  },

  // Pneumatic Parameters
  pneumaticPressure: 50, // kPa
  pneumaticChambers: [
    { x: 2, y: 2, radius: 1, pressure: 50 }
  ],

  // Fabric Parameters
  fabricType: 'cotton',
  fabricParams: FABRIC_MATERIALS.cotton,

  // Simulation State
  femSolver: null,
  simulationState: null,
  graspQuality: null,

  // Neural Predictor
  graspPredictor: new GraspPredictor(),
  prediction: null,

  // Tournament State
  tournamentResults: [],

  // Actions
  setMode: (mode) => set({ mode }),

  updateGripperParam: (param, value) => set((state) => ({
    gripperParams: { ...state.gripperParams, [param]: value }
  })),

  updateControlPoint: (index, x, y) => set((state) => {
    const controlPoints = [...state.gripperParams.controlPoints];
    controlPoints[index] = [x, y];
    return {
      gripperParams: { ...state.gripperParams, controlPoints }
    };
  }),

  setPneumaticPressure: (pressure) => set({ pneumaticPressure: pressure }),

  setFabricType: (fabricType) => set({
    fabricType,
    fabricParams: FABRIC_MATERIALS[fabricType]
  }),

  // Initialize simulation
  initializeSimulation: () => {
    const state = get();
    const { gripperParams, fabricParams, pneumaticPressure } = state;

    // Generate gripper geometry from Bézier curves
    const curvePoints = generateBezierCurve(gripperParams.controlPoints, 30);

    // Create gripper mesh
    const gripperMesh = createGripperMesh(curvePoints, 5);

    // Create fabric mesh
    const fabricMesh = createFabricMesh(4, 6, [0, 3], 8);

    // Get gripper material from durometer
    const gripperMaterial = {
      ...durometerToNeoHookean(gripperParams.durometer),
      density: 1.0
    };

    // Create FEM solver
    const femSolver = new FEMSolver({
      dt: 0.005,
      contactStiffness: 1500,
      contactDamping: 50,
      iterations: 3
    });

    femSolver.initialize(gripperMesh, fabricMesh, gripperMaterial, fabricParams);

    set({ femSolver, simulationState: null });
  },

  // Run simulation step
  stepSimulation: () => {
    const state = get();
    if (!state.femSolver) return;

    state.femSolver.step(state.pneumaticPressure);
    const newState = state.femSolver.getState();

    set({ simulationState: newState });
  },

  // Run full simulation
  runFullSimulation: async () => {
    set({ isSimulating: true, simulationProgress: 0 });

    const state = get();
    const { gripperParams, fabricParams, pneumaticPressure } = state;

    // Generate gripper geometry
    const curvePoints = generateBezierCurve(gripperParams.controlPoints, 30);
    const gripperMesh = createGripperMesh(curvePoints, 5);
    const fabricMesh = createFabricMesh(4, 6, [0, 3], 8);

    const gripperMaterial = {
      ...durometerToNeoHookean(gripperParams.durometer),
      density: 1.0
    };

    const gripperGeometry = {
      mesh: gripperMesh,
      material: gripperMaterial
    };

    const fabricObject = {
      mesh: fabricMesh,
      material: fabricParams
    };

    // Simulate in chunks to allow UI updates
    return new Promise((resolve) => {
      const solver = new FEMSolver({
        dt: 0.005,
        contactStiffness: 1500,
        iterations: 3
      });

      solver.initialize(gripperMesh, fabricMesh, gripperMaterial, fabricParams);

      const totalSteps = 400; // 2 seconds
      const chunkSize = 20;
      let currentStep = 0;
      const contactHistory = [];

      const runChunk = () => {
        for (let i = 0; i < chunkSize && currentStep < totalSteps; i++, currentStep++) {
          const t = solver.time;
          const pressure = t < 0.5 ? (t / 0.5) * pneumaticPressure : pneumaticPressure;
          solver.step(pressure);

          if (currentStep % 10 === 0) {
            contactHistory.push({
              time: solver.time,
              numContacts: solver.contacts.length,
              totalForce: solver.contacts.reduce((sum, c) => sum + c.force, 0)
            });
          }
        }

        set({ simulationProgress: currentStep / totalSteps });

        if (currentStep < totalSteps) {
          setTimeout(runChunk, 0);
        } else {
          const finalState = solver.getState();
          const result = { finalState, contactHistory };
          const quality = evaluateGraspQuality(result);

          set({
            simulationState: finalState,
            graspQuality: quality,
            isSimulating: false,
            simulationProgress: 1
          });

          resolve(quality);
        }
      };

      runChunk();
    });
  },

  // Reset simulation
  resetSimulation: () => {
    const state = get();
    if (state.femSolver) {
      state.femSolver.reset();
      set({ simulationState: null, graspQuality: null });
    }
  },

  // Neural network prediction
  predictGraspSuccess: () => {
    const state = get();
    const { gripperParams, fabricParams, pneumaticPressure } = state;

    const prediction = state.graspPredictor.predict(
      gripperParams,
      fabricParams,
      { pneumaticPressure, closureTime: 1.0 }
    );

    set({ prediction });
    return prediction;
  },

  // Run tournament
  runTournament: async () => {
    set({ isSimulating: true, mode: 'tournament', tournamentResults: [] });

    const state = get();
    const { gripperParams, fabricParams, pneumaticPressure } = state;

    // Generate custom gripper
    const customGripper = {
      name: 'Custom Design',
      params: { ...gripperParams },
      type: 'custom'
    };

    // Baseline grippers
    const grippers = [
      customGripper,
      {
        name: 'Parallel Jaw',
        params: {
          fingerLength: 6,
          fingerWidth: 1,
          durometer: 60,
          curvature: 0,
          fingerSpacing: 2,
          controlPoints: [
            [0, 0],
            [0, 2],
            [0, 4],
            [0, 6]
          ]
        },
        type: 'baseline'
      },
      {
        name: 'Curved Soft Finger',
        params: {
          fingerLength: 5,
          fingerWidth: 2,
          durometer: 20,
          curvature: 0.8,
          fingerSpacing: 1.5,
          controlPoints: [
            [0, 0],
            [1.5, 1.5],
            [3, 3.5],
            [4, 5]
          ]
        },
        type: 'baseline'
      },
      {
        name: 'Wide Grip',
        params: {
          fingerLength: 4,
          fingerWidth: 3,
          durometer: 40,
          curvature: 0.3,
          fingerSpacing: 3,
          controlPoints: [
            [0, 0],
            [1, 1],
            [2, 3],
            [3, 4]
          ]
        },
        type: 'baseline'
      }
    ];

    const results = [];

    for (let i = 0; i < grippers.length; i++) {
      const gripper = grippers[i];

      // Generate geometry
      const curvePoints = generateBezierCurve(gripper.params.controlPoints, 30);
      const gripperMesh = createGripperMesh(curvePoints, 5);
      const fabricMesh = createFabricMesh(4, 6, [0, 3], 8);

      const gripperMaterial = {
        ...durometerToNeoHookean(gripper.params.durometer),
        density: 1.0
      };

      const gripperGeometry = { mesh: gripperMesh, material: gripperMaterial };
      const fabricObject = { mesh: fabricMesh, material: fabricParams };

      // Run simulation
      const simResult = await new Promise((resolve) => {
        const solver = new FEMSolver({ dt: 0.005, iterations: 3 });
        solver.initialize(gripperMesh, fabricMesh, gripperMaterial, fabricParams);

        const steps = 300;
        const contactHistory = [];

        for (let step = 0; step < steps; step++) {
          const t = solver.time;
          const pressure = t < 0.5 ? (t / 0.5) * pneumaticPressure : pneumaticPressure;
          solver.step(pressure);

          if (step % 10 === 0) {
            contactHistory.push({
              time: solver.time,
              numContacts: solver.contacts.length,
              totalForce: solver.contacts.reduce((sum, c) => sum + c.force, 0)
            });
          }
        }

        resolve({ finalState: solver.getState(), contactHistory });
      });

      const quality = evaluateGraspQuality(simResult);

      results.push({
        ...gripper,
        quality
      });

      set({ tournamentResults: [...results] });
    }

    // Sort by quality
    results.sort((a, b) => b.quality.overallScore - a.quality.overallScore);

    set({ isSimulating: false, tournamentResults: results });
    return results;
  },

  // Export gripper design
  exportDesign: () => {
    const state = get();
    return {
      gripper: state.gripperParams,
      fabric: state.fabricType,
      pneumatic: state.pneumaticPressure,
      quality: state.graspQuality
    };
  }
}));

export default useStore;
