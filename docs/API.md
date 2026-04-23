# API Documentation

## Base URL

```
Development: http://localhost:8000
Production: https://api.sensor-fusion.delby.ai
```

## Authentication

Currently no authentication is required for local development. For production deployment, implement:
- API key authentication
- JWT tokens
- OAuth 2.0

## REST API Endpoints

### Health & Status

#### `GET /`

Root endpoint with service information.

**Response:**
```json
{
  "service": "Sensor Fusion Inference API",
  "version": "1.0.0",
  "status": "running",
  "model_loaded": true
}
```

#### `GET /health`

Health check endpoint for monitoring.

**Response:**
```json
{
  "status": "healthy",
  "model_loaded": true,
  "device": "cuda:0",
  "active_sessions": 5
}
```

### Model Information

#### `GET /model/info`

Get information about the loaded model.

**Response:**
```json
{
  "model_type": "base",
  "num_parameters": 15234567,
  "hidden_dim": 256,
  "num_heads": 8,
  "num_classes": 10,
  "device": "cuda:0",
  "loaded": true
}
```

### Inference

#### `POST /inference`

Run inference on a single frame of sensor data.

**Request Body:**
```json
{
  "camera": [[[0.1, 0.2, ...], ...], ...],  // (3, H, W) array
  "lidar": [[0.5, 1.2, 0.0, 0.8], ...],     // (N, 4) array
  "radar": [[25.5, 0.1, 0.0, 10.2, 5.0], ...],  // (M, 5) array
  "timestamp": 1234567890.123,
  "frame_id": 0
}
```

**Response:**
```json
{
  "detections": [
    {
      "class_id": 0,
      "class_name": "vehicle",
      "confidence": 0.85,
      "bbox": {
        "x1": 0.3,
        "y1": 0.4,
        "x2": 0.7,
        "y2": 0.6
      }
    }
  ],
  "temporal_score": 0.75,
  "confidence": 0.85,
  "processing_time_ms": 15.3,
  "frame_id": 0,
  "timestamp": 1234567890.123
}
```

#### `POST /inference/batch`

Run batch inference on multiple frames.

**Request Body:**
```json
{
  "frames": [
    {
      "camera": [...],
      "lidar": [...],
      "radar": [...],
      "frame_id": 0
    },
    {
      "camera": [...],
      "lidar": [...],
      "radar": [...],
      "frame_id": 1
    }
  ]
}
```

**Response:**
```json
{
  "results": [...],
  "num_frames": 2
}
```

### Debug Sessions

#### `POST /debug/session/create`

Create a new time-travel debugging session.

**Response:**
```json
{
  "session_id": "session_20240423_143052",
  "created_at": "2024-04-23T14:30:52.123456"
}
```

#### `GET /debug/session/{session_id}/frames`

Get frames from a debug session.

**Query Parameters:**
- `start` (optional): Start frame index (default: 0)
- `end` (optional): End frame index (default: all)

**Response:**
```json
{
  "session_id": "session_20240423_143052",
  "frames": [
    {
      "timestamp": "2024-04-23T14:30:52.123456",
      "frame_id": 0,
      "sensor_data": {...},
      "inference_result": {...}
    }
  ],
  "total_frames": 100
}
```

#### `GET /debug/session/{session_id}/frame/{frame_id}`

Get a specific frame from a debug session.

**Response:**
```json
{
  "timestamp": "2024-04-23T14:30:52.123456",
  "frame_id": 0,
  "sensor_data": {
    "camera": [...],
    "lidar": [...],
    "radar": [...]
  },
  "inference_result": {
    "detections": [...],
    "temporal_score": 0.75,
    "confidence": 0.85
  }
}
```

### Model Management

#### `POST /model/load`

Load a model from a given path.

**Request Body:**
```json
{
  "model_path": "/path/to/model.pth"
}
```

**Response:**
```json
{
  "status": "success",
  "model_path": "/path/to/model.pth"
}
```

## WebSocket API

### `WS /ws/inference`

Real-time streaming inference over WebSocket.

**Connection:**
```javascript
const ws = new WebSocket('ws://localhost:8000/ws/inference');
```

**Send Message:**
```javascript
ws.send(JSON.stringify({
  camera: [...],
  lidar: [...],
  radar: [...],
  timestamp: Date.now() / 1000,
  frame_id: 0
}));
```

**Receive Message:**
```javascript
ws.onmessage = (event) => {
  const result = JSON.parse(event.data);
  console.log('Detections:', result.detections);
  console.log('Processing time:', result.processing_time_ms, 'ms');
  console.log('Session ID:', result.session_id);
};
```

## Data Formats

### Camera Data

3D array representing RGB image:
- Shape: `(3, height, width)`
- Format: Float32
- Range: [0, 1] normalized
- Channel order: RGB

**Example:**
```json
[
  [[0.1, 0.2, ...], [0.3, 0.4, ...]],  // R channel
  [[0.5, 0.6, ...], [0.7, 0.8, ...]],  // G channel
  [[0.9, 0.1, ...], [0.2, 0.3, ...]]   // B channel
]
```

### LiDAR Data

2D array of point cloud data:
- Shape: `(num_points, 4)`
- Format: Float32
- Columns: [x, y, z, intensity]
- Coordinates in meters

**Example:**
```json
[
  [1.5, 20.3, 0.5, 0.8],   // Point 1: x, y, z, intensity
  [-0.5, 25.1, 0.2, 0.6],  // Point 2
  ...
]
```

### Radar Data

2D array of radar target data:
- Shape: `(num_targets, 5)`
- Format: Float32
- Columns: [range, azimuth, elevation, velocity, RCS]

**Example:**
```json
[
  [25.5, 0.1, 0.0, 10.2, 5.0],  // Target 1: range(m), azimuth(rad), elevation(rad), velocity(m/s), RCS
  [30.2, -0.2, 0.05, 12.5, 8.2],  // Target 2
  ...
]
```

### Detection Output

Object detection with bounding box:
```json
{
  "class_id": 0,
  "class_name": "vehicle",
  "confidence": 0.85,
  "bbox": {
    "x1": 0.3,  // Normalized coordinates [0, 1]
    "y1": 0.4,
    "x2": 0.7,
    "y2": 0.6
  }
}
```

## Object Classes

| ID | Class Name |
|----|------------|
| 0 | vehicle |
| 1 | pedestrian |
| 2 | cyclist |
| 3 | traffic_light |
| 4 | traffic_sign |
| 5 | road |
| 6 | sidewalk |
| 7 | building |
| 8 | vegetation |
| 9 | obstacle |

## Error Responses

### 400 Bad Request
```json
{
  "detail": "Invalid input data format"
}
```

### 404 Not Found
```json
{
  "detail": "Session not found"
}
```

### 422 Validation Error
```json
{
  "detail": [
    {
      "loc": ["body", "camera"],
      "msg": "field required",
      "type": "value_error.missing"
    }
  ]
}
```

### 500 Internal Server Error
```json
{
  "detail": "Internal server error during inference"
}
```

### 503 Service Unavailable
```json
{
  "detail": "Model not loaded"
}
```

## Rate Limiting

For production deployments, implement rate limiting:
- 100 requests per minute per IP
- 10 concurrent WebSocket connections per IP
- Burst allowance: 20 requests

## CORS

CORS is configured to allow all origins in development. For production:
```python
allow_origins = [
    "https://sensor-fusion.delby.ai",
    "https://www.sensor-fusion.delby.ai"
]
```

## Example Usage

### Python Client

```python
import requests
import numpy as np

# Generate sample data
camera = np.random.randn(3, 224, 224).tolist()
lidar = np.random.randn(1024, 4).tolist()
radar = np.random.randn(32, 5).tolist()

# Run inference
response = requests.post('http://localhost:8000/inference', json={
    'camera': camera,
    'lidar': lidar,
    'radar': radar,
    'timestamp': time.time(),
    'frame_id': 0
})

result = response.json()
print(f"Detections: {result['detections']}")
print(f"Temporal score: {result['temporal_score']}")
```

### JavaScript Client

```javascript
async function runInference(sensorData) {
  const response = await fetch('http://localhost:8000/inference', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(sensorData)
  });
  
  const result = await response.json();
  console.log('Detections:', result.detections);
  console.log('Processing time:', result.processing_time_ms, 'ms');
  return result;
}
```

### cURL

```bash
curl -X POST http://localhost:8000/inference \
  -H "Content-Type: application/json" \
  -d @sensor_data.json
```
