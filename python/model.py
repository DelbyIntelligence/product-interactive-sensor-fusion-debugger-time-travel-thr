"""
Sensor Fusion Neural Network for Autonomous Vehicle Perception

This implements a multi-modal sensor fusion architecture that combines:
- Camera images (RGB)
- LiDAR point clouds
- Radar data

Architecture: Multi-Head Attention-based Fusion with separate encoders for each modality
"""

import torch
import torch.nn as nn
import torch.nn.functional as F
from typing import Dict, Tuple, Optional
import numpy as np


class CameraEncoder(nn.Module):
    """Encodes RGB camera images into feature representations"""

    def __init__(self, input_channels=3, hidden_dim=256):
        super().__init__()
        # ResNet-style encoder
        self.conv1 = nn.Conv2d(input_channels, 64, kernel_size=7, stride=2, padding=3)
        self.bn1 = nn.BatchNorm2d(64)
        self.conv2 = nn.Conv2d(64, 128, kernel_size=3, stride=2, padding=1)
        self.bn2 = nn.BatchNorm2d(128)
        self.conv3 = nn.Conv2d(128, 256, kernel_size=3, stride=2, padding=1)
        self.bn3 = nn.BatchNorm2d(256)
        self.conv4 = nn.Conv2d(256, hidden_dim, kernel_size=3, stride=2, padding=1)
        self.bn4 = nn.BatchNorm2d(hidden_dim)

        self.pool = nn.AdaptiveAvgPool2d((8, 8))

    def forward(self, x):
        """
        Args:
            x: (batch, 3, H, W) RGB images
        Returns:
            features: (batch, hidden_dim, 8, 8)
        """
        x = F.relu(self.bn1(self.conv1(x)))
        x = F.relu(self.bn2(self.conv2(x)))
        x = F.relu(self.bn3(self.conv3(x)))
        x = F.relu(self.bn4(self.conv4(x)))
        x = self.pool(x)
        return x


class LiDAREncoder(nn.Module):
    """Encodes LiDAR point clouds using PointNet-style architecture"""

    def __init__(self, input_dim=4, hidden_dim=256):
        super().__init__()
        # PointNet architecture for point cloud processing
        self.mlp1 = nn.Sequential(
            nn.Linear(input_dim, 64),
            nn.BatchNorm1d(64),
            nn.ReLU(),
            nn.Linear(64, 128),
            nn.BatchNorm1d(128),
            nn.ReLU()
        )

        self.mlp2 = nn.Sequential(
            nn.Linear(128, 256),
            nn.BatchNorm1d(256),
            nn.ReLU(),
            nn.Linear(256, hidden_dim),
            nn.BatchNorm1d(hidden_dim),
            nn.ReLU()
        )

    def forward(self, x):
        """
        Args:
            x: (batch, num_points, 4) point cloud [x, y, z, intensity]
        Returns:
            features: (batch, hidden_dim)
        """
        batch_size = x.shape[0]

        # Process points through MLP
        x = x.reshape(-1, x.shape[-1])  # (batch * num_points, 4)
        x = self.mlp1(x)  # (batch * num_points, 128)

        x = x.reshape(batch_size, -1, 128)  # (batch, num_points, 128)

        # Max pooling across points (permutation invariant)
        x = torch.max(x, dim=1)[0]  # (batch, 128)

        # Second MLP
        x = self.mlp2(x)  # (batch, hidden_dim)

        return x


class RadarEncoder(nn.Module):
    """Encodes radar data (range, velocity, angle)"""

    def __init__(self, input_dim=5, hidden_dim=256):
        super().__init__()
        # MLP for radar feature extraction
        self.mlp = nn.Sequential(
            nn.Linear(input_dim, 128),
            nn.BatchNorm1d(128),
            nn.ReLU(),
            nn.Dropout(0.1),
            nn.Linear(128, 256),
            nn.BatchNorm1d(256),
            nn.ReLU(),
            nn.Dropout(0.1),
            nn.Linear(256, hidden_dim),
            nn.BatchNorm1d(hidden_dim),
            nn.ReLU()
        )

    def forward(self, x):
        """
        Args:
            x: (batch, num_targets, 5) radar targets [range, azimuth, elevation, velocity, rcs]
        Returns:
            features: (batch, hidden_dim)
        """
        batch_size = x.shape[0]

        # Process each target through MLP then aggregate
        x = x.reshape(-1, x.shape[-1])  # (batch * num_targets, 5)
        x = self.mlp(x)  # (batch * num_targets, hidden_dim)

        x = x.reshape(batch_size, -1, x.shape[-1])  # (batch, num_targets, hidden_dim)

        # Average pooling across targets
        x = torch.mean(x, dim=1)  # (batch, hidden_dim)

        return x


class MultiHeadAttentionFusion(nn.Module):
    """Multi-head attention mechanism for fusing sensor modalities"""

    def __init__(self, hidden_dim=256, num_heads=8, dropout=0.1):
        super().__init__()
        self.hidden_dim = hidden_dim
        self.num_heads = num_heads
        self.head_dim = hidden_dim // num_heads

        assert hidden_dim % num_heads == 0, "hidden_dim must be divisible by num_heads"

        self.q_linear = nn.Linear(hidden_dim, hidden_dim)
        self.k_linear = nn.Linear(hidden_dim, hidden_dim)
        self.v_linear = nn.Linear(hidden_dim, hidden_dim)

        self.dropout = nn.Dropout(dropout)
        self.out_linear = nn.Linear(hidden_dim, hidden_dim)

    def forward(self, query, key, value, mask=None):
        """
        Args:
            query, key, value: (batch, seq_len, hidden_dim)
            mask: optional attention mask
        Returns:
            output: (batch, seq_len, hidden_dim)
            attention_weights: (batch, num_heads, seq_len, seq_len)
        """
        batch_size = query.shape[0]

        # Linear projections
        Q = self.q_linear(query)  # (batch, seq_len, hidden_dim)
        K = self.k_linear(key)
        V = self.v_linear(value)

        # Reshape for multi-head attention
        Q = Q.view(batch_size, -1, self.num_heads, self.head_dim).transpose(1, 2)
        K = K.view(batch_size, -1, self.num_heads, self.head_dim).transpose(1, 2)
        V = V.view(batch_size, -1, self.num_heads, self.head_dim).transpose(1, 2)

        # Scaled dot-product attention
        scores = torch.matmul(Q, K.transpose(-2, -1)) / np.sqrt(self.head_dim)

        if mask is not None:
            scores = scores.masked_fill(mask == 0, -1e9)

        attention_weights = F.softmax(scores, dim=-1)
        attention_weights = self.dropout(attention_weights)

        # Apply attention to values
        context = torch.matmul(attention_weights, V)

        # Concatenate heads
        context = context.transpose(1, 2).contiguous().view(batch_size, -1, self.hidden_dim)

        # Final linear projection
        output = self.out_linear(context)

        return output, attention_weights


class SensorFusionNetwork(nn.Module):
    """
    Complete sensor fusion network with multi-modal encoders and attention fusion

    Outputs:
        - Object detection boxes
        - Semantic segmentation
        - Temporal consistency scores
    """

    def __init__(
        self,
        hidden_dim=256,
        num_heads=8,
        num_classes=10,
        num_fusion_layers=3,
        dropout=0.1
    ):
        super().__init__()

        # Modality encoders
        self.camera_encoder = CameraEncoder(hidden_dim=hidden_dim)
        self.lidar_encoder = LiDAREncoder(hidden_dim=hidden_dim)
        self.radar_encoder = RadarEncoder(hidden_dim=hidden_dim)

        # Positional embeddings for each modality
        self.camera_pos_embed = nn.Parameter(torch.randn(1, 64, hidden_dim))
        self.lidar_pos_embed = nn.Parameter(torch.randn(1, 1, hidden_dim))
        self.radar_pos_embed = nn.Parameter(torch.randn(1, 1, hidden_dim))

        # Fusion layers (transformer-style)
        self.fusion_layers = nn.ModuleList([
            nn.ModuleDict({
                'attention': MultiHeadAttentionFusion(hidden_dim, num_heads, dropout),
                'feed_forward': nn.Sequential(
                    nn.Linear(hidden_dim, hidden_dim * 4),
                    nn.ReLU(),
                    nn.Dropout(dropout),
                    nn.Linear(hidden_dim * 4, hidden_dim),
                    nn.Dropout(dropout)
                ),
                'norm1': nn.LayerNorm(hidden_dim),
                'norm2': nn.LayerNorm(hidden_dim)
            })
            for _ in range(num_fusion_layers)
        ])

        # Output heads
        self.detection_head = nn.Sequential(
            nn.Linear(hidden_dim, 512),
            nn.ReLU(),
            nn.Dropout(0.2),
            nn.Linear(512, num_classes + 4)  # class logits + bbox coords
        )

        self.temporal_consistency_head = nn.Sequential(
            nn.Linear(hidden_dim, 128),
            nn.ReLU(),
            nn.Linear(128, 1),
            nn.Sigmoid()
        )

    def forward(self, camera_input, lidar_input, radar_input):
        """
        Args:
            camera_input: (batch, 3, H, W)
            lidar_input: (batch, num_points, 4)
            radar_input: (batch, num_targets, 5)

        Returns:
            dict with:
                - detections: (batch, num_classes + 4)
                - temporal_score: (batch, 1)
                - attention_weights: attention visualization data
        """
        batch_size = camera_input.shape[0]

        # Encode each modality
        camera_features = self.camera_encoder(camera_input)  # (batch, hidden_dim, 8, 8)
        camera_features = camera_features.flatten(2).transpose(1, 2)  # (batch, 64, hidden_dim)
        camera_features = camera_features + self.camera_pos_embed

        lidar_features = self.lidar_encoder(lidar_input)  # (batch, hidden_dim)
        lidar_features = lidar_features.unsqueeze(1) + self.lidar_pos_embed  # (batch, 1, hidden_dim)

        radar_features = self.radar_encoder(radar_input)  # (batch, hidden_dim)
        radar_features = radar_features.unsqueeze(1) + self.radar_pos_embed  # (batch, 1, hidden_dim)

        # Concatenate all modalities
        fused_features = torch.cat([camera_features, lidar_features, radar_features], dim=1)
        # (batch, 66, hidden_dim) - 64 camera + 1 lidar + 1 radar

        # Apply fusion layers
        attention_maps = []
        for layer in self.fusion_layers:
            # Self-attention
            attended, attn_weights = layer['attention'](
                fused_features, fused_features, fused_features
            )
            fused_features = layer['norm1'](fused_features + attended)

            # Feed-forward
            ff_output = layer['feed_forward'](fused_features)
            fused_features = layer['norm2'](fused_features + ff_output)

            attention_maps.append(attn_weights)

        # Global pooling for final representation
        global_features = torch.mean(fused_features, dim=1)  # (batch, hidden_dim)

        # Output predictions
        detections = self.detection_head(global_features)
        temporal_score = self.temporal_consistency_head(global_features)

        return {
            'detections': detections,
            'temporal_score': temporal_score,
            'attention_weights': attention_maps,
            'fused_features': fused_features
        }


class TemporalSensorFusion(nn.Module):
    """
    Temporal sensor fusion that processes sequences of sensor data
    for time-travel debugging
    """

    def __init__(self, hidden_dim=256, num_heads=8, num_classes=10):
        super().__init__()

        self.base_fusion = SensorFusionNetwork(
            hidden_dim=hidden_dim,
            num_heads=num_heads,
            num_classes=num_classes
        )

        # Temporal processing with GRU
        self.temporal_gru = nn.GRU(
            input_size=hidden_dim,
            hidden_size=hidden_dim,
            num_layers=2,
            batch_first=True,
            dropout=0.1
        )

        # Temporal prediction head
        self.temporal_predictor = nn.Sequential(
            nn.Linear(hidden_dim, 256),
            nn.ReLU(),
            nn.Linear(256, num_classes + 4)
        )

    def forward(self, camera_seq, lidar_seq, radar_seq):
        """
        Args:
            camera_seq: (batch, seq_len, 3, H, W)
            lidar_seq: (batch, seq_len, num_points, 4)
            radar_seq: (batch, seq_len, num_targets, 5)

        Returns:
            dict with temporal predictions and frame-by-frame analysis
        """
        batch_size, seq_len = camera_seq.shape[0], camera_seq.shape[1]

        # Process each frame
        frame_outputs = []
        for t in range(seq_len):
            output = self.base_fusion(
                camera_seq[:, t],
                lidar_seq[:, t],
                radar_seq[:, t]
            )
            frame_outputs.append(output)

        # Extract fused features for temporal processing
        fused_sequence = torch.stack([
            torch.mean(out['fused_features'], dim=1) for out in frame_outputs
        ], dim=1)  # (batch, seq_len, hidden_dim)

        # Temporal modeling
        temporal_features, _ = self.temporal_gru(fused_sequence)

        # Final temporal prediction
        temporal_prediction = self.temporal_predictor(temporal_features[:, -1])

        return {
            'frame_outputs': frame_outputs,
            'temporal_prediction': temporal_prediction,
            'temporal_features': temporal_features
        }


def create_model(model_type='base', **kwargs):
    """Factory function for creating models"""
    if model_type == 'base':
        return SensorFusionNetwork(**kwargs)
    elif model_type == 'temporal':
        return TemporalSensorFusion(**kwargs)
    else:
        raise ValueError(f"Unknown model type: {model_type}")


if __name__ == "__main__":
    # Test the model
    device = torch.device('cuda' if torch.cuda.is_available() else 'cpu')

    # Create model
    model = create_model('base', hidden_dim=256, num_heads=8, num_classes=10)
    model = model.to(device)

    # Test inputs
    batch_size = 2
    camera = torch.randn(batch_size, 3, 224, 224).to(device)
    lidar = torch.randn(batch_size, 1024, 4).to(device)
    radar = torch.randn(batch_size, 32, 5).to(device)

    # Forward pass
    output = model(camera, lidar, radar)

    print("Model output shapes:")
    print(f"  Detections: {output['detections'].shape}")
    print(f"  Temporal score: {output['temporal_score'].shape}")
    print(f"  Attention weights: {len(output['attention_weights'])} layers")
    print(f"\nTotal parameters: {sum(p.numel() for p in model.parameters()):,}")
