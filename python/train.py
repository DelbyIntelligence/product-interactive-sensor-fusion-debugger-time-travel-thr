"""
Training script for sensor fusion model

Includes:
- Synthetic sensor data generation
- Training loop with validation
- Model checkpointing
- TensorBoard logging
- Learning rate scheduling
"""

import torch
import torch.nn as nn
import torch.nn.functional as F
import torch.optim as optim
from torch.utils.data import Dataset, DataLoader
from torch.utils.tensorboard import SummaryWriter
import numpy as np
import argparse
import os
from pathlib import Path
from tqdm import tqdm
import json
from datetime import datetime

from model import create_model


class SyntheticSensorDataset(Dataset):
    """
    Generates synthetic sensor data simulating autonomous vehicle scenarios

    Scenarios include:
    - Pedestrian crossing
    - Vehicle cut-in
    - Emergency braking
    - Lane change
    - Intersection navigation
    """

    def __init__(
        self,
        num_samples=10000,
        image_size=(224, 224),
        num_points=1024,
        num_radar_targets=32,
        sensor_hz=50,
        seed=42
    ):
        self.num_samples = num_samples
        self.image_size = image_size
        self.num_points = num_points
        self.num_radar_targets = num_radar_targets
        self.sensor_hz = sensor_hz
        self.rng = np.random.RandomState(seed)

        # Object classes
        self.classes = [
            'vehicle', 'pedestrian', 'cyclist', 'traffic_light',
            'traffic_sign', 'road', 'sidewalk', 'building',
            'vegetation', 'obstacle'
        ]
        self.num_classes = len(self.classes)

    def _generate_scene(self):
        """Generate a random scene with objects"""
        # Random scenario
        scenario = self.rng.choice([
            'pedestrian_crossing',
            'vehicle_cut_in',
            'emergency_brake',
            'lane_change',
            'intersection'
        ])

        # Generate objects based on scenario
        if scenario == 'pedestrian_crossing':
            object_class = 1  # pedestrian
            distance = self.rng.uniform(5, 30)  # meters
            lateral_offset = self.rng.uniform(-2, 2)
            velocity = self.rng.uniform(-2, 2)  # m/s

        elif scenario == 'vehicle_cut_in':
            object_class = 0  # vehicle
            distance = self.rng.uniform(10, 50)
            lateral_offset = self.rng.uniform(-3, 3)
            velocity = self.rng.uniform(5, 15)

        elif scenario == 'emergency_brake':
            object_class = 0  # vehicle
            distance = self.rng.uniform(3, 20)
            lateral_offset = self.rng.uniform(-1, 1)
            velocity = self.rng.uniform(-5, 0)  # decelerating

        elif scenario == 'lane_change':
            object_class = 0  # vehicle
            distance = self.rng.uniform(20, 60)
            lateral_offset = self.rng.uniform(-4, 4)
            velocity = self.rng.uniform(8, 20)

        else:  # intersection
            object_class = self.rng.choice([0, 1, 2])  # vehicle, pedestrian, or cyclist
            distance = self.rng.uniform(5, 40)
            lateral_offset = self.rng.uniform(-5, 5)
            velocity = self.rng.uniform(-3, 10)

        # Bounding box (normalized coordinates)
        size = self.rng.uniform(0.05, 0.2)
        cx = 0.5 + lateral_offset / 20.0  # rough conversion to image space
        cy = 0.5 - distance / 100.0
        bbox = [cx - size/2, cy - size/2, cx + size/2, cy + size/2]

        # Temporal consistency (1.0 = stable, 0.0 = unstable)
        if scenario == 'emergency_brake':
            temporal_consistency = 0.3  # unstable situation
        elif scenario == 'pedestrian_crossing':
            temporal_consistency = 0.5
        else:
            temporal_consistency = 0.8

        return {
            'scenario': scenario,
            'class': object_class,
            'distance': distance,
            'lateral_offset': lateral_offset,
            'velocity': velocity,
            'bbox': bbox,
            'temporal_consistency': temporal_consistency
        }

    def _generate_camera_image(self, scene):
        """Generate synthetic camera image"""
        img = self.rng.randn(3, *self.image_size).astype(np.float32) * 0.1

        # Add object blob in the scene
        cx, cy = scene['bbox'][0:2]
        cx = int(cx * self.image_size[1])
        cy = int(cy * self.image_size[0])
        size = int(scene['bbox'][2] * self.image_size[1]) - cx

        # Create Gaussian blob for object
        y, x = np.ogrid[-size:size, -size:size]
        gaussian = np.exp(-(x*x + y*y) / (2 * (size/2)**2))

        # Clip to image bounds
        y1 = max(0, cy - size)
        y2 = min(self.image_size[0], cy + size)
        x1 = max(0, cx - size)
        x2 = min(self.image_size[1], cx + size)

        gy1 = max(0, size - cy)
        gy2 = gy1 + (y2 - y1)
        gx1 = max(0, size - cx)
        gx2 = gx1 + (x2 - x1)

        # Add to image
        if y2 > y1 and x2 > x1:
            for c in range(3):
                img[c, y1:y2, x1:x2] += gaussian[gy1:gy2, gx1:gx2] * 2.0

        return img

    def _generate_lidar_points(self, scene):
        """Generate synthetic LiDAR point cloud"""
        # Background points (ground plane, environment)
        background_points = self.rng.randn(self.num_points // 2, 3).astype(np.float32)
        background_points[:, 2] = np.abs(background_points[:, 2]) * 0.5 - 1.5  # ground plane
        background_points[:, :2] *= 20.0  # spread out in x-y

        # Object points
        num_object_points = self.num_points // 2
        object_center = np.array([
            scene['lateral_offset'],
            scene['distance'],
            0.0
        ], dtype=np.float32)

        object_points = self.rng.randn(num_object_points, 3).astype(np.float32) * 0.5
        object_points += object_center

        # Combine points
        points_xyz = np.vstack([background_points, object_points])

        # Add intensity
        intensity = self.rng.uniform(0.5, 1.0, (self.num_points, 1)).astype(np.float32)

        # Combine [x, y, z, intensity]
        points = np.hstack([points_xyz, intensity])

        return points

    def _generate_radar_data(self, scene):
        """Generate synthetic radar targets"""
        # Main object
        main_target = np.array([
            scene['distance'],  # range
            np.arctan2(scene['lateral_offset'], scene['distance']),  # azimuth
            0.0,  # elevation
            scene['velocity'],  # velocity
            10.0 * self.rng.rand()  # RCS (radar cross section)
        ], dtype=np.float32)

        # Background clutter
        num_clutter = self.num_radar_targets - 1
        clutter = self.rng.randn(num_clutter, 5).astype(np.float32)
        clutter[:, 0] = np.abs(clutter[:, 0]) * 50 + 10  # range 10-60m
        clutter[:, 1] *= 0.5  # azimuth ±0.5 rad
        clutter[:, 2] *= 0.2  # elevation ±0.2 rad
        clutter[:, 3] *= 5  # velocity
        clutter[:, 4] = np.abs(clutter[:, 4]) * 5  # RCS

        radar_data = np.vstack([main_target[np.newaxis, :], clutter])

        return radar_data

    def __len__(self):
        return self.num_samples

    def __getitem__(self, idx):
        # Generate scene
        scene = self._generate_scene()

        # Generate sensor data
        camera = self._generate_camera_image(scene)
        lidar = self._generate_lidar_points(scene)
        radar = self._generate_radar_data(scene)

        # Labels
        class_label = scene['class']
        bbox = np.array(scene['bbox'], dtype=np.float32)
        temporal_consistency = np.array([scene['temporal_consistency']], dtype=np.float32)

        # Combine detection label [class_logits + bbox]
        detection_label = np.zeros(self.num_classes + 4, dtype=np.float32)
        detection_label[class_label] = 1.0  # one-hot class
        detection_label[self.num_classes:] = bbox

        return {
            'camera': torch.from_numpy(camera),
            'lidar': torch.from_numpy(lidar),
            'radar': torch.from_numpy(radar),
            'detection': torch.from_numpy(detection_label),
            'temporal_consistency': torch.from_numpy(temporal_consistency),
            'metadata': scene
        }


def compute_detection_loss(pred, target, num_classes=10):
    """Compute detection loss (classification + bbox regression)"""
    # Classification loss
    class_pred = pred[:, :num_classes]
    class_target = target[:, :num_classes]
    class_loss = F.binary_cross_entropy_with_logits(class_pred, class_target)

    # Bbox regression loss (smooth L1)
    bbox_pred = pred[:, num_classes:]
    bbox_target = target[:, num_classes:]
    bbox_loss = F.smooth_l1_loss(bbox_pred, bbox_target)

    return class_loss + bbox_loss


def train_epoch(model, dataloader, optimizer, device, num_classes=10):
    """Train for one epoch"""
    model.train()
    total_loss = 0
    total_detection_loss = 0
    total_temporal_loss = 0

    pbar = tqdm(dataloader, desc="Training")
    for batch in pbar:
        camera = batch['camera'].to(device)
        lidar = batch['lidar'].to(device)
        radar = batch['radar'].to(device)
        detection_target = batch['detection'].to(device)
        temporal_target = batch['temporal_consistency'].to(device)

        # Forward pass
        optimizer.zero_grad()
        output = model(camera, lidar, radar)

        # Compute losses
        detection_loss = compute_detection_loss(
            output['detections'],
            detection_target,
            num_classes
        )

        temporal_loss = F.binary_cross_entropy(
            output['temporal_score'],
            temporal_target
        )

        # Combined loss
        loss = detection_loss + 0.5 * temporal_loss

        # Backward pass
        loss.backward()
        optimizer.step()

        # Statistics
        total_loss += loss.item()
        total_detection_loss += detection_loss.item()
        total_temporal_loss += temporal_loss.item()

        pbar.set_postfix({
            'loss': f"{loss.item():.4f}",
            'det': f"{detection_loss.item():.4f}",
            'temp': f"{temporal_loss.item():.4f}"
        })

    n = len(dataloader)
    return {
        'loss': total_loss / n,
        'detection_loss': total_detection_loss / n,
        'temporal_loss': total_temporal_loss / n
    }


def validate(model, dataloader, device, num_classes=10):
    """Validate the model"""
    model.eval()
    total_loss = 0
    total_detection_loss = 0
    total_temporal_loss = 0

    with torch.no_grad():
        for batch in tqdm(dataloader, desc="Validation"):
            camera = batch['camera'].to(device)
            lidar = batch['lidar'].to(device)
            radar = batch['radar'].to(device)
            detection_target = batch['detection'].to(device)
            temporal_target = batch['temporal_consistency'].to(device)

            # Forward pass
            output = model(camera, lidar, radar)

            # Compute losses
            detection_loss = compute_detection_loss(
                output['detections'],
                detection_target,
                num_classes
            )

            temporal_loss = F.binary_cross_entropy(
                output['temporal_score'],
                temporal_target
            )

            loss = detection_loss + 0.5 * temporal_loss

            total_loss += loss.item()
            total_detection_loss += detection_loss.item()
            total_temporal_loss += temporal_loss.item()

    n = len(dataloader)
    return {
        'loss': total_loss / n,
        'detection_loss': total_detection_loss / n,
        'temporal_loss': total_temporal_loss / n
    }


def main(args):
    # Setup
    device = torch.device('cuda' if torch.cuda.is_available() else 'cpu')
    print(f"Using device: {device}")

    # Create output directory
    timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
    output_dir = Path(args.output_dir) / f"run_{timestamp}"
    output_dir.mkdir(parents=True, exist_ok=True)

    # Save config
    config = vars(args)
    with open(output_dir / 'config.json', 'w') as f:
        json.dump(config, f, indent=2)

    # TensorBoard
    writer = SummaryWriter(output_dir / 'logs')

    # Create datasets
    print("Creating datasets...")
    train_dataset = SyntheticSensorDataset(
        num_samples=args.train_samples,
        seed=args.seed
    )
    val_dataset = SyntheticSensorDataset(
        num_samples=args.val_samples,
        seed=args.seed + 1
    )

    train_loader = DataLoader(
        train_dataset,
        batch_size=args.batch_size,
        shuffle=True,
        num_workers=args.num_workers,
        pin_memory=True
    )
    val_loader = DataLoader(
        val_dataset,
        batch_size=args.batch_size,
        shuffle=False,
        num_workers=args.num_workers,
        pin_memory=True
    )

    # Create model
    print("Creating model...")
    model = create_model(
        model_type=args.model_type,
        hidden_dim=args.hidden_dim,
        num_heads=args.num_heads,
        num_classes=train_dataset.num_classes
    )
    model = model.to(device)

    # Optimizer
    optimizer = optim.AdamW(
        model.parameters(),
        lr=args.learning_rate,
        weight_decay=args.weight_decay
    )

    # Learning rate scheduler
    scheduler = optim.lr_scheduler.CosineAnnealingLR(
        optimizer,
        T_max=args.epochs,
        eta_min=args.learning_rate / 100
    )

    # Training loop
    print(f"\nTraining for {args.epochs} epochs...")
    best_val_loss = float('inf')

    for epoch in range(args.epochs):
        print(f"\nEpoch {epoch + 1}/{args.epochs}")

        # Train
        train_metrics = train_epoch(
            model, train_loader, optimizer, device,
            num_classes=train_dataset.num_classes
        )

        # Validate
        val_metrics = validate(
            model, val_loader, device,
            num_classes=train_dataset.num_classes
        )

        # Learning rate step
        scheduler.step()

        # Log metrics
        for key, value in train_metrics.items():
            writer.add_scalar(f'train/{key}', value, epoch)
        for key, value in val_metrics.items():
            writer.add_scalar(f'val/{key}', value, epoch)
        writer.add_scalar('learning_rate', optimizer.param_groups[0]['lr'], epoch)

        # Print metrics
        print(f"Train Loss: {train_metrics['loss']:.4f} | Val Loss: {val_metrics['loss']:.4f}")
        print(f"Train Det: {train_metrics['detection_loss']:.4f} | Val Det: {val_metrics['detection_loss']:.4f}")
        print(f"Train Temp: {train_metrics['temporal_loss']:.4f} | Val Temp: {val_metrics['temporal_loss']:.4f}")

        # Save checkpoint
        if val_metrics['loss'] < best_val_loss:
            best_val_loss = val_metrics['loss']
            checkpoint = {
                'epoch': epoch,
                'model_state_dict': model.state_dict(),
                'optimizer_state_dict': optimizer.state_dict(),
                'val_loss': val_metrics['loss'],
                'config': config
            }
            torch.save(checkpoint, output_dir / 'best_model.pth')
            print(f"✓ Saved best model (val_loss: {best_val_loss:.4f})")

        # Save latest checkpoint
        checkpoint = {
            'epoch': epoch,
            'model_state_dict': model.state_dict(),
            'optimizer_state_dict': optimizer.state_dict(),
            'val_loss': val_metrics['loss'],
            'config': config
        }
        torch.save(checkpoint, output_dir / 'latest_model.pth')

    writer.close()
    print(f"\nTraining complete! Models saved to {output_dir}")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Train sensor fusion model")

    # Data
    parser.add_argument('--train-samples', type=int, default=10000)
    parser.add_argument('--val-samples', type=int, default=2000)
    parser.add_argument('--batch-size', type=int, default=16)
    parser.add_argument('--num-workers', type=int, default=4)
    parser.add_argument('--seed', type=int, default=42)

    # Model
    parser.add_argument('--model-type', type=str, default='base', choices=['base', 'temporal'])
    parser.add_argument('--hidden-dim', type=int, default=256)
    parser.add_argument('--num-heads', type=int, default=8)

    # Training
    parser.add_argument('--epochs', type=int, default=50)
    parser.add_argument('--learning-rate', type=float, default=1e-4)
    parser.add_argument('--weight-decay', type=float, default=1e-5)

    # Output
    parser.add_argument('--output-dir', type=str, default='python/models')

    args = parser.parse_args()
    main(args)
