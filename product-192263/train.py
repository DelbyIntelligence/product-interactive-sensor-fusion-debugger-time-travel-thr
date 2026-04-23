"""
Training script for coupling matrix optimization
Uses gradient descent to discover optimal tendon routing topologies
"""

import numpy as np
import json
from typing import List, Dict, Optional
from model import (
    DifferentiableContactModel,
    HandConfiguration,
    GraspSample,
    Sim2RealGapPredictor
)


def generate_synthetic_dataset(
    num_samples: int = 1000,
    coupling_type: str = 'synergy'
) -> List[GraspSample]:
    """
    Generate synthetic grasp dataset for training
    In production, replace with real Isaac Lab simulation data
    """
    print(f"Generating {num_samples} synthetic grasp samples...")

    samples = []

    for i in range(num_samples):
        # Random actuator inputs
        n_actuators = {'independent': 20, 'synergy': 4, 'hybrid': 10}[coupling_type]
        actuator_inputs = np.random.uniform(0, 1.0, size=n_actuators)

        # Generate coupling matrix
        coupling_matrix = generate_coupling_matrix(coupling_type, num_joints=20)

        # Compute joint angles
        joint_angles = coupling_matrix @ actuator_inputs
        joint_angles = np.clip(joint_angles, 0, np.pi / 2)

        hand_config = HandConfiguration(
            joint_angles=joint_angles,
            coupling_matrix=coupling_matrix,
            actuator_inputs=actuator_inputs
        )

        # Simulate contacts (simplified)
        n_contacts = np.random.randint(3, 6)
        contact_points = [
            np.random.randn(3) * 0.03 for _ in range(n_contacts)
        ]
        contact_normals = [
            np.random.randn(3) / np.linalg.norm(np.random.randn(3))
            for _ in range(n_contacts)
        ]

        # Simulate grasp success based on quality
        model = DifferentiableContactModel()
        quality = model.grasp_quality_metric(
            np.array(contact_points),
            np.array(contact_normals)
        )

        # Success probability based on quality + noise
        success_prob = 1 / (1 + np.exp(-(quality * 5 - 2)))
        grasp_success = float(np.random.rand() < success_prob)

        sample = GraspSample(
            hand_config=hand_config,
            object_geometry={'type': 'cylinder', 'radius': 0.02, 'height': 0.04},
            contact_points=contact_points,
            contact_normals=contact_normals,
            grasp_success=grasp_success,
            force_closure=quality > 0.5
        )

        samples.append(sample)

    print(f"Generated {num_samples} samples")
    print(f"Success rate: {sum(s.grasp_success for s in samples) / num_samples:.2%}")

    return samples


def generate_coupling_matrix(coupling_type: str, num_joints: int = 20) -> np.ndarray:
    """Generate coupling matrix for given architecture"""

    if coupling_type == 'independent':
        return np.eye(num_joints)

    elif coupling_type == 'synergy':
        # PCA-based synergies (4 principal components)
        C = np.zeros((num_joints, 4))

        # Synergy 1: Uniform flexion
        C[:, 0] = 0.5 + np.random.randn(num_joints) * 0.1

        # Synergy 2: Finger spread
        for finger in range(5):
            sign = 1 if finger % 2 == 0 else -1
            C[finger * 4:(finger + 1) * 4, 1] = sign * (0.4 + np.random.randn(4) * 0.1)

        # Synergy 3: Thumb opposition
        C[0:4, 2] = 0.6
        C[16:20, 2] = 0.3  # Index counter-movement

        # Synergy 4: Precision grasp
        C[0:4, 3] = 0.5  # Thumb
        C[4:8, 3] = 0.5  # Index

        # Normalize columns
        for i in range(4):
            C[:, i] /= np.linalg.norm(C[:, i])

        return C

    elif coupling_type == 'hybrid':
        # Thumb independent (4 DOF) + finger synergies (6 DOF)
        C = np.zeros((num_joints, 10))

        # Thumb: identity
        C[0:4, 0:4] = np.eye(4)

        # Other fingers: synergies
        finger_synergies = generate_coupling_matrix('synergy', num_joints=16)[:, :6]
        C[4:20, 4:10] = finger_synergies[:16, :]

        return C

    else:
        raise ValueError(f"Unknown coupling type: {coupling_type}")


def optimize_coupling_matrix(
    initial_matrix: np.ndarray,
    train_samples: List[GraspSample],
    num_iterations: int = 100,
    learning_rate: float = 0.01,
    sparsity_weight: float = 0.1
) -> Dict:
    """
    Optimize coupling matrix using gradient descent

    Returns:
        results: dictionary with optimized matrix and training history
    """
    print(f"\nOptimizing coupling matrix...")
    print(f"Initial shape: {initial_matrix.shape}")
    print(f"Iterations: {num_iterations}, LR: {learning_rate}")

    model = DifferentiableContactModel()
    coupling_matrix = initial_matrix.copy()

    history = {
        'iteration': [],
        'loss': [],
        'quality': [],
        'sparsity': []
    }

    for iteration in range(num_iterations):
        # Compute loss and gradient
        loss, gradient = model.coupling_loss(
            coupling_matrix,
            train_samples,
            sparsity_weight=sparsity_weight
        )

        # Gradient descent update
        coupling_matrix -= learning_rate * gradient

        # Project to constraints (non-negative for tendon coupling)
        coupling_matrix = np.maximum(0, coupling_matrix)

        # Normalize columns
        for j in range(coupling_matrix.shape[1]):
            norm = np.linalg.norm(coupling_matrix[:, j])
            if norm > 1e-6:
                coupling_matrix[:, j] /= norm

        # Compute metrics
        qualities = []
        for sample in train_samples:
            joint_angles = coupling_matrix @ sample.hand_config.actuator_inputs
            joint_angles = np.clip(joint_angles, 0, np.pi / 2)
            quality = model.grasp_quality_metric(
                np.array(sample.contact_points),
                np.array(sample.contact_normals)
            )
            qualities.append(quality)

        avg_quality = np.mean(qualities)
        sparsity = np.sum(np.abs(coupling_matrix))

        history['iteration'].append(iteration)
        history['loss'].append(float(loss))
        history['quality'].append(float(avg_quality))
        history['sparsity'].append(float(sparsity))

        if iteration % 10 == 0:
            print(f"Iter {iteration:3d}: Loss={loss:.4f}, Quality={avg_quality:.4f}, Sparsity={sparsity:.2f}")

        # Early stopping
        if iteration > 10 and abs(history['loss'][-1] - history['loss'][-2]) < 1e-6:
            print(f"Converged at iteration {iteration}")
            break

    return {
        'optimized_matrix': coupling_matrix,
        'history': history,
        'final_loss': history['loss'][-1],
        'final_quality': history['quality'][-1]
    }


def evaluate_coupling(
    coupling_matrix: np.ndarray,
    test_samples: List[GraspSample],
    coupling_type: str
) -> Dict:
    """
    Evaluate coupling matrix on test set
    """
    print(f"\nEvaluating coupling matrix...")

    model = DifferentiableContactModel()
    predictor = Sim2RealGapPredictor()

    qualities = []
    sim_success_rates = []
    real_success_rates = []

    for sample in test_samples:
        joint_angles = coupling_matrix @ sample.hand_config.actuator_inputs
        joint_angles = np.clip(joint_angles, 0, np.pi / 2)

        quality = model.grasp_quality_metric(
            np.array(sample.contact_points),
            np.array(sample.contact_normals)
        )
        qualities.append(quality)

        # Predict sim and real success
        sim_prob = 1 / (1 + np.exp(-(quality * 5 - 2)))

        prediction = predictor.predict_gap(
            sim_success_prob=sim_prob,
            coupling_type=coupling_type,
            contact_points=np.array(sample.contact_points),
            object_mass=0.015
        )

        sim_success_rates.append(sim_prob)
        real_success_rates.append(prediction['real_success_prob'])

    results = {
        'avg_quality': float(np.mean(qualities)),
        'std_quality': float(np.std(qualities)),
        'sim_success_rate': float(np.mean(sim_success_rates)),
        'real_success_rate': float(np.mean(real_success_rates)),
        'sim2real_gap': float(np.mean(sim_success_rates) - np.mean(real_success_rates)),
        'controllability': float(np.linalg.matrix_rank(coupling_matrix) / coupling_matrix.shape[0]),
        'sparsity': float(np.sum(np.abs(coupling_matrix) > 0.01))
    }

    print(f"Results:")
    print(f"  Avg Quality: {results['avg_quality']:.4f} ± {results['std_quality']:.4f}")
    print(f"  Sim Success: {results['sim_success_rate']:.2%}")
    print(f"  Real Success: {results['real_success_rate']:.2%}")
    print(f"  Sim2Real Gap: {results['sim2real_gap']:.2%}")
    print(f"  Controllability: {results['controllability']:.2%}")

    return results


def train_all_architectures():
    """
    Train and compare all coupling architectures
    """
    print("=" * 60)
    print("Shadow Hand Coupling Matrix Optimization")
    print("=" * 60)

    architectures = ['independent', 'synergy', 'hybrid']
    results = {}

    for arch in architectures:
        print(f"\n{'='*60}")
        print(f"Training: {arch.upper()}")
        print(f"{'='*60}")

        # Generate dataset
        train_samples = generate_synthetic_dataset(num_samples=500, coupling_type=arch)
        test_samples = generate_synthetic_dataset(num_samples=100, coupling_type=arch)

        # Initialize coupling matrix
        initial_matrix = generate_coupling_matrix(arch, num_joints=20)

        # Optimize
        optimization_results = optimize_coupling_matrix(
            initial_matrix,
            train_samples,
            num_iterations=50,
            learning_rate=0.01,
            sparsity_weight=0.05
        )

        # Evaluate
        eval_results = evaluate_coupling(
            optimization_results['optimized_matrix'],
            test_samples,
            coupling_type=arch
        )

        results[arch] = {
            'optimization': optimization_results,
            'evaluation': eval_results
        }

    # Summary comparison
    print(f"\n{'='*60}")
    print("ARCHITECTURE COMPARISON")
    print(f"{'='*60}")
    print(f"{'Architecture':<15} {'Quality':<10} {'Real Success':<15} {'Gap':<10}")
    print(f"{'-'*60}")

    for arch, res in results.items():
        quality = res['evaluation']['avg_quality']
        real_success = res['evaluation']['real_success_rate']
        gap = res['evaluation']['sim2real_gap']
        print(f"{arch.upper():<15} {quality:<10.4f} {real_success:<15.2%} {gap:<10.2%}")

    # Save results
    output = {
        arch: {
            'coupling_matrix': res['optimization']['optimized_matrix'].tolist(),
            'metrics': res['evaluation']
        }
        for arch, res in results.items()
    }

    with open('coupling_optimization_results.json', 'w') as f:
        json.dump(output, f, indent=2)

    print(f"\nResults saved to coupling_optimization_results.json")

    return results


if __name__ == '__main__':
    # Run full training pipeline
    results = train_all_architectures()

    print("\n" + "=" * 60)
    print("Training Complete!")
    print("=" * 60)
