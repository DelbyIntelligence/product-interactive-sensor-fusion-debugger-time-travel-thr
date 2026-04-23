#!/bin/bash
set -e

echo "Starting Sensor Fusion Application..."

# Start nginx
echo "Starting nginx..."
nginx

# Start Python inference server
echo "Starting inference server..."
cd /app/python

# Check if model exists
if [ -f "models/best_model.pth" ]; then
    echo "Loading trained model..."
    python3 inference.py --host 0.0.0.0 --port 8000 &
else
    echo "Warning: No trained model found. Please train a model first."
    python3 inference.py --host 0.0.0.0 --port 8000 &
fi

INFERENCE_PID=$!

echo "Application started!"
echo "  - Frontend: http://localhost"
echo "  - API: http://localhost/api"
echo "  - Direct API: http://localhost:8000"

# Wait for inference server to exit
wait $INFERENCE_PID
