#!/usr/bin/env python3
"""
Train grasp success predictor MLP
Loads dataset and trains neural network for fast inference
"""

import numpy as np
import json
from pathlib import Path
from typing import List, Tuple
import pickle


class GraspPredictorMLP:
    """Multi-layer perceptron for grasp success classification"""

    def __init__(self, architecture: List[int] = [12, 32, 16, 1]):
        self.architecture = architecture
        self.weights = []
        self.biases = []

        # Xavier initialization
        for i in range(len(architecture) - 1):
            fan_in = architecture[i]
            fan_out = architecture[i + 1]
            scale = np.sqrt(2.0 / (fan_in + fan_out))

            W = np.random.randn(fan_out, fan_in) * scale
            b = np.zeros((fan_out, 1))

            self.weights.append(W)
            self.biases.append(b)

    def relu(self, x):
        return np.maximum(0, x)

    def relu_derivative(self, x):
        return (x > 0).astype(float)

    def sigmoid(self, x):
        return 1 / (1 + np.exp(-np.clip(x, -500, 500)))

    def forward(self, x):
        """Forward pass through network"""

        activations = [x]
        z_values = []

        a = x
        for i in range(len(self.weights)):
            z = self.weights[i] @ a + self.biases[i]
            z_values.append(z)

            if i < len(self.weights) - 1:
                a = self.relu(z)
            else:
                a = self.sigmoid(z)

            activations.append(a)

        return activations, z_values

    def backward(self, x, y, activations, z_values, learning_rate=0.01):
        """Backpropagation"""

        m = x.shape[1]
        grads_w = []
        grads_b = []

        # Output layer gradient
        dz = activations[-1] - y

        for i in range(len(self.weights) - 1, -1, -1):
            # Gradients
            dw = (1 / m) * (dz @ activations[i].T)
            db = (1 / m) * np.sum(dz, axis=1, keepdims=True)

            grads_w.insert(0, dw)
            grads_b.insert(0, db)

            if i > 0:
                # Propagate back
                dz = (self.weights[i].T @ dz) * self.relu_derivative(z_values[i - 1])

        # Update weights
        for i in range(len(self.weights)):
            self.weights[i] -= learning_rate * grads_w[i]
            self.biases[i] -= learning_rate * grads_b[i]

    def train(self, X_train, y_train, X_val, y_val,
              epochs=100, batch_size=64, learning_rate=0.01):
        """Train the network"""

        n_samples = X_train.shape[1]
        train_losses = []
        val_losses = []
        val_accuracies = []

        print(f"Training MLP: {self.architecture}")
        print(f"Training samples: {n_samples}, Validation samples: {X_val.shape[1]}")

        for epoch in range(epochs):
            # Shuffle training data
            indices = np.random.permutation(n_samples)
            X_shuffled = X_train[:, indices]
            y_shuffled = y_train[:, indices]

            # Mini-batch gradient descent
            epoch_loss = 0
            n_batches = 0

            for i in range(0, n_samples, batch_size):
                X_batch = X_shuffled[:, i:i + batch_size]
                y_batch = y_shuffled[:, i:i + batch_size]

                # Forward pass
                activations, z_values = self.forward(X_batch)

                # Compute loss (binary cross-entropy)
                predictions = activations[-1]
                loss = -np.mean(y_batch * np.log(predictions + 1e-8) +
                                (1 - y_batch) * np.log(1 - predictions + 1e-8))
                epoch_loss += loss
                n_batches += 1

                # Backward pass
                self.backward(X_batch, y_batch, activations, z_values, learning_rate)

            # Validation
            val_activations, _ = self.forward(X_val)
            val_predictions = val_activations[-1]
            val_loss = -np.mean(y_val * np.log(val_predictions + 1e-8) +
                                (1 - y_val) * np.log(1 - val_predictions + 1e-8))

            val_pred_binary = (val_predictions > 0.5).astype(float)
            val_accuracy = np.mean(val_pred_binary == y_val)

            train_losses.append(epoch_loss / n_batches)
            val_losses.append(val_loss)
            val_accuracies.append(val_accuracy)

            if epoch % 10 == 0:
                print(f"Epoch {epoch:3d}: Train Loss = {train_losses[-1]:.4f}, "
                      f"Val Loss = {val_loss:.4f}, Val Acc = {val_accuracy:.4f}")

        print(f"\nTraining complete!")
        print(f"Final validation accuracy: {val_accuracies[-1]:.4f}")

        return {
            'train_losses': train_losses,
            'val_losses': val_losses,
            'val_accuracies': val_accuracies
        }

    def predict(self, X):
        """Predict grasp success probabilities"""
        activations, _ = self.forward(X)
        return activations[-1]

    def save(self, path: str):
        """Save model weights"""
        model_data = {
            'architecture': self.architecture,
            'weights': [w.tolist() for w in self.weights],
            'biases': [b.tolist() for b in self.biases]
        }
        with open(path, 'wb') as f:
            pickle.dump(model_data, f)
        print(f"Model saved to {path}")

    def load(self, path: str):
        """Load model weights"""
        with open(path, 'rb') as f:
            model_data = pickle.load(f)
        self.architecture = model_data['architecture']
        self.weights = [np.array(w) for w in model_data['weights']]
        self.biases = [np.array(b) for b in model_data['biases']]
        print(f"Model loaded from {path}")


def extract_features(sample: dict) -> np.ndarray:
    """Extract feature vector from sample"""

    gripper = sample['gripper']
    fabric = sample['fabric']
    pressure = sample['pneumatic_pressure']

    features = [
        gripper['finger_length'],
        gripper['finger_width'],
        gripper['durometer'],
        pressure,
        fabric['E1'] / 100,  # Normalized
        fabric['friction'],
        gripper['finger_spacing'],
        1.0,  # closure_time placeholder
        sample['metrics']['contact_area'],
        sample['metrics']['wrapping_index'],
        sample['metrics']['compliance_match'],
        float(sample['success'])  # Force closure placeholder
    ]

    return np.array(features)


def load_dataset(train_path: str, val_path: str) -> Tuple[np.ndarray, np.ndarray, np.ndarray, np.ndarray]:
    """Load and preprocess dataset"""

    print("Loading datasets...")

    with open(train_path, 'r') as f:
        train_data = json.load(f)

    with open(val_path, 'r') as f:
        val_data = json.load(f)

    # Extract features and labels
    X_train = []
    y_train = []

    for sample in train_data['samples']:
        features = extract_features(sample)
        X_train.append(features)
        y_train.append(1.0 if sample['success'] else 0.0)

    X_val = []
    y_val = []

    for sample in val_data['samples']:
        features = extract_features(sample)
        X_val.append(features)
        y_val.append(1.0 if sample['success'] else 0.0)

    X_train = np.array(X_train).T  # (features, samples)
    y_train = np.array(y_train).reshape(1, -1)
    X_val = np.array(X_val).T
    y_val = np.array(y_val).reshape(1, -1)

    # Normalize features
    mean = np.mean(X_train, axis=1, keepdims=True)
    std = np.std(X_train, axis=1, keepdims=True) + 1e-8

    X_train = (X_train - mean) / std
    X_val = (X_val - mean) / std

    print(f"Training samples: {X_train.shape[1]}")
    print(f"Validation samples: {X_val.shape[1]}")
    print(f"Features: {X_train.shape[0]}")
    print(f"Training success rate: {np.mean(y_train):.2%}")
    print(f"Validation success rate: {np.mean(y_val):.2%}")

    # Save normalization parameters
    with open('normalization_params.pkl', 'wb') as f:
        pickle.dump({'mean': mean, 'std': std}, f)

    return X_train, y_train, X_val, y_val


def main():
    """Train grasp predictor"""

    # Load datasets
    X_train, y_train, X_val, y_val = load_dataset(
        'gripper_dataset.json',
        'gripper_dataset_val.json'
    )

    # Create and train model
    model = GraspPredictorMLP(architecture=[12, 32, 16, 1])

    history = model.train(
        X_train, y_train,
        X_val, y_val,
        epochs=200,
        batch_size=64,
        learning_rate=0.01
    )

    # Save model
    model.save('grasp_predictor_model.pkl')

    # Test predictions
    print("\nTesting predictions on validation set:")
    predictions = model.predict(X_val[:, :10])
    print("Predictions (first 10):", predictions.flatten())
    print("Ground truth:", y_val.flatten()[:10])


if __name__ == '__main__':
    main()
