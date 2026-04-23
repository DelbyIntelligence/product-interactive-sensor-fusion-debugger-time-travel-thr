import { useState } from 'react'
import Navigation from './components/Navigation'
import StiffnessPainter from './pages/StiffnessPainter'
import FEMVisualizer from './pages/FEMVisualizer'
import RLArena from './pages/RLArena'
import Dashboard from './pages/Dashboard'

function App() {
  const [currentPage, setCurrentPage] = useState('painter')
  const [stiffnessMap, setStiffnessMap] = useState(null)
  const [simulationResults, setSimulationResults] = useState(null)
  const [trainingResults, setTrainingResults] = useState(null)

  const renderPage = () => {
    switch (currentPage) {
      case 'painter':
        return (
          <StiffnessPainter
            onStiffnessMapReady={(map) => setStiffnessMap(map)}
            onNavigate={() => setCurrentPage('fem')}
          />
        )
      case 'fem':
        return (
          <FEMVisualizer
            stiffnessMap={stiffnessMap}
            onSimulationComplete={(results) => {
              setSimulationResults(results)
              setCurrentPage('arena')
            }}
          />
        )
      case 'arena':
        return (
          <RLArena
            gripperMesh={simulationResults?.mesh}
            onTrainingComplete={(results) => {
              setTrainingResults(results)
              setCurrentPage('dashboard')
            }}
          />
        )
      case 'dashboard':
        return (
          <Dashboard
            stiffnessMap={stiffnessMap}
            simulationResults={simulationResults}
            trainingResults={trainingResults}
            onReset={() => {
              setStiffnessMap(null)
              setSimulationResults(null)
              setTrainingResults(null)
              setCurrentPage('painter')
            }}
          />
        )
      default:
        return <StiffnessPainter onStiffnessMapReady={setStiffnessMap} />
    }
  }

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg-dark)' }}>
      <Navigation currentPage={currentPage} onNavigate={setCurrentPage} />
      <main>{renderPage()}</main>

      {/* Delby AI Footer */}
      <footer style={{
        padding: '20px',
        textAlign: 'center',
        borderTop: '1px solid var(--border)',
        marginTop: '40px'
      }}>
        <div style={{ fontSize: '14px', color: 'var(--text-secondary)' }}>
          Powered by <strong style={{ color: 'var(--accent-blue)' }}>Delby AI</strong>
        </div>
        <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: '5px' }}>
          Sensor Data Platform for Autonomous Vehicles
        </div>
      </footer>
    </div>
  )
}

export default App
