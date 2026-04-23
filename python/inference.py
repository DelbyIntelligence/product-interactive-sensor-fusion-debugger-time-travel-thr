"""
Inference server for sensor fusion model

Features:
- REST API for single-frame inference
- WebSocket for real-time streaming
- Time-travel debugging support
- Model performance metrics
"""

from fastapi import FastAPI, WebSocket, WebSocketDisconnect, HTTPException, UploadFile, File
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
import torch
import torch.nn.functional as F
import numpy as np
import uvicorn
from pydantic import BaseModel
from typing import List, Dict, Optional, Tuple, Any
import json
import asyncio
from datetime import datetime
import logging
from pathlib import Path
import io
from PIL import Image

from model import create_model

# Configure logging with detailed formatting
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s',
    datefmt='%Y-%m-%d %H:%M:%S'
)
logger = logging.getLogger(__name__)

# Set library loggers to WARNING to reduce noise
logging.getLogger('uvicorn').setLevel(logging.WARNING)
logging.getLogger('fastapi').setLevel(logging.WARNING)

# Initialize FastAPI
app = FastAPI(
    title="Sensor Fusion Inference API",
    description="Real-time sensor fusion and time-travel debugging for autonomous vehicles",
    version="1.0.0"
)

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Global model instance
model = None
device = None
config = None


class SensorInput(BaseModel):
    """Input data for sensor fusion"""
    camera: Optional[List[List[List[float]]]] = None  # (3, H, W)
    lidar: Optional[List[List[float]]] = None  # (N, 4)
    radar: Optional[List[List[float]]] = None  # (M, 5)
    timestamp: Optional[float] = None
    frame_id: Optional[int] = None


class InferenceResponse(BaseModel):
    """Response from inference"""
    detections: List[Dict[str, Any]]  # Changed to Any to support mixed types
    temporal_score: float
    confidence: float
    processing_time_ms: float
    frame_id: Optional[int] = None
    timestamp: Optional[float] = None


class TimeSeriesInput(BaseModel):
    """Input for temporal analysis"""
    frames: List[SensorInput]


class ModelInfo(BaseModel):
    """Model information"""
    model_type: str
    num_parameters: int
    hidden_dim: int
    num_heads: int
    num_classes: int
    device: str
    loaded: bool


# Time-travel debugging state
class DebugSession:
    """Manages a time-travel debugging session"""

    def __init__(self, session_id: str):
        self.session_id = session_id
        self.frames = []
        self.max_frames = 1000
        self.current_frame = 0

    def add_frame(self, sensor_data, inference_result):
        """Add a frame to the session"""
        frame = {
            'timestamp': datetime.now().isoformat(),
            'frame_id': len(self.frames),
            'sensor_data': sensor_data,
            'inference_result': inference_result
        }
        self.frames.append(frame)

        # Keep only last N frames
        if len(self.frames) > self.max_frames:
            self.frames.pop(0)

    def get_frame(self, frame_id):
        """Get a specific frame"""
        if 0 <= frame_id < len(self.frames):
            return self.frames[frame_id]
        return None

    def get_frame_range(self, start, end):
        """Get a range of frames"""
        return self.frames[start:end]


# Active debug sessions
debug_sessions: Dict[str, DebugSession] = {}


def load_model(model_path: str, device_type: str = "cuda"):
    """Load trained model"""
    global model, device, config

    device = torch.device(device_type if torch.cuda.is_available() else "cpu")
    logger.info(f"Using device: {device}")

    # Load checkpoint
    checkpoint = torch.load(model_path, map_location=device)
    config = checkpoint.get('config', {})

    # Create model
    model = create_model(
        model_type=config.get('model_type', 'base'),
        hidden_dim=config.get('hidden_dim', 256),
        num_heads=config.get('num_heads', 8),
        num_classes=config.get('num_classes', 10)
    )

    # Load weights
    model.load_state_dict(checkpoint['model_state_dict'])
    model = model.to(device)
    model.eval()

    logger.info(f"Model loaded successfully from {model_path}")
    logger.info(f"Parameters: {sum(p.numel() for p in model.parameters()):,}")


def preprocess_camera(camera_data):
    """Preprocess camera input with validation"""
    try:
        if camera_data is None:
            raise ValueError("Camera data cannot be None")

        if isinstance(camera_data, list):
            camera = torch.tensor(camera_data, dtype=torch.float32)
        else:
            camera = camera_data

        # Validate shape
        if camera.ndim not in [3, 4]:
            raise ValueError(f"Camera data must be 3D or 4D, got {camera.ndim}D")

        # Ensure correct shape (batch, 3, H, W)
        if camera.ndim == 3:
            if camera.shape[0] != 3:
                raise ValueError(f"Camera must have 3 channels, got {camera.shape[0]}")
            camera = camera.unsqueeze(0)
        elif camera.shape[1] != 3:
            raise ValueError(f"Camera must have 3 channels, got {camera.shape[1]}")

        # Check for invalid values
        if torch.isnan(camera).any():
            logger.warning("Camera data contains NaN values, replacing with zeros")
            camera = torch.nan_to_num(camera, 0.0)
        if torch.isinf(camera).any():
            logger.warning("Camera data contains Inf values, clipping")
            camera = torch.clamp(camera, -1e6, 1e6)

        return camera.to(device)
    except Exception as e:
        logger.error(f"Camera preprocessing failed: {e}")
        raise HTTPException(status_code=400, detail=f"Invalid camera data: {str(e)}")


def preprocess_lidar(lidar_data, target_points=1024):
    """Preprocess LiDAR input with validation"""
    try:
        if lidar_data is None:
            raise ValueError("LiDAR data cannot be None")

        if isinstance(lidar_data, list):
            lidar = torch.tensor(lidar_data, dtype=torch.float32)
        else:
            lidar = lidar_data

        # Validate shape
        if lidar.ndim not in [2, 3]:
            raise ValueError(f"LiDAR data must be 2D or 3D, got {lidar.ndim}D")

        # Ensure correct shape (batch, N, 4)
        if lidar.ndim == 2:
            if lidar.shape[1] != 4:
                raise ValueError(f"LiDAR points must have 4 features, got {lidar.shape[1]}")
            lidar = lidar.unsqueeze(0)
        elif lidar.shape[2] != 4:
            raise ValueError(f"LiDAR points must have 4 features, got {lidar.shape[2]}")

        # Check for empty point cloud
        if lidar.shape[1] == 0:
            raise ValueError("LiDAR point cloud is empty")

        # Resample to target number of points
        if lidar.shape[1] != target_points:
            indices = torch.randint(0, lidar.shape[1], (target_points,))
            lidar = lidar[:, indices, :]

        # Check for invalid values
        if torch.isnan(lidar).any():
            logger.warning("LiDAR data contains NaN values, replacing with zeros")
            lidar = torch.nan_to_num(lidar, 0.0)
        if torch.isinf(lidar).any():
            logger.warning("LiDAR data contains Inf values, clipping")
            lidar = torch.clamp(lidar, -1e6, 1e6)

        return lidar.to(device)
    except Exception as e:
        logger.error(f"LiDAR preprocessing failed: {e}")
        raise HTTPException(status_code=400, detail=f"Invalid LiDAR data: {str(e)}")


def preprocess_radar(radar_data, target_points=32):
    """Preprocess radar input with validation"""
    try:
        if radar_data is None:
            raise ValueError("Radar data cannot be None")

        if isinstance(radar_data, list):
            radar = torch.tensor(radar_data, dtype=torch.float32)
        else:
            radar = radar_data

        # Validate shape
        if radar.ndim not in [2, 3]:
            raise ValueError(f"Radar data must be 2D or 3D, got {radar.ndim}D")

        # Ensure correct shape (batch, M, 5)
        if radar.ndim == 2:
            if radar.shape[1] != 5:
                raise ValueError(f"Radar targets must have 5 features, got {radar.shape[1]}")
            radar = radar.unsqueeze(0)
        elif radar.shape[2] != 5:
            raise ValueError(f"Radar targets must have 5 features, got {radar.shape[2]}")

        # Pad or truncate to target number of points
        if radar.shape[1] < target_points:
            padding = torch.zeros(1, target_points - radar.shape[1], 5, device=radar.device)
            radar = torch.cat([radar, padding], dim=1)
        elif radar.shape[1] > target_points:
            radar = radar[:, :target_points, :]

        # Check for invalid values
        if torch.isnan(radar).any():
            logger.warning("Radar data contains NaN values, replacing with zeros")
            radar = torch.nan_to_num(radar, 0.0)
        if torch.isinf(radar).any():
            logger.warning("Radar data contains Inf values, clipping")
            radar = torch.clamp(radar, -1e6, 1e6)

        return radar.to(device)
    except Exception as e:
        logger.error(f"Radar preprocessing failed: {e}")
        raise HTTPException(status_code=400, detail=f"Invalid radar data: {str(e)}")


def postprocess_output(output, threshold=0.5):
    """Postprocess model output to detections"""
    num_classes = config.get('num_classes', 10)

    # Get predictions
    detections_raw = output['detections'][0]  # Remove batch dim
    temporal_score = output['temporal_score'][0].item()

    # Parse class predictions
    class_logits = detections_raw[:num_classes]
    class_probs = torch.sigmoid(class_logits)
    bbox = detections_raw[num_classes:].cpu().numpy()

    # Get top class
    class_id = torch.argmax(class_probs).item()
    confidence = class_probs[class_id].item()

    detections = []
    if confidence > threshold:
        detection = {
            'class_id': class_id,
            'class_name': get_class_name(class_id),
            'confidence': confidence,
            'bbox': {
                'x1': float(bbox[0]),
                'y1': float(bbox[1]),
                'x2': float(bbox[2]),
                'y2': float(bbox[3])
            }
        }
        detections.append(detection)

    return detections, temporal_score, confidence


def get_class_name(class_id):
    """Get class name from ID"""
    class_names = [
        'vehicle', 'pedestrian', 'cyclist', 'traffic_light',
        'traffic_sign', 'road', 'sidewalk', 'building',
        'vegetation', 'obstacle'
    ]
    if 0 <= class_id < len(class_names):
        return class_names[class_id]
    return f'class_{class_id}'


@app.on_event("startup")
async def startup_event():
    """Load model on startup"""
    model_path = Path("python/models/best_model.pth")

    # Try to load pre-trained model
    if model_path.exists():
        try:
            load_model(str(model_path))
        except Exception as e:
            logger.warning(f"Could not load model: {e}")
            logger.info("Model will need to be trained first")
    else:
        logger.info("No trained model found. Please train a model first.")


@app.get("/")
async def root():
    """Root endpoint"""
    return {
        "service": "Sensor Fusion Inference API",
        "version": "1.0.0",
        "status": "running",
        "model_loaded": model is not None
    }


@app.get("/model/info", response_model=ModelInfo)
async def get_model_info():
    """Get model information"""
    if model is None:
        raise HTTPException(status_code=503, detail="Model not loaded")

    return ModelInfo(
        model_type=config.get('model_type', 'base'),
        num_parameters=sum(p.numel() for p in model.parameters()),
        hidden_dim=config.get('hidden_dim', 256),
        num_heads=config.get('num_heads', 8),
        num_classes=config.get('num_classes', 10),
        device=str(device),
        loaded=True
    )


@app.post("/inference", response_model=InferenceResponse)
async def run_inference(data: SensorInput):
    """Run inference on sensor data with comprehensive error handling"""
    if model is None:
        logger.error("Inference requested but model not loaded")
        raise HTTPException(
            status_code=503,
            detail="Model not loaded. Please train and load a model first."
        )

    try:
        start_time = datetime.now()
        logger.info(f"Starting inference for frame_id={data.frame_id}")

        # Validate inputs exist
        if data.camera is None and data.lidar is None and data.radar is None:
            raise HTTPException(
                status_code=400,
                detail="At least one sensor modality (camera, lidar, or radar) must be provided"
            )

        # Preprocess inputs (with built-in validation)
        camera = preprocess_camera(data.camera)
        lidar = preprocess_lidar(data.lidar)
        radar = preprocess_radar(data.radar)

        # Run inference
        with torch.no_grad():
            output = model(camera, lidar, radar)

        # Validate model output
        if 'detections' not in output or 'temporal_score' not in output:
            raise ValueError("Model output missing required fields")

        # Postprocess
        detections, temporal_score, confidence = postprocess_output(output)

        # Calculate processing time
        processing_time = (datetime.now() - start_time).total_seconds() * 1000

        logger.info(
            f"Inference complete: frame_id={data.frame_id}, "
            f"detections={len(detections)}, time={processing_time:.2f}ms"
        )

        return InferenceResponse(
            detections=detections,
            temporal_score=temporal_score,
            confidence=confidence,
            processing_time_ms=processing_time,
            frame_id=data.frame_id,
            timestamp=data.timestamp
        )

    except HTTPException:
        # Re-raise HTTP exceptions
        raise
    except ValueError as e:
        logger.error(f"Validation error: {e}")
        raise HTTPException(status_code=400, detail=f"Validation error: {str(e)}")
    except RuntimeError as e:
        logger.error(f"Runtime error during inference: {e}")
        raise HTTPException(status_code=500, detail=f"Inference failed: {str(e)}")
    except Exception as e:
        logger.error(f"Unexpected error during inference: {e}", exc_info=True)
        raise HTTPException(status_code=500, detail=f"Internal server error: {str(e)}")


@app.post("/inference/batch")
async def run_batch_inference(data: TimeSeriesInput):
    """Run inference on a batch of frames"""
    if model is None:
        raise HTTPException(status_code=503, detail="Model not loaded")

    results = []
    for frame_data in data.frames:
        result = await run_inference(frame_data)
        results.append(result)

    return {"results": results, "num_frames": len(results)}


@app.post("/debug/session/create")
async def create_debug_session():
    """Create a new time-travel debug session"""
    session_id = f"session_{datetime.now().strftime('%Y%m%d_%H%M%S')}"
    debug_sessions[session_id] = DebugSession(session_id)

    return {"session_id": session_id, "created_at": datetime.now().isoformat()}


@app.get("/debug/session/{session_id}/frames")
async def get_debug_frames(session_id: str, start: int = 0, end: Optional[int] = None):
    """Get frames from a debug session"""
    if session_id not in debug_sessions:
        raise HTTPException(status_code=404, detail="Session not found")

    session = debug_sessions[session_id]
    if end is None:
        end = len(session.frames)

    frames = session.get_frame_range(start, end)
    return {"session_id": session_id, "frames": frames, "total_frames": len(session.frames)}


@app.get("/debug/session/{session_id}/frame/{frame_id}")
async def get_debug_frame(session_id: str, frame_id: int):
    """Get a specific frame from debug session"""
    if session_id not in debug_sessions:
        raise HTTPException(status_code=404, detail="Session not found")

    session = debug_sessions[session_id]
    frame = session.get_frame(frame_id)

    if frame is None:
        raise HTTPException(status_code=404, detail="Frame not found")

    return frame


@app.websocket("/ws/inference")
async def websocket_inference(websocket: WebSocket):
    """WebSocket endpoint for real-time inference"""
    await websocket.accept()
    logger.info("WebSocket connection established")

    # Create debug session for this connection
    session_id = f"ws_session_{datetime.now().strftime('%Y%m%d_%H%M%S_%f')}"
    debug_sessions[session_id] = DebugSession(session_id)

    try:
        while True:
            # Receive data
            data = await websocket.receive_json()

            # Parse input
            sensor_input = SensorInput(**data)

            # Run inference
            result = await run_inference(sensor_input)

            # Add to debug session
            debug_sessions[session_id].add_frame(data, result.dict())

            # Send result
            response = result.dict()
            response['session_id'] = session_id
            await websocket.send_json(response)

    except WebSocketDisconnect:
        logger.info(f"WebSocket disconnected. Session: {session_id}")
    except Exception as e:
        logger.error(f"WebSocket error: {e}")
        await websocket.close()


@app.get("/health")
async def health_check():
    """Health check endpoint"""
    return {
        "status": "healthy",
        "model_loaded": model is not None,
        "device": str(device) if device else None,
        "active_sessions": len(debug_sessions)
    }


@app.post("/model/load")
async def load_model_endpoint(model_path: str):
    """Load a model from a given path"""
    try:
        load_model(model_path)
        return {"status": "success", "model_path": model_path}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


if __name__ == "__main__":
    import argparse

    parser = argparse.ArgumentParser(description="Sensor Fusion Inference Server")
    parser.add_argument("--host", type=str, default="0.0.0.0")
    parser.add_argument("--port", type=int, default=8000)
    parser.add_argument("--model-path", type=str, default="python/models/best_model.pth")
    parser.add_argument("--reload", action="store_true")

    args = parser.parse_args()

    # Load model if path provided
    if Path(args.model_path).exists():
        load_model(args.model_path)

    # Start server
    uvicorn.run(
        "inference:app",
        host=args.host,
        port=args.port,
        reload=args.reload
    )
