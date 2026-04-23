import { useRef, useEffect } from 'react'
import { AGENT_COLORS } from '../utils/colorMaps'
import { stiffnessToColor } from '../utils/colorMaps'

function StiffnessMapPreview({ stiffnessMap }) {
  const canvasRef = useRef()

  useEffect(() => {
    if (!canvasRef.current || !stiffnessMap) return

    const canvas = canvasRef.current
    const ctx = canvas.getContext('2d')
    const resolution = stiffnessMap.length

    const cellWidth = canvas.width / resolution
    const cellHeight = canvas.height / resolution

    for (let i = 0; i < resolution; i++) {
      for (let j = 0; j < resolution; j++) {
        ctx.fillStyle = stiffnessToColor(stiffnessMap[i][j])
        ctx.fillRect(j * cellWidth, i * cellHeight, cellWidth, cellHeight)
      }
    }
  }, [stiffnessMap])

  if (!stiffnessMap) {
    return <div style={{ fontSize: '14px', color: 'var(--text-secondary)' }}>No data</div>
  }

  return <canvas ref={canvasRef} width={200} height={200} style={{ width: '100%', borderRadius: '8px' }} />
}

function ComparisonChart({ trainingResults }) {
  const canvasRef = useRef()

  useEffect(() => {
    if (!canvasRef.current || !trainingResults) return

    const canvas = canvasRef.current
    const ctx = canvas.getContext('2d')
    const width = canvas.width
    const height = canvas.height

    ctx.clearRect(0, 0, width, height)
    ctx.fillStyle = '#0a0e1a'
    ctx.fillRect(0, 0, width, height)

    const agents = trainingResults.agents
    const metrics = trainingResults.metrics

    if (!agents || !metrics) return

    const barWidth = width / (agents.length * 2)
    const maxReward = Math.max(...agents.map(({ agent }) =>
      metrics[agent.name]?.avgReward || 0
    ))

    agents.forEach(({ agent, color }, i) => {
      const metric = metrics[agent.name]
      if (!metric) return

      const barHeight = (metric.avgReward / maxReward) * (height - 40)
      const x = i * barWidth * 2 + barWidth / 2

      // Bar
      ctx.fillStyle = color
      ctx.fillRect(x, height - barHeight - 20, barWidth, barHeight)

      // Label
      ctx.fillStyle = '#9ca3af'
      ctx.font = '12px monospace'
      ctx.textAlign = 'center'
      ctx.fillText(agent.name, x + barWidth / 2, height - 5)

      // Value
      ctx.fillStyle = color
      ctx.fillText(metric.avgReward.toFixed(1), x + barWidth / 2, height - barHeight - 25)
    })

  }, [trainingResults])

  return (
    <canvas
      ref={canvasRef}
      width={400}
      height={250}
      style={{ width: '100%', height: 'auto' }}
    />
  )
}

function SampleEfficiencyChart({ trainingResults }) {
  const canvasRef = useRef()

  useEffect(() => {
    if (!canvasRef.current || !trainingResults) return

    const canvas = canvasRef.current
    const ctx = canvas.getContext('2d')
    const width = canvas.width
    const height = canvas.height

    ctx.clearRect(0, 0, width, height)
    ctx.fillStyle = '#0a0e1a'
    ctx.fillRect(0, 0, width, height)

    // Draw grid
    ctx.strokeStyle = '#374151'
    ctx.lineWidth = 1

    for (let i = 0; i <= 5; i++) {
      const y = (i / 5) * height
      ctx.beginPath()
      ctx.moveTo(0, y)
      ctx.lineTo(width, y)
      ctx.stroke()
    }

    for (let i = 0; i <= 10; i++) {
      const x = (i / 10) * width
      ctx.beginPath()
      ctx.moveTo(x, 0)
      ctx.lineTo(x, height)
      ctx.stroke()
    }

    // Plot sample efficiency (episodes to threshold)
    const agents = trainingResults.agents
    const threshold = -50 // Reward threshold

    agents.forEach(({ agent, color }) => {
      const losses = agent.losses || []
      if (losses.length === 0) return

      ctx.strokeStyle = color
      ctx.lineWidth = 2
      ctx.beginPath()

      losses.forEach((loss, i) => {
        const x = (i / losses.length) * width
        const value = Math.abs(loss.policy || loss.actor || 0)
        const y = height - (Math.min(value / 10, 1) * height)

        if (i === 0) {
          ctx.moveTo(x, y)
        } else {
          ctx.lineTo(x, y)
        }
      })

      ctx.stroke()
    })

  }, [trainingResults])

  return (
    <canvas
      ref={canvasRef}
      width={400}
      height={200}
      style={{ width: '100%', height: 'auto' }}
    />
  )
}

export default function Dashboard({ stiffnessMap, simulationResults, trainingResults, onReset }) {
  const hasData = stiffnessMap && simulationResults && trainingResults

  if (!hasData) {
    return (
      <div className="container" style={{ paddingTop: '100px', textAlign: 'center' }}>
        <div style={{ fontSize: '48px', marginBottom: '20px' }}>📊</div>
        <h2 style={{ marginBottom: '10px' }}>No Results Yet</h2>
        <p style={{ color: 'var(--text-secondary)', marginBottom: '30px' }}>
          Complete the full workflow to see comprehensive results
        </p>
        <button className="btn btn-primary" onClick={onReset}>
          Start from Beginning
        </button>
      </div>
    )
  }

  const winner = trainingResults.agents.reduce((best, { agent }) => {
    const metrics = trainingResults.metrics[agent.name]
    const bestMetrics = trainingResults.metrics[best.agent.name]
    if (!metrics) return best
    if (!bestMetrics) return { agent }
    return metrics.avgReward > bestMetrics.avgReward ? { agent } : best
  }, trainingResults.agents[0])

  const stiffnessStats = {
    avg: stiffnessMap.flat().reduce((a, b) => a + b, 0) / (stiffnessMap.length * stiffnessMap.length),
    min: Math.min(...stiffnessMap.flat()),
    max: Math.max(...stiffnessMap.flat())
  }

  return (
    <div className="container" style={{ paddingTop: '30px', paddingBottom: '40px' }}>
      {/* Header */}
      <div className="card" style={{
        background: 'linear-gradient(135deg, rgba(59, 130, 246, 0.1), rgba(16, 185, 129, 0.1))',
        border: '2px solid var(--accent-green)',
        marginBottom: '30px'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '20px' }}>
          <div>
            <h1 style={{ marginBottom: '5px', fontSize: '28px' }}>
              🏆 Optimization Complete
            </h1>
            <p style={{ fontSize: '14px', color: 'var(--text-secondary)', margin: 0 }}>
              Winner: <strong style={{ color: 'var(--accent-green)' }}>{winner.agent.name}</strong> with avg reward of{' '}
              <strong>{trainingResults.metrics[winner.agent.name]?.avgReward.toFixed(2)}</strong>
            </p>
          </div>
          <button className="btn btn-primary" onClick={onReset}>
            🔄 Start New Design
          </button>
        </div>
      </div>

      {/* Grid Layout */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '20px', marginBottom: '30px' }}>
        {/* Stiffness Map */}
        <div className="card">
          <h3 style={{ marginBottom: '15px', fontSize: '16px' }}>Stiffness Map</h3>
          <StiffnessMapPreview stiffnessMap={stiffnessMap} />
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '10px', marginTop: '15px' }}>
            <div>
              <div style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>Avg</div>
              <div style={{ fontSize: '16px', fontWeight: 600 }}>{stiffnessStats.avg.toFixed(3)}</div>
            </div>
            <div>
              <div style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>Min</div>
              <div style={{ fontSize: '16px', fontWeight: 600 }}>{stiffnessStats.min.toFixed(3)}</div>
            </div>
            <div>
              <div style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>Max</div>
              <div style={{ fontSize: '16px', fontWeight: 600 }}>{stiffnessStats.max.toFixed(3)}</div>
            </div>
          </div>
        </div>

        {/* FEM Results */}
        <div className="card">
          <h3 style={{ marginBottom: '15px', fontSize: '16px' }}>FEM Simulation</h3>
          {simulationResults.finalMetrics && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div>
                <div style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>Average Strain</div>
                <div style={{ fontSize: '20px', fontWeight: 600, color: 'var(--accent-blue)' }}>
                  {(simulationResults.finalMetrics.avgStrain * 100).toFixed(2)}%
                </div>
              </div>
              <div>
                <div style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>Max Strain</div>
                <div style={{ fontSize: '20px', fontWeight: 600, color: 'var(--accent-red)' }}>
                  {(simulationResults.finalMetrics.maxStrain * 100).toFixed(2)}%
                </div>
              </div>
              <div>
                <div style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>Total Energy</div>
                <div style={{ fontSize: '20px', fontWeight: 600, color: 'var(--accent-purple)' }}>
                  {simulationResults.finalMetrics.totalEnergy.toFixed(3)} J
                </div>
              </div>
            </div>
          )}
        </div>

        {/* RL Winner Stats */}
        <div className="card">
          <h3 style={{ marginBottom: '15px', fontSize: '16px' }}>Winner Statistics</h3>
          {trainingResults.metrics[winner.agent.name] && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div>
                <div style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>Episodes</div>
                <div style={{ fontSize: '20px', fontWeight: 600 }}>
                  {trainingResults.metrics[winner.agent.name].episode}
                </div>
              </div>
              <div>
                <div style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>Success Rate</div>
                <div style={{ fontSize: '20px', fontWeight: 600, color: 'var(--accent-green)' }}>
                  {(trainingResults.metrics[winner.agent.name].successRate * 100).toFixed(0)}%
                </div>
              </div>
              <div>
                <div style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>Avg Damage</div>
                <div style={{ fontSize: '20px', fontWeight: 600, color: 'var(--accent-red)' }}>
                  {trainingResults.metrics[winner.agent.name].avgDamage.toFixed(2)}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Charts */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(400px, 1fr))', gap: '20px', marginBottom: '30px' }}>
        {/* Algorithm Comparison */}
        <div className="card">
          <h3 style={{ marginBottom: '15px', fontSize: '16px' }}>Algorithm Comparison</h3>
          <ComparisonChart trainingResults={trainingResults} />
        </div>

        {/* Sample Efficiency */}
        <div className="card">
          <h3 style={{ marginBottom: '15px', fontSize: '16px' }}>Training Loss Curves</h3>
          <SampleEfficiencyChart trainingResults={trainingResults} />
        </div>
      </div>

      {/* Detailed Results Table */}
      <div className="card">
        <h3 style={{ marginBottom: '15px', fontSize: '16px' }}>Detailed Results</h3>
        <div style={{ overflowX: 'auto' }}>
          <table style={{
            width: '100%',
            borderCollapse: 'collapse',
            fontSize: '13px'
          }}>
            <thead>
              <tr style={{ borderBottom: '2px solid var(--border)' }}>
                <th style={{ padding: '12px', textAlign: 'left' }}>Algorithm</th>
                <th style={{ padding: '12px', textAlign: 'right' }}>Episodes</th>
                <th style={{ padding: '12px', textAlign: 'right' }}>Avg Reward</th>
                <th style={{ padding: '12px', textAlign: 'right' }}>Avg Damage</th>
                <th style={{ padding: '12px', textAlign: 'right' }}>Success Rate</th>
                <th style={{ padding: '12px', textAlign: 'right' }}>Sample Efficiency</th>
              </tr>
            </thead>
            <tbody>
              {trainingResults.agents.map(({ agent, color }) => {
                const metrics = trainingResults.metrics[agent.name]
                if (!metrics) return null

                return (
                  <tr key={agent.name} style={{ borderBottom: '1px solid var(--border)' }}>
                    <td style={{ padding: '12px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <div style={{
                          width: '8px',
                          height: '8px',
                          borderRadius: '50%',
                          background: color
                        }} />
                        <strong>{agent.name}</strong>
                      </div>
                    </td>
                    <td style={{ padding: '12px', textAlign: 'right' }}>{metrics.episode}</td>
                    <td style={{ padding: '12px', textAlign: 'right', color }}>{metrics.avgReward.toFixed(2)}</td>
                    <td style={{ padding: '12px', textAlign: 'right' }}>{metrics.avgDamage.toFixed(2)}</td>
                    <td style={{ padding: '12px', textAlign: 'right', color: 'var(--accent-green)' }}>
                      {(metrics.successRate * 100).toFixed(1)}%
                    </td>
                    <td style={{ padding: '12px', textAlign: 'right' }}>
                      {agent.losses?.length || 0} updates
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Technical Summary */}
      <div className="card">
        <h3 style={{ marginBottom: '15px', fontSize: '16px' }}>Technical Summary</h3>
        <div style={{ fontSize: '13px', color: 'var(--text-secondary)', lineHeight: '1.8' }}>
          <p style={{ marginBottom: '10px' }}>
            <strong>FEM Solver:</strong> Neo-Hookean hyperelastic material model with pneumatic pressure actuation.
            Tetrahedral mesh with {simulationResults.mesh?.nodes.length || 0} nodes and{' '}
            {simulationResults.mesh?.elements.length || 0} elements.
          </p>
          <p style={{ marginBottom: '10px' }}>
            <strong>Physics Engine:</strong> Position-Based Dynamics (PBD) for flexible object simulation with
            distance and bending constraints. Material-specific stiffness parameters for cable, gasket, and fabric.
          </p>
          <p style={{ marginBottom: '10px' }}>
            <strong>RL Algorithms:</strong> PPO (clip ratio ε=0.2), SAC (temperature α=0.2), and TD3 (policy delay=2).
            State space: 9D (object pose + velocity + gripper pose). Action space: 4D (pressure + gripper motion).
          </p>
          <p>
            <strong>Optimization Goal:</strong> Minimize damage score (weighted combination of average strain,
            maximum strain, and strain concentration) while successfully grasping and lifting flexible parts.
          </p>
        </div>
      </div>
    </div>
  )
}
