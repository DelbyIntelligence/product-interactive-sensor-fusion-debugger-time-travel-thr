/**
 * Global State Management with Zustand
 */

import { create } from 'zustand';
import { CameraTelemetry, GameEvent } from '../utils/cameraSimulator';
import { ProcessedTelemetry } from '../utils/telemetryProcessor';

interface AppState {
  // Simulation state
  isPlaying: boolean;
  currentTime: number;
  gameEvents: GameEvent[];

  // Telemetry data
  rawTelemetry: CameraTelemetry[];
  processedTelemetry: ProcessedTelemetry[];

  // UI state
  selectedCamera: string | null;
  viewMode: 'dashboard' | 'archive' | 'analytics';
  showFiltered: boolean;
  showPredictions: boolean;

  // Search
  searchQuery: string;
  searchResults: any[];

  // Statistics
  statistics: {
    averageShotQuality: number;
    activeCameras: number;
    totalFramesProcessed: number;
    topPatterns: { pattern: string; count: number }[];
  };

  // Actions
  setPlaying: (playing: boolean) => void;
  setCurrentTime: (time: number) => void;
  setGameEvents: (events: GameEvent[]) => void;
  setRawTelemetry: (telemetry: CameraTelemetry[]) => void;
  setProcessedTelemetry: (telemetry: ProcessedTelemetry[]) => void;
  setSelectedCamera: (cameraId: string | null) => void;
  setViewMode: (mode: 'dashboard' | 'archive' | 'analytics') => void;
  setShowFiltered: (show: boolean) => void;
  setShowPredictions: (show: boolean) => void;
  setSearchQuery: (query: string) => void;
  setSearchResults: (results: any[]) => void;
  setStatistics: (stats: AppState['statistics']) => void;
}

export const useStore = create<AppState>((set) => ({
  // Initial state
  isPlaying: false,
  currentTime: 0,
  gameEvents: [],
  rawTelemetry: [],
  processedTelemetry: [],
  selectedCamera: null,
  viewMode: 'dashboard',
  showFiltered: true,
  showPredictions: false,
  searchQuery: '',
  searchResults: [],
  statistics: {
    averageShotQuality: 0,
    activeCameras: 0,
    totalFramesProcessed: 0,
    topPatterns: []
  },

  // Actions
  setPlaying: (playing) => set({ isPlaying: playing }),
  setCurrentTime: (time) => set({ currentTime: time }),
  setGameEvents: (events) => set({ gameEvents: events }),
  setRawTelemetry: (telemetry) => set({ rawTelemetry: telemetry }),
  setProcessedTelemetry: (telemetry) => set({ processedTelemetry: telemetry }),
  setSelectedCamera: (cameraId) => set({ selectedCamera: cameraId }),
  setViewMode: (mode) => set({ viewMode: mode }),
  setShowFiltered: (show) => set({ showFiltered: show }),
  setShowPredictions: (show) => set({ showPredictions: show }),
  setSearchQuery: (query) => set({ searchQuery: query }),
  setSearchResults: (results) => set({ searchResults: results }),
  setStatistics: (stats) => set({ statistics: stats }),
}));
