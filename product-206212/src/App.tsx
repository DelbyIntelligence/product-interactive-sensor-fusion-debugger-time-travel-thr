import React, { useRef, useEffect } from 'react';
import Header from './components/Header';
import WebcamFeed from './components/WebcamFeed';
import PredictionLayer from './components/PredictionLayer';
import Scene3D from './components/Scene3D';
import LatencyCounter from './components/LatencyCounter';
import TechnicalPanel from './components/TechnicalPanel';
import ComparisonView from './components/ComparisonView';
import { PosePredictor } from './algorithms/posePredictor';
import './styles/global.css';

const App: React.FC = () => {
  const predictorRef = useRef<PosePredictor | null>(null);

  useEffect(() => {
    // Initialize predictor once
    if (!predictorRef.current) {
      predictorRef.current = new PosePredictor();
    }

    return () => {
      if (predictorRef.current) {
        predictorRef.current.reset();
      }
    };
  }, []);

  if (!predictorRef.current) {
    return (
      <div style={styles.loading}>
        <div style={styles.loadingSpinner}></div>
        <div style={styles.loadingText}>Initializing Reflex...</div>
      </div>
    );
  }

  return (
    <div style={styles.app}>
      <Header />

      <main style={styles.main}>
        <div style={styles.container}>
          {/* Hero Section */}
          <section style={styles.hero}>
            <div style={styles.heroContent}>
              <h2 style={styles.heroTitle}>
                AV-Grade Predictive Reflexes with Sub-50ms Latency
              </h2>
              <p style={styles.heroDescription}>
                Real-time pedestrian intent prediction using U-Net Transformer with temporal
                attention. Predicts direction changes from micro-movements (head turns, weight
                shifts) before they happen - inspired by Google DeepMind's 20ms table tennis robot.
              </p>
              <div style={styles.heroBadges}>
                <div style={styles.badge}>
                  <span style={styles.badgeIcon}>🧠</span>
                  <span>Temporal Attention</span>
                </div>
                <div style={styles.badge}>
                  <span style={styles.badgeIcon}>⚡</span>
                  <span>Real-Time Processing</span>
                </div>
                <div style={styles.badge}>
                  <span style={styles.badgeIcon}>🎯</span>
                  <span>Kalman Filtering</span>
                </div>
                <div style={styles.badge}>
                  <span style={styles.badgeIcon}>🔒</span>
                  <span>Client-Side Only</span>
                </div>
              </div>
            </div>
          </section>

          {/* Main Grid */}
          <div style={styles.mainGrid}>
            {/* Left Column */}
            <div style={styles.leftColumn}>
              <WebcamFeed predictor={predictorRef.current} />
              <Scene3D />
            </div>

            {/* Right Column */}
            <div style={styles.rightColumn}>
              <LatencyCounter />
              <PredictionLayer />
            </div>
          </div>

          {/* Comparison Section */}
          <section style={styles.section}>
            <ComparisonView />
          </section>

          {/* Technical Details */}
          <section style={styles.section}>
            <TechnicalPanel />
          </section>

          {/* How It Works */}
          <section style={styles.howItWorks}>
            <h2 style={styles.sectionTitle}>🎓 How It Works</h2>
            <div style={styles.stepsGrid}>
              <div style={styles.step}>
                <div style={styles.stepNumber}>1</div>
                <div style={styles.stepContent}>
                  <h3 style={styles.stepTitle}>Body Pose Tracking</h3>
                  <p style={styles.stepDesc}>
                    MediaPipe Pose extracts 33 3D landmarks from your webcam at 30fps,
                    tracking every joint in real-time with sub-pixel accuracy.
                  </p>
                </div>
              </div>

              <div style={styles.step}>
                <div style={styles.stepNumber}>2</div>
                <div style={styles.stepContent}>
                  <h3 style={styles.stepTitle}>Temporal Feature Extraction</h3>
                  <p style={styles.stepDesc}>
                    Compute velocity and acceleration for each body part across a 10-frame
                    temporal window (~330ms), identifying motion patterns.
                  </p>
                </div>
              </div>

              <div style={styles.step}>
                <div style={styles.stepNumber}>3</div>
                <div style={styles.stepContent}>
                  <h3 style={styles.stepTitle}>Multi-Head Attention</h3>
                  <p style={styles.stepDesc}>
                    8-head attention mechanism weighs body parts by predictive importance.
                    Head orientation gets 1.5x weight, hands 1.3x for distraction detection.
                  </p>
                </div>
              </div>

              <div style={styles.step}>
                <div style={styles.stepNumber}>4</div>
                <div style={styles.stepContent}>
                  <h3 style={styles.stepTitle}>Intent Classification</h3>
                  <p style={styles.stepDesc}>
                    Classify pedestrian intent: turning left/right, stopping, accelerating,
                    or distracted based on motion dynamics and attention weights.
                  </p>
                </div>
              </div>

              <div style={styles.step}>
                <div style={styles.stepNumber}>5</div>
                <div style={styles.stepContent}>
                  <h3 style={styles.stepTitle}>Kalman Filtering</h3>
                  <p style={styles.stepDesc}>
                    Predict 2-second trajectory using Kalman filter with constant-velocity
                    model, modified by classified intent for smooth path prediction.
                  </p>
                </div>
              </div>

              <div style={styles.step}>
                <div style={styles.stepNumber}>6</div>
                <div style={styles.stepContent}>
                  <h3 style={styles.stepTitle}>Confidence Estimation</h3>
                  <p style={styles.stepDesc}>
                    Calculate prediction confidence from attention concentration and
                    trajectory smoothness, with exponential decay over time horizon.
                  </p>
                </div>
              </div>
            </div>
          </section>

          {/* Use Cases */}
          <section style={styles.useCases}>
            <h2 style={styles.sectionTitle}>🚗 Real-World Applications</h2>
            <div style={styles.useCasesGrid}>
              <div style={styles.useCase}>
                <div style={styles.useCaseIcon}>🚙</div>
                <h3 style={styles.useCaseTitle}>Autonomous Vehicles</h3>
                <p style={styles.useCaseDesc}>
                  Predict pedestrian crossing intent before they step off the curb.
                  Enable smooth, comfortable avoidance instead of hard braking.
                </p>
              </div>

              <div style={styles.useCase}>
                <div style={styles.useCaseIcon}>🏭</div>
                <h3 style={styles.useCaseTitle}>Industrial Safety</h3>
                <p style={styles.useCaseDesc}>
                  Robot arms that anticipate human movement patterns, stopping before
                  collision by predicting worker intent from body language.
                </p>
              </div>

              <div style={styles.useCase}>
                <div style={styles.useCaseIcon}>🎮</div>
                <h3 style={styles.useCaseTitle}>VR/AR Interaction</h3>
                <p style={styles.useCaseDesc}>
                  Reduce input latency by predicting hand gestures before completion,
                  making virtual interactions feel more responsive and natural.
                </p>
              </div>

              <div style={styles.useCase}>
                <div style={styles.useCaseIcon}>🏥</div>
                <h3 style={styles.useCaseTitle}>Elderly Care</h3>
                <p style={styles.useCaseDesc}>
                  Predict falls before they happen by detecting loss of balance from
                  micro-movements, triggering alerts or assistance systems.
                </p>
              </div>
            </div>
          </section>

          {/* Footer */}
          <footer style={styles.footer}>
            <div style={styles.footerContent}>
              <div style={styles.footerBrand}>
                <div style={styles.footerLogo}>⚡ Delby AI</div>
                <div style={styles.footerTagline}>
                  Sensor Data Platform for Autonomous Vehicles
                </div>
              </div>

              <div style={styles.footerLinks}>
                <div style={styles.footerSection}>
                  <h4 style={styles.footerSectionTitle}>Technology</h4>
                  <ul style={styles.footerList}>
                    <li>U-Net Transformer</li>
                    <li>MediaPipe Pose</li>
                    <li>Temporal Attention</li>
                    <li>Kalman Filtering</li>
                  </ul>
                </div>

                <div style={styles.footerSection}>
                  <h4 style={styles.footerSectionTitle}>Inspired By</h4>
                  <ul style={styles.footerList}>
                    <li>Nature Table Tennis Robot (2024)</li>
                    <li>Google DeepMind Research</li>
                    <li>Autonomous Vehicle Safety Systems</li>
                    <li>@comma_ai Openpilot</li>
                  </ul>
                </div>

                <div style={styles.footerSection}>
                  <h4 style={styles.footerSectionTitle}>Built With</h4>
                  <ul style={styles.footerList}>
                    <li>React + TypeScript</li>
                    <li>Three.js + React Three Fiber</li>
                    <li>MediaPipe (WebAssembly)</li>
                    <li>Zustand State Management</li>
                  </ul>
                </div>
              </div>
            </div>

            <div style={styles.footerBottom}>
              <p style={styles.footerCopyright}>
                © 2026 Delby AI. Demo built for educational purposes.
                No data is collected or transmitted.
              </p>
              <p style={styles.footerNote}>
                Tag: @GoogleDeepMind @comma_ai @karpathy
              </p>
            </div>
          </footer>
        </div>
      </main>
    </div>
  );
};

const styles: { [key: string]: React.CSSProperties } = {
  app: {
    minHeight: '100vh',
    display: 'flex',
    flexDirection: 'column',
  },
  loading: {
    minHeight: '100vh',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '20px',
  },
  loadingSpinner: {
    width: '64px',
    height: '64px',
    border: '4px solid var(--border-color)',
    borderTop: '4px solid var(--accent-cyan)',
    borderRadius: '50%',
    animation: 'spin 1s linear infinite',
  },
  loadingText: {
    fontSize: '18px',
    color: 'var(--text-secondary)',
  },
  main: {
    flex: 1,
  },
  container: {
    maxWidth: '1400px',
    margin: '0 auto',
    padding: '40px 20px',
  },
  hero: {
    marginBottom: '40px',
  },
  heroContent: {
    textAlign: 'center',
    maxWidth: '900px',
    margin: '0 auto',
  },
  heroTitle: {
    fontSize: '36px',
    fontWeight: 'bold',
    marginBottom: '16px',
    lineHeight: 1.2,
  },
  heroDescription: {
    fontSize: '18px',
    color: 'var(--text-secondary)',
    lineHeight: 1.6,
    marginBottom: '24px',
  },
  heroBadges: {
    display: 'flex',
    gap: '12px',
    justifyContent: 'center',
    flexWrap: 'wrap',
  },
  badge: {
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
    padding: '8px 16px',
    background: 'rgba(0, 217, 255, 0.1)',
    border: '1px solid rgba(0, 217, 255, 0.3)',
    borderRadius: '20px',
    fontSize: '14px',
    color: 'var(--accent-cyan)',
  },
  badgeIcon: {
    fontSize: '16px',
  },
  mainGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(500px, 1fr))',
    gap: '24px',
    marginBottom: '40px',
  },
  leftColumn: {
    display: 'flex',
    flexDirection: 'column',
    gap: '24px',
  },
  rightColumn: {
    display: 'flex',
    flexDirection: 'column',
    gap: '24px',
  },
  section: {
    marginBottom: '40px',
  },
  howItWorks: {
    marginBottom: '40px',
  },
  sectionTitle: {
    fontSize: '28px',
    fontWeight: 'bold',
    marginBottom: '24px',
    textAlign: 'center',
  },
  stepsGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
    gap: '20px',
  },
  step: {
    background: 'rgba(20, 26, 58, 0.6)',
    backdropFilter: 'blur(10px)',
    border: '1px solid var(--border-color)',
    borderRadius: '12px',
    padding: '24px',
    display: 'flex',
    gap: '16px',
  },
  stepNumber: {
    width: '40px',
    height: '40px',
    borderRadius: '50%',
    background: 'linear-gradient(135deg, var(--accent-cyan), var(--accent-magenta))',
    color: 'white',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontWeight: 'bold',
    fontSize: '18px',
    flex: '0 0 auto',
  },
  stepContent: {
    flex: 1,
  },
  stepTitle: {
    fontSize: '16px',
    fontWeight: '600',
    marginBottom: '8px',
  },
  stepDesc: {
    fontSize: '14px',
    color: 'var(--text-secondary)',
    lineHeight: 1.5,
  },
  useCases: {
    marginBottom: '40px',
  },
  useCasesGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))',
    gap: '20px',
  },
  useCase: {
    background: 'rgba(20, 26, 58, 0.6)',
    backdropFilter: 'blur(10px)',
    border: '1px solid var(--border-color)',
    borderRadius: '12px',
    padding: '24px',
    textAlign: 'center',
  },
  useCaseIcon: {
    fontSize: '48px',
    marginBottom: '16px',
  },
  useCaseTitle: {
    fontSize: '18px',
    fontWeight: '600',
    marginBottom: '12px',
  },
  useCaseDesc: {
    fontSize: '14px',
    color: 'var(--text-secondary)',
    lineHeight: 1.5,
  },
  footer: {
    borderTop: '1px solid var(--border-color)',
    paddingTop: '40px',
    marginTop: '60px',
  },
  footerContent: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
    gap: '40px',
    marginBottom: '40px',
  },
  footerBrand: {
    gridColumn: '1 / -1',
  },
  footerLogo: {
    fontSize: '24px',
    fontWeight: 'bold',
    marginBottom: '8px',
    background: 'linear-gradient(135deg, var(--accent-cyan), var(--accent-purple))',
    WebkitBackgroundClip: 'text',
    WebkitTextFillColor: 'transparent',
    backgroundClip: 'text',
  },
  footerTagline: {
    fontSize: '14px',
    color: 'var(--text-muted)',
  },
  footerLinks: {
    display: 'contents',
  },
  footerSection: {
    display: 'flex',
    flexDirection: 'column',
    gap: '12px',
  },
  footerSectionTitle: {
    fontSize: '14px',
    fontWeight: '600',
    color: 'var(--text-primary)',
    marginBottom: '4px',
  },
  footerList: {
    listStyle: 'none',
    padding: 0,
    margin: 0,
    display: 'flex',
    flexDirection: 'column',
    gap: '8px',
    fontSize: '13px',
    color: 'var(--text-secondary)',
  },
  footerBottom: {
    textAlign: 'center',
    paddingTop: '20px',
    borderTop: '1px solid var(--border-color)',
  },
  footerCopyright: {
    fontSize: '13px',
    color: 'var(--text-muted)',
    marginBottom: '8px',
  },
  footerNote: {
    fontSize: '12px',
    color: 'var(--text-muted)',
  },
};

export default App;
