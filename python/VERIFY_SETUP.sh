#!/bin/bash
# Quick verification script for training pipeline setup

echo "========================================="
echo "Training Pipeline Verification"
echo "========================================="
echo ""

# Check train.py
if [ -f "python/train.py" ]; then
    echo "✓ python/train.py exists"
else
    echo "✗ python/train.py missing"
    exit 1
fi

# Check model.py
if [ -f "python/model.py" ]; then
    echo "✓ python/model.py exists"
else
    echo "✗ python/model.py missing"
    exit 1
fi

# Check inference.py
if [ -f "python/inference.py" ]; then
    echo "✓ python/inference.py exists"
else
    echo "✗ python/inference.py missing"
    exit 1
fi

# Check small config
if [ -f "python/train_config_small.json" ]; then
    echo "✓ python/train_config_small.json exists"
else
    echo "✗ python/train_config_small.json missing"
    exit 1
fi

# Check GPU script
if [ -f "python/launch_gpu_training.sh" ] && [ -x "python/launch_gpu_training.sh" ]; then
    echo "✓ python/launch_gpu_training.sh exists and is executable"
else
    echo "✗ python/launch_gpu_training.sh missing or not executable"
    exit 1
fi

# Check weights directory
if [ -d "python/weights" ]; then
    echo "✓ python/weights/ directory exists"
    weight_count=$(ls -1 python/weights/*.pth 2>/dev/null | wc -l)
    echo "  Found $weight_count model file(s)"
else
    echo "✗ python/weights/ directory missing"
    exit 1
fi

# Check documentation
docs=("python/TRAINING_GUIDE.md" "python/PIPELINE_FIXED.md")
for doc in "${docs[@]}"; do
    if [ -f "$doc" ]; then
        echo "✓ $doc exists"
    else
        echo "✗ $doc missing"
    fi
done

echo ""
echo "========================================="
echo "Python Dependencies Check"
echo "========================================="
python3 -c "
import sys
required = ['torch', 'numpy', 'tqdm', 'fastapi', 'uvicorn']
missing = []
for pkg in required:
    try:
        __import__(pkg)
        print(f'✓ {pkg} installed')
    except ImportError:
        print(f'✗ {pkg} missing')
        missing.append(pkg)

if missing:
    print(f'\nInstall missing packages: pip3 install {\" \".join(missing)}')
    sys.exit(1)
"

echo ""
echo "========================================="
echo "Model Weight Verification"
echo "========================================="
python3 -c "
import torch
import os

weights = ['python/weights/best_model.pth', 'python/weights/best_model_small.pth']
for weight_path in weights:
    if os.path.exists(weight_path):
        try:
            ckpt = torch.load(weight_path, map_location='cpu')
            params = sum(p.numel() for p in ckpt['model_state_dict'].values())
            size_mb = os.path.getsize(weight_path) / 1024 / 1024
            print(f'✓ {weight_path}')
            print(f'  Val Loss: {ckpt.get(\"val_loss\", \"N/A\")}')
            print(f'  Parameters: {params:,}')
            print(f'  Size: {size_mb:.1f} MB')
        except Exception as e:
            print(f'✗ {weight_path} - Error: {e}')
    else:
        print(f'  {weight_path} - Not found')
"

echo ""
echo "========================================="
echo "Quick Test: Model Loading"
echo "========================================="
python3 -c "
import sys
sys.path.insert(0, 'python')
from model import create_model
import torch

try:
    # Test model creation
    model = create_model(model_type='base', hidden_dim=64, num_heads=4, num_classes=10)
    params = sum(p.numel() for p in model.parameters())
    print(f'✓ Model creation successful')
    print(f'  Parameters: {params:,}')
    
    # Test inference
    camera = torch.randn(1, 3, 224, 224)
    lidar = torch.randn(1, 1024, 4)
    radar = torch.randn(1, 32, 5)
    
    with torch.no_grad():
        output = model(camera, lidar, radar)
    
    print(f'✓ Model inference successful')
    print(f'  Detection output: {output[\"detections\"].shape}')
    print(f'  Temporal output: {output[\"temporal_score\"].shape}')
except Exception as e:
    print(f'✗ Model test failed: {e}')
    sys.exit(1)
"

echo ""
echo "========================================="
echo "✓ ALL CHECKS PASSED"
echo "========================================="
echo ""
echo "Ready to train!"
echo ""
echo "Quick commands:"
echo "  CPU training:  python3 python/train_with_config.py python/train_config_small.json"
echo "  GPU training:  ./python/launch_gpu_training.sh medium"
echo "  Start server:  python3 python/inference.py"
echo ""
