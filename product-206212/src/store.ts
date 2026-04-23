import { create } from 'zustand';
import { PredictionResult, PoseData, SystemState } from './types';

interface AppState extends SystemState {
  currentPrediction: PredictionResult | null;
  currentPose: PoseData | null;
  latencyHistory: number[];

  // Actions
  setWebcamActive: (active: boolean) => void;
  setPredicting: (predicting: boolean) => void;
  setShowComparison: (show: boolean) => void;
  setShowTechnicalPanel: (show: boolean) => void;
  updatePrediction: (prediction: PredictionResult) => void;
  updatePose: (pose: PoseData) => void;
  updateLatency: (latency: number) => void;
  reset: () => void;
}

const initialState: SystemState & {
  currentPrediction: PredictionResult | null;
  currentPose: PoseData | null;
  latencyHistory: number[];
} = {
  isWebcamActive: false,
  isPredicting: false,
  showComparison: false,
  showTechnicalPanel: true,
  currentLatency: 0,
  avgLatency: 0,
  predictionCount: 0,
  currentPrediction: null,
  currentPose: null,
  latencyHistory: []
};

export const useStore = create<AppState>((set) => ({
  ...initialState,

  setWebcamActive: (active) => set({ isWebcamActive: active }),

  setPredicting: (predicting) => set({ isPredicting: predicting }),

  setShowComparison: (show) => set({ showComparison: show }),

  setShowTechnicalPanel: (show) => set({ showTechnicalPanel: show }),

  updatePrediction: (prediction) =>
    set((state) => ({
      currentPrediction: prediction,
      predictionCount: state.predictionCount + 1
    })),

  updatePose: (pose) => set({ currentPose: pose }),

  updateLatency: (latency) =>
    set((state) => {
      const newHistory = [...state.latencyHistory, latency].slice(-100); // Keep last 100
      const avgLatency = newHistory.reduce((sum, l) => sum + l, 0) / newHistory.length;

      return {
        currentLatency: latency,
        avgLatency,
        latencyHistory: newHistory
      };
    }),

  reset: () => set(initialState)
}));
