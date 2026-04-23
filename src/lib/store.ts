import { create } from 'zustand'
import type { ModelInfo, InferenceResult, DebugFrame } from './api'

interface AppState {
  // Model state
  modelInfo: ModelInfo | null
  setModelInfo: (info: ModelInfo) => void

  // Inference state
  currentInference: InferenceResult | null
  setCurrentInference: (result: InferenceResult) => void

  // Debug session state
  debugSessionId: string | null
  setDebugSessionId: (id: string | null) => void

  debugFrames: DebugFrame[]
  addDebugFrame: (frame: DebugFrame) => void
  setDebugFrames: (frames: DebugFrame[]) => void

  currentFrameIndex: number
  setCurrentFrameIndex: (index: number) => void

  // Playback state
  isPlaying: boolean
  setIsPlaying: (playing: boolean) => void

  playbackSpeed: number
  setPlaybackSpeed: (speed: number) => void

  // Sensor Hz comparison
  sensorHzMode: 10 | 50
  setSensorHzMode: (hz: 10 | 50) => void

  // UI state
  darkMode: boolean
  toggleDarkMode: () => void

  sidebarOpen: boolean
  toggleSidebar: () => void
}

export const useStore = create<AppState>((set) => ({
  // Model state
  modelInfo: null,
  setModelInfo: (info) => set({ modelInfo: info }),

  // Inference state
  currentInference: null,
  setCurrentInference: (result) => set({ currentInference: result }),

  // Debug session state
  debugSessionId: null,
  setDebugSessionId: (id) => set({ debugSessionId: id }),

  debugFrames: [],
  addDebugFrame: (frame) =>
    set((state) => ({
      debugFrames: [...state.debugFrames, frame],
    })),
  setDebugFrames: (frames) => set({ debugFrames: frames }),

  currentFrameIndex: 0,
  setCurrentFrameIndex: (index) => set({ currentFrameIndex: index }),

  // Playback state
  isPlaying: false,
  setIsPlaying: (playing) => set({ isPlaying: playing }),

  playbackSpeed: 1.0,
  setPlaybackSpeed: (speed) => set({ playbackSpeed: speed }),

  // Sensor Hz comparison
  sensorHzMode: 50,
  setSensorHzMode: (hz) => set({ sensorHzMode: hz }),

  // UI state
  darkMode: true,
  toggleDarkMode: () => set((state) => ({ darkMode: !state.darkMode })),

  sidebarOpen: true,
  toggleSidebar: () => set((state) => ({ sidebarOpen: !state.sidebarOpen })),
}))
