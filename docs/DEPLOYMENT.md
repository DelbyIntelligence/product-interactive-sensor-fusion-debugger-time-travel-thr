# Deployment Guide

## Quick Deployment with Docker

The fastest way to deploy the Sensor Fusion Debugger is using Docker Compose:

```bash
# 1. Clone repository
git clone https://github.com/delby-ai/sensor-fusion.git
cd sensor-fusion

# 2. Build and start services
docker-compose up -d

# 3. Access application
open http://localhost
```

## Manual Deployment

### Prerequisites

- Python 3.10+
- Node.js 18+
- CUDA 11.8+ with compatible GPU (optional but recommended)
- Nginx (for production)
- 16GB+ RAM
- 20GB+ storage

### Step 1: Setup Python Backend

```bash
# Create virtual environment
python3 -m venv venv
source venv/bin/activate  # or `venv\Scripts\activate` on Windows

# Install dependencies
cd python
pip install -r requirements.txt

# Verify installation
python -c "import torch; print(f'PyTorch: {torch.__version__}'); print(f'CUDA available: {torch.cuda.is_available()}')"
```

### Step 2: Train Model

```bash
# Generate synthetic data (optional)
cd python/data
python generate_samples.py --num-frames 100 --sensor-hz 50

# Train model
cd ..
python train.py \
  --train-samples 10000 \
  --val-samples 2000 \
  --batch-size 16 \
  --epochs 50 \
  --learning-rate 1e-4 \
  --output-dir models/

# Monitor training
tensorboard --logdir models/run_*/logs
```

### Step 3: Build Frontend

```bash
# Install dependencies
npm install

# Build for production
npm run build

# Output will be in ./dist directory
```

### Step 4: Production Server Setup

#### Option A: Using Systemd (Linux)

Create `/etc/systemd/system/sensor-fusion.service`:

```ini
[Unit]
Description=Sensor Fusion Inference Server
After=network.target

[Service]
Type=simple
User=ubuntu
WorkingDirectory=/opt/sensor-fusion/python
Environment="PATH=/opt/sensor-fusion/venv/bin"
ExecStart=/opt/sensor-fusion/venv/bin/python inference.py \
  --model-path /opt/sensor-fusion/python/models/best_model.pth \
  --host 0.0.0.0 \
  --port 8000
Restart=always
RestartSec=10

[Install]
WantedBy=multi-user.target
```

Start service:
```bash
sudo systemctl enable sensor-fusion
sudo systemctl start sensor-fusion
sudo systemctl status sensor-fusion
```

#### Option B: Using PM2 (Node.js)

```bash
# Install PM2
npm install -g pm2

# Start inference server
pm2 start python/inference.py \
  --name sensor-fusion-api \
  --interpreter python3 \
  -- --model-path python/models/best_model.pth

# Setup auto-restart
pm2 startup
pm2 save
```

### Step 5: Configure Nginx

Create `/etc/nginx/sites-available/sensor-fusion`:

```nginx
server {
    listen 80;
    server_name sensor-fusion.example.com;

    # Frontend
    location / {
        root /opt/sensor-fusion/dist;
        try_files $uri $uri/ /index.html;
        
        # Cache static assets
        location ~* \.(js|css|png|jpg|jpeg|gif|ico|svg|woff|woff2|ttf|eot)$ {
            expires 1y;
            add_header Cache-Control "public, immutable";
        }
    }

    # API proxy
    location /api/ {
        proxy_pass http://localhost:8000/;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        
        # Increase timeout for inference
        proxy_read_timeout 60s;
        proxy_connect_timeout 60s;
    }

    # WebSocket proxy
    location /ws/ {
        proxy_pass http://localhost:8000/ws/;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_set_header Host $host;
        proxy_read_timeout 86400;
    }
}
```

Enable and restart:
```bash
sudo ln -s /etc/nginx/sites-available/sensor-fusion /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl restart nginx
```

### Step 6: SSL/TLS Setup (Production)

```bash
# Install certbot
sudo apt-get install certbot python3-certbot-nginx

# Get certificate
sudo certbot --nginx -d sensor-fusion.example.com

# Auto-renewal is configured automatically
```

## Cloud Deployment

### AWS EC2

1. **Launch EC2 Instance**
   - AMI: Ubuntu 22.04 LTS
   - Instance Type: g4dn.xlarge (GPU) or t3.xlarge (CPU)
   - Storage: 50GB+ EBS
   - Security Group: Allow ports 80, 443, 8000

2. **Setup**
   ```bash
   # Install NVIDIA drivers (for GPU instances)
   sudo apt-get update
   sudo apt-get install -y nvidia-driver-535
   
   # Follow manual deployment steps above
   ```

3. **Elastic IP**
   - Allocate and associate Elastic IP
   - Update DNS records

### Google Cloud Platform

```bash
# Create VM instance
gcloud compute instances create sensor-fusion \
  --machine-type=n1-standard-4 \
  --accelerator=type=nvidia-tesla-t4,count=1 \
  --image-family=ubuntu-2204-lts \
  --image-project=ubuntu-os-cloud \
  --boot-disk-size=50GB \
  --zone=us-central1-a

# SSH and deploy
gcloud compute ssh sensor-fusion
```

### Azure

```bash
# Create VM
az vm create \
  --resource-group sensor-fusion-rg \
  --name sensor-fusion-vm \
  --image UbuntuLTS \
  --size Standard_NC6 \
  --admin-username azureuser \
  --generate-ssh-keys

# Open ports
az vm open-port --port 80 --resource-group sensor-fusion-rg --name sensor-fusion-vm
az vm open-port --port 443 --resource-group sensor-fusion-rg --name sensor-fusion-vm
```

## Kubernetes Deployment

### Deployment Manifest

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: sensor-fusion
spec:
  replicas: 3
  selector:
    matchLabels:
      app: sensor-fusion
  template:
    metadata:
      labels:
        app: sensor-fusion
    spec:
      containers:
      - name: sensor-fusion
        image: sensor-fusion:latest
        ports:
        - containerPort: 8000
        - containerPort: 80
        resources:
          limits:
            nvidia.com/gpu: 1
            memory: "8Gi"
            cpu: "4"
          requests:
            memory: "4Gi"
            cpu: "2"
        volumeMounts:
        - name: models
          mountPath: /app/python/models
      volumes:
      - name: models
        persistentVolumeClaim:
          claimName: models-pvc
---
apiVersion: v1
kind: Service
metadata:
  name: sensor-fusion-service
spec:
  selector:
    app: sensor-fusion
  ports:
  - name: http
    port: 80
    targetPort: 80
  - name: api
    port: 8000
    targetPort: 8000
  type: LoadBalancer
```

Apply:
```bash
kubectl apply -f k8s/deployment.yaml
kubectl get pods
kubectl get services
```

## Monitoring & Observability

### Prometheus Metrics

Add to `inference.py`:
```python
from prometheus_client import Counter, Histogram, start_http_server

inference_counter = Counter('inference_requests_total', 'Total inference requests')
inference_duration = Histogram('inference_duration_seconds', 'Inference duration')

# Start metrics server
start_http_server(9090)
```

### Grafana Dashboard

1. Import Grafana dashboard
2. Add Prometheus data source
3. Monitor:
   - Inference latency (p50, p95, p99)
   - Request rate
   - Error rate
   - GPU utilization
   - Memory usage

### Logging

Configure structured logging:
```python
import logging
import json

logging.basicConfig(
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s',
    level=logging.INFO
)
```

Ship logs to:
- ELK Stack (Elasticsearch, Logstash, Kibana)
- Splunk
- Datadog
- CloudWatch (AWS)

## Performance Tuning

### GPU Optimization

```python
# Use mixed precision
from torch.cuda.amp import autocast

with autocast():
    output = model(camera, lidar, radar)
```

### Model Optimization

```bash
# Convert to TorchScript
python -c "import torch; from model import create_model; model = create_model('base'); scripted = torch.jit.script(model); torch.jit.save(scripted, 'model_scripted.pt')"

# Or export to ONNX
python -c "import torch; from model import create_model; model = create_model('base'); torch.onnx.export(model, (camera, lidar, radar), 'model.onnx')"
```

### Load Balancing

Use Nginx upstream for multiple inference servers:
```nginx
upstream inference_backend {
    least_conn;
    server 10.0.1.10:8000;
    server 10.0.1.11:8000;
    server 10.0.1.12:8000;
}

location /api/ {
    proxy_pass http://inference_backend/;
}
```

## Security Hardening

### API Security

1. **Add authentication**
   ```python
   from fastapi.security import HTTPBearer
   
   security = HTTPBearer()
   
   @app.post("/inference")
   async def run_inference(data: SensorInput, credentials: HTTPAuthorizationCredentials = Security(security)):
       # Verify token
       pass
   ```

2. **Rate limiting**
   ```python
   from slowapi import Limiter
   
   limiter = Limiter(key_func=get_remote_address)
   app.state.limiter = limiter
   
   @app.post("/inference")
   @limiter.limit("100/minute")
   async def run_inference(request: Request, data: SensorInput):
       pass
   ```

3. **CORS configuration**
   ```python
   app.add_middleware(
       CORSMiddleware,
       allow_origins=["https://sensor-fusion.example.com"],
       allow_credentials=True,
       allow_methods=["POST", "GET"],
       allow_headers=["*"],
   )
   ```

### Firewall Rules

```bash
# UFW (Ubuntu)
sudo ufw allow 80/tcp
sudo ufw allow 443/tcp
sudo ufw enable
```

## Backup & Recovery

### Model Backup

```bash
# Backup models
tar -czf models-backup-$(date +%Y%m%d).tar.gz python/models/

# Upload to S3
aws s3 cp models-backup-*.tar.gz s3://my-bucket/backups/
```

### Database Backup (if using)

```bash
# Redis backup
redis-cli BGSAVE
cp /var/lib/redis/dump.rdb /backup/redis-$(date +%Y%m%d).rdb
```

## Troubleshooting

### Common Issues

1. **Out of GPU memory**
   - Reduce batch size
   - Use gradient checkpointing
   - Enable mixed precision

2. **Slow inference**
   - Check GPU utilization: `nvidia-smi`
   - Profile with PyTorch profiler
   - Optimize data preprocessing

3. **WebSocket disconnects**
   - Increase nginx timeout: `proxy_read_timeout 300s;`
   - Check firewall rules
   - Verify WebSocket support

### Health Checks

```bash
# Check inference server
curl http://localhost:8000/health

# Check model loaded
curl http://localhost:8000/model/info

# Test inference
curl -X POST http://localhost:8000/inference \
  -H "Content-Type: application/json" \
  -d @test_data.json
```

## Scaling

### Horizontal Scaling

1. Deploy multiple inference servers
2. Use load balancer (Nginx, HAProxy, or cloud LB)
3. Share model storage (NFS, S3)
4. Use Redis for session state

### Vertical Scaling

1. Upgrade to larger GPU (T4 → V100 → A100)
2. Increase CPU cores
3. Add more RAM
4. Use faster storage (SSD)

## Cost Optimization

1. **Use spot instances** (AWS, GCP) for training
2. **Auto-scaling** based on load
3. **Model optimization** to reduce compute
4. **Caching** frequently accessed data
5. **CDN** for static assets

---

**Need help?** Open an issue on [GitHub](https://github.com/delby-ai/sensor-fusion/issues)
