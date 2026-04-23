import { useState, useEffect, useRef } from 'react'
import { PPOAgent, SACAgent, TD3Agent } from '../algorithms/rlAgents'
import { GraspEnvironment } from '../algorithms/physicsEngine'
import { generateGripperMesh, generateObjectMesh } from '../algorithms/meshGeneration'
import { AGENT_COLORS, MATERIAL_COLORS } from '../utils/colorMaps'
import { TASK_SCENARIOS } from '../data/presets'

function AgentCard({ agent, metrics, isActive, color }) {
  return (
    <div className="card" style={{
      border: isActive ? `2px solid ${color}` : '1px solid var(--border)',
      background: isActive ? `${color}10` : 'var(--bg-card)'
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '10px' }}>
        <div style={{
          width: '12px',
          height: '12px',
          borderRadius: '50%',
          background: color
        }} />
        <h4 style={{ margin: 0, fontSize: '16px', fontWeight: 600 }}>{agent.name}</h4>
        {isActive && <span className="badge badge-green" style={{ marginLeft: 'auto' }}>Training</span>}
      </div>

      {metrics && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '10px' }}>
          <div>
            <div style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>Episodes</div>
            <div style={{ fontSize: '16px', fontWeight: 600 }}>{metrics.episode}</div>
          </div>
          <div>
            <div style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>Avg Reward</div>
            <div style={{ fontSize: '16px', fontWeight: 600, color }}>
              {metrics.avgReward.toFixed(2)}
            </div>
          </div>
          <div>
            <div style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>Avg Damage</div>
            <div style={{ fontSize: '16px', fontWeight: 600 }}>
              {metrics.avgDamage.toFixed(2)}
            </div>
          </div>
          <div>
            <div style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>Success Rate</div>
            <div style={{ fontSize: '16px', fontWeight: 600, color: 'var(--accent-green)' }}>
              {(metrics.successRate * 100).toFixed(0)}%
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

function LossCurveChart({ history, agents }) {
  const canvasRef = useRef()

  useEffect(() => {
    if (!canvasRef.current || history.length === 0) return

    const canvas = canvasRef.current
    const ctx = canvas.getContext('2d')
    const width = canvas.width
    const height = canvas.height

    ctx.clearRect(0, 0, width, height)

    // Draw background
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

    // Find min/max for scaling
    const allRewards = history.flatMap(h =>
      Object.values(h.agentMetrics).map(m => m.avgReward)
    )
    const minReward = Math.min(...allRewards, 0)
    const maxReward = Math.max(...allRewards, 1)
    const range = maxReward - minReward

    // Draw lines for each agent
    agents.forEach(({ agent, color }) => {
      ctx.strokeStyle = color
      ctx.lineWidth = 2
      ctx.beginPath()

      history.forEach((point, i) => {
        const metrics = point.agentMetrics[agent.name]
        if (!metrics) return

        const x = (i / (history.length - 1)) * width
        const y = height - ((metrics.avgReward - minReward) / range) * height

        if (i === 0) {
          ctx.moveTo(x, y)
        } else {
          ctx.lineTo(x, y)
        }
      })

      ctx.stroke()
    })

    // Draw labels
    ctx.fillStyle = '#9ca3af'
    ctx.font = '12px monospace'
    ctx.fillText(`Max: ${maxReward.toFixed(1)}`, 5, 15)
    ctx.fillText(`Min: ${minReward.toFixed(1)}`, 5, height - 5)

  }, [history, agents])

  return (
    <canvas
      ref={canvasRef}
      width={600}
      height={200}
      style={{ width: '100%', height: 'auto' }}
    />
  )
}

export default function RLArena({ gripperMesh, onTrainingComplete }) {
  const [selectedTask, setSelectedTask] = useState(TASK_SCENARIOS[0])
  const [isTraining, setIsTraining] = useState(false)
  const [progress, setProgress] = useState(0)
  const [agents, setAgents] = useState([])
  const [currentAgent, setCurrentAgent] = useState(null)
  const [agentMetrics, setAgentMetrics] = useState({})
  const [history, setHistory] = useState([])
  const trainingRef = useRef(null)

  useEffect(() => {
    // Initialize agents
    const stateDim = 9
    const actionDim = 4

    setAgents([
      { agent: new PPOAgent(stateDim, actionDim), color: AGENT_COLORS.PPO },
      { agent: new SACAgent(stateDim, actionDim), color: AGENT_COLORS.SAC },
      { agent: new TD3Agent(stateDim, actionDim), color: AGENT_COLORS.TD3 }
    ])
  }, [])

  const startTraining = () => {
    setIsTraining(true)
    setProgress(0)
    setHistory([])
    setAgentMetrics({})

    const numEpisodes = 50
    const stepsPerEpisode = 100

    let episodeCount = 0

    const trainEpisode = () => {
      if (episodeCount >= numEpisodes) {
        setIsTraining(false)
        onTrainingComplete({
          agents,
          metrics: agentMetrics,
          history
        })
        return
      }

      // Train each agent
      const mesh = gripperMesh || generateGripperMesh(6)

      agents.forEach(({ agent, color }) => {
        const env = new GraspEnvironment(selectedTask.objectType, mesh)
        let state = env.reset()
        let episodeReward = 0
        let episodeDamage = 0
        let success = false

        const batch = []

        for (let step = 0; step < stepsPerEpisode; step++) {
          const { action } = agent.selectAction(state, true)

          const { state: nextState, reward, done, info } = env.step(action)

          batch.push({
            state,
            action,
            reward,
            nextState: done ? null : nextState,
            done,
            oldLogProb: 0
          })

          episodeReward += reward
          episodeDamage += info.damageScore
          state = nextState

          if (done) {
            success = env.isObjectGrasped()
            break
          }
        }

        // Update agent
        if (batch.length > 0) {
          agent.update(batch)
        }

        // Update metrics
        setAgentMetrics(prev => {
          const current = prev[agent.name] || {
            episode: 0,
            avgReward: 0,
            avgDamage: 0,
            successRate: 0,
            successes: 0
          }

          const newEpisode = current.episode + 1
          const alpha = 0.1 // Smoothing factor

          return {
            ...prev,
            [agent.name]: {
              episode: newEpisode,
              avgReward: current.avgReward * (1 - alpha) + episodeReward * alpha,
              avgDamage: current.avgDamage * (1 - alpha) + episodeDamage * alpha,
              successRate: (current.successes + (success ? 1 : 0)) / newEpisode,
              successes: current.successes + (success ? 1 : 0)
            }
          }
        })
      })

      setHistory(prev => [...prev, {
        episode: episodeCount,
        agentMetrics: { ...agentMetrics }
      }])

      episodeCount++
      setProgress((episodeCount / numEpisodes) * 100)

      trainingRef.current = setTimeout(trainEpisode, 100)
    }

    trainEpisode()
  }

  const stopTraining = () => {
    if (trainingRef.current) {
      clearTimeout(trainingRef.current)
      setIsTraining(false)
    }
  }

  useEffect(() => {
    return () => {
      if (trainingRef.current) {
        clearTimeout(trainingRef.current)
      }
    }
  }, [])

  // Determine leader
  const leader = agents.length > 0 && Object.keys(agentMetrics).length > 0
    ? agents.reduce((best, { agent }) => {
        const metrics = agentMetrics[agent.name]
        const bestMetrics = agentMetrics[best.agent.name]
        if (!metrics) return best
        if (!bestMetrics) return { agent }
        return metrics.avgReward > bestMetrics.avgReward ? { agent } : best
      }, agents[0])
    : null

  return (
    <div className="container" style={{ paddingTop: '30px', paddingBottom: '40px' }}>
      <div style={{
        display: 'grid',
        gridTemplateColumns: '1fr 350px',
        gap: '30px',
        alignItems: 'start'
      }}>
        {/* Main Arena */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          {/* Task Selection */}
          <div className="card">
            <h2 style={{ marginBottom: '15px', fontSize: '20px' }}>
              🏁 RL Racing Arena
            </h2>
            <p style={{ color: 'var(--text-secondary)', fontSize: '14px', marginBottom: '15px' }}>
              Three RL algorithms compete to learn damage-minimizing grasp policies.
              PPO, SAC, and TD3 race to achieve the lowest damage score.
            </p>

            <div style={{ marginBottom: '15px' }}>
              <label style={{ display: 'block', fontSize: '13px', marginBottom: '8px', fontWeight: 600 }}>
                Select Task Scenario
              </label>
              <select
                value={selectedTask.id}
                onChange={(e) => setSelectedTask(TASK_SCENARIOS.find(s => s.id === e.target.value))}
                disabled={isTraining}
                style={{
                  width: '100%',
                  padding: '10px',
                  background: 'var(--bg-dark)',
                  border: '1px solid var(--border)',
                  borderRadius: '8px',
                  color: 'var(--text-primary)',
                  fontSize: '14px'
                }}
              >
                {TASK_SCENARIOS.map(scenario => (
                  <option key={scenario.id} value={scenario.id}>
                    {scenario.name} ({scenario.difficulty})
                  </option>
                ))}
              </select>
            </div>

            <div style={{
              display: 'flex',
              alignItems: 'center',
              gap: '10px',
              padding: '12px',
              background: 'var(--bg-dark)',
              borderRadius: '8px'
            }}>
              <div style={{
                width: '20px',
                height: '20px',
                borderRadius: '4px',
                background: MATERIAL_COLORS[selectedTask.objectType]
              }} />
              <div>
                <div style={{ fontSize: '13px', fontWeight: 600 }}>
                  {selectedTask.objectType.charAt(0).toUpperCase() + selectedTask.objectType.slice(1)}
                </div>
                <div style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>
                  Difficulty: {selectedTask.difficulty}
                </div>
              </div>
            </div>
          </div>

          {/* Loss Curves */}
          <div className="card">
            <h3 style={{ marginBottom: '15px', fontSize: '16px' }}>
              Average Reward Over Time
            </h3>
            <div style={{
              background: 'var(--bg-dark)',
              borderRadius: '8px',
              overflow: 'hidden'
            }}>
              <LossCurveChart history={history} agents={agents} />
            </div>

            {/* Legend */}
            <div style={{ display: 'flex', gap: '20px', marginTop: '15px', justifyContent: 'center' }}>
              {agents.map(({ agent, color }) => (
                <div key={agent.name} style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <div style={{
                    width: '12px',
                    height: '12px',
                    borderRadius: '2px',
                    background: color
                  }} />
                  <span style={{ fontSize: '13px' }}>{agent.name}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Progress */}
          {isTraining && (
            <div className="card">
              <div style={{
                width: '100%',
                height: '12px',
                background: 'var(--bg-dark)',
                borderRadius: '6px',
                overflow: 'hidden'
              }}>
                <div style={{
                  width: `${progress}%`,
                  height: '100%',
                  background: 'linear-gradient(90deg, var(--accent-green), var(--accent-cyan))',
                  transition: 'width 0.2s'
                }} />
              </div>
              <div style={{
                fontSize: '12px',
                color: 'var(--text-secondary)',
                marginTop: '8px',
                textAlign: 'center'
              }}>
                Training Progress: {progress.toFixed(0)}%
              </div>
            </div>
          )}
        </div>

        {/* Agent Cards & Controls */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          {/* Leader Board */}
          {leader && Object.keys(agentMetrics).length > 0 && (
            <div className="card" style={{
              background: 'linear-gradient(135deg, rgba(59, 130, 246, 0.1), rgba(16, 185, 129, 0.1))',
              border: '2px solid var(--accent-green)'
            }}>
              <h3 style={{ marginBottom: '10px', fontSize: '16px' }}>🏆 Current Leader</h3>
              <div style={{ fontSize: '24px', fontWeight: 700, color: 'var(--accent-green)' }}>
                {leader.agent.name}
              </div>
              <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: '5px' }}>
                Avg Reward: {agentMetrics[leader.agent.name]?.avgReward.toFixed(2)}
              </div>
            </div>
          )}

          {/* Agent Cards */}
          {agents.map(({ agent, color }) => (
            <AgentCard
              key={agent.name}
              agent={agent}
              metrics={agentMetrics[agent.name]}
              isActive={isTraining}
              color={color}
            />
          ))}

          {/* Controls */}
          <div className="card">
            <h3 style={{ marginBottom: '15px', fontSize: '16px' }}>Controls</h3>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {!isTraining ? (
                <button
                  className="btn btn-success"
                  style={{ width: '100%' }}
                  onClick={startTraining}
                  disabled={agents.length === 0}
                >
                  ▶️ Start Training
                </button>
              ) : (
                <button
                  className="btn btn-secondary"
                  style={{ width: '100%' }}
                  onClick={stopTraining}
                >
                  ⏸️ Stop
                </button>
              )}
            </div>
          </div>

          {/* Algorithm Info */}
          <div className="card">
            <h3 style={{ marginBottom: '15px', fontSize: '16px' }}>Algorithms</h3>
            <div style={{ fontSize: '12px', color: 'var(--text-secondary)', lineHeight: '1.6' }}>
              <div style={{ marginBottom: '10px' }}>
                <strong style={{ color: AGENT_COLORS.PPO }}>PPO:</strong> Proximal Policy Optimization with clipped surrogate objective
              </div>
              <div style={{ marginBottom: '10px' }}>
                <strong style={{ color: AGENT_COLORS.SAC }}>SAC:</strong> Soft Actor-Critic with maximum entropy RL
              </div>
              <div>
                <strong style={{ color: AGENT_COLORS.TD3 }}>TD3:</strong> Twin Delayed DDPG with target policy smoothing
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
