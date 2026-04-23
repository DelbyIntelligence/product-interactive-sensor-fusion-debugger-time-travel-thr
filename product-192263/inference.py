"""
Inference script for grasp quality prediction
Load optimized coupling matrices and predict grasp success
"""

import numpy as np
import json
from typing import Dict, List, Optional
from model import DifferentiableContactModel, Sim2RealGapPredictor


class GraspPredictor:
    """
    End-to-end grasp success predictor
    """

    def __init__(self, coupling_matrices_path: Optional[str] = None):
        self.model = DifferentiableContactModel()
        self.sim2real_predictor = Sim2RealGapPredictor()

        # Default coupling matrices
        self.coupling_matrices = {
            'independent': self._default_independent_coupling(),
            'synergy': self._default_synergy_coupling(),
            'hybrid': self._default_hybrid_coupling()
        }

        # Load optimized matrices if available
        if coupling_matrices_path:
            self.load_coupling_matrices(coupling_matrices_path)

    def _default_independent_coupling(self) -> np.ndarray:
        """20x20 identity matrix"""
        return np.eye(20)

    def _default_synergy_coupling(self) -> np.ndarray:
        """20x4 synergy matrix from human hand PCA"""
        C = np.zeros((20, 4))

        # Synergy 1: Uniform flexion (40% variance)
        C[:, 0] = 0.5

        # Synergy 2: Finger spread (25% variance)
        for finger in range(5):
            sign = 1 if finger % 2 == 0 else -1
            C[finger * 4:(finger + 1) * 4, 1] = sign * 0.4

        # Synergy 3: Thumb opposition (20% variance)
        C[0:4, 2] = 0.6
        C[4:8, 2] = 0.3

        # Synergy 4: Precision grasp (15% variance)
        C[0:4, 3] = 0.5
        C[4:8, 3] = 0.5

        # Normalize
        for i in range(4):
            C[:, i] /= np.linalg.norm(C[:, i])

        return C

    def _default_hybrid_coupling(self) -> np.ndarray:
        """20x10 hybrid matrix"""
        C = np.zeros((20, 10))
        C[0:4, 0:4] = np.eye(4)  # Thumb independent

        # Other fingers: shared synergies
        # Synergy 1: Flexion of all 4 fingers
        C[4:20, 4] = 0.7
        # Synergy 2: Index+middle
        C[4:12, 5] = 0.6
        # Synergy 3: Ring+pinky
        C[12:20, 6] = 0.6
        # Synergy 4-6: Individual finger control
        for i, finger_idx in enumerate([1, 2, 3]):
            C[finger_idx * 4:(finger_idx + 1) * 4, 7 + i] = 0.5

        # Normalize
        for i in range(10):
            norm = np.linalg.norm(C[:, i])
            if norm > 0:
                C[:, i] /= norm

        return C

    def load_coupling_matrices(self, path: str):
        """Load optimized coupling matrices from JSON"""
        print(f"Loading coupling matrices from {path}")
        try:
            with open(path, 'r') as f:
                data = json.load(f)

            for arch, arch_data in data.items():
                if 'coupling_matrix' in arch_data:
                    self.coupling_matrices[arch] = np.array(arch_data['coupling_matrix'])
                    print(f"  Loaded {arch}: {self.coupling_matrices[arch].shape}")

        except FileNotFoundError:
            print(f"  File not found, using default matrices")

    def predict_grasp(
        self,
        actuator_inputs: np.ndarray,
        coupling_type: str,
        object_geometry: Dict,
        object_mass: float = 0.015
    ) -> Dict:
        """
        Predict grasp success for given configuration

        Args:
            actuator_inputs: (n_actuators,) actuator displacements [0, π/2]
            coupling_type: 'independent', 'synergy', or 'hybrid'
            object_geometry: dict with object shape parameters
            object_mass: object mass in kg

        Returns:
            predictions: dict with quality metrics and success probabilities
        """
        # Get coupling matrix
        if coupling_type not in self.coupling_matrices:
            raise ValueError(f"Unknown coupling type: {coupling_type}")

        C = self.coupling_matrices[coupling_type]

        # Compute joint angles
        joint_angles = C @ actuator_inputs
        joint_angles = np.clip(joint_angles, 0, np.pi / 2)

        # Forward kinematics
        fingertip_positions, fingertip_jacobians = self.model.forward_kinematics(joint_angles)

        # Simulate contacts with object (simplified collision detection)
        contact_points, contact_normals = self._detect_contacts(
            fingertip_positions,
            object_geometry
        )

        # Compute grasp quality
        if len(contact_points) > 0:
            quality = self.model.grasp_quality_metric(
                np.array(contact_points),
                np.array(contact_normals)
            )

            # Check force closure
            force_closure = quality > 0.3 and len(contact_points) >= 4

            # Predict success probability (logistic model)
            sim_success_prob = 1 / (1 + np.exp(-(quality * 5 - 2)))

            # Sim2real correction
            sim2real = self.sim2real_predictor.predict_gap(
                sim_success_prob=sim_success_prob,
                coupling_type=coupling_type,
                contact_points=np.array(contact_points),
                object_mass=object_mass
            )

        else:
            quality = 0.0
            force_closure = False
            sim_success_prob = 0.0
            sim2real = {
                'gap': 0.0,
                'real_success_prob': 0.0,
                'sim_success_prob': 0.0,
                'confidence': 0.0
            }

        return {
            'grasp_quality': float(quality),
            'force_closure': bool(force_closure),
            'num_contacts': len(contact_points),
            'contact_points': [p.tolist() for p in contact_points],
            'fingertip_positions': fingertip_positions.tolist(),
            'sim_success_prob': float(sim_success_prob),
            'real_success_prob': float(sim2real['real_success_prob']),
            'sim2real_gap': float(sim2real['gap']),
            'prediction_confidence': float(sim2real['confidence']),
            'joint_angles': joint_angles.tolist(),
            'coupling_matrix_shape': list(C.shape)
        }

    def _detect_contacts(
        self,
        fingertip_positions: np.ndarray,
        object_geometry: Dict
    ) -> tuple:
        """
        Simplified contact detection
        Returns (contact_points, contact_normals)
        """
        contacts = []
        normals = []

        object_type = object_geometry.get('type', 'cylinder')
        object_center = np.array([0, 0.05, 0])  # Object position

        if object_type == 'cylinder':
            radius = object_geometry.get('radius', 0.02)
            height = object_geometry.get('height', 0.04)

            for i, tip_pos in enumerate(fingertip_positions):
                # Distance to cylinder axis
                dx = tip_pos[0] - object_center[0]
                dz = tip_pos[2] - object_center[2]
                radial_dist = np.sqrt(dx**2 + dz**2)

                # Check if within height
                y_dist = abs(tip_pos[1] - object_center[1])

                if radial_dist < radius + 0.01 and y_dist < height / 2 + 0.01:
                    # Contact detected
                    contact_point = tip_pos

                    # Normal points inward (for grasping)
                    if radial_dist > 1e-6:
                        normal = np.array([dx / radial_dist, 0, dz / radial_dist])
                    else:
                        normal = np.array([1, 0, 0])

                    contacts.append(contact_point)
                    normals.append(normal)

        elif object_type == 'box':
            width = object_geometry.get('width', 0.04)
            height = object_geometry.get('height', 0.04)
            depth = object_geometry.get('depth', 0.04)

            for tip_pos in fingertip_positions:
                # Check if inside box bounds
                in_x = abs(tip_pos[0] - object_center[0]) < width / 2 + 0.01
                in_y = abs(tip_pos[1] - object_center[1]) < height / 2 + 0.01
                in_z = abs(tip_pos[2] - object_center[2]) < depth / 2 + 0.01

                if in_x and in_y and in_z:
                    contacts.append(tip_pos)

                    # Normal from closest face
                    dx = tip_pos[0] - object_center[0]
                    dy = tip_pos[1] - object_center[1]
                    dz = tip_pos[2] - object_center[2]

                    abs_dx = abs(dx) / (width / 2)
                    abs_dy = abs(dy) / (height / 2)
                    abs_dz = abs(dz) / (depth / 2)

                    if abs_dx > abs_dy and abs_dx > abs_dz:
                        normal = np.array([np.sign(dx), 0, 0])
                    elif abs_dy > abs_dz:
                        normal = np.array([0, np.sign(dy), 0])
                    else:
                        normal = np.array([0, 0, np.sign(dz)])

                    normals.append(normal)

        return contacts, normals

    def batch_predict(
        self,
        configurations: List[Dict]
    ) -> List[Dict]:
        """
        Batch prediction for multiple configurations
        """
        results = []
        for config in configurations:
            result = self.predict_grasp(
                actuator_inputs=np.array(config['actuator_inputs']),
                coupling_type=config['coupling_type'],
                object_geometry=config['object_geometry'],
                object_mass=config.get('object_mass', 0.015)
            )
            results.append(result)

        return results


def demo_inference():
    """
    Demonstrate inference pipeline
    """
    print("=" * 60)
    print("Shadow Hand Grasp Quality Inference")
    print("=" * 60)

    # Initialize predictor
    predictor = GraspPredictor()

    # Test configurations
    test_configs = [
        {
            'name': 'Power Grasp (Synergy)',
            'actuator_inputs': np.array([0.8, 0.6, 0.4, 0.2]),
            'coupling_type': 'synergy',
            'object_geometry': {'type': 'cylinder', 'radius': 0.02, 'height': 0.04}
        },
        {
            'name': 'Precision Grasp (Hybrid)',
            'actuator_inputs': np.array([0.7, 0.0, 0.1, 0.0, 0.6, 0.1, 0.1, 0.1, 0.1, 0.1]),
            'coupling_type': 'hybrid',
            'object_geometry': {'type': 'cylinder', 'radius': 0.015, 'height': 0.03}
        },
        {
            'name': 'Independent Control',
            'actuator_inputs': np.random.uniform(0.3, 0.8, size=20),
            'coupling_type': 'independent',
            'object_geometry': {'type': 'box', 'width': 0.04, 'height': 0.04, 'depth': 0.04}
        }
    ]

    # Run predictions
    for config in test_configs:
        print(f"\n{'-'*60}")
        print(f"Configuration: {config['name']}")
        print(f"{'-'*60}")

        result = predictor.predict_grasp(
            actuator_inputs=config['actuator_inputs'],
            coupling_type=config['coupling_type'],
            object_geometry=config['object_geometry']
        )

        print(f"Coupling: {config['coupling_type'].upper()}")
        print(f"Grasp Quality: {result['grasp_quality']:.4f}")
        print(f"Force Closure: {result['force_closure']}")
        print(f"Contacts: {result['num_contacts']}")
        print(f"Sim Success: {result['sim_success_prob']:.2%}")
        print(f"Real Success: {result['real_success_prob']:.2%}")
        print(f"Sim2Real Gap: {result['sim2real_gap']:.2%}")
        print(f"Confidence: {result['prediction_confidence']:.2%}")

    print(f"\n{'='*60}")
    print("Inference Complete!")
    print(f"{'='*60}")


if __name__ == '__main__':
    demo_inference()
