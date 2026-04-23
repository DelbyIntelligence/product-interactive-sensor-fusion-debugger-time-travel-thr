import { useState, useEffect, useRef } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { OrbitControls, Grid } from '@react-three/drei'
import { FEMSolver } from '../algorithms/femSolver'
import { VariableStiffnessMaterial } from '../algorithms/materialModels'
import { generateGripperMesh } from '../algorithms/meshGeneration'
import { valueToColor } from '../utils/colorMaps'

function GripperMesh({ mesh, strainData }) {
  const meshRef = useRef()

  useEffect(() => {
    if (!meshRef.current || !mesh) return

    const geometry = meshRef.current.geometry
    const positions = geometry.attributes.position.array

    mesh.nodes.forEach((node, i) => {
      positions[i * 3 + 0] = node.pos.x
      positions[i * 3 + 1] = node.pos.y
      positions[i * 3 + 2] = node.pos.z
    })

    geometry.attributes.position.needsUpdate = true
    geometry.computeVertexNormals()
  }, [mesh])

  if (!mesh) return null

  const vertices = mesh.nodes.map(n => [n.pos.x, n.pos.y, n.pos.z]).flat()
  const indices = mesh.elements.flatMap(e => [
    [e.nodes[0], e.nodes[1], e.nodes[2]],
    [e.nodes[0], e.nodes[1], e.nodes[3]],
    [e.nodes[0], e.nodes[2], e.nodes[3]],
    [e.nodes[1], e.nodes[2], e.nodes[3]]
  ]).flat()

  return (
    <mesh ref={meshRef}>
      <bufferGeometry>
        <bufferAttribute
          attach="attributes-position"
          count={vertices.length / 3}
          array={new Float32Array(vertices)}
          itemSize={3}
        />
        <bufferAttribute
          attach="index"
          count={indices.length}
          array={new Uint16Array(indices)}
          itemSize={1}
        />
      </bufferGeometry>
      <meshStandardMaterial
        color="#4ecdc4"
        transparent
        opacity={0.8}
        wireframe={false}
      />
    </mesh>
  )
}

function Scene({ mesh, strainData }) {
  return (
    <>
      <ambientLight intensity={0.5} />
      <directionalLight position={[10, 10, 5]} intensity={1} />
      <pointLight position={[-10, -10, -5]} intensity={0.5} />

      <GripperMesh mesh={mesh} strainData={strainData} />

      <Grid
        args={[10, 10]}
        cellSize={0.5}
        cellThickness={0.5}
        cellColor="#374151"
        sectionSize={2}
        sectionThickness={1}
        sectionColor="#4b5563"
        fadeDistance={20}
        fadeStrength={1}
        followCamera={false}
        infiniteGrid
      />

      <OrbitControls makeDefault />
    </>
  )
}

export default function FEMVisualizer({ stiffnessMap, onSimulationComplete }) {
  const [isSimulating, setIsSimulating] = useState(false)
  const [progress, setProgress] = useState(0)
  const [pressure, setPressure] = useState(0)
  const [targetPressure, setTargetPressure] = useState(30000)
  const [mesh, setMesh] = useState(null)
  const [solver, setSolver] = useState(null)
  const [metrics, setMetrics] = useState(null)
  const [history, setHistory] = useState([])
  const simulationRef = useRef(null)

  useEffect(() => {
    // Initialize mesh and solver
    const gripperMesh = generateGripperMesh(8)
    setMesh(gripperMesh)

    const material = new VariableStiffnessMaterial(50000, stiffnessMap || [])
    const femSolver = new FEMSolver(gripperMesh, material)
    femSolver.initialize()
    setSolver(femSolver)
  }, [stiffnessMap])

  const startSimulation = () => {
    if (!solver) return

    setIsSimulating(true)
    setProgress(0)
    setHistory([])

    const numSteps = 100
    let step = 0

    const runStep = () => {
      if (step >= numSteps) {
        setIsSimulating(false)
        onSimulationComplete({ mesh, history, finalMetrics: metrics })
        return
      }

      // Ramp up pressure
      const currentPressure = (step / numSteps) * targetPressure

      const stepMetrics = solver.step(currentPressure)
      setMetrics(stepMetrics)
      setMesh({ ...solver.mesh })
      setPressure(currentPressure)
      setProgress(((step + 1) / numSteps) * 100)

      setHistory(prev => [...prev, {
        step,
        pressure: currentPressure,
        metrics: stepMetrics
      }])

      step++
      simulationRef.current = setTimeout(runStep, 20)
    }

    runStep()
  }

  const stopSimulation = () => {
    if (simulationRef.current) {
      clearTimeout(simulationRef.current)
      setIsSimulating(false)
    }
  }

  const resetSimulation = () => {
    if (solver) {
      solver.reset()
      setMesh({ ...solver.mesh })
      setMetrics(null)
      setPressure(0)
      setProgress(0)
      setHistory([])
    }
  }

  useEffect(() => {
    return () => {
      if (simulationRef.current) {
        clearTimeout(simulationRef.current)
      }
    }
  }, [])

  return (
    <div className="container" style={{ paddingTop: '30px', paddingBottom: '40px' }}>
      <div style={{
        display: 'grid',
        gridTemplateColumns: '1fr 350px',
        gap: '30px',
        alignItems: 'start'
      }}>
        {/* 3D Visualization */}
        <div className="card">
          <h2 style={{ marginBottom: '15px', fontSize: '20px' }}>
            FEM Simulation
          </h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '14px', marginBottom: '20px' }}>
            Neo-Hookean hyperelastic material model with pneumatic pressure actuation.
            Watch the gripper deform under pressure.
          </p>

          <div style={{
            width: '100%',
            height: '500px',
            background: 'var(--bg-dark)',
            borderRadius: '8px',
            overflow: 'hidden'
          }}>
            <Canvas camera={{ position: [2, 2, 2], fov: 50 }}>
              <Scene mesh={mesh} strainData={metrics?.strainPerNode} />
            </Canvas>
          </div>

          {/* Metrics */}
          {metrics && (
            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(3, 1fr)',
              gap: '15px',
              marginTop: '20px'
            }}>
              <div style={{ textAlign: 'center' }}>
                <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>Avg Strain</div>
                <div style={{ fontSize: '18px', fontWeight: 600, color: 'var(--accent-blue)' }}>
                  {(metrics.avgStrain * 100).toFixed(2)}%
                </div>
              </div>
              <div style={{ textAlign: 'center' }}>
                <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>Max Strain</div>
                <div style={{ fontSize: '18px', fontWeight: 600, color: 'var(--accent-red)' }}>
                  {(metrics.maxStrain * 100).toFixed(2)}%
                </div>
              </div>
              <div style={{ textAlign: 'center' }}>
                <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>Energy</div>
                <div style={{ fontSize: '18px', fontWeight: 600, color: 'var(--accent-purple)' }}>
                  {metrics.totalEnergy.toFixed(3)} J
                </div>
              </div>
            </div>
          )}

          {/* Progress Bar */}
          {isSimulating && (
            <div style={{ marginTop: '20px' }}>
              <div style={{
                width: '100%',
                height: '8px',
                background: 'var(--bg-dark)',
                borderRadius: '4px',
                overflow: 'hidden'
              }}>
                <div style={{
                  width: `${progress}%`,
                  height: '100%',
                  background: 'linear-gradient(90deg, var(--accent-blue), var(--accent-cyan))',
                  transition: 'width 0.2s'
                }} />
              </div>
              <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: '5px' }}>
                Progress: {progress.toFixed(0)}%
              </div>
            </div>
          )}
        </div>

        {/* Controls */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          {/* Pressure Control */}
          <div className="card">
            <h3 style={{ marginBottom: '15px', fontSize: '16px' }}>Pneumatic Pressure</h3>

            <div style={{ marginBottom: '15px' }}>
              <label style={{ display: 'block', fontSize: '13px', marginBottom: '5px' }}>
                Target Pressure: {(targetPressure / 1000).toFixed(1)} kPa
              </label>
              <input
                type="range"
                min="10000"
                max="50000"
                step="1000"
                value={targetPressure}
                onChange={(e) => setTargetPressure(parseInt(e.target.value))}
                disabled={isSimulating}
              />
            </div>

            <div style={{ marginBottom: '15px' }}>
              <label style={{ display: 'block', fontSize: '13px', marginBottom: '5px' }}>
                Current Pressure: {(pressure / 1000).toFixed(1)} kPa
              </label>
              <div style={{
                width: '100%',
                height: '30px',
                background: 'var(--bg-dark)',
                borderRadius: '4px',
                position: 'relative',
                overflow: 'hidden'
              }}>
                <div style={{
                  width: `${(pressure / 50000) * 100}%`,
                  height: '100%',
                  background: 'var(--accent-green)',
                  transition: 'width 0.1s'
                }} />
              </div>
            </div>
          </div>

          {/* Simulation Controls */}
          <div className="card">
            <h3 style={{ marginBottom: '15px', fontSize: '16px' }}>Controls</h3>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {!isSimulating ? (
                <button
                  className="btn btn-success"
                  style={{ width: '100%' }}
                  onClick={startSimulation}
                  disabled={!mesh}
                >
                  ▶️ Start Simulation
                </button>
              ) : (
                <button
                  className="btn btn-secondary"
                  style={{ width: '100%' }}
                  onClick={stopSimulation}
                >
                  ⏸️ Pause
                </button>
              )}

              <button
                className="btn btn-secondary"
                style={{ width: '100%' }}
                onClick={resetSimulation}
                disabled={isSimulating}
              >
                🔄 Reset
              </button>
            </div>
          </div>

          {/* Theory */}
          <div className="card">
            <h3 style={{ marginBottom: '15px', fontSize: '16px' }}>Neo-Hookean Model</h3>
            <div style={{ fontSize: '12px', color: 'var(--text-secondary)', lineHeight: '1.6' }}>
              <p style={{ marginBottom: '10px' }}>
                Strain energy density:
              </p>
              <code style={{
                display: 'block',
                background: 'var(--bg-dark)',
                padding: '8px',
                borderRadius: '4px',
                marginBottom: '10px',
                fontSize: '11px'
              }}>
                W = (μ/2)(I₁ - 3) - μ ln(J) + (λ/2)(ln(J))²
              </code>
              <p>
                where I₁ = tr(C) is the first invariant and J = det(F) is the volume ratio.
                This model captures large deformations in soft materials.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
