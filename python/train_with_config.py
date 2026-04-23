#!/usr/bin/env python3
"""
Train with JSON configuration file

Usage:
    python train_with_config.py train_config_small.json
    python train_with_config.py custom_config.json
"""

import json
import argparse
import sys
from pathlib import Path

# Import training function
from train import main as train_main


class ConfigNamespace:
    """Convert dict to namespace for argparse compatibility"""
    def __init__(self, config_dict):
        for key, value in config_dict.items():
            setattr(self, key, value)


def load_and_train(config_path):
    """Load JSON config and run training"""
    config_file = Path(config_path)

    if not config_file.exists():
        print(f"ERROR: Config file not found: {config_path}")
        sys.exit(1)

    print(f"Loading configuration from: {config_path}")
    with open(config_file, 'r') as f:
        config = json.load(f)

    # Remove description if present
    description = config.pop('description', None)
    if description:
        print(f"Config description: {description}")

    # Print configuration
    print("\nTraining Configuration:")
    print("-" * 50)
    for key, value in config.items():
        print(f"  {key:20s}: {value}")
    print("-" * 50)
    print()

    # Convert to namespace and run training
    args = ConfigNamespace(config)
    train_main(args)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(
        description="Train sensor fusion model with JSON config",
        formatter_class=argparse.RawDescriptionHelpFormatter,
        epilog="""
Example configs:
  train_config_small.json  - Tiny model for CPU training (500 samples, 3 epochs)

Create custom configs with these fields:
  {
    "train_samples": 10000,
    "val_samples": 2000,
    "batch_size": 16,
    "num_workers": 4,
    "seed": 42,
    "model_type": "base",
    "hidden_dim": 256,
    "num_heads": 8,
    "epochs": 50,
    "learning_rate": 0.0001,
    "weight_decay": 0.00001,
    "output_dir": "python/models"
  }
        """
    )
    parser.add_argument(
        'config',
        type=str,
        help='Path to JSON configuration file'
    )

    args = parser.parse_args()
    load_and_train(args.config)
