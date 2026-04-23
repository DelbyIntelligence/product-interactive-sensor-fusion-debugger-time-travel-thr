"""
Generate sample sensor data files for testing and visualization
"""

import numpy as np
import json
from pathlib import Path
import argparse


def generate_scenario_sequence(scenario_type, num_frames=100, sensor_hz=50):
    """Generate a sequence of sensor data for a specific scenario"""

    frames = []
    dt = 1.0 / sensor_hz

    for frame_id in range(num_frames):
        t = frame_id * dt

        # Generate scenario-specific parameters
        if scenario_type == "pedestrian_crossing":
            # Pedestrian moving from left to right
            distance = 20 - t * 1.5  # Walking toward camera
            lateral_offset = -3 + t * 0.3  # Moving right
            velocity = 1.5
            object_class = 1  # pedestrian

        elif scenario_type == "vehicle_cut_in":
            # Vehicle cutting into lane
            distance = 50 - t * 10  # Approaching fast
            lateral_offset = 3 - t * 0.15  # Moving into lane
            velocity = 15
            object_class = 0  # vehicle

        elif scenario_type == "emergency_brake":
            # Lead vehicle braking hard
            initial_dist = 30
            brake_start = num_frames * dt / 3

            if t < brake_start:
                distance = initial_dist - t * 10
                velocity = 10
            else:
                # Hard braking
                brake_time = t - brake_start
                distance = initial_dist - brake_start * 10 - 10 * brake_time + 5 * brake_time**2
                velocity = max(0, 10 - 10 * brake_time)

            lateral_offset = 0
            object_class = 0  # vehicle

        else:  # default scenario
            distance = 30 - t * 5
            lateral_offset = np.sin(t * 0.5) * 2
            velocity = 8
            object_class = 0

        # Generate camera data (simplified)
        camera = generate_camera_image(distance, lateral_offset, object_class)

        # Generate LiDAR points
        lidar = generate_lidar_points(distance, lateral_offset, object_class)

        # Generate radar targets
        radar = generate_radar_targets(distance, lateral_offset, velocity, object_class)

        frame = {
            "frame_id": frame_id,
            "timestamp": t,
            "scenario": scenario_type,
            "camera": camera.tolist(),
            "lidar": lidar.tolist(),
            "radar": radar.tolist(),
            "ground_truth": {
                "class": object_class,
                "distance": distance,
                "lateral_offset": lateral_offset,
                "velocity": velocity
            }
        }

        frames.append(frame)

    return frames


def generate_camera_image(distance, lateral_offset, object_class, size=(224, 224)):
    """Generate simplified camera image"""
    # Create base image with noise
    img = np.random.randn(3, size[0], size[1]).astype(np.float32) * 0.1

    # Calculate object position in image
    cx = int(size[1] * (0.5 + lateral_offset / 20.0))
    cy = int(size[0] * (0.5 - distance / 100.0))

    # Object size based on distance
    obj_size = max(5, int(50 / (distance + 5)))

    # Draw object blob
    y, x = np.ogrid[-obj_size:obj_size, -obj_size:obj_size]
    mask = x*x + y*y <= obj_size*obj_size

    y1, y2 = max(0, cy - obj_size), min(size[0], cy + obj_size)
    x1, x2 = max(0, cx - obj_size), min(size[1], cx + obj_size)

    my1 = obj_size - (cy - y1)
    my2 = my1 + (y2 - y1)
    mx1 = obj_size - (cx - x1)
    mx2 = mx1 + (x2 - x1)

    if y2 > y1 and x2 > x1 and my2 > my1 and mx2 > mx1:
        mask_crop = mask[my1:my2, mx1:mx2]
        for c in range(3):
            img[c, y1:y2, x1:x2] += mask_crop.astype(np.float32) * 2.0

    return img


def generate_lidar_points(distance, lateral_offset, object_class, num_points=1024):
    """Generate LiDAR point cloud"""
    # Background points
    bg_points = np.random.randn(num_points // 2, 3).astype(np.float32)
    bg_points[:, 2] = -1.5 + np.abs(bg_points[:, 2]) * 0.3  # ground
    bg_points[:, :2] *= 15

    # Object points
    obj_center = np.array([lateral_offset, distance, 0.0], dtype=np.float32)
    obj_points = np.random.randn(num_points // 2, 3).astype(np.float32) * 0.5
    obj_points += obj_center

    # Combine
    points = np.vstack([bg_points, obj_points])

    # Add intensity
    intensity = np.random.uniform(0.5, 1.0, (num_points, 1)).astype(np.float32)

    return np.hstack([points, intensity])


def generate_radar_targets(distance, lateral_offset, velocity, object_class, num_targets=32):
    """Generate radar targets"""
    # Main target
    azimuth = np.arctan2(lateral_offset, distance)
    main = np.array([
        distance,
        azimuth,
        0.0,  # elevation
        velocity,
        10.0 * np.random.rand()  # RCS
    ], dtype=np.float32)

    # Clutter
    clutter = np.random.randn(num_targets - 1, 5).astype(np.float32)
    clutter[:, 0] = np.abs(clutter[:, 0]) * 30 + 10  # range
    clutter[:, 1] *= 0.5  # azimuth
    clutter[:, 2] *= 0.2  # elevation
    clutter[:, 3] *= 3  # velocity
    clutter[:, 4] = np.abs(clutter[:, 4]) * 3  # RCS

    return np.vstack([main[np.newaxis, :], clutter])


def main():
    parser = argparse.ArgumentParser(description="Generate sample sensor data")
    parser.add_argument("--output-dir", type=str, default="python/data/samples")
    parser.add_argument("--num-frames", type=int, default=100)
    parser.add_argument("--sensor-hz", type=int, default=50)

    args = parser.parse_args()

    output_dir = Path(args.output_dir)
    output_dir.mkdir(parents=True, exist_ok=True)

    scenarios = [
        "pedestrian_crossing",
        "vehicle_cut_in",
        "emergency_brake"
    ]

    for scenario in scenarios:
        print(f"Generating {scenario}...")
        frames = generate_scenario_sequence(
            scenario,
            num_frames=args.num_frames,
            sensor_hz=args.sensor_hz
        )

        # Save to JSON
        output_file = output_dir / f"{scenario}.json"
        with open(output_file, 'w') as f:
            json.dump({
                "scenario": scenario,
                "num_frames": len(frames),
                "sensor_hz": args.sensor_hz,
                "frames": frames
            }, f, indent=2)

        print(f"  Saved {len(frames)} frames to {output_file}")

    print("\nDone! Sample data generated.")


if __name__ == "__main__":
    main()
