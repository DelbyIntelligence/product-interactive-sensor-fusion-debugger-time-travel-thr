# Sensor Fusion Debugger - Production System

[![CI/CD](https://github.com/delby-ai/sensor-fusion/actions/workflows/ci.yml/badge.svg)](https://github.com/delby-ai/sensor-fusion/actions)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)

**Interactive time-travel debugging for autonomous vehicle sensor fusion**

A production-grade system that combines camera, LiDAR, and radar data using transformer-based neural networks. Features real-time inference, time-travel debugging at different sensor frequencies (10Hz vs 50Hz), and comprehensive visualization tools.

![Dashboard](docs/screenshots/dashboard.png)

## 🚀 Features

- **Multi-Modal Sensor Fusion**: Combines camera, LiDAR, and radar using attention mechanisms
- **Time-Travel Debugging**: Replay sensor data at different frequencies to identify perception failures
- **Real-Time Inference**: WebSocket-based streaming inference with <20ms latency
- **Production-Ready**: Docker deployment, CI/CD, comprehensive testing
- **Interactive Visualization**: 3D point clouds, radar plots, detection overlays
- **Training Pipeline**: Synthetic data generation, training monitoring, TensorBoard integration

## 📋 Table of Contents

- [Quick Start](#quick-start)
- [Architecture](#architecture)
- [Installation](#installation)
- [Training](#training)
- [Deployment](#deployment)
- [API Documentation](#api-documentation)
- [Development](#development)
- [Contributing](#contributing)

## ⚡ Quick Start

### Using Docker (Recommended)

```bash
# Clone repository
git clone https://github.com/delby-ai/sensor-fusion.git
cd sensor-fusion

# Build and run with Docker Compose
docker-compose up -d

# Access the application
open http://localhost
```

### Manual Setup

```bash
# 1. Install Python dependencies
cd python
pip install -r requirements.txt

# 2. Train the model
python train.py --epochs 50 --batch-size 16

# 3. Start inference server
python inference.py --model-path models/best_model.pth

# 4. Install frontend dependencies (in new terminal)
cd ..
npm install

# 5. Start frontend dev server
npm run dev

# Access at http://localhost:3000
```

## 🏗️ Architecture

### Neural Network

```
┌─────────────────────────────────────────────────┐
│              Sensor Inputs                       │
│   Camera (RGB)  │  LiDAR (Points)  │  Radar      │
└────────┬─────────┴──────────┬───────┴────────────┘
         │                     │
    ┌────▼────┐          ┌────▼────┐          ┌────▼────┐
    │ ResNet  │          │PointNet │          │  MLP    │
    │ Encoder │          │ Encoder │          │ Encoder │
    └────┬────┘          └────┬────┘          └────┬────┘
         │                     │                     │
         └──────────┬──────────┴─────────────────────┘
                    │
            ┌───────▼───────┐
            │  Multi-Head   │
            │   Attention   │
            │    Fusion     │
            └───────┬───────┘
                    │
         ┌──────────┴──────────┐
         │                     │
    ┌────▼────┐          ┌────▼────┐
    │Detection│          │Temporal │
    │  Head   │          │  Head   │
    └─────────┘          └─────────┘
```

### System Components

- **Python Backend** (`/python/`)
  - `model.py` - Neural network architecture
  - `train.py` - Training pipeline with synthetic data
  - `inference.py` - FastAPI inference server
  - `data/` - Data generation scripts

- **React Frontend** (`/src/`)
  - Dashboard with system overview
  - Time-Travel debugger with playback controls
  - Inference playground for testing
  - Training monitor with live metrics
  - Comprehensive documentation

- **Infrastructure**
  - Docker containerization with GPU support
  - Nginx reverse proxy
  - Redis for session management (optional)
  - CI/CD with GitHub Actions

## 📦 Installation

### Prerequisites

- Python 3.10+
- Node.js 18+
- CUDA 11.8+ (for GPU acceleration)
- Docker & Docker Compose (for containerized deployment)

### Python Backend

```bash
cd python
pip install -r requirements.txt
```

### Frontend

```bash
npm install
```

## 🎓 Training

### Generate Synthetic Data

```bash
cd python/data
python generate_samples.py --num-frames 100 --sensor-hz 50
```

### Train Model

```bash
cd python
python train.py \
  --train-samples 10000 \
  --val-samples 2000 \
  --batch-size 16 \
  --epochs 50 \
  --learning-rate 1e-4 \
  --output-dir models/
```

### Monitor Training

```bash
tensorboard --logdir python/models/run_*/logs
```

## 🚀 Deployment

### GitHub Pages (Frontend Only)

The frontend can be deployed to GitHub Pages as a static demo:

```bash
# Build for production
npm run build

# The dist/ folder is ready for GitHub Pages
# Configure your repo to serve from dist/ folder or gh-pages branch
```

The build is configured with `base: '/product-10911/'` in `vite.config.ts` for GitHub Pages deployment. Update this base path to match your repository name.

### Docker Deployment (Full Stack)

```bash
# Build image
docker build -t sensor-fusion:latest .

# Run with GPU support
docker run --gpus all -p 80:80 -p 8000:8000 sensor-fusion:latest

# Or use docker-compose
docker-compose up -d
```

### Production Configuration

```bash
# Environment variables
export MODEL_PATH=/app/python/models/best_model.pth
export INFERENCE_HOST=0.0.0.0
export INFERENCE_PORT=8000

# Start services
./docker/start.sh
```

## 📚 API Documentation

### REST Endpoints

#### Health Check
```bash
GET /health
```

#### Model Information
```bash
GET /model/info
```

#### Run Inference
```bash
POST /inference
Content-Type: application/json

{
  "camera": [[[...]]], // (3, H, W)
  "lidar": [[...]], // (N, 4)
  "radar": [[...]], // (M, 5)
  "timestamp": 1234567890.0,
  "frame_id": 0
}
```

#### Create Debug Session
```bash
POST /debug/session/create
```

### WebSocket

Connect to `ws://localhost:8000/ws/inference` for real-time streaming inference.

```javascript
const ws = new WebSocket('ws://localhost:8000/ws/inference');

ws.onopen = () => {
  ws.send(JSON.stringify({
    camera: [...],
    lidar: [...],
    radar: [...]
  }));
};

ws.onmessage = (event) => {
  const result = JSON.parse(event.data);
  console.log('Detections:', result.detections);
  console.log('Temporal score:', result.temporal_score);
};
```

## 🛠️ Development

### Run Tests

```bash
# Python tests
pytest tests/python/ -v --cov=python

# Frontend tests
npm test

# All tests
npm run test:all
```

### Code Quality

```bash
# Python
black python/
flake8 python/
mypy python/

# Frontend
npm run lint
npm run format
```

### Project Structure

```
.
├── python/                 # Python backend
│   ├── model.py           # Neural network
│   ├── train.py           # Training pipeline
│   ├── inference.py       # FastAPI server
│   ├── data/              # Data generation
│   └── requirements.txt
├── src/                   # React frontend
│   ├── components/        # UI components
│   ├── pages/             # Page components
│   ├── lib/               # Utilities & API
│   └── App.tsx
├── tests/                 # Test suites
│   ├── python/            # Python tests
│   └── frontend/          # Frontend tests
├── docker/                # Docker configs
│   ├── Dockerfile
│   ├── docker-compose.yml
│   └── nginx.conf
├── docs/                  # Documentation
│   ├── API.md
│   ├── ARCHITECTURE.md
│   └── DEPLOYMENT.md
└── .github/workflows/     # CI/CD
```

## 📊 Performance

| Metric | Value | Hardware |
|--------|-------|----------|
| Inference Time | 10-20 ms | RTX 3090 |
| Detection mAP | ~85% | 50 epochs |
| Temporal Accuracy | ~80% | Synthetic data |
| Model Size | ~15M params | Base config |

## 🤝 Contributing

Contributions welcome! Please see [CONTRIBUTING.md](CONTRIBUTING.md) for guidelines.

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit changes (`git commit -m 'Add amazing feature'`)
4. Push to branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📝 License

This project is licensed under the MIT License - see [LICENSE](LICENSE) file for details.

## 🙏 Acknowledgments

- Built with PyTorch, FastAPI, React, and Three.js
- Inspired by real-world autonomous vehicle perception systems
- Synthetic data generation based on common AV scenarios

## 📧 Contact

- **GitHub**: [@delby-ai](https://github.com/delby-ai)
- **Issues**: [GitHub Issues](https://github.com/delby-ai/sensor-fusion/issues)

---

**⭐ Star this repo if you find it useful!**
