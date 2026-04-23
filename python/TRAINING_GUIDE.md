# Sensor Fusion Model Training Guide

Complete guide for training the sensor fusion model for autonomous vehicle perception.

## Quick Start

### CPU Training (Tiny Model)

```bash
# Option 1: Direct command line
python3 python/train.py \
    --train-samples 500 \
    --val-samples 100 \
    --batch-size 4 \
    --num-workers 0 \
    --epochs 3 \
    --hidden-dim 64 \
    --num-heads 4 \
    --output-dir python/models

# Option 2: Using config file
python3 python/train_with_config.py python/train_config_small.json
```

**Expected results:**
- Training time: 2-3 minutes on CPU
- Model size: ~5-10 MB
- Validation loss: ~0.3-0.5

### GPU Training (Full Model)

```bash
# Launch script with size presets
./python/launch_gpu_training.sh small    # 5K samples, ~10 min
./python/launch_gpu_training.sh medium   # 50K samples, ~2 hours
./python/launch_gpu_training.sh full     # 200K samples, ~8 hours
```

## Training Pipeline Overview

### 1. Data Generation
The training uses **synthetic sensor data** that simulates real autonomous vehicle scenarios:

**Scenarios:**
- Pedestrian crossing
- Vehicle cut-in
- Emergency braking
- Lane change
- Intersection navigation

**Sensor Modalities:**
- **Camera**: 224x224 RGB images with Gaussian blobs for objects
- **LiDAR**: 1024 point clouds with [x, y, z, intensity]
- **Radar**: 32 targets with [range, azimuth, elevation, velocity, RCS]

### 2. Model Architecture

**Sensor Fusion Network** with multi-head attention:
- **Camera Encoder**: ResNet-style CNN
- **LiDAR Encoder**: PointNet-style architecture
- **Radar Encoder**: MLP-based feature extraction
- **Fusion**: Multi-head attention across modalities
- **Outputs**: Object detection (class + bbox) + temporal consistency score

### 3. Training Process

```
1. Generate synthetic data for each batch
2. Encode each sensor modality separately
3. Fuse features with multi-head attention
4. Predict detections and temporal scores
5. Compute losses and backpropagate
6. Save best model based on validation loss
```

## Configuration Options

### Small (CPU-friendly)
```json
{
  "train_samples": 500,
  "val_samples": 100,
  "batch_size": 4,
  "hidden_dim": 64,
  "num_heads": 4,
  "epochs": 3
}
```
- **Use case**: Pipeline verification, quick testing
- **Time**: 2-3 minutes on CPU
- **Memory**: ~2 GB RAM

### Medium (GPU recommended)
```json
{
  "train_samples": 50000,
  "val_samples": 10000,
  "batch_size": 64,
  "hidden_dim": 256,
  "num_heads": 8,
  "epochs": 50
}
```
- **Use case**: Good quality model, reasonable training time
- **Time**: ~2 hours on V100 GPU
- **Memory**: ~16 GB VRAM

### Full (GPU required)
```json
{
  "train_samples": 200000,
  "val_samples": 20000,
  "batch_size": 128,
  "hidden_dim": 512,
  "num_heads": 16,
  "epochs": 100
}
```
- **Use case**: Production quality model
- **Time**: ~8 hours on A100 GPU
- **Memory**: ~32 GB VRAM

## Command Line Arguments

```bash
python3 python/train.py [OPTIONS]

Data Options:
  --train-samples N     Number of training samples (default: 10000)
  --val-samples N       Number of validation samples (default: 2000)
  --batch-size N        Batch size (default: 16)
  --num-workers N       DataLoader workers (default: 4)
  --seed N              Random seed (default: 42)

Model Options:
  --model-type TYPE     Model type: 'base' or 'temporal' (default: base)
  --hidden-dim N        Hidden dimension (default: 256)
  --num-heads N         Number of attention heads (default: 8)

Training Options:
  --epochs N            Number of epochs (default: 50)
  --learning-rate LR    Learning rate (default: 1e-4)
  --weight-decay WD     Weight decay (default: 1e-5)

Output Options:
  --output-dir DIR      Output directory (default: python/models)
```

## Output Structure

After training:
```
python/models/
└── run_20260423_133221/
    ├── config.json           # Training configuration
    ├── best_model.pth        # Best model checkpoint
    ├── latest_model.pth      # Latest model checkpoint
    └── logs/                 # TensorBoard logs

python/weights/
└── best_model.pth            # Production weights (copied from best run)
```

## Model Checkpoint Format

```python
checkpoint = {
    'epoch': 49,
    'model_state_dict': {...},      # Model weights
    'optimizer_state_dict': {...},  # Optimizer state
    'val_loss': 0.3245,             # Best validation loss
    'config': {                      # Training config
        'train_samples': 10000,
        'hidden_dim': 256,
        ...
    }
}
```

## Monitoring Training

### TensorBoard

```bash
# View training metrics
tensorboard --logdir python/models/run_YYYYMMDD_HHMMSS/logs

# Navigate to http://localhost:6006
```

**Metrics tracked:**
- `train/loss` - Combined training loss
- `train/detection_loss` - Object detection loss
- `train/temporal_loss` - Temporal consistency loss
- `val/loss` - Validation loss
- `learning_rate` - Current learning rate

### Training Logs

```bash
# Watch training progress
tail -f python/logs/training_*.log

# Check specific run
cat python/models/run_YYYYMMDD_HHMMSS/config.json
```

## Verification

### Test Model Loading

```python
import torch
from python.model import create_model

# Load checkpoint
checkpoint = torch.load('python/weights/best_model.pth', map_location='cpu')

# Create model
model = create_model(
    model_type=checkpoint['config']['model_type'],
    hidden_dim=checkpoint['config']['hidden_dim'],
    num_heads=checkpoint['config']['num_heads'],
    num_classes=10
)

# Load weights
model.load_state_dict(checkpoint['model_state_dict'])
print(f"✓ Model loaded: {sum(p.numel() for p in model.parameters()):,} parameters")
```

### Test Inference

```python
# Start inference server
python3 python/inference.py --model-path python/weights/best_model.pth

# In another terminal, test API
curl http://localhost:8000/health
curl http://localhost:8000/model/info
```

## GPU Instance Setup

### AWS Setup

```bash
# Launch GPU instance (example: g5.2xlarge with A10G)
aws ec2 run-instances \
    --image-id ami-0c55b159cbfafe1f0 \
    --instance-type g5.2xlarge \
    --key-name your-key

# SSH into instance
ssh -i your-key.pem ubuntu@<instance-ip>

# Install dependencies
sudo apt-get update
sudo apt-get install -y python3-pip nvidia-driver-525
pip3 install torch torchvision --index-url https://download.pytorch.org/whl/cu118
pip3 install -r python/requirements.txt

# Verify GPU
nvidia-smi
python3 -c "import torch; print(torch.cuda.is_available())"

# Run training
./python/launch_gpu_training.sh medium
```

### Google Cloud Setup

```bash
# Create GPU VM
gcloud compute instances create sensor-fusion-trainer \
    --zone=us-central1-a \
    --machine-type=n1-standard-8 \
    --accelerator=type=nvidia-tesla-v100,count=1 \
    --image-family=pytorch-latest-gpu \
    --image-project=deeplearning-platform-release

# SSH and train
gcloud compute ssh sensor-fusion-trainer
./python/launch_gpu_training.sh medium
```

## Troubleshooting

### Out of Memory (OOM)

**Solutions:**
1. Reduce batch size: `--batch-size 8`
2. Reduce model size: `--hidden-dim 128`
3. Use gradient accumulation (modify train.py)
4. Use CPU: PyTorch will auto-fallback

### Slow Training

**Solutions:**
1. Increase num_workers: `--num-workers 8`
2. Use GPU if available
3. Reduce training samples for testing
4. Use mixed precision (requires code modification)

### NaN Loss

**Solutions:**
1. Reduce learning rate: `--learning-rate 1e-5`
2. Check input data normalization
3. Add gradient clipping (modify train.py)

### Low Model Quality

**Solutions:**
1. Increase training samples: `--train-samples 50000`
2. Increase model capacity: `--hidden-dim 512`
3. Train for more epochs: `--epochs 100`
4. Adjust learning rate schedule

## Next Steps

After successful training:

1. **Copy weights to production:**
   ```bash
   cp python/models/run_*/best_model.pth python/weights/best_model.pth
   ```

2. **Start inference server:**
   ```bash
   python3 python/inference.py
   ```

3. **Test the demo:**
   ```bash
   npm run dev
   # Navigate to http://localhost:5173
   ```

4. **Deploy:**
   ```bash
   npm run build
   docker build -t sensor-fusion .
   docker run -p 8000:8000 sensor-fusion
   ```

## Custom Training Data

To use real sensor data instead of synthetic:

1. **Create custom dataset class** in `train.py`:
   ```python
   class RealSensorDataset(Dataset):
       def __init__(self, data_dir):
           self.camera_files = glob(f"{data_dir}/camera/*.jpg")
           self.lidar_files = glob(f"{data_dir}/lidar/*.pcd")
           self.radar_files = glob(f"{data_dir}/radar/*.json")
   
       def __getitem__(self, idx):
           # Load and return real sensor data
           ...
   ```

2. **Modify data loading** in `main()`:
   ```python
   train_dataset = RealSensorDataset('path/to/data/train')
   val_dataset = RealSensorDataset('path/to/data/val')
   ```

## Performance Benchmarks

| Configuration | Hardware | Time | Val Loss | Parameters |
|--------------|----------|------|----------|------------|
| Small | CPU 4-core | 2 min | 0.48 | 1.5M |
| Small | T4 GPU | 30 sec | 0.45 | 1.5M |
| Medium | V100 GPU | 2 hours | 0.28 | 12M |
| Full | A100 GPU | 8 hours | 0.18 | 45M |

## Support

- Issues: Check training logs in `python/models/run_*/`
- TensorBoard: `tensorboard --logdir python/models/run_*/logs`
- Model info: `python3 -c "import torch; print(torch.load('python/weights/best_model.pth', map_location='cpu'))"`
