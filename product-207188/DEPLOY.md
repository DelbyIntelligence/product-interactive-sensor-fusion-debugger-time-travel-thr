# Deployment Guide for GestureQL

## GitHub Pages Deployment

### Prerequisites
- GitHub repository created
- Build completed successfully (`npm run build`)

### Steps

1. **Build the project**:
   ```bash
   npm install
   npm run build
   ```

2. **Deploy to GitHub Pages**:
   ```bash
   # Create gh-pages branch if it doesn't exist
   git branch gh-pages
   
   # Add and commit built files
   git add -f dist
   git commit -m "Build GestureQL for deployment"
   
   # Push dist folder to gh-pages branch
   git subtree push --prefix dist origin gh-pages
   ```

3. **Configure GitHub Pages**:
   - Go to repository Settings → Pages
   - Source: Deploy from branch
   - Branch: `gh-pages` / `(root)`
   - Save

4. **Access your deployment**:
   - URL: `https://<username>.github.io/gestureql-live-physical-world-data-query/`

### Alternative: GitHub Actions

Create `.github/workflows/deploy.yml`:

```yaml
name: Deploy to GitHub Pages

on:
  push:
    branches: [main, master]

jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      
      - name: Setup Node.js
        uses: actions/setup-node@v3
        with:
          node-version: '18'
          
      - name: Install dependencies
        run: npm install
        
      - name: Build
        run: npm run build
        
      - name: Deploy to GitHub Pages
        uses: peaceiris/actions-gh-pages@v3
        with:
          github_token: ${{ secrets.GITHUB_TOKEN }}
          publish_dir: ./dist
```

## Other Deployment Options

### Vercel

```bash
npm install -g vercel
vercel --prod
```

### Netlify

```bash
npm install -g netlify-cli
netlify deploy --prod --dir=dist
```

### Custom Server

Upload the `dist/` folder contents to any web server. Ensure:
- All files in `dist/` are served
- Base path matches `vite.config.js` setting
- HTTPS recommended for production

## Performance Optimization

For production deployment, consider:

1. **Code splitting** (already configured in Vite)
2. **CDN** for static assets
3. **Gzip/Brotli compression** on server
4. **Service worker** for offline support
5. **Analytics** integration

## Environment Variables

No environment variables or API keys required - runs entirely client-side.

## Browser Compatibility

- Chrome 90+ (recommended)
- Firefox 88+
- Safari 14+
- Edge 90+

WebGL 2.0 support required for Three.js rendering.

## Monitoring

Track performance metrics:
- FPS (displayed in app header)
- Query latency (displayed in app header)
- Point cloud render time
- User gesture patterns

## Troubleshooting

### Base path issues
If assets don't load, verify `vite.config.js` base path matches deployment URL:
```js
base: '/gestureql-live-physical-world-data-query/'
```

### WebGL errors
Ensure browser supports WebGL 2.0:
```js
const canvas = document.createElement('canvas');
const gl = canvas.getContext('webgl2');
console.log('WebGL 2.0:', !!gl);
```

### Performance issues
- Reduce point cloud density in `syntheticData.ts`
- Lower playback FPS in query settings
- Disable shadows in Three.js scene

## Demo Screenshots

Capture screenshots for X/Twitter posts:
1. Hand tracking panel with gesture visualization
2. 3D point cloud with query bounds
3. Query AST display with parameters
4. Full dashboard view

Record 30-second screen capture showing:
- Hand gesture transitions
- Real-time point cloud updates
- Query parameter changes
- Performance metrics
