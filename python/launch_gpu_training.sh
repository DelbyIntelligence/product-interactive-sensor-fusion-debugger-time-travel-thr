#!/bin/bash
#
# GPU Training Launch Script for Sensor Fusion Model
#
# INSTANCE REQUIREMENTS:
#   - GPU: NVIDIA A100 (40GB) or V100 (32GB) recommended
#   - RAM: 32GB minimum, 64GB recommended
#   - Storage: 100GB for datasets and checkpoints
#   - CUDA: 11.8 or higher
#   - PyTorch: 2.0+ with CUDA support
#
# AWS Instance Recommendations:
#   - p3.2xlarge (V100 16GB) - Budget option: $3.06/hr
#   - p3.8xlarge (4x V100 32GB) - Multi-GPU: $12.24/hr
#   - p4d.24xlarge (8x A100 40GB) - High performance: $32.77/hr
#   - g5.2xlarge (A10G 24GB) - Cost effective: $1.21/hr
#
# Usage:
#   ./launch_gpu_training.sh [full|medium|small]
#

set -e  # Exit on error

# Configuration selection
CONFIG=${1:-full}

echo "================================================"
echo "Sensor Fusion Model Training - GPU Mode"
echo "================================================"
echo "Configuration: $CONFIG"
echo ""

# Check for CUDA
if ! command -v nvidia-smi &> /dev/null; then
    echo "ERROR: nvidia-smi not found. GPU not available."
    exit 1
fi

echo "GPU Information:"
nvidia-smi --query-gpu=name,memory.total --format=csv
echo ""

# Check for Python packages
echo "Checking dependencies..."
python3 -c "import torch; print(f'PyTorch: {torch.__version__}'); print(f'CUDA Available: {torch.cuda.is_available()}'); print(f'CUDA Version: {torch.version.cuda}')"

if ! python3 -c "import torch; assert torch.cuda.is_available()" 2>/dev/null; then
    echo "ERROR: PyTorch CUDA not available. Please install PyTorch with CUDA support:"
    echo "  pip3 install torch torchvision --index-url https://download.pytorch.org/whl/cu118"
    exit 1
fi

# Set training arguments based on configuration
case $CONFIG in
    small)
        TRAIN_SAMPLES=5000
        VAL_SAMPLES=1000
        BATCH_SIZE=32
        EPOCHS=10
        HIDDEN_DIM=128
        NUM_HEADS=4
        echo "Small config: Fast training for pipeline verification"
        ;;
    medium)
        TRAIN_SAMPLES=50000
        VAL_SAMPLES=10000
        BATCH_SIZE=64
        EPOCHS=50
        HIDDEN_DIM=256
        NUM_HEADS=8
        echo "Medium config: Balanced quality/speed"
        ;;
    full)
        TRAIN_SAMPLES=200000
        VAL_SAMPLES=20000
        BATCH_SIZE=128
        EPOCHS=100
        HIDDEN_DIM=512
        NUM_HEADS=16
        echo "Full config: Maximum quality (long training time)"
        ;;
    *)
        echo "ERROR: Unknown config '$CONFIG'. Use: full, medium, or small"
        exit 1
        ;;
esac

echo ""
echo "Training Parameters:"
echo "  - Training samples: $TRAIN_SAMPLES"
echo "  - Validation samples: $VAL_SAMPLES"
echo "  - Batch size: $BATCH_SIZE"
echo "  - Epochs: $EPOCHS"
echo "  - Hidden dim: $HIDDEN_DIM"
echo "  - Attention heads: $NUM_HEADS"
echo ""

# Create output directory
mkdir -p python/models
mkdir -p python/weights
mkdir -p python/logs

# Start training
echo "Starting training..."
echo "================================================"
echo ""

# Run training with tensorboard logging
python3 python/train.py \
    --train-samples $TRAIN_SAMPLES \
    --val-samples $VAL_SAMPLES \
    --batch-size $BATCH_SIZE \
    --num-workers 4 \
    --epochs $EPOCHS \
    --hidden-dim $HIDDEN_DIM \
    --num-heads $NUM_HEADS \
    --learning-rate 1e-4 \
    --weight-decay 1e-5 \
    --output-dir python/models \
    2>&1 | tee python/logs/training_${CONFIG}_$(date +%Y%m%d_%H%M%S).log

# Check if training succeeded
if [ $? -eq 0 ]; then
    echo ""
    echo "================================================"
    echo "Training completed successfully!"
    echo "================================================"

    # Copy best model to weights directory
    LATEST_RUN=$(ls -td python/models/run_* | head -1)
    if [ -d "$LATEST_RUN" ]; then
        echo "Copying weights to python/weights/..."
        cp "$LATEST_RUN/best_model.pth" python/weights/best_model.pth
        echo "✓ Weights saved to python/weights/best_model.pth"

        # Show model info
        echo ""
        echo "Model checkpoint info:"
        python3 -c "
import torch
ckpt = torch.load('python/weights/best_model.pth', map_location='cpu')
print(f'  Epoch: {ckpt[\"epoch\"]}')
print(f'  Val Loss: {ckpt[\"val_loss\"]:.4f}')
params = sum(p.numel() for p in ckpt['model_state_dict'].values())
print(f'  Parameters: {params:,}')
"
    fi

    echo ""
    echo "To view training logs:"
    echo "  tensorboard --logdir $LATEST_RUN/logs"
    echo ""
    echo "To test inference:"
    echo "  python3 python/inference.py --model-path python/weights/best_model.pth"

else
    echo ""
    echo "ERROR: Training failed. Check logs for details."
    exit 1
fi
