# Deployment Guide

## GitHub Pages Deployment

This application is configured for deployment to GitHub Pages.

### Steps

1. **Create GitHub Repository**
   ```bash
   git init
   git add .
   git commit -m "Initial commit: FabricFold Morphology Inverse Designer"
   git branch -M main
   git remote add origin https://github.com/YOUR_USERNAME/fabricfold-morphology-inverse-designer.git
   git push -u origin main
   ```

2. **Enable GitHub Pages**
   - Go to repository Settings → Pages
   - Source: Deploy from branch
   - Branch: `gh-pages` (will be created automatically)
   - Click Save

3. **Deploy with GitHub Actions**
   
   Create `.github/workflows/deploy.yml`:
   ```yaml
   name: Deploy to GitHub Pages

   on:
     push:
       branches: [ main ]
     workflow_dispatch:

   permissions:
     contents: read
     pages: write
     id-token: write

   jobs:
     deploy:
       environment:
         name: github-pages
         url: ${{ steps.deployment.outputs.page_url }}
       runs-on: ubuntu-latest
       steps:
         - uses: actions/checkout@v4
         - uses: actions/setup-node@v4
           with:
             node-version: '20'
         - run: npm ci
         - run: npm run build
         - uses: actions/upload-pages-artifact@v3
           with:
             path: './dist'
         - id: deployment
           uses: actions/deploy-pages@v4
   ```

4. **Push and Deploy**
   ```bash
   git add .github/workflows/deploy.yml
   git commit -m "Add deployment workflow"
   git push
   ```

5. **Access Your App**
   - Visit: `https://YOUR_USERNAME.github.io/fabricfold-morphology-inverse-designer/`

## Alternative: Manual Deployment

```bash
# Build
npm run build

# Deploy dist/ folder to any static hosting service:
# - Netlify
# - Vercel
# - AWS S3 + CloudFront
# - Cloudflare Pages
```

## Important Notes

- The `base` path in `vite.config.js` is set to `/fabricfold-morphology-inverse-designer/`
- If deploying to a custom domain or different path, update this value
- The application is fully static - no backend server required
- All computations run in the browser (FEM, neural network, optimization)

## Performance Tips

For optimal performance:
- Deploy with gzip/brotli compression enabled
- Use CDN for asset delivery
- Enable HTTP/2 or HTTP/3
- Consider code-splitting for faster initial load

## Python Training Pipeline

The Python files in `python/` directory are for development/training only:
- Generate synthetic training data
- Train neural network models
- Run topology optimization experiments

These are NOT required for the deployed application - all models are embedded in JavaScript.
