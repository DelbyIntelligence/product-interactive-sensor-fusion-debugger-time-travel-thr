# Multi-stage Dockerfile for sensor fusion application

# Stage 1: Python backend
FROM nvidia/cuda:11.8.0-cudnn8-runtime-ubuntu22.04 as python-base

# Install Python and dependencies
RUN apt-get update && apt-get install -y \
    python3.10 \
    python3-pip \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app

# Copy Python requirements
COPY python/requirements.txt /app/python/requirements.txt

# Install Python dependencies
RUN pip3 install --no-cache-dir -r /app/python/requirements.txt

# Copy Python code
COPY python/ /app/python/

# Stage 2: Node.js frontend build
FROM node:18-alpine as frontend-build

WORKDIR /app

# Copy package files
COPY package*.json ./
COPY tsconfig*.json ./
COPY vite.config.ts ./
COPY tailwind.config.js ./

# Install dependencies
RUN npm ci

# Copy source code
COPY src/ ./src/
COPY public/ ./public/
COPY index.html ./

# Build frontend
RUN npm run build

# Stage 3: Final production image
FROM nvidia/cuda:11.8.0-cudnn8-runtime-ubuntu22.04

# Install Python, Node.js, and nginx
RUN apt-get update && apt-get install -y \
    python3.10 \
    python3-pip \
    nginx \
    curl \
    && curl -fsSL https://deb.nodesource.com/setup_18.x | bash - \
    && apt-get install -y nodejs \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app

# Copy Python backend from python-base
COPY --from=python-base /usr/local/lib/python3.10/dist-packages /usr/local/lib/python3.10/dist-packages
COPY --from=python-base /app/python /app/python

# Copy built frontend from frontend-build
COPY --from=frontend-build /app/dist /app/dist

# Copy nginx config
COPY docker/nginx.conf /etc/nginx/sites-available/default

# Expose ports
EXPOSE 8000 3000 80

# Health check
HEALTHCHECK --interval=30s --timeout=10s --start-period=5s --retries=3 \
    CMD curl -f http://localhost:8000/health || exit 1

# Start script
COPY docker/start.sh /app/start.sh
RUN chmod +x /app/start.sh

CMD ["/app/start.sh"]
