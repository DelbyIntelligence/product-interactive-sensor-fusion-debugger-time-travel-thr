# GestureQL: Live Physical World Data Query Interface

## Overview

GestureQL is an interactive query interface where engineers use smart glove hand gestures to search and filter through petabyte-scale autonomous vehicle sensor datasets in real-time. Different hand poses map to query operators with <100ms latency.

## Features

- **Hand Tracking**: Real-time hand landmark detection and tracking
- **Gesture Recognition**: Maps hand poses to query parameters using Kalman filtering
- **Query AST**: Translates gestures into structured queries for multi-sensor data
- **3D Visualization**: Live point cloud rendering with Three.js
- **Vector Search**: CLIP-style embeddings for semantic scenario retrieval
- **Multi-Sensor Data**: Synchronized LiDAR, camera, and IMU data streams

## Gesture Grammar

| Gesture | Query Operator | Description |
|---------|---------------|-------------|
| 👌 Pinch | Temporal Window | Thumb-index distance controls time range (0.1s - 10s) |
| 🖐️ Spread | Spatial Bounds | Finger spread controls query volume (5m - 100m) |
| ✊ Fist | Object Filter | Grip strength filters object types (all → vehicles only) |
| 🔄 Rotation | Playback Speed | Palm rotation controls playback rate (0.1x - 3x) |
| 🤏 Finger Curl | Confidence | Average curl sets detection threshold (50% - 95%) |

## Demo Controls

- **Move mouse**: Control hand position
- **Press 1**: Open Palm gesture
- **Press 2**: Pinch gesture
- **Press 3**: Fist gesture
- **Press 4**: Spread gesture
- **Mouse position**: Controls palm orientation

## Technology Stack

- **Frontend**: React 18 + TypeScript
- **3D Graphics**: Three.js + React Three Fiber
- **Hand Tracking**: Simulated MediaPipe (21 landmarks)
- **Gesture Recognition**: Custom Kalman-filtered classifier
- **Query Engine**: Vector similarity search over embeddings
- **Data Generation**: Synthetic LiDAR point clouds, camera detections, IMU readings

## Architecture

```
Hand Tracking → Gesture Recognition → Query AST Builder
                                            ↓
                                    Vector Embedding
                                            ↓
                                    Similarity Search
                                            ↓
                                    Multi-Sensor Retrieval
                                            ↓
                                    3D Visualization
```

## Development

```bash
# Install dependencies
npm install

# Run development server
npm run dev

# Build for production
npm run build

# Preview production build
npm run preview
```

## Project Structure

```
src/
├── algorithms/
│   ├── gestureRecognition.ts  # Gesture classifier with Kalman filtering
│   ├── handTracking.ts        # Hand tracking integration
│   └── queryBuilder.ts        # Query AST and vector embedding
├── components/
│   ├── GesturePanel.tsx       # Gesture-to-query mapping UI
│   ├── HandVisualization.tsx  # Hand landmark visualization
│   ├── Header.tsx             # App header with metrics
│   ├── PointCloudVisualization.tsx  # 3D point cloud renderer
│   └── QueryDisplay.tsx       # Query AST and results display
├── data/
│   └── syntheticData.ts       # AV sensor data generation
├── types/
│   └── index.ts               # TypeScript type definitions
├── utils/
│   └── math.ts                # Mathematical utilities
└── App.tsx                    # Main application
```

## Performance

- **FPS**: 60fps real-time rendering
- **Latency**: <100ms gesture-to-query pipeline
- **Point Cloud**: 600-1500 points per frame
- **Query Execution**: <50ms vector similarity search

## Built by Delby AI

**Delby AI** builds sensor data platforms for autonomous vehicles, including:
- Energy harvesting smart gloves
- U-Net Transformer behavior prediction
- Real-time sensor fusion
- Petabyte-scale AV data infrastructure

Learn more at [delby.ai](https://delby.ai)

## License

MIT License - Built as a demo project by Delby AI
