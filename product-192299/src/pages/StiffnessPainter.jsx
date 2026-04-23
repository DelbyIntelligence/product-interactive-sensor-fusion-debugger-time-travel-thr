import { useState, useRef, useEffect } from 'react'
import { STIFFNESS_PRESETS } from '../data/presets'
import { stiffnessToColor } from '../utils/colorMaps'

export default function StiffnessPainter({ onStiffnessMapReady, onNavigate }) {
  const [resolution, setResolution] = useState(32)
  const [brushSize, setBrushSize] = useState(3)
  const [brushStrength, setBrushStrength] = useState(0.5)
  const [stiffnessMap, setStiffnessMap] = useState(() =>
    STIFFNESS_PRESETS.uniform.generate(resolution, resolution)
  )
  const [isPainting, setIsPainting] = useState(false)
  const canvasRef = useRef(null)

  useEffect(() => {
    drawCanvas()
  }, [stiffnessMap])

  const drawCanvas = () => {
    const canvas = canvasRef.current
    if (!canvas) return

    const ctx = canvas.getContext('2d')
    const cellWidth = canvas.width / resolution
    const cellHeight = canvas.height / resolution

    for (let i = 0; i < resolution; i++) {
      for (let j = 0; j < resolution; j++) {
        const stiffness = stiffnessMap[i][j]
        ctx.fillStyle = stiffnessToColor(stiffness)
        ctx.fillRect(j * cellWidth, i * cellHeight, cellWidth, cellHeight)
      }
    }

    // Grid lines
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)'
    ctx.lineWidth = 0.5
    for (let i = 0; i <= resolution; i++) {
      ctx.beginPath()
      ctx.moveTo(0, i * cellHeight)
      ctx.lineTo(canvas.width, i * cellHeight)
      ctx.stroke()

      ctx.beginPath()
      ctx.moveTo(i * cellWidth, 0)
      ctx.lineTo(i * cellWidth, canvas.height)
      ctx.stroke()
    }
  }

  const handleMouseDown = (e) => {
    setIsPainting(true)
    paint(e)
  }

  const handleMouseMove = (e) => {
    if (isPainting) {
      paint(e)
    }
  }

  const handleMouseUp = () => {
    setIsPainting(false)
  }

  const paint = (e) => {
    const canvas = canvasRef.current
    const rect = canvas.getBoundingClientRect()
    const x = e.clientX - rect.left
    const y = e.clientY - rect.top

    const cellX = Math.floor((x / rect.width) * resolution)
    const cellY = Math.floor((y / rect.height) * resolution)

    const newMap = stiffnessMap.map(row => [...row])

    for (let di = -brushSize; di <= brushSize; di++) {
      for (let dj = -brushSize; dj <= brushSize; dj++) {
        const i = cellY + di
        const j = cellX + dj

        if (i >= 0 && i < resolution && j >= 0 && j < resolution) {
          const dist = Math.sqrt(di * di + dj * dj)
          if (dist <= brushSize) {
            const influence = 1 - (dist / brushSize)
            const delta = brushStrength * influence * 0.1
            newMap[i][j] = Math.max(0, Math.min(1, newMap[i][j] + delta))
          }
        }
      }
    }

    setStiffnessMap(newMap)
  }

  const applyPreset = (presetKey) => {
    setStiffnessMap(STIFFNESS_PRESETS[presetKey].generate(resolution, resolution))
  }

  const handleProceed = () => {
    onStiffnessMapReady(stiffnessMap)
    onNavigate()
  }

  const stats = {
    avgStiffness: stiffnessMap.flat().reduce((a, b) => a + b, 0) / (resolution * resolution),
    minStiffness: Math.min(...stiffnessMap.flat()),
    maxStiffness: Math.max(...stiffnessMap.flat())
  }

  return (
    <div className="container" style={{ paddingTop: '30px', paddingBottom: '40px' }}>
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'minmax(0, 1fr) 350px',
        gap: '30px',
        alignItems: 'start'
      }}>
        {/* Canvas Area */}
        <div className="card">
          <h2 style={{ marginBottom: '15px', fontSize: '20px' }}>
            Paint Stiffness Map
          </h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '14px', marginBottom: '20px' }}>
            Paint to increase stiffness. Darker = softer, Brighter = stiffer.
            Young's modulus range: 10 kPa (soft) to 1 MPa (stiff).
          </p>

          <div style={{
            position: 'relative',
            width: '100%',
            paddingBottom: '100%',
            background: 'var(--bg-dark)',
            borderRadius: '8px',
            overflow: 'hidden'
          }}>
            <canvas
              ref={canvasRef}
              width={512}
              height={512}
              onMouseDown={handleMouseDown}
              onMouseMove={handleMouseMove}
              onMouseUp={handleMouseUp}
              onMouseLeave={handleMouseUp}
              style={{
                position: 'absolute',
                top: 0,
                left: 0,
                width: '100%',
                height: '100%',
                cursor: 'crosshair'
              }}
            />
          </div>

          {/* Stats */}
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(3, 1fr)',
            gap: '15px',
            marginTop: '20px'
          }}>
            <div style={{ textAlign: 'center' }}>
              <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>Average</div>
              <div style={{ fontSize: '18px', fontWeight: 600, color: 'var(--accent-blue)' }}>
                {stats.avgStiffness.toFixed(3)}
              </div>
            </div>
            <div style={{ textAlign: 'center' }}>
              <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>Min</div>
              <div style={{ fontSize: '18px', fontWeight: 600, color: 'var(--accent-green)' }}>
                {stats.minStiffness.toFixed(3)}
              </div>
            </div>
            <div style={{ textAlign: 'center' }}>
              <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>Max</div>
              <div style={{ fontSize: '18px', fontWeight: 600, color: 'var(--accent-red)' }}>
                {stats.maxStiffness.toFixed(3)}
              </div>
            </div>
          </div>
        </div>

        {/* Controls */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          {/* Brush Controls */}
          <div className="card">
            <h3 style={{ marginBottom: '15px', fontSize: '16px' }}>Brush Settings</h3>

            <div style={{ marginBottom: '15px' }}>
              <label style={{ display: 'block', fontSize: '13px', marginBottom: '5px' }}>
                Brush Size: {brushSize}
              </label>
              <input
                type="range"
                min="1"
                max="10"
                value={brushSize}
                onChange={(e) => setBrushSize(parseInt(e.target.value))}
              />
            </div>

            <div style={{ marginBottom: '15px' }}>
              <label style={{ display: 'block', fontSize: '13px', marginBottom: '5px' }}>
                Brush Strength: {brushStrength.toFixed(2)}
              </label>
              <input
                type="range"
                min="0.1"
                max="1"
                step="0.1"
                value={brushStrength}
                onChange={(e) => setBrushStrength(parseFloat(e.target.value))}
              />
            </div>

            <button
              className="btn btn-secondary"
              style={{ width: '100%' }}
              onClick={() => applyPreset('uniform')}
            >
              Clear Canvas
            </button>
          </div>

          {/* Presets */}
          <div className="card">
            <h3 style={{ marginBottom: '15px', fontSize: '16px' }}>Presets</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {Object.entries(STIFFNESS_PRESETS).map(([key, preset]) => (
                <button
                  key={key}
                  className="btn btn-secondary"
                  style={{ width: '100%', textAlign: 'left', padding: '10px' }}
                  onClick={() => applyPreset(key)}
                >
                  <div style={{ fontWeight: 600, fontSize: '13px' }}>{preset.name}</div>
                  <div style={{ fontSize: '11px', color: 'var(--text-secondary)', marginTop: '2px' }}>
                    {preset.description}
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Proceed Button */}
          <button
            className="btn btn-success"
            style={{ width: '100%', padding: '15px', fontSize: '16px' }}
            onClick={handleProceed}
          >
            Proceed to FEM Simulation →
          </button>
        </div>
      </div>
    </div>
  )
}
