# Architecture Documentation

## Overview

The Sensor Fusion Debugger is a full-stack application designed for real-time multi-modal sensor fusion and time-travel debugging in autonomous vehicle systems.

## System Architecture

### High-Level Components

```
┌─────────────────────────────────────────────────────────┐
│                    User Interface                        │
│  React + TypeScript + Three.js + Tailwind CSS          │
└────────────────────┬────────────────────────────────────┘
                     │ HTTP/WebSocket
┌────────────────────▼────────────────────────────────────┐
│                 API Gateway                              │
│              Nginx Reverse Proxy                         │
└────────────────────┬────────────────────────────────────┘
                     │
        ┌────────────┴────────────┐
        │                         │
┌───────▼────────┐      ┌────────▼──────────┐
│  REST API      │      │  WebSocket Server │
│  FastAPI       │      │  Real-time Stream │
└───────┬────────┘      └────────┬──────────┘
        │                        │
        └────────────┬───────────┘
                     │
┌────────────────────▼────────────────────────────────────┐
│              Inference Engine                            │
│         PyTorch + CUDA + Multi-threading                │
└────────────────────┬────────────────────────────────────┘
                     │
┌────────────────────▼────────────────────────────────────┐
│           Neural Network Model                           │
│  Multi-Modal Attention-Based Sensor Fusion              │
└─────────────────────────────────────────────────────────┘
```

## Neural Network Architecture

### Model: `SensorFusionNetwork`

#### Input Processing

1. **Camera Encoder** (ResNet-style)
   - Input: `(batch, 3, H, W)` RGB images
   - Architecture: 4 convolutional blocks with batch norm
   - Output: `(batch, hidden_dim, 8, 8)` spatial features
   - Parameters: ~2M

2. **LiDAR Encoder** (PointNet-style)
   - Input: `(batch, num_points, 4)` point cloud [x, y, z, intensity]
   - Architecture: Permutation-invariant MLPs with max pooling
   - Output: `(batch, hidden_dim)` global features
   - Parameters: ~500K

3. **Radar Encoder** (MLP)
   - Input: `(batch, num_targets, 5)` radar [range, azimuth, elevation, velocity, RCS]
   - Architecture: Multi-layer perceptron with dropout
   - Output: `(batch, hidden_dim)` aggregated features
   - Parameters: ~300K

#### Fusion Mechanism

**Multi-Head Attention Fusion**
- Combines features from all three modalities
- Self-attention mechanism for cross-modal relationships
- Multiple fusion layers (default: 3)
- Feed-forward network after each attention layer
- Layer normalization for stability

```python
# Fusion process
camera_features = camera_encoder(camera_input)  # (B, 64, 256)
lidar_features = lidar_encoder(lidar_input)     # (B, 1, 256)
radar_features = radar_encoder(radar_input)     # (B, 1, 256)

# Concatenate modalities
fused = concat([camera_features, lidar_features, radar_features])  # (B, 66, 256)

# Apply attention fusion layers
for layer in fusion_layers:
    fused = layer.attention(fused, fused, fused)
    fused = layer.feed_forward(fused)
```

#### Output Heads

1. **Detection Head**
   - Classification: 10 object classes
   - Bounding box regression: 4 coordinates (x1, y1, x2, y2)
   - Output: `(batch, 14)` [10 class logits + 4 bbox coords]

2. **Temporal Consistency Head**
   - Predicts temporal stability score
   - Output: `(batch, 1)` score in [0, 1]
   - High score = stable perception, Low score = potential failure

### Temporal Extension: `TemporalSensorFusion`

For sequence processing (time-travel debugging):
- Processes sequences of sensor frames
- GRU layers for temporal modeling
- Outputs frame-by-frame and sequence-level predictions

## Backend Architecture

### FastAPI Inference Server (`inference.py`)

#### Core Components

1. **Model Loading**
   ```python
   def load_model(model_path, device):
       checkpoint = torch.load(model_path)
       model = create_model(**checkpoint['config'])
       model.load_state_dict(checkpoint['model_state_dict'])
       return model.eval()
   ```

2. **Preprocessing Pipeline**
   - Camera: Normalize and resize images
   - LiDAR: Resample point clouds to fixed size
   - Radar: Pad/truncate radar targets

3. **Inference Pipeline**
   - Input validation with Pydantic
   - Batched processing for efficiency
   - GPU acceleration with CUDA
   - Postprocessing with NMS and thresholding

#### API Endpoints

- **REST API**: Stateless single-frame inference
- **WebSocket**: Stateful streaming inference
- **Debug Sessions**: Store and replay sensor snapshots

#### Session Management

```python
class DebugSession:
    def __init__(self, session_id):
        self.frames = []  # Store up to 1000 frames
        
    def add_frame(self, sensor_data, result):
        self.frames.append({
            'timestamp': now(),
            'sensor_data': sensor_data,
            'result': result
        })
```

## Frontend Architecture

### React Application Structure

```
src/
├── main.tsx              # Entry point
├── App.tsx               # Root component with routing
├── lib/
│   ├── api.ts           # API client
│   └── store.ts         # Zustand state management
├── components/
│   ├── Layout.tsx       # App shell with navigation
│   ├── SensorVisualization.tsx  # 3D visualizations
│   └── DetectionOverlay.tsx     # Detection rendering
└── pages/
    ├── Dashboard.tsx         # System overview
    ├── TimeTravel.tsx        # Time-travel debugger
    ├── InferencePlayground.tsx  # Interactive testing
    ├── TrainingMonitor.tsx   # Training metrics
    └── Documentation.tsx     # In-app docs
```

### State Management (Zustand)

```typescript
interface AppState {
  // Model state
  modelInfo: ModelInfo | null
  
  // Debug session
  debugSessionId: string | null
  debugFrames: DebugFrame[]
  currentFrameIndex: number
  
  // Playback
  isPlaying: boolean
  playbackSpeed: number
  sensorHzMode: 10 | 50
}
```

### 3D Visualization (Three.js)

- **Camera View**: 2D canvas rendering with detection overlays
- **LiDAR View**: 3D point cloud with WebGL
- **Radar View**: Top-down 2D radar plot

## Training Pipeline

### Synthetic Data Generation

```python
class SyntheticSensorDataset:
    scenarios = [
        'pedestrian_crossing',
        'vehicle_cut_in', 
        'emergency_brake',
        'lane_change',
        'intersection'
    ]
    
    def __getitem__(self, idx):
        scene = self._generate_scene()
        
        return {
            'camera': generate_camera_image(scene),
            'lidar': generate_lidar_points(scene),
            'radar': generate_radar_targets(scene),
            'labels': scene.ground_truth
        }
```

### Training Loop

1. Load synthetic data
2. Forward pass through model
3. Compute losses:
   - Detection loss: BCE + Smooth L1
   - Temporal loss: BCE
4. Backward pass and optimization
5. Validation and checkpointing
6. TensorBoard logging

## Deployment Architecture

### Docker Containers

```yaml
services:
  sensor-fusion:
    - Python inference server (port 8000)
    - Nginx reverse proxy (port 80)
    - Built frontend static files
    
  tensorboard:
    - Training visualization (port 6006)
    
  redis:
    - Session storage (optional)
```

### Resource Requirements

**Development:**
- CPU: 4+ cores
- RAM: 8GB+
- GPU: Optional (CPU inference ~100ms)

**Production:**
- CPU: 8+ cores
- RAM: 16GB+
- GPU: NVIDIA GPU with 8GB+ VRAM (RTX 3070+)
- Storage: 10GB for models and logs

## Security Considerations

1. **API Security**
   - CORS configuration for allowed origins
   - Input validation with Pydantic
   - Rate limiting (recommended)

2. **Model Security**
   - Model files should be stored securely
   - Validate model checksums before loading
   - Sandbox inference environment

3. **Data Privacy**
   - Debug sessions are ephemeral
   - No sensor data persisted by default
   - Optional data encryption at rest

## Performance Optimizations

1. **Model Optimization**
   - FP16 mixed precision training
   - TorchScript compilation for inference
   - ONNX export for deployment

2. **API Optimization**
   - Connection pooling
   - Response caching for static endpoints
   - Async/await for I/O operations

3. **Frontend Optimization**
   - Code splitting by route
   - Lazy loading of 3D components
   - WebWorkers for data processing
   - Debouncing for slider inputs

## Monitoring and Observability

### Metrics to Track

- Inference latency (p50, p95, p99)
- Model accuracy on validation set
- API request rate and error rate
- GPU utilization and memory
- Active WebSocket connections

### Logging

```python
logger.info(f"Inference: {processing_time_ms:.2f}ms")
logger.error(f"Model loading failed: {error}")
```

### Health Checks

```bash
GET /health
{
  "status": "healthy",
  "model_loaded": true,
  "device": "cuda:0",
  "active_sessions": 5
}
```

## Future Enhancements

1. **Model Improvements**
   - Real sensor data training
   - Online learning capabilities
   - Multi-object tracking
   - Uncertainty quantification

2. **System Features**
   - Distributed inference with Ray
   - Model versioning and A/B testing
   - Automated model retraining
   - Performance regression detection

3. **Visualization**
   - BEV (Bird's Eye View) fusion visualization
   - 4D radar visualization (range-Doppler)
   - Attention heatmap overlay
   - Temporal consistency graphs

## References

- PointNet: Deep Learning on Point Sets for 3D Classification and Segmentation
- Attention Is All You Need (Transformer architecture)
- BEVFusion: Multi-Task Multi-Sensor Fusion with Unified Bird's-Eye View Representation
