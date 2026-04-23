# Sensor Fusion Inference API Documentation

## Overview

REST API and WebSocket server for real-time sensor fusion inference supporting time-travel debugging for autonomous vehicle perception.

## Architecture

- **Model**: Multi-modal sensor fusion with attention mechanisms
- **Sensors**: Camera (RGB), LiDAR (point clouds), Radar (targets)
- **Outputs**: Object detections, temporal consistency scores
- **Framework**: PyTorch + FastAPI

## Quick Start

### Training

```bash
cd python
python train.py --train-samples 10000 --val-samples 2000 --epochs 50 --batch-size 16
```

### Inference Server

```bash
python inference.py --host 0.0.0.0 --port 8000 --model-path models/best_model.pth
```

Or with uvicorn:

```bash
uvicorn inference:app --host 0.0.0.0 --port 8000 --reload
```

## API Endpoints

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
Health check endpoint.

**Response:**
```json
{
  "status": "healthy",
  "model_loaded": true,
  "device": "cpu",
  "active_sessions": 0
}
```

#### `GET /model/info`
Get model architecture information.

**Response:**
```json
{
  "model_type": "base",
  "num_parameters": 12345678,
  "hidden_dim": 256,
  "num_heads": 8,
  "num_classes": 10,
  "device": "cpu",
  "loaded": true
}
```

### Inference

#### `POST /inference`
Run inference on single frame of sensor data.

**Request Body:**
```json
{
  "camera": [[[...], ...], ...],  // 3D array (3, H, W)
  "lidar": [[x, y, z, intensity], ...],  // 2D array (N, 4)
  "radar": [[range, azimuth, elevation, velocity, rcs], ...],  // 2D array (M, 5)
  "timestamp": 1234567890.0,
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
      "confidence": 0.95,
      "bbox": {
        "x1": 0.2,
        "y1": 0.3,
        "x2": 0.8,
        "y2": 0.9
      }
    }
  ],
  "temporal_score": 0.85,
  "confidence": 0.95,
  "processing_time_ms": 45.2,
  "frame_id": 0,
  "timestamp": 1234567890.0
}
```

#### `POST /inference/batch`
Run inference on multiple frames.

**Request Body:**
```json
{
  "frames": [
    {
      "camera": [...],
      "lidar": [...],
      "radar": [...]
    },
    ...
  ]
}
```

**Response:**
```json
{
  "results": [...],
  "num_frames": 10
}
```

### Time-Travel Debugging

#### `POST /debug/session/create`
Create a new debugging session.

**Response:**
```json
{
  "session_id": "session_20260423_133221",
  "created_at": "2026-04-23T13:32:21.123456"
}
```

#### `GET /debug/session/{session_id}/frames`
Get all frames from a debug session.

**Query Parameters:**
- `start` (int): Starting frame index (default: 0)
- `end` (int): Ending frame index (default: all)

**Response:**
```json
{
  "session_id": "session_20260423_133221",
  "frames": [...],
  "total_frames": 100
}
```

#### `GET /debug/session/{session_id}/frame/{frame_id}`
Get a specific frame from a debug session.

**Response:**
```json
{
  "timestamp": "2026-04-23T13:32:21.123456",
  "frame_id": 5,
  "sensor_data": {...},
  "inference_result": {...}
}
```

### Model Management

#### `POST /model/load`
Load a model from disk.

**Query Parameters:**
- `model_path` (str): Path to model checkpoint

**Response:**
```json
{
  "status": "success",
  "model_path": "models/best_model.pth"
}
```

### WebSocket

#### `WS /ws/inference`
Real-time inference via WebSocket.

**Send:**
```json
{
  "camera": [...],
  "lidar": [...],
  "radar": [...],
  "timestamp": 1234567890.0,
  "frame_id": 0
}
```

**Receive:**
```json
{
  "detections": [...],
  "temporal_score": 0.85,
  "confidence": 0.95,
  "processing_time_ms": 45.2,
  "session_id": "ws_session_20260423_133221_123456"
}
```

## Input Validation

All preprocessing functions include comprehensive validation:

### Camera Data
- Must be 3D (C, H, W) or 4D (B, C, H, W)
- Must have 3 channels (RGB)
- NaN values replaced with 0
- Inf values clipped to [-1e6, 1e6]

### LiDAR Data
- Must be 2D (N, 4) or 3D (B, N, 4)
- Must have 4 features per point [x, y, z, intensity]
- Automatically resampled to target number of points
- Empty point clouds rejected

### Radar Data
- Must be 2D (M, 5) or 3D (B, M, 5)
- Must have 5 features per target [range, azimuth, elevation, velocity, rcs]
- Automatically padded or truncated to target size

## Error Handling

All endpoints return appropriate HTTP status codes:

- `200`: Success
- `400`: Invalid input data (validation error)
- `404`: Resource not found (session, frame)
- `422`: Unprocessable entity (malformed request)
- `500`: Internal server error
- `503`: Service unavailable (model not loaded)

Error responses include detailed messages:

```json
{
  "detail": "Invalid camera data: Camera must have 3 channels, got 4"
}
```

## Logging

The server uses structured logging with timestamps:

```
2026-04-23 13:32:21 - inference - INFO - Starting inference for frame_id=0
2026-04-23 13:32:21 - inference - INFO - Inference complete: frame_id=0, detections=2, time=45.23ms
2026-04-23 13:32:21 - inference - WARNING - Camera data contains NaN values, replacing with zeros
2026-04-23 13:32:21 - inference - ERROR - Validation error: LiDAR point cloud is empty
```

## Object Classes

The model recognizes 10 object classes:

0. `vehicle` - Cars, trucks, buses
1. `pedestrian` - People on foot
2. `cyclist` - Bicycles, motorcycles
3. `traffic_light` - Traffic signals
4. `traffic_sign` - Road signs
5. `road` - Road surface
6. `sidewalk` - Pedestrian paths
7. `building` - Structures
8. `vegetation` - Trees, bushes
9. `obstacle` - Other objects

## Performance

Typical inference times on CPU:
- Single frame: 40-60ms
- Batch of 10 frames: 400-600ms

GPU acceleration recommended for production use.

## Testing

Run unit tests:

```bash
pytest tests/test_model.py tests/test_inference.py -v
```

Test coverage:
- 19 model architecture tests
- 27 API endpoint tests
- Input validation tests
- Error handling tests
- Integration tests

## Model Architecture

**Encoders:**
- Camera: ResNet-style CNN (7.2M parameters)
- LiDAR: PointNet-style MLP (2.1M parameters)
- Radar: MLP encoder (1.3M parameters)

**Fusion:**
- Multi-head attention (8 heads)
- 3 transformer layers
- Positional embeddings per modality

**Outputs:**
- Detection head: Class logits + bounding box
- Temporal consistency head: Stability score [0, 1]

**Total Parameters:** ~18M (hidden_dim=256, trained model)

## Production Deployment

### Docker

```dockerfile
FROM python:3.10
WORKDIR /app
COPY requirements.txt .
RUN pip install -r requirements.txt
COPY . .
CMD ["uvicorn", "inference:app", "--host", "0.0.0.0", "--port", "8000"]
```

### Environment Variables

```bash
MODEL_PATH=/app/models/best_model.pth
DEVICE=cuda  # or cpu
LOG_LEVEL=INFO
```

### Monitoring

The API exposes metrics for:
- Request latency
- Active sessions
- Model loaded status
- Error rates

Use `/health` endpoint for health checks and load balancing.

## Development

### Adding Custom Preprocessing

```python
def custom_preprocess(data):
    # Your preprocessing logic
    return processed_data
```

### Custom Model Loading

```python
from model import create_model

model = create_model('temporal', hidden_dim=512, num_heads=16)
checkpoint = torch.load('custom_model.pth')
model.load_state_dict(checkpoint['model_state_dict'])
```

### WebSocket Client Example

```python
import asyncio
import websockets
import json

async def stream_inference():
    uri = "ws://localhost:8000/ws/inference"
    async with websockets.connect(uri) as websocket:
        data = {
            "camera": [...],
            "lidar": [...],
            "radar": [...]
        }
        await websocket.send(json.dumps(data))
        result = await websocket.recv()
        print(json.loads(result))

asyncio.run(stream_inference())
```

## Support

For issues and questions:
- Check logs: `tail -f inference.log`
- Run tests: `pytest tests/ -v`
- Validate model: `python model.py`
- Check GPU: `python -c "import torch; print(torch.cuda.is_available())"`
