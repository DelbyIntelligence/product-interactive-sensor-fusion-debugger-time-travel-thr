# Deployment Guide - Sensor Fusion Debugger

## GitHub Pages Deployment

This project is configured for GitHub Pages deployment with the base path `/product-10911/`.

### Automatic Deployment

1. **Build the project:**
   ```bash
   npm install
   npm run build
   ```

2. **Deploy to GitHub Pages:**
   The `dist/` folder contains the production build. Configure your repository:
   - Go to Settings → Pages
   - Source: Deploy from a branch
   - Branch: `gh-pages` (or your preferred branch)
   - Folder: `/ (root)` or `/dist`

3. **Manual gh-pages branch deployment:**
   ```bash
   # Build the project
   npm run build
   
   # Create/switch to gh-pages branch
   git checkout -b gh-pages
   
   # Copy dist contents to root
   cp -r dist/* .
   
   # Commit and push
   git add .
   git commit -m "Deploy to GitHub Pages"
   git push origin gh-pages
   ```

### Configuration

The following files are configured for GitHub Pages:

- **vite.config.ts**: `base: '/product-10911/'` - Update this to match your repo name
- **src/main.tsx**: `<BrowserRouter basename="/product-10911">` - Update to match base path
- **index.html**: Contains SEO and Open Graph meta tags

### Custom Domain (Optional)

If using a custom domain:

1. Add `CNAME` file to `/public/` with your domain:
   ```
   demo.yourdomain.com
   ```

2. Update vite.config.ts:
   ```typescript
   base: '/', // For custom domain
   ```

3. Update src/main.tsx:
   ```typescript
   <BrowserRouter basename="/"> // For custom domain
   ```

## Full Stack Deployment

### Prerequisites

- Docker & Docker Compose
- GPU with NVIDIA drivers (optional, but recommended)
- Python 3.10+
- Node.js 18+

### Using Docker

```bash
# Build and run
docker-compose up -d

# Check logs
docker-compose logs -f

# Stop
docker-compose down
```

### Manual Deployment

#### Backend (Python + FastAPI)

```bash
cd python

# Install dependencies
pip install -r requirements.txt

# Train model (if needed)
python train.py --epochs 50 --batch-size 16

# Start inference server
python inference.py \
  --model-path models/best_model.pth \
  --host 0.0.0.0 \
  --port 8000
```

#### Frontend (React + Vite)

For development:
```bash
npm install
npm run dev
```

For production:
```bash
# Build
npm run build

# Serve with any static server
npx serve dist -p 3000
```

### Environment Variables

Create `.env` file:

```bash
# Backend
MODEL_PATH=python/models/best_model.pth
INFERENCE_HOST=0.0.0.0
INFERENCE_PORT=8000

# Frontend (for development)
VITE_API_URL=http://localhost:8000
```

## Production Checklist

- [ ] Update base path in `vite.config.ts` to match your deployment
- [ ] Update basename in `src/main.tsx`
- [ ] Configure environment variables
- [ ] Test build: `npm run build`
- [ ] Verify bundle sizes are acceptable
- [ ] Test all routes and navigation
- [ ] Verify API connections work
- [ ] Check responsive design on mobile/tablet
- [ ] Test dark/light theme toggle
- [ ] Verify SEO meta tags
- [ ] Test error boundaries and loading states
- [ ] Configure analytics (if needed)
- [ ] Set up monitoring (if needed)

## Troubleshooting

### Routes not working after deployment

- Ensure base path matches in vite.config.ts and BrowserRouter
- Add `.nojekyll` file to disable Jekyll on GitHub Pages

### Assets not loading

- Check base path configuration
- Verify all asset paths are relative or use the correct base

### API connection fails

- CORS: Ensure backend allows your frontend origin
- Check API URL configuration
- Verify WebSocket connections use correct protocol (ws/wss)

### Build failures

- Clear node_modules and reinstall: `rm -rf node_modules && npm install`
- Clear build cache: `rm -rf dist .cache`
- Check Node.js version: `node --version` (should be 18+)

## Performance Optimization

- Chunks are already optimized in vite.config.ts
- Three.js vendor bundle is separated for better caching
- Consider implementing lazy loading for routes
- Enable gzip compression on your server
- Configure CDN for static assets (optional)

## Security

- API keys should be in environment variables, not committed
- Enable HTTPS in production
- Configure CORS properly
- Implement rate limiting on API endpoints
- Use CSP (Content Security Policy) headers

## Monitoring

Consider adding:
- Google Analytics or Plausible
- Sentry for error tracking
- LogRocket for session replay
- Performance monitoring (Web Vitals)

---

Built by [Delby AI](https://delby.ai) - Production-grade autonomous vehicle debugging tools
