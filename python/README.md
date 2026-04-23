# Sensor Fusion Neural Network

Real-time multi-modal sensor fusion for autonomous vehicle perception with time-travel debugging capabilities.

## Architecture

The system implements a transformer-based sensor fusion architecture that combines:

- **Camera Encoder**: ResNet-style CNN for RGB image processing
- **LiDAR Encoder**: PointNet architecture for 3D point cloud processing  
- **Radar Encoder**: MLP for radar target processing
- **Attention Fusion**: Multi-head attention mechanism for cross-modal fusion
- **Detection Head**: Object detection with bounding box regression
- **Temporal Consistency Head**: Temporal stability scoring for time-travel debugging

## Installation

```bash
pip install -r requirements.txt
```

## Training

### Generate and train on synthetic data

```bash
python train.py \
  --train-samples 10000 \
  --val-samples 2000 \
  --batch-size 16 \
  --epochs 50 \
  --learning-rate 1e-4 \
  --output-dir models/
```

### Training options

- `--model-type`: `base` or `temporal` (for sequence processing)
- `--hidden-dim`: Hidden dimension size (default: 256)
- `--num-heads`: Number of attention heads (default: 8)
- `--train-samples`: Number of training samples (default: 10000)
- `--val-samples`: Number of validation samples (default: 2000)
- `--epochs`: Training epochs (default: 50)
- `--learning-rate`: Learning rate (default: 1e-4)

### Monitor training

```bash
tensorboard --logdir models/run_<timestamp>/logs
```

## Inference

### Start the inference server

```bash
python inference.py \
  --model-path models/best_model.pth \
  --host 0.0.0.0 \
  --port 8000
```

### API Endpoints

#### REST API

- `GET /` - Service info
- `GET /model/info` - Model information
- `POST /inference` - Single frame inference
- `POST /inference/batch` - Batch inference
- `GET /health` - Health check

#### Time-Travel Debugging

- `POST /debug/session/create` - Create debug session
- `GET /debug/session/{id}/frames` - Get all frames
- `GET /debug/session/{id}/frame/{frame_id}` - Get specific frame

#### WebSocket

- `WS /ws/inference` - Real-time streaming inference

### Example usage

```python
import requests
import numpy as np

# Inference endpoint
url = "http://localhost:8000/inference"

# Generate sample data
data = {
    "camera": np.random.randn(3, 224, 224).tolist(),
    "lidar": np.random.randn(1024, 4).tolist(),
    "radar": np.random.randn(32, 5).tolist(),
    "frame_id": 0,
    "timestamp": time.time()
}

# Run inference
response = requests.post(url, json=data)
result = response.json()

print(f"Detections: {result['detections']}")
print(f"Temporal score: {result['temporal_score']}")
print(f"Processing time: {result['processing_time_ms']}ms")
```

## Model Architecture Details

### Input Formats

**Camera**: `(batch, 3, H, W)` - RGB images  
**LiDAR**: `(batch, num_points, 4)` - Point cloud [x, y, z, intensity]  
**Radar**: `(batch, num_targets, 5)` - Radar targets [range, azimuth, elevation, velocity, RCS]

### Output Format

```python
{
    "detections": {
        "class_id": int,
        "class_name": str,
        "confidence": float,
        "bbox": {"x1": float, "y1": float, "x2": float, "y2": float}
    },
    "temporal_score": float,  # 0-1, higher = more stable
    "confidence": float,
    "processing_time_ms": float
}
```

### Object Classes

0. Vehicle
1. Pedestrian
2. Cyclist
3. Traffic Light
4. Traffic Sign
5. Road
6. Sidewalk
7. Building
8. Vegetation
9. Obstacle

## Synthetic Data Generation

The training script generates realistic synthetic sensor data simulating:

- Pedestrian crossing scenarios
- Vehicle cut-in maneuvers
- Emergency braking events
- Lane changes
- Intersection navigation

Each scenario includes synchronized camera, LiDAR, and radar data with ground truth labels.

## Performance

On synthetic data:
- Inference time: ~10-20ms per frame (GPU)
- Detection mAP: ~85% (after 50 epochs)
- Temporal consistency: ~80% accuracy

## Time-Travel Debugging

The system stores sensor snapshots with inference results, allowing you to:

1. Replay sensor data at different frame rates (10Hz vs 50Hz)
2. Step through critical failure scenarios
3. Compare sensor fusion results across time
4. Analyze temporal consistency degradation

Access via the debug session API or WebSocket interface.

## Development

Run tests:
```bash
pytest tests/python/
```

Format code:
```bash
black python/
```

Type checking:
```bash
mypy python/
```

## Citation

```bibtex
@software{sensor_fusion_2024,
  title={Sensor Fusion Neural Network for Autonomous Vehicles},
  author={Delby AI},
  year={2024},
  url={https://github.com/delby-ai/sensor-fusion}
}
```
