/**
 * BroadcastIQ - AI-Powered Camera Intelligence Platform
 * Main Application Component
 */

import { useState } from 'react';
import { Dashboard } from './components/Dashboard';
import { useSimulation } from './hooks/useSimulation';
import { useStore } from './store/useStore';
import { Camera, Activity, Database, Zap } from 'lucide-react';
import './styles.css';

function App() {
  useSimulation();
  const setPlaying = useStore(state => state.setPlaying);
  const [showAbout, setShowAbout] = useState(false);

  return (
    <div className="app">
      {/* Header */}
      <header className="app-header">
        <div className="header-left">
          <div className="logo">
            <Camera size={32} />
            <div className="logo-text">
              <h1>BroadcastIQ</h1>
              <span className="tagline">AI-Powered Camera Intelligence</span>
            </div>
          </div>
        </div>

        <div className="header-center">
          <div className="feature-badge">
            <Activity size={16} />
            <span>Real-time Telemetry Fusion</span>
          </div>
          <div className="feature-badge">
            <Zap size={16} />
            <span>U-Net Transformer AI</span>
          </div>
          <div className="feature-badge">
            <Database size={16} />
            <span>Semantic Search</span>
          </div>
        </div>

        <div className="header-right">
          <button className="header-btn" onClick={() => setShowAbout(!showAbout)}>
            About
          </button>
          <button className="header-btn primary" onClick={() => setPlaying(true)}>
            Start Demo
          </button>
        </div>
      </header>

      {/* About Modal */}
      {showAbout && (
        <div className="modal-overlay" onClick={() => setShowAbout(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <h2>About BroadcastIQ</h2>
            <p>
              <strong>BroadcastIQ</strong> is a production-grade AI platform that solves the
              400TB+ weekend data problem for sports broadcasters like Fox Sports.
            </p>

            <h3>Core Technology</h3>
            <ul>
              <li>
                <strong>Kalman Filter Sensor Fusion:</strong> Smooths noisy PTZ telemetry and
                predicts camera trajectories with sub-degree accuracy
              </li>
              <li>
                <strong>U-Net Transformer Model:</strong> Learns optimal shot selection patterns
                from human operators across thousands of games
              </li>
              <li>
                <strong>Multi-Camera Synchronization:</strong> Correlates 12-20 camera feeds
                with frame-accurate timestamping
              </li>
              <li>
                <strong>Semantic Search:</strong> Natural language queries to find specific
                broadcast moments across petabytes of archived footage
              </li>
            </ul>

            <h3>Real-World Impact</h3>
            <p>
              Traditional sports production generates 10M+ frames per game with no searchable
              metadata. BroadcastIQ creates a structured intelligence layer that enables:
            </p>
            <ul>
              <li>Instant replay retrieval by shot characteristics</li>
              <li>AI-assisted camera operator training</li>
              <li>Automated highlight generation</li>
              <li>Real-time shot quality scoring</li>
            </ul>

            <div className="delby-branding">
              <h3>Powered by Delby AI</h3>
              <p className="delby-tagline">Sensor Data Platform for Autonomous Vehicles</p>
              <p>
                Delby AI's sensor fusion technology, originally developed for autonomous
                vehicle perception systems, enables real-time processing of multi-modal
                telemetry streams with millisecond-level synchronization.
              </p>
            </div>

            <button className="modal-close" onClick={() => setShowAbout(false)}>
              Close
            </button>
          </div>
        </div>
      )}

      {/* Main Content */}
      <main className="app-main">
        <Dashboard />
      </main>

      {/* Footer */}
      <footer className="app-footer">
        <div className="footer-left">
          <span className="footer-brand">Powered by Delby AI</span>
          <span className="footer-divider">|</span>
          <span className="footer-tagline">Sensor Data Platform for Autonomous Vehicles</span>
        </div>

        <div className="footer-center">
          <div className="tech-badge">Kalman Filtering</div>
          <div className="tech-badge">U-Net Transformer</div>
          <div className="tech-badge">React + Three.js</div>
          <div className="tech-badge">Real-time Sensor Fusion</div>
        </div>

        <div className="footer-right">
          <span className="footer-note">Production Demo • 30fps Telemetry Processing</span>
        </div>
      </footer>
    </div>
  );
}

export default App;
