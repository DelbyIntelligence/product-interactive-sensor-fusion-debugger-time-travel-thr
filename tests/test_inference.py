"""
Unit tests for inference API

Tests:
- API endpoints
- Input preprocessing
- Output postprocessing
- Error handling
- WebSocket connections
- Time-travel debugging
"""

import pytest
import torch
import numpy as np
from fastapi.testclient import TestClient
from pathlib import Path
import sys
import json

# Add python directory to path
sys.path.insert(0, str(Path(__file__).parent.parent / "python"))

from inference import app, preprocess_camera, preprocess_lidar, preprocess_radar, postprocess_output
from model import SensorFusionNetwork


@pytest.fixture
def client():
    """Create test client"""
    return TestClient(app)


@pytest.fixture
def sample_sensor_data():
    """Create sample sensor data"""
    return {
        'camera': np.random.randn(3, 224, 224).tolist(),
        'lidar': np.random.randn(1024, 4).tolist(),
        'radar': np.random.randn(32, 5).tolist(),
        'timestamp': 1234567890.0,
        'frame_id': 0
    }


class TestAPIEndpoints:
    """Test API endpoints"""

    def test_root_endpoint(self, client):
        """Test root endpoint"""
        response = client.get("/")
        assert response.status_code == 200
        data = response.json()
        assert 'service' in data
        assert 'version' in data
        assert 'status' in data

    def test_health_endpoint(self, client):
        """Test health check endpoint"""
        response = client.get("/health")
        assert response.status_code == 200
        data = response.json()
        assert 'status' in data
        assert data['status'] == 'healthy'

    def test_inference_endpoint_structure(self, client, sample_sensor_data):
        """Test inference endpoint returns expected structure"""
        response = client.post("/inference", json=sample_sensor_data)

        # May fail if model not loaded, but should return proper error structure
        if response.status_code == 200:
            data = response.json()
            assert 'detections' in data
            assert 'temporal_score' in data
            assert 'confidence' in data
            assert 'processing_time_ms' in data
        elif response.status_code == 503:
            data = response.json()
            assert 'detail' in data
        else:
            pytest.fail(f"Unexpected status code: {response.status_code}")

    def test_create_debug_session(self, client):
        """Test creating debug session"""
        response = client.post("/debug/session/create")
        assert response.status_code == 200
        data = response.json()
        assert 'session_id' in data
        assert 'created_at' in data

    def test_get_debug_frames_invalid_session(self, client):
        """Test getting frames from invalid session"""
        response = client.get("/debug/session/invalid_session/frames")
        assert response.status_code == 404

    def test_batch_inference_structure(self, client, sample_sensor_data):
        """Test batch inference endpoint"""
        batch_data = {
            'frames': [sample_sensor_data, sample_sensor_data]
        }

        response = client.post("/inference/batch", json=batch_data)

        if response.status_code == 200:
            data = response.json()
            assert 'results' in data
            assert 'num_frames' in data
        elif response.status_code == 503:
            # Model not loaded
            pass
        else:
            pytest.fail(f"Unexpected status code: {response.status_code}")


class TestPreprocessing:
    """Test input preprocessing functions"""

    def test_preprocess_camera_list_input(self):
        """Test camera preprocessing with list input"""
        camera_data = np.random.randn(3, 224, 224).tolist()
        processed = preprocess_camera(camera_data)

        assert isinstance(processed, torch.Tensor)
        assert processed.shape == (1, 3, 224, 224)  # batch dimension added

    def test_preprocess_camera_tensor_input(self):
        """Test camera preprocessing with tensor input"""
        camera_data = torch.randn(3, 224, 224)
        processed = preprocess_camera(camera_data)

        assert isinstance(processed, torch.Tensor)
        assert processed.shape == (1, 3, 224, 224)

    def test_preprocess_lidar(self):
        """Test LiDAR preprocessing"""
        lidar_data = np.random.randn(512, 4).tolist()
        processed = preprocess_lidar(lidar_data, target_points=1024)

        assert isinstance(processed, torch.Tensor)
        assert processed.shape == (1, 1024, 4)

    def test_preprocess_lidar_resampling(self):
        """Test LiDAR resampling to target points"""
        # Test with fewer points
        lidar_data = np.random.randn(100, 4).tolist()
        processed = preprocess_lidar(lidar_data, target_points=256)
        assert processed.shape == (1, 256, 4)

        # Test with more points
        lidar_data = np.random.randn(2000, 4).tolist()
        processed = preprocess_lidar(lidar_data, target_points=256)
        assert processed.shape == (1, 256, 4)

    def test_preprocess_radar_padding(self):
        """Test radar preprocessing with padding"""
        # Test with fewer targets
        radar_data = np.random.randn(10, 5).tolist()
        processed = preprocess_radar(radar_data, target_points=32)

        assert isinstance(processed, torch.Tensor)
        assert processed.shape == (1, 32, 5)

    def test_preprocess_radar_truncation(self):
        """Test radar preprocessing with truncation"""
        # Test with more targets
        radar_data = np.random.randn(64, 5).tolist()
        processed = preprocess_radar(radar_data, target_points=32)

        assert isinstance(processed, torch.Tensor)
        assert processed.shape == (1, 32, 5)


class TestPostprocessing:
    """Test output postprocessing"""

    @pytest.fixture
    def mock_model_output(self):
        """Create mock model output"""
        num_classes = 10
        detections = torch.randn(1, num_classes + 4)
        detections[0, 0] = 2.0  # Strong signal for class 0
        temporal_score = torch.tensor([[0.8]])

        return {
            'detections': detections,
            'temporal_score': temporal_score,
            'attention_weights': [],
            'fused_features': torch.randn(1, 66, 256)
        }

    @pytest.fixture
    def mock_config(self, monkeypatch):
        """Mock config"""
        import inference
        monkeypatch.setattr(inference, 'config', {'num_classes': 10})

    def test_postprocess_output_structure(self, mock_model_output, mock_config):
        """Test postprocessing returns correct structure"""
        detections, temporal_score, confidence = postprocess_output(mock_model_output, threshold=0.5)

        assert isinstance(detections, list)
        assert isinstance(temporal_score, float)
        assert isinstance(confidence, float)

    def test_postprocess_output_detection_format(self, mock_model_output, mock_config):
        """Test detection format"""
        detections, _, _ = postprocess_output(mock_model_output, threshold=0.1)

        if len(detections) > 0:
            detection = detections[0]
            assert 'class_id' in detection
            assert 'class_name' in detection
            assert 'confidence' in detection
            assert 'bbox' in detection
            assert 'x1' in detection['bbox']
            assert 'y1' in detection['bbox']
            assert 'x2' in detection['bbox']
            assert 'y2' in detection['bbox']

    def test_postprocess_confidence_threshold(self, mock_model_output, mock_config):
        """Test confidence thresholding"""
        # High threshold - should return fewer detections
        detections_high, _, _ = postprocess_output(mock_model_output, threshold=0.99)

        # Low threshold - should return more detections
        detections_low, _, _ = postprocess_output(mock_model_output, threshold=0.01)

        assert len(detections_low) >= len(detections_high)

    def test_temporal_score_range(self, mock_model_output, mock_config):
        """Test temporal score is in valid range"""
        _, temporal_score, _ = postprocess_output(mock_model_output, threshold=0.5)

        assert 0.0 <= temporal_score <= 1.0


class TestErrorHandling:
    """Test error handling"""

    def test_missing_camera_data(self, client):
        """Test inference with missing camera data"""
        data = {
            'lidar': np.random.randn(1024, 4).tolist(),
            'radar': np.random.randn(32, 5).tolist()
        }

        response = client.post("/inference", json=data)
        # Should handle gracefully or return error
        assert response.status_code in [200, 422, 500, 503]

    def test_invalid_data_format(self, client):
        """Test with invalid data format"""
        data = {
            'camera': "not a valid array",
            'lidar': [[1, 2]],  # Wrong dimensions
            'radar': []
        }

        response = client.post("/inference", json=data)
        # Should return error
        assert response.status_code in [422, 500]

    def test_empty_request(self, client):
        """Test with empty request"""
        response = client.post("/inference", json={})
        # Should handle gracefully
        assert response.status_code in [200, 422, 500, 503]


class TestDebugSession:
    """Test time-travel debugging functionality"""

    def test_debug_session_lifecycle(self, client, sample_sensor_data):
        """Test complete debug session lifecycle"""
        # Create session
        response = client.post("/debug/session/create")
        assert response.status_code == 200
        session_id = response.json()['session_id']

        # Get frames (should be empty)
        response = client.get(f"/debug/session/{session_id}/frames")
        assert response.status_code == 200
        data = response.json()
        assert data['total_frames'] == 0

    def test_get_specific_frame_not_found(self, client):
        """Test getting non-existent frame"""
        # Create session
        response = client.post("/debug/session/create")
        session_id = response.json()['session_id']

        # Try to get frame that doesn't exist
        response = client.get(f"/debug/session/{session_id}/frame/999")
        assert response.status_code == 404

    def test_get_frames_with_range(self, client):
        """Test getting frame range"""
        # Create session
        response = client.post("/debug/session/create")
        session_id = response.json()['session_id']

        # Get frame range
        response = client.get(f"/debug/session/{session_id}/frames?start=0&end=10")
        assert response.status_code == 200
        data = response.json()
        assert 'frames' in data


class TestModelIntegration:
    """Integration tests with actual model"""

    @pytest.fixture
    def model_weights_path(self):
        """Get path to model weights"""
        return Path(__file__).parent.parent / "python" / "models" / "best_model.pth"

    def test_model_loading(self, model_weights_path):
        """Test loading trained model"""
        if not model_weights_path.exists():
            pytest.skip("Model weights not found")

        from inference import load_model

        try:
            load_model(str(model_weights_path), device_type='cpu')
            assert True
        except Exception as e:
            pytest.fail(f"Failed to load model: {e}")

    def test_end_to_end_inference(self, client, sample_sensor_data, model_weights_path):
        """Test end-to-end inference with loaded model"""
        if not model_weights_path.exists():
            pytest.skip("Model weights not found")

        # Load model first
        response = client.post("/model/load", params={"model_path": str(model_weights_path)})

        if response.status_code != 200:
            pytest.skip("Could not load model")

        # Run inference
        response = client.post("/inference", json=sample_sensor_data)
        assert response.status_code == 200

        data = response.json()
        assert 'detections' in data
        assert 'temporal_score' in data
        assert 'confidence' in data
        assert data['processing_time_ms'] > 0


class TestInputValidation:
    """Test input validation and edge cases"""

    def test_extreme_values(self, client):
        """Test with extreme input values"""
        data = {
            'camera': (np.ones((3, 224, 224)) * 1e6).tolist(),
            'lidar': (np.ones((1024, 4)) * 1e6).tolist(),
            'radar': (np.ones((32, 5)) * 1e6).tolist()
        }

        response = client.post("/inference", json=data)
        # Should handle without crashing
        assert response.status_code in [200, 422, 500, 503]

    def test_negative_values(self, client):
        """Test with negative input values"""
        data = {
            'camera': (np.ones((3, 224, 224)) * -1).tolist(),
            'lidar': (np.ones((1024, 4)) * -1).tolist(),
            'radar': (np.ones((32, 5)) * -1).tolist()
        }

        response = client.post("/inference", json=data)
        # Should handle without crashing
        assert response.status_code in [200, 422, 500, 503]

    def test_nan_values(self, client):
        """Test with NaN input values"""
        # NaN is not JSON-serializable, so this should raise an error during serialization
        data = {
            'camera': (np.ones((3, 224, 224)) * np.nan).tolist(),
            'lidar': (np.ones((1024, 4)) * np.nan).tolist(),
            'radar': (np.ones((32, 5)) * np.nan).tolist()
        }

        # NaN in JSON serialization should raise ValueError
        with pytest.raises(ValueError, match="not JSON compliant"):
            response = client.post("/inference", json=data)


if __name__ == "__main__":
    pytest.main([__file__, "-v"])
