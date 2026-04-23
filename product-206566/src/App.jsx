/**
 * Main application component
 */

import { useEffect } from 'react';
import useStore from './store/useStore';
import GripperEditor from './components/GripperEditor';
import SimulationView from './components/SimulationView';
import ControlPanel from './components/ControlPanel';
import TournamentMode from './components/TournamentMode';
import MetricsDisplay from './components/MetricsDisplay';
import './styles.css';

export default function App() {
  const mode = useStore((state) => state.mode);
  const setMode = useStore((state) => state.setMode);
  const simulationState = useStore((state) => state.simulationState);

  return (
    <div className="app">
      {/* Header */}
      <header className="header">
        <div className="header-left">
          <div className="logo">DELBY AI</div>
          <div className="tagline">Soft Robotics Design · Real-Time FEM Simulation</div>
        </div>
        <div className="header-right">
          <div className="mode-toggle">
            <button
              className={`mode-btn ${mode === 'design' ? 'active' : ''}`}
              onClick={() => setMode('design')}
            >
              🎨 Design
            </button>
            <button
              className={`mode-btn ${mode === 'simulate' ? 'active' : ''}`}
              onClick={() => setMode('simulate')}
            >
              ⚡ Simulate
            </button>
            <button
              className={`mode-btn ${mode === 'tournament' ? 'active' : ''}`}
              onClick={() => setMode('tournament')}
            >
              🏆 Tournament
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <div className="main-content">
        <ControlPanel />

        {mode === 'tournament' ? (
          <div className="viewport">
            <TournamentMode />
          </div>
        ) : (
          <div className="viewport">
            <div className="viewport-split">
              <div className="viewport-panel">
                <div className="viewport-label">
                  {mode === 'design' ? 'Topology Editor' : 'FEM Simulation'}
                </div>
                {mode === 'design' ? <GripperEditor /> : <SimulationView />}
              </div>

              {mode === 'simulate' && (
                <div className="viewport-panel">
                  <div className="viewport-label">Physics View</div>
                  <SimulationView />
                </div>
              )}
            </div>

            {mode === 'simulate' && simulationState && <MetricsDisplay />}
          </div>
        )}
      </div>

      {/* Status Bar */}
      <div className="status-bar">
        <div className="status-item">
          <div className="status-indicator" />
          <span>FEM Solver Ready</span>
        </div>
        <div className="status-item">
          <span>FabricFold Morphology Inverse Designer v1.0</span>
        </div>
        <div className="status-item">
          <span>
            {mode === 'design' && 'Drag control points to sculpt gripper shape'}
            {mode === 'simulate' && 'Real-time nonlinear FEM with contact mechanics'}
            {mode === 'tournament' && 'Comparing against MERGING H2020 baseline grippers'}
          </span>
        </div>
      </div>
    </div>
  );
}
