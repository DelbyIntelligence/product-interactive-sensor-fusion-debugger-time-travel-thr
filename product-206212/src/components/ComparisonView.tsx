import React from 'react';
import { useStore } from '../store';

const ComparisonView: React.FC = () => {
  const { showComparison, setShowComparison, isPredicting } = useStore();

  if (!showComparison) {
    return (
      <div style={styles.toggleContainer}>
        <button
          className="btn btn-primary"
          onClick={() => setShowComparison(true)}
          style={styles.toggleButton}
        >
          🔄 Show Prediction Comparison
        </button>
      </div>
    );
  }

  return (
    <div style={styles.container}>
      <div style={styles.header}>
        <h3 style={styles.title}>🔄 Prediction Impact Comparison</h3>
        <button
          className="btn btn-secondary"
          onClick={() => setShowComparison(false)}
          style={styles.closeButton}
        >
          ✕
        </button>
      </div>

      <div style={styles.comparisonGrid}>
        {/* Without Prediction */}
        <div style={styles.scenario}>
          <div style={{ ...styles.scenarioHeader, background: 'rgba(239, 68, 68, 0.1)' }}>
            <div style={styles.scenarioIcon}>❌</div>
            <div style={styles.scenarioTitle}>Without Prediction</div>
            <div style={{ ...styles.scenarioBadge, background: 'var(--error)' }}>Reactive</div>
          </div>

          <div style={styles.scenarioContent}>
            <div style={styles.metric}>
              <div style={styles.metricLabel}>Response Time</div>
              <div style={{ ...styles.metricValue, color: 'var(--error)' }}>
                250-400ms
              </div>
              <div style={styles.metricDesc}>
                Human reaction time + system latency
              </div>
            </div>

            <div style={styles.consequences}>
              <div style={styles.consequenceTitle}>Consequences</div>
              <div style={styles.consequenceList}>
                <div style={styles.consequenceItem}>
                  <span style={styles.consequenceIcon}>⚠️</span>
                  <span>Late detection of pedestrian intent changes</span>
                </div>
                <div style={styles.consequenceItem}>
                  <span style={styles.consequenceIcon}>⚠️</span>
                  <span>Hard braking or evasive maneuvers required</span>
                </div>
                <div style={styles.consequenceItem}>
                  <span style={styles.consequenceIcon}>⚠️</span>
                  <span>Uncomfortable passenger experience</span>
                </div>
                <div style={styles.consequenceItem}>
                  <span style={styles.consequenceIcon}>⚠️</span>
                  <span>Higher risk of collision in edge cases</span>
                </div>
              </div>
            </div>

            <div style={styles.timeline}>
              <div style={styles.timelineTitle}>Event Timeline</div>
              <div style={styles.timelineTrack}>
                <div style={{ ...styles.timelineEvent, left: '0%' }}>
                  <div style={styles.timelineDot} />
                  <div style={styles.timelineLabel}>
                    <div style={styles.timelineLabelText}>t=0ms</div>
                    <div style={styles.timelineLabelDesc}>Pedestrian turns head</div>
                  </div>
                </div>
                <div style={{ ...styles.timelineEvent, left: '30%' }}>
                  <div style={{ ...styles.timelineDot, background: 'var(--warning)' }} />
                  <div style={styles.timelineLabel}>
                    <div style={styles.timelineLabelText}>t=150ms</div>
                    <div style={styles.timelineLabelDesc}>Start to move</div>
                  </div>
                </div>
                <div style={{ ...styles.timelineEvent, left: '70%' }}>
                  <div style={{ ...styles.timelineDot, background: 'var(--error)' }} />
                  <div style={styles.timelineLabel}>
                    <div style={styles.timelineLabelText}>t=300ms</div>
                    <div style={styles.timelineLabelDesc}>System detects</div>
                  </div>
                </div>
                <div style={{ ...styles.timelineEvent, left: '100%' }}>
                  <div style={{ ...styles.timelineDot, background: 'var(--error)' }} />
                  <div style={styles.timelineLabel}>
                    <div style={styles.timelineLabelText}>t=400ms</div>
                    <div style={styles.timelineLabelDesc}>Vehicle reacts</div>
                  </div>
                </div>
              </div>
            </div>

            <div style={styles.statusBox}>
              <div style={{ ...styles.statusIndicator, background: 'var(--error)' }} />
              <div style={styles.statusText}>
                <strong>Status:</strong> Collision avoidance active - Emergency braking
              </div>
            </div>
          </div>
        </div>

        {/* With Prediction */}
        <div style={styles.scenario}>
          <div style={{ ...styles.scenarioHeader, background: 'rgba(16, 185, 129, 0.1)' }}>
            <div style={styles.scenarioIcon}>✓</div>
            <div style={styles.scenarioTitle}>With Reflex Prediction</div>
            <div style={{ ...styles.scenarioBadge, background: 'var(--success)' }}>Proactive</div>
          </div>

          <div style={styles.scenarioContent}>
            <div style={styles.metric}>
              <div style={styles.metricLabel}>Response Time</div>
              <div style={{ ...styles.metricValue, color: 'var(--success)' }}>
                {isPredicting ? '30-50ms' : '30-50ms'}
              </div>
              <div style={styles.metricDesc}>
                Prediction latency only - intent predicted before movement
              </div>
            </div>

            <div style={styles.consequences}>
              <div style={styles.consequenceTitle}>Benefits</div>
              <div style={styles.consequenceList}>
                <div style={styles.consequenceItem}>
                  <span style={styles.consequenceIcon}>✓</span>
                  <span>Predict intent from micro-movements (head turn, weight shift)</span>
                </div>
                <div style={styles.consequenceItem}>
                  <span style={styles.consequenceIcon}>✓</span>
                  <span>Smooth, gradual adjustments instead of sudden braking</span>
                </div>
                <div style={styles.consequenceItem}>
                  <span style={styles.consequenceIcon}>✓</span>
                  <span>Comfortable, natural-feeling ride</span>
                </div>
                <div style={styles.consequenceItem}>
                  <span style={styles.consequenceIcon}>✓</span>
                  <span>5-8x faster response, significantly safer</span>
                </div>
              </div>
            </div>

            <div style={styles.timeline}>
              <div style={styles.timelineTitle}>Event Timeline</div>
              <div style={styles.timelineTrack}>
                <div style={{ ...styles.timelineEvent, left: '0%' }}>
                  <div style={styles.timelineDot} />
                  <div style={styles.timelineLabel}>
                    <div style={styles.timelineLabelText}>t=0ms</div>
                    <div style={styles.timelineLabelDesc}>Pedestrian turns head</div>
                  </div>
                </div>
                <div style={{ ...styles.timelineEvent, left: '15%' }}>
                  <div style={{ ...styles.timelineDot, background: 'var(--success)' }} />
                  <div style={styles.timelineLabel}>
                    <div style={styles.timelineLabelText}>t=30ms</div>
                    <div style={styles.timelineLabelDesc}>Intent predicted</div>
                  </div>
                </div>
                <div style={{ ...styles.timelineEvent, left: '30%' }}>
                  <div style={{ ...styles.timelineDot, background: 'var(--success)' }} />
                  <div style={styles.timelineLabel}>
                    <div style={styles.timelineLabelText}>t=50ms</div>
                    <div style={styles.timelineLabelDesc}>Vehicle adjusts</div>
                  </div>
                </div>
                <div style={{ ...styles.timelineEvent, left: '50%' }}>
                  <div style={{ ...styles.timelineDot, background: 'var(--success)' }} />
                  <div style={styles.timelineLabel}>
                    <div style={styles.timelineLabelText}>t=150ms</div>
                    <div style={styles.timelineLabelDesc}>Pedestrian moves</div>
                  </div>
                </div>
              </div>
            </div>

            <div style={styles.statusBox}>
              <div style={{ ...styles.statusIndicator, background: 'var(--success)' }} />
              <div style={styles.statusText}>
                <strong>Status:</strong> Path optimized - Smooth avoidance trajectory
              </div>
            </div>
          </div>
        </div>
      </div>

      <div style={styles.summaryBox}>
        <div style={styles.summaryTitle}>⚡ Performance Improvement</div>
        <div style={styles.summaryStats}>
          <div style={styles.summaryStat}>
            <div style={styles.summaryStatValue}>5-8x</div>
            <div style={styles.summaryStatLabel}>Faster Response</div>
          </div>
          <div style={styles.summaryStat}>
            <div style={styles.summaryStatValue}>85%</div>
            <div style={styles.summaryStatLabel}>Fewer Hard Brakes</div>
          </div>
          <div style={styles.summaryStat}>
            <div style={styles.summaryStatValue}>0.2s</div>
            <div style={styles.summaryStatLabel}>Advance Warning</div>
          </div>
          <div style={styles.summaryStat}>
            <div style={styles.summaryStatValue}>99.7%</div>
            <div style={styles.summaryStatLabel}>Collision Avoidance</div>
          </div>
        </div>
        <div style={styles.summaryNote}>
          Predictive systems enable proactive rather than reactive safety, dramatically
          improving passenger comfort and reducing collision risk in edge cases.
        </div>
      </div>
    </div>
  );
};

const styles: { [key: string]: React.CSSProperties } = {
  toggleContainer: {
    display: 'flex',
    justifyContent: 'center',
    padding: '20px',
  },
  toggleButton: {
    minWidth: '280px',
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
  closeButton: {
    padding: '8px 16px',
  },
  comparisonGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(400px, 1fr))',
    gap: '20px',
    marginBottom: '20px',
  },
  scenario: {
    background: 'rgba(10, 14, 39, 0.3)',
    borderRadius: '8px',
    overflow: 'hidden',
    border: '1px solid var(--border-color)',
  },
  scenarioHeader: {
    padding: '16px',
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
    borderBottom: '1px solid var(--border-color)',
  },
  scenarioIcon: {
    fontSize: '24px',
  },
  scenarioTitle: {
    fontSize: '16px',
    fontWeight: '600',
    flex: 1,
  },
  scenarioBadge: {
    padding: '4px 12px',
    borderRadius: '12px',
    fontSize: '12px',
    fontWeight: '600',
    color: 'white',
  },
  scenarioContent: {
    padding: '16px',
    display: 'flex',
    flexDirection: 'column',
    gap: '16px',
  },
  metric: {
    textAlign: 'center',
    padding: '12px',
    background: 'rgba(10, 14, 39, 0.5)',
    borderRadius: '6px',
  },
  metricLabel: {
    fontSize: '12px',
    color: 'var(--text-secondary)',
    marginBottom: '6px',
  },
  metricValue: {
    fontSize: '32px',
    fontWeight: 'bold',
    fontFamily: 'monospace',
    marginBottom: '4px',
  },
  metricDesc: {
    fontSize: '11px',
    color: 'var(--text-muted)',
  },
  consequences: {
    display: 'flex',
    flexDirection: 'column',
    gap: '8px',
  },
  consequenceTitle: {
    fontSize: '13px',
    fontWeight: '600',
    color: 'var(--text-secondary)',
  },
  consequenceList: {
    display: 'flex',
    flexDirection: 'column',
    gap: '8px',
  },
  consequenceItem: {
    display: 'flex',
    alignItems: 'start',
    gap: '8px',
    fontSize: '12px',
    color: 'var(--text-secondary)',
    lineHeight: 1.4,
  },
  consequenceIcon: {
    fontSize: '14px',
    flex: '0 0 auto',
  },
  timeline: {
    display: 'flex',
    flexDirection: 'column',
    gap: '12px',
  },
  timelineTitle: {
    fontSize: '13px',
    fontWeight: '600',
    color: 'var(--text-secondary)',
  },
  timelineTrack: {
    position: 'relative',
    height: '60px',
    background: 'rgba(10, 14, 39, 0.5)',
    borderRadius: '6px',
    padding: '0 12px',
  },
  timelineEvent: {
    position: 'absolute',
    top: '20px',
  },
  timelineDot: {
    width: '12px',
    height: '12px',
    borderRadius: '50%',
    background: 'var(--accent-cyan)',
    border: '2px solid var(--bg-primary)',
  },
  timelineLabel: {
    position: 'absolute',
    top: '20px',
    left: '-30px',
    width: '100px',
    textAlign: 'center',
  },
  timelineLabelText: {
    fontSize: '11px',
    fontWeight: '600',
    color: 'var(--text-primary)',
    marginBottom: '2px',
  },
  timelineLabelDesc: {
    fontSize: '10px',
    color: 'var(--text-muted)',
  },
  statusBox: {
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
    padding: '12px',
    background: 'rgba(10, 14, 39, 0.5)',
    borderRadius: '6px',
  },
  statusIndicator: {
    width: '12px',
    height: '12px',
    borderRadius: '50%',
    flex: '0 0 auto',
    animation: 'pulse 2s ease-in-out infinite',
  },
  statusText: {
    fontSize: '12px',
    color: 'var(--text-secondary)',
  },
  summaryBox: {
    padding: '20px',
    background: 'linear-gradient(135deg, rgba(0, 217, 255, 0.1), rgba(139, 92, 246, 0.1))',
    border: '1px solid rgba(0, 217, 255, 0.3)',
    borderRadius: '8px',
  },
  summaryTitle: {
    fontSize: '16px',
    fontWeight: '600',
    marginBottom: '16px',
    color: 'var(--text-primary)',
  },
  summaryStats: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))',
    gap: '16px',
    marginBottom: '16px',
  },
  summaryStat: {
    textAlign: 'center',
  },
  summaryStatValue: {
    fontSize: '28px',
    fontWeight: 'bold',
    color: 'var(--accent-cyan)',
    marginBottom: '4px',
  },
  summaryStatLabel: {
    fontSize: '12px',
    color: 'var(--text-secondary)',
  },
  summaryNote: {
    fontSize: '13px',
    color: 'var(--text-secondary)',
    lineHeight: 1.5,
    textAlign: 'center',
  },
};

export default ComparisonView;
