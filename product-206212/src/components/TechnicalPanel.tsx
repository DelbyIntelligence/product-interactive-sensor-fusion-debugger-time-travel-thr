import React from 'react';
import { useStore } from '../store';

const TechnicalPanel: React.FC = () => {
  const { showTechnicalPanel, setShowTechnicalPanel, isPredicting } = useStore();

  if (!showTechnicalPanel) {
    return (
      <div style={styles.collapsed}>
        <button
          className="btn btn-secondary"
          onClick={() => setShowTechnicalPanel(true)}
          style={styles.expandButton}
        >
          📊 Show Technical Details
        </button>
      </div>
    );
  }

  return (
    <div style={styles.container}>
      <div style={styles.header}>
        <h3 style={styles.title}>⚙️ U-Net Transformer Architecture</h3>
        <button
          className="btn btn-secondary"
          onClick={() => setShowTechnicalPanel(false)}
          style={styles.collapseButton}
        >
          ✕
        </button>
      </div>

      <div style={styles.content}>
        <div style={styles.section}>
          <h4 style={styles.sectionTitle}>Architecture Overview</h4>
          <div style={styles.architectureFlow}>
            <div style={styles.flowStep}>
              <div style={{ ...styles.flowBox, borderColor: 'var(--accent-cyan)' }}>
                <div style={styles.flowLabel}>Input</div>
                <div style={styles.flowDetail}>33 Pose Landmarks</div>
                <div style={styles.flowDetail}>10-frame window</div>
              </div>
            </div>

            <div style={styles.flowArrow}>→</div>

            <div style={styles.flowStep}>
              <div style={{ ...styles.flowBox, borderColor: 'var(--accent-magenta)' }}>
                <div style={styles.flowLabel}>Encoder</div>
                <div style={styles.flowDetail}>Conv1D: 64 channels</div>
                <div style={styles.flowDetail}>Conv1D: 128 channels</div>
                <div style={styles.flowDetail}>Temporal pooling</div>
                <div style={styles.flowDetail}>Bottleneck: 256 ch</div>
              </div>
            </div>

            <div style={styles.flowArrow}>→</div>

            <div style={styles.flowStep}>
              <div style={{ ...styles.flowBox, borderColor: 'var(--accent-purple)' }}>
                <div style={styles.flowLabel}>Attention</div>
                <div style={styles.flowDetail}>8 attention heads</div>
                <div style={styles.flowDetail}>Query/Key/Value</div>
                <div style={styles.flowDetail}>Scaled dot-product</div>
              </div>
            </div>

            <div style={styles.flowArrow}>→</div>

            <div style={styles.flowStep}>
              <div style={{ ...styles.flowBox, borderColor: 'var(--accent-cyan)' }}>
                <div style={styles.flowLabel}>Decoder</div>
                <div style={styles.flowDetail}>Upsample + Skip</div>
                <div style={styles.flowDetail}>Deconv: 128 ch</div>
                <div style={styles.flowDetail}>Deconv: 64 ch</div>
              </div>
            </div>

            <div style={styles.flowArrow}>→</div>

            <div style={styles.flowStep}>
              <div style={{ ...styles.flowBox, borderColor: 'var(--success)' }}>
                <div style={styles.flowLabel}>Output</div>
                <div style={styles.flowDetail}>Direction Vector</div>
                <div style={styles.flowDetail}>Confidence Score</div>
                <div style={styles.flowDetail}>Trajectory Points</div>
              </div>
            </div>
          </div>
        </div>

        <div style={styles.section}>
          <h4 style={styles.sectionTitle}>Key Components</h4>
          <div style={styles.componentGrid}>
            <div style={styles.component}>
              <div style={styles.componentIcon}>🧠</div>
              <div style={styles.componentName}>Temporal Convolution</div>
              <div style={styles.componentDesc}>
                Extracts motion patterns from pose sequences over time
              </div>
            </div>

            <div style={styles.component}>
              <div style={styles.componentIcon}>👁️</div>
              <div style={styles.componentName}>Multi-Head Attention</div>
              <div style={styles.componentDesc}>
                Identifies which body parts are most predictive (head, hands, hips)
              </div>
            </div>

            <div style={styles.component}>
              <div style={styles.componentIcon}>🎯</div>
              <div style={styles.componentName}>Kalman Filter</div>
              <div style={styles.componentDesc}>
                Smooth trajectory prediction with uncertainty estimation
              </div>
            </div>

            <div style={styles.component}>
              <div style={styles.componentIcon}>⚡</div>
              <div style={styles.componentName}>Skip Connections</div>
              <div style={styles.componentDesc}>
                Preserve spatial detail while learning temporal dynamics
              </div>
            </div>
          </div>
        </div>

        <div style={styles.section}>
          <h4 style={styles.sectionTitle}>Processing Pipeline</h4>
          <div style={styles.pipelineSteps}>
            <div style={styles.pipelineStep}>
              <div style={styles.stepNumber}>1</div>
              <div style={styles.stepContent}>
                <div style={styles.stepTitle}>MediaPipe Pose Detection</div>
                <div style={styles.stepDesc}>
                  Real-time body tracking: 33 3D landmarks at 30fps
                </div>
              </div>
              <div
                style={{
                  ...styles.stepStatus,
                  color: isPredicting ? 'var(--success)' : 'var(--text-muted)',
                }}
              >
                {isPredicting ? '✓ Active' : '○ Inactive'}
              </div>
            </div>

            <div style={styles.pipelineStep}>
              <div style={styles.stepNumber}>2</div>
              <div style={styles.stepContent}>
                <div style={styles.stepTitle}>Feature Extraction</div>
                <div style={styles.stepDesc}>
                  Compute velocity & acceleration for each joint
                </div>
              </div>
              <div
                style={{
                  ...styles.stepStatus,
                  color: isPredicting ? 'var(--success)' : 'var(--text-muted)',
                }}
              >
                {isPredicting ? '✓ Active' : '○ Inactive'}
              </div>
            </div>

            <div style={styles.pipelineStep}>
              <div style={styles.stepNumber}>3</div>
              <div style={styles.stepContent}>
                <div style={styles.stepTitle}>Temporal Attention</div>
                <div style={styles.stepDesc}>
                  Weight body parts by predictive importance
                </div>
              </div>
              <div
                style={{
                  ...styles.stepStatus,
                  color: isPredicting ? 'var(--success)' : 'var(--text-muted)',
                }}
              >
                {isPredicting ? '✓ Active' : '○ Inactive'}
              </div>
            </div>

            <div style={styles.pipelineStep}>
              <div style={styles.stepNumber}>4</div>
              <div style={styles.stepContent}>
                <div style={styles.stepTitle}>Intent Classification</div>
                <div style={styles.stepDesc}>
                  Classify pedestrian intent (turning, stopping, etc.)
                </div>
              </div>
              <div
                style={{
                  ...styles.stepStatus,
                  color: isPredicting ? 'var(--success)' : 'var(--text-muted)',
                }}
              >
                {isPredicting ? '✓ Active' : '○ Inactive'}
              </div>
            </div>

            <div style={styles.pipelineStep}>
              <div style={styles.stepNumber}>5</div>
              <div style={styles.stepContent}>
                <div style={styles.stepTitle}>Trajectory Prediction</div>
                <div style={styles.stepDesc}>
                  Predict future path using Kalman filtering
                </div>
              </div>
              <div
                style={{
                  ...styles.stepStatus,
                  color: isPredicting ? 'var(--success)' : 'var(--text-muted)',
                }}
              >
                {isPredicting ? '✓ Active' : '○ Inactive'}
              </div>
            </div>
          </div>
        </div>

        <div style={styles.section}>
          <h4 style={styles.sectionTitle}>Technical Specifications</h4>
          <div style={styles.specsGrid}>
            <div style={styles.spec}>
              <div style={styles.specLabel}>Model Type</div>
              <div style={styles.specValue}>U-Net + Transformer</div>
            </div>
            <div style={styles.spec}>
              <div style={styles.specLabel}>Attention Heads</div>
              <div style={styles.specValue}>8</div>
            </div>
            <div style={styles.spec}>
              <div style={styles.specLabel}>Temporal Window</div>
              <div style={styles.specValue}>10 frames (~330ms)</div>
            </div>
            <div style={styles.spec}>
              <div style={styles.specLabel}>Prediction Horizon</div>
              <div style={styles.specValue}>2.0 seconds</div>
            </div>
            <div style={styles.spec}>
              <div style={styles.specLabel}>Input Landmarks</div>
              <div style={styles.specValue}>33 (MediaPipe Pose)</div>
            </div>
            <div style={styles.spec}>
              <div style={styles.specLabel}>Processing</div>
              <div style={styles.specValue}>Client-side (WebAssembly)</div>
            </div>
          </div>
        </div>

        <div style={styles.inspirationBox}>
          <div style={styles.inspirationTitle}>🏓 Inspired by Nature's Table Tennis Robot</div>
          <div style={styles.inspirationText}>
            This system adapts the temporal attention architecture from Google DeepMind's
            table tennis robot (Nature, 2024), which achieves 20ms prediction latency for
            ball trajectory. We apply similar principles to predict pedestrian micro-movements
            for autonomous vehicle safety.
          </div>
          <div style={styles.inspirationLinks}>
            <a
              href="https://www.nature.com/articles/s41586-024-07816-2"
              target="_blank"
              rel="noopener noreferrer"
              style={styles.link}
            >
              📄 Read Nature Paper
            </a>
          </div>
        </div>
      </div>
    </div>
  );
};

const styles: { [key: string]: React.CSSProperties } = {
  collapsed: {
    display: 'flex',
    justifyContent: 'center',
    padding: '20px',
  },
  expandButton: {
    minWidth: '250px',
  },
  container: {
    background: 'rgba(20, 26, 58, 0.6)',
    backdropFilter: 'blur(10px)',
    border: '1px solid var(--border-color)',
    borderRadius: '12px',
    padding: '20px',
  },
  header: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '20px',
  },
  title: {
    fontSize: '18px',
    fontWeight: '600',
    margin: 0,
  },
  collapseButton: {
    padding: '8px 16px',
  },
  content: {
    display: 'flex',
    flexDirection: 'column',
    gap: '24px',
  },
  section: {
    padding: '16px',
    background: 'rgba(10, 14, 39, 0.3)',
    borderRadius: '8px',
  },
  sectionTitle: {
    fontSize: '15px',
    fontWeight: '600',
    marginBottom: '16px',
    color: 'var(--accent-cyan)',
  },
  architectureFlow: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    overflowX: 'auto',
    padding: '16px 0',
  },
  flowStep: {
    flex: '0 0 auto',
  },
  flowBox: {
    padding: '12px',
    background: 'rgba(10, 14, 39, 0.5)',
    border: '2px solid',
    borderRadius: '8px',
    minWidth: '140px',
  },
  flowLabel: {
    fontSize: '13px',
    fontWeight: '600',
    marginBottom: '8px',
    color: 'var(--text-primary)',
  },
  flowDetail: {
    fontSize: '11px',
    color: 'var(--text-secondary)',
    marginBottom: '4px',
  },
  flowArrow: {
    fontSize: '20px',
    color: 'var(--accent-cyan)',
    flex: '0 0 auto',
  },
  componentGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
    gap: '12px',
  },
  component: {
    padding: '12px',
    background: 'rgba(10, 14, 39, 0.5)',
    borderRadius: '6px',
  },
  componentIcon: {
    fontSize: '24px',
    marginBottom: '8px',
  },
  componentName: {
    fontSize: '13px',
    fontWeight: '600',
    marginBottom: '6px',
    color: 'var(--text-primary)',
  },
  componentDesc: {
    fontSize: '11px',
    color: 'var(--text-secondary)',
    lineHeight: 1.4,
  },
  pipelineSteps: {
    display: 'flex',
    flexDirection: 'column',
    gap: '12px',
  },
  pipelineStep: {
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
    padding: '12px',
    background: 'rgba(10, 14, 39, 0.5)',
    borderRadius: '6px',
  },
  stepNumber: {
    width: '32px',
    height: '32px',
    borderRadius: '50%',
    background: 'var(--accent-cyan)',
    color: 'var(--bg-primary)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontWeight: 'bold',
    flex: '0 0 auto',
  },
  stepContent: {
    flex: 1,
  },
  stepTitle: {
    fontSize: '13px',
    fontWeight: '600',
    marginBottom: '4px',
    color: 'var(--text-primary)',
  },
  stepDesc: {
    fontSize: '11px',
    color: 'var(--text-secondary)',
  },
  stepStatus: {
    fontSize: '12px',
    fontWeight: '600',
    flex: '0 0 auto',
  },
  specsGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
    gap: '12px',
  },
  spec: {
    padding: '12px',
    background: 'rgba(10, 14, 39, 0.5)',
    borderRadius: '6px',
  },
  specLabel: {
    fontSize: '11px',
    color: 'var(--text-muted)',
    marginBottom: '4px',
  },
  specValue: {
    fontSize: '13px',
    fontWeight: '600',
    color: 'var(--accent-cyan)',
  },
  inspirationBox: {
    padding: '16px',
    background: 'linear-gradient(135deg, rgba(139, 92, 246, 0.1), rgba(0, 217, 255, 0.1))',
    border: '1px solid rgba(139, 92, 246, 0.3)',
    borderRadius: '8px',
  },
  inspirationTitle: {
    fontSize: '14px',
    fontWeight: '600',
    marginBottom: '8px',
    color: 'var(--text-primary)',
  },
  inspirationText: {
    fontSize: '13px',
    color: 'var(--text-secondary)',
    lineHeight: 1.5,
    marginBottom: '12px',
  },
  inspirationLinks: {
    display: 'flex',
    gap: '12px',
  },
  link: {
    fontSize: '13px',
    color: 'var(--accent-cyan)',
    textDecoration: 'none',
    fontWeight: '600',
  },
};

export default TechnicalPanel;
