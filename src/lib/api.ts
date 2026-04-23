import axios from 'axios'

const API_BASE = '/api'

export interface SensorData {
  camera: number[][][]
  lidar: number[][]
  radar: number[][]
  timestamp?: number
  frame_id?: number
}

export interface Detection {
  class_id: number
  class_name: string
  confidence: number
  bbox: {
    x1: number
    y1: number
    x2: number
    y2: number
  }
}

export interface InferenceResult {
  detections: Detection[]
  temporal_score: number
  confidence: number
  processing_time_ms: number
  frame_id?: number
  timestamp?: number
}

export interface ModelInfo {
  model_type: string
  num_parameters: number
  hidden_dim: number
  num_heads: number
  num_classes: number
  device: string
  loaded: boolean
}

export interface DebugSession {
  session_id: string
  created_at: string
}

export interface DebugFrame {
  timestamp: string
  frame_id: number
  sensor_data: SensorData
  inference_result: InferenceResult
}

const api = {
  // Health check
  async health() {
    const response = await axios.get(`${API_BASE}/health`)
    return response.data
  },

  // Model info
  async getModelInfo(): Promise<ModelInfo> {
    const response = await axios.get(`${API_BASE}/model/info`)
    return response.data
  },

  // Run inference
  async runInference(data: SensorData): Promise<InferenceResult> {
    const response = await axios.post(`${API_BASE}/inference`, data)
    return response.data
  },

  // Batch inference
  async runBatchInference(frames: SensorData[]) {
    const response = await axios.post(`${API_BASE}/inference/batch`, {
      frames,
    })
    return response.data
  },

  // Debug sessions
  async createDebugSession(): Promise<DebugSession> {
    const response = await axios.post(`${API_BASE}/debug/session/create`)
    return response.data
  },

  async getDebugFrames(
    sessionId: string,
    start: number = 0,
    end?: number
  ): Promise<{ session_id: string; frames: DebugFrame[]; total_frames: number }> {
    const params = new URLSearchParams({ start: start.toString() })
    if (end !== undefined) {
      params.append('end', end.toString())
    }
    const response = await axios.get(
      `${API_BASE}/debug/session/${sessionId}/frames?${params}`
    )
    return response.data
  },

  async getDebugFrame(sessionId: string, frameId: number): Promise<DebugFrame> {
    const response = await axios.get(
      `${API_BASE}/debug/session/${sessionId}/frame/${frameId}`
    )
    return response.data
  },

  // WebSocket connection
  connectWebSocket(onMessage: (result: InferenceResult) => void): WebSocket {
    const wsUrl = `${window.location.protocol === 'https:' ? 'wss:' : 'ws:'}//${
      window.location.host
    }/ws/inference`

    const ws = new WebSocket(wsUrl)

    ws.onopen = () => {
      // WebSocket connected
    }

    ws.onmessage = (event) => {
      const data = JSON.parse(event.data)
      onMessage(data)
    }

    ws.onerror = (error) => {
      console.error('WebSocket error:', error)
    }

    ws.onclose = () => {
      // WebSocket disconnected
    }

    return ws
  },
}

export default api
