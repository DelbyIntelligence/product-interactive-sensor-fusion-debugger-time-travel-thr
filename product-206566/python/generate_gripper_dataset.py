#!/usr/bin/env python3
"""
Generate synthetic training dataset for grasp success prediction
Creates parametric gripper variations and simulates grasps
"""

import numpy as np
import json
from pathlib import Path
from dataclasses import dataclass, asdict
from typing import List, Tuple
import multiprocessing as mp


@dataclass
class GripperParams:
    """Parametric gripper design"""
    finger_length: float  # mm
    finger_width: float  # mm
    durometer: int  # Shore A
    curvature: float  # 0-1
    finger_spacing: float  # mm
    control_points: List[Tuple[float, float]]


@dataclass
class FabricParams:
    """Fabric material properties"""
    name: str
    E1: float  # MPa (warp direction)
    E2: float  # MPa (weft direction)
    G12: float  # MPa (shear)
    nu12: float  # Poisson's ratio
    friction: float


@dataclass
class GraspSample:
    """Single grasp simulation sample"""
    gripper: GripperParams
    fabric: FabricParams
    pneumatic_pressure: float  # kPa
    success: bool
    metrics: dict


class GripperDatasetGenerator:
    """Generate dataset through parametric sampling and simulation"""

    def __init__(self, num_samples: int = 10000, seed: int = 42):
        self.num_samples = num_samples
        self.rng = np.random.default_rng(seed)

        # Define fabric materials
        self.fabrics = [
            FabricParams('cotton', 100, 80, 30, 0.3, 0.5),
            FabricParams('polyester', 150, 140, 50, 0.35, 0.4),
            FabricParams('nylon', 200, 180, 70, 0.38, 0.35),
            FabricParams('silicone', 5, 5, 1.8, 0.48, 0.6),
        ]

    def sample_gripper(self) -> GripperParams:
        """Sample random gripper parameters from design space"""

        finger_length = self.rng.uniform(3, 8)
        finger_width = self.rng.uniform(0.5, 3)
        durometer = int(self.rng.uniform(10, 70))
        curvature = self.rng.uniform(0, 1)
        finger_spacing = self.rng.uniform(1, 4)

        # Generate control points based on curvature
        control_points = [
            (0, 0),
            (finger_length * 0.2, finger_length * 0.3 * (1 + curvature)),
            (finger_length * 0.6, finger_length * 0.7 * (1 + curvature)),
            (finger_length * 0.8, finger_length)
        ]

        return GripperParams(
            finger_length=finger_length,
            finger_width=finger_width,
            durometer=durometer,
            curvature=curvature,
            finger_spacing=finger_spacing,
            control_points=control_points
        )

    def simulate_grasp(self, gripper: GripperParams, fabric: FabricParams,
                       pressure: float) -> Tuple[bool, dict]:
        """
        Simplified grasp simulation (placeholder for full FEM)
        In production: call FEniCS/SolidsPy solver
        """

        # Heuristic success model (to be replaced by real FEM)
        # Success factors:
        # 1. Finger compliance matches fabric stiffness
        # 2. Sufficient contact area
        # 3. Good wrapping

        # Compliance matching (soft gripper for stiff fabric, vice versa)
        gripper_stiffness = np.exp(0.0235 * gripper.durometer - 2.0)
        fabric_stiffness = (fabric.E1 + fabric.E2) / 2
        compliance_match = 1 / (1 + abs(np.log(gripper_stiffness / fabric_stiffness)))

        # Contact area estimate
        contact_area = gripper.finger_length * gripper.finger_width * (pressure / 100)
        contact_area *= (1 + fabric.friction) * (1 + gripper.curvature)

        # Wrapping estimate
        wrapping = gripper.curvature * (1 - gripper.finger_spacing / 6)

        # Pressure effectiveness
        pressure_factor = np.tanh(pressure / 50)

        # Combined score
        score = (
            0.3 * compliance_match +
            0.25 * np.tanh(contact_area / 10) +
            0.25 * wrapping +
            0.2 * pressure_factor
        )

        # Add noise
        score += self.rng.normal(0, 0.1)

        success = score > 0.6

        metrics = {
            'contact_area': float(contact_area),
            'wrapping_index': float(wrapping),
            'compliance_match': float(compliance_match),
            'score': float(score)
        }

        return success, metrics

    def generate_sample(self, idx: int) -> GraspSample:
        """Generate single training sample"""

        gripper = self.sample_gripper()
        fabric = self.rng.choice(self.fabrics)
        pressure = float(self.rng.uniform(20, 150))

        success, metrics = self.simulate_grasp(gripper, fabric, pressure)

        return GraspSample(
            gripper=gripper,
            fabric=fabric,
            pneumatic_pressure=pressure,
            success=success,
            metrics=metrics
        )

    def generate_dataset(self, output_path: str = 'dataset.json'):
        """Generate full dataset"""

        print(f"Generating {self.num_samples} grasp samples...")

        samples = []
        for i in range(self.num_samples):
            if i % 100 == 0:
                print(f"Progress: {i}/{self.num_samples}")

            sample = self.generate_sample(i)
            samples.append(sample)

        # Compute statistics
        success_rate = sum(s.success for s in samples) / len(samples)
        print(f"\nDataset statistics:")
        print(f"  Total samples: {len(samples)}")
        print(f"  Success rate: {success_rate:.2%}")

        # Save to JSON
        output_data = {
            'num_samples': len(samples),
            'success_rate': success_rate,
            'samples': [self._sample_to_dict(s) for s in samples]
        }

        with open(output_path, 'w') as f:
            json.dump(output_data, f, indent=2)

        print(f"\nDataset saved to {output_path}")

        return samples

    def _sample_to_dict(self, sample: GraspSample) -> dict:
        """Convert sample to dictionary for JSON serialization"""
        return {
            'gripper': {
                'finger_length': sample.gripper.finger_length,
                'finger_width': sample.gripper.finger_width,
                'durometer': sample.gripper.durometer,
                'curvature': sample.gripper.curvature,
                'finger_spacing': sample.gripper.finger_spacing,
                'control_points': sample.gripper.control_points
            },
            'fabric': {
                'name': sample.fabric.name,
                'E1': sample.fabric.E1,
                'E2': sample.fabric.E2,
                'G12': sample.fabric.G12,
                'nu12': sample.fabric.nu12,
                'friction': sample.fabric.friction
            },
            'pneumatic_pressure': sample.pneumatic_pressure,
            'success': sample.success,
            'metrics': sample.metrics
        }


def main():
    """Generate dataset"""

    generator = GripperDatasetGenerator(num_samples=10000, seed=42)
    samples = generator.generate_dataset('gripper_dataset.json')

    # Generate validation set
    val_generator = GripperDatasetGenerator(num_samples=2000, seed=123)
    val_samples = val_generator.generate_dataset('gripper_dataset_val.json')


if __name__ == '__main__':
    main()
