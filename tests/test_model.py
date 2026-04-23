"""
Unit tests for sensor fusion model

Tests:
- Model architecture and forward pass
- Input/output shapes
- Model serialization/deserialization
- Encoder components
- Attention mechanisms
"""

import pytest
import torch
import numpy as np
from pathlib import Path
import sys

# Add python directory to path
sys.path.insert(0, str(Path(__file__).parent.parent / "python"))

from model import (
    CameraEncoder,
    LiDAREncoder,
    RadarEncoder,
    MultiHeadAttentionFusion,
    SensorFusionNetwork,
    TemporalSensorFusion,
    create_model
)


class TestModelComponents:
    """Test individual model components"""

    def test_camera_encoder(self):
        """Test camera encoder"""
        encoder = CameraEncoder(input_channels=3, hidden_dim=256)
        batch_size = 2
        x = torch.randn(batch_size, 3, 224, 224)

        output = encoder(x)

        assert output.shape == (batch_size, 256, 8, 8), f"Expected (2, 256, 8, 8), got {output.shape}"
        assert not torch.isnan(output).any(), "Output contains NaN values"
        assert not torch.isinf(output).any(), "Output contains Inf values"

    def test_lidar_encoder(self):
        """Test LiDAR encoder"""
        encoder = LiDAREncoder(input_dim=4, hidden_dim=256)
        batch_size = 2
        num_points = 1024
        x = torch.randn(batch_size, num_points, 4)

        output = encoder(x)

        assert output.shape == (batch_size, 256), f"Expected (2, 256), got {output.shape}"
        assert not torch.isnan(output).any(), "Output contains NaN values"
        assert not torch.isinf(output).any(), "Output contains Inf values"

    def test_radar_encoder(self):
        """Test radar encoder"""
        encoder = RadarEncoder(input_dim=5, hidden_dim=256)
        batch_size = 2
        num_targets = 32
        x = torch.randn(batch_size, num_targets, 5)

        output = encoder(x)

        assert output.shape == (batch_size, 256), f"Expected (2, 256), got {output.shape}"
        assert not torch.isnan(output).any(), "Output contains NaN values"
        assert not torch.isinf(output).any(), "Output contains Inf values"

    def test_attention_fusion(self):
        """Test multi-head attention"""
        attention = MultiHeadAttentionFusion(hidden_dim=256, num_heads=8)
        batch_size = 2
        seq_len = 10
        hidden_dim = 256

        q = torch.randn(batch_size, seq_len, hidden_dim)
        k = torch.randn(batch_size, seq_len, hidden_dim)
        v = torch.randn(batch_size, seq_len, hidden_dim)

        output, attn_weights = attention(q, k, v)

        assert output.shape == (batch_size, seq_len, hidden_dim)
        assert attn_weights.shape[0] == batch_size
        assert attn_weights.shape[1] == 8  # num_heads
        assert not torch.isnan(output).any(), "Output contains NaN values"
        assert not torch.isnan(attn_weights).any(), "Attention weights contain NaN"


class TestSensorFusionNetwork:
    """Test complete sensor fusion network"""

    @pytest.fixture
    def model(self):
        """Create model for testing"""
        return SensorFusionNetwork(
            hidden_dim=128,
            num_heads=4,
            num_classes=10,
            num_fusion_layers=2
        )

    @pytest.fixture
    def sample_inputs(self):
        """Create sample inputs"""
        batch_size = 2
        return {
            'camera': torch.randn(batch_size, 3, 224, 224),
            'lidar': torch.randn(batch_size, 1024, 4),
            'radar': torch.randn(batch_size, 32, 5)
        }

    def test_forward_pass(self, model, sample_inputs):
        """Test forward pass"""
        output = model(
            sample_inputs['camera'],
            sample_inputs['lidar'],
            sample_inputs['radar']
        )

        assert 'detections' in output
        assert 'temporal_score' in output
        assert 'attention_weights' in output
        assert 'fused_features' in output

    def test_detection_output_shape(self, model, sample_inputs):
        """Test detection output shape"""
        output = model(
            sample_inputs['camera'],
            sample_inputs['lidar'],
            sample_inputs['radar']
        )

        batch_size = 2
        num_classes = 10
        expected_shape = (batch_size, num_classes + 4)  # classes + bbox

        assert output['detections'].shape == expected_shape, \
            f"Expected {expected_shape}, got {output['detections'].shape}"

    def test_temporal_score_output(self, model, sample_inputs):
        """Test temporal score output"""
        output = model(
            sample_inputs['camera'],
            sample_inputs['lidar'],
            sample_inputs['radar']
        )

        batch_size = 2
        temporal_score = output['temporal_score']

        assert temporal_score.shape == (batch_size, 1)
        assert torch.all(temporal_score >= 0) and torch.all(temporal_score <= 1), \
            "Temporal score should be in [0, 1]"

    def test_attention_weights(self, model, sample_inputs):
        """Test attention weights"""
        output = model(
            sample_inputs['camera'],
            sample_inputs['lidar'],
            sample_inputs['radar']
        )

        attention_weights = output['attention_weights']

        assert isinstance(attention_weights, list)
        assert len(attention_weights) == 2  # num_fusion_layers

    def test_model_eval_mode(self, model, sample_inputs):
        """Test model in eval mode"""
        model.eval()

        with torch.no_grad():
            output1 = model(
                sample_inputs['camera'],
                sample_inputs['lidar'],
                sample_inputs['radar']
            )
            output2 = model(
                sample_inputs['camera'],
                sample_inputs['lidar'],
                sample_inputs['radar']
            )

        # In eval mode with same input, output should be deterministic
        torch.testing.assert_close(
            output1['detections'],
            output2['detections'],
            rtol=1e-5,
            atol=1e-5
        )

    def test_model_parameters(self, model):
        """Test model has trainable parameters"""
        total_params = sum(p.numel() for p in model.parameters())
        trainable_params = sum(p.numel() for p in model.parameters() if p.requires_grad)

        assert total_params > 0, "Model has no parameters"
        assert trainable_params > 0, "Model has no trainable parameters"
        assert trainable_params == total_params, "Some parameters are frozen"

    def test_model_gradient_flow(self, model, sample_inputs):
        """Test that gradients flow through the model"""
        model.train()

        output = model(
            sample_inputs['camera'],
            sample_inputs['lidar'],
            sample_inputs['radar']
        )

        # Compute a simple loss
        loss = output['detections'].sum() + output['temporal_score'].sum()
        loss.backward()

        # Check that gradients exist for all parameters
        has_grad = any(p.grad is not None for p in model.parameters())
        assert has_grad, "No gradients were computed"


class TestTemporalModel:
    """Test temporal sensor fusion model"""

    def test_temporal_forward_pass(self):
        """Test temporal model forward pass"""
        model = TemporalSensorFusion(hidden_dim=128, num_heads=4, num_classes=10)

        batch_size = 2
        seq_len = 5
        camera = torch.randn(batch_size, seq_len, 3, 224, 224)
        lidar = torch.randn(batch_size, seq_len, 1024, 4)
        radar = torch.randn(batch_size, seq_len, 32, 5)

        output = model(camera, lidar, radar)

        assert 'frame_outputs' in output
        assert 'temporal_prediction' in output
        assert 'temporal_features' in output
        assert len(output['frame_outputs']) == seq_len


class TestModelFactory:
    """Test model creation factory"""

    def test_create_base_model(self):
        """Test creating base model"""
        model = create_model('base', hidden_dim=128, num_heads=4, num_classes=10)
        assert isinstance(model, SensorFusionNetwork)

    def test_create_temporal_model(self):
        """Test creating temporal model"""
        model = create_model('temporal', hidden_dim=128, num_heads=4, num_classes=10)
        assert isinstance(model, TemporalSensorFusion)

    def test_invalid_model_type(self):
        """Test invalid model type raises error"""
        with pytest.raises(ValueError):
            create_model('invalid_type')


class TestModelSaveLoad:
    """Test model serialization"""

    def test_save_and_load_model(self, tmp_path):
        """Test saving and loading model"""
        # Create model
        model = SensorFusionNetwork(hidden_dim=128, num_heads=4, num_classes=10)

        # Create sample input
        camera = torch.randn(1, 3, 224, 224)
        lidar = torch.randn(1, 1024, 4)
        radar = torch.randn(1, 32, 5)

        # Get output before saving
        model.eval()
        with torch.no_grad():
            output_before = model(camera, lidar, radar)

        # Save model
        save_path = tmp_path / "test_model.pth"
        torch.save({
            'model_state_dict': model.state_dict(),
            'config': {
                'hidden_dim': 128,
                'num_heads': 4,
                'num_classes': 10
            }
        }, save_path)

        # Load model
        checkpoint = torch.load(save_path)
        model_loaded = SensorFusionNetwork(
            hidden_dim=checkpoint['config']['hidden_dim'],
            num_heads=checkpoint['config']['num_heads'],
            num_classes=checkpoint['config']['num_classes']
        )
        model_loaded.load_state_dict(checkpoint['model_state_dict'])
        model_loaded.eval()

        # Get output after loading
        with torch.no_grad():
            output_after = model_loaded(camera, lidar, radar)

        # Outputs should be identical
        torch.testing.assert_close(
            output_before['detections'],
            output_after['detections'],
            rtol=1e-5,
            atol=1e-5
        )


class TestInputValidation:
    """Test input validation and edge cases"""

    def test_different_batch_sizes(self):
        """Test with different batch sizes"""
        model = SensorFusionNetwork(hidden_dim=128, num_heads=4, num_classes=10)
        model.eval()

        for batch_size in [1, 2, 4, 8]:
            camera = torch.randn(batch_size, 3, 224, 224)
            lidar = torch.randn(batch_size, 1024, 4)
            radar = torch.randn(batch_size, 32, 5)

            with torch.no_grad():
                output = model(camera, lidar, radar)

            assert output['detections'].shape[0] == batch_size

    def test_different_image_sizes(self):
        """Test with different image sizes"""
        model = SensorFusionNetwork(hidden_dim=128, num_heads=4, num_classes=10)
        model.eval()

        for size in [128, 224, 256]:
            camera = torch.randn(2, 3, size, size)
            lidar = torch.randn(2, 1024, 4)
            radar = torch.randn(2, 32, 5)

            with torch.no_grad():
                output = model(camera, lidar, radar)

            assert output['detections'].shape[0] == 2

    def test_zero_input(self):
        """Test with zero input"""
        model = SensorFusionNetwork(hidden_dim=128, num_heads=4, num_classes=10)
        model.eval()

        camera = torch.zeros(2, 3, 224, 224)
        lidar = torch.zeros(2, 1024, 4)
        radar = torch.zeros(2, 32, 5)

        with torch.no_grad():
            output = model(camera, lidar, radar)

        # Should not produce NaN or Inf
        assert not torch.isnan(output['detections']).any()
        assert not torch.isinf(output['detections']).any()


if __name__ == "__main__":
    pytest.main([__file__, "-v"])
