import React from 'react';
import { useStore } from '../store';

const LatencyCounter: React.FC = () => {
  const { currentLatency, avgLatency, predictionCount, isPredicting } = useStore();

  const getLatencyColor = (latency: number): string => {
    if (latency < 50) return 'var(--success)';
    if (latency < 100) return 'var(--warning)';
    return 'var(--error)';
  };

  const latencyColor = getLatencyColor(currentLatency);
  const target = 50; // Target latency in ms
  const tabletennis = 20; // Table tennis robot latency

  return (
    <div style={styles.container}>
      <h3 style={styles.title}>⚡ Prediction Performance</h3>

      <div style={styles.metrics}>
        <div style={styles.mainMetric}>
          <div style={styles.metricLabel}>Current Latency</div>
          <div style={{
            ...styles.metricValue,
            color: latencyColor,
          }}>
            {isPredicting ? currentLatency.toFixed(2) : '--'}
            <span style={styles.unit}>ms</span>
          </div>
          <div style={styles.metricSubtext}>
            {currentLatency < target ? '✓' : '⚠'} Target: &lt;{target}ms
          </div>
        </div>

        <div style={styles.statsGrid}>
          <div style={styles.stat}>
            <div style={styles.statLabel}>Average</div>
            <div style={styles.statValue}>
              {isPredicting ? avgLatency.toFixed(2) : '--'}
              <span style={styles.statUnit}>ms</span>
            </div>
          </div>

          <div style={styles.stat}>
            <div style={styles.statLabel}>Predictions</div>
            <div style={styles.statValue}>{predictionCount}</div>
          </div>

          <div style={styles.stat}>
            <div style={styles.statLabel}>FPS</div>
            <div style={styles.statValue}>
              {isPredicting && currentLatency > 0
                ? (1000 / currentLatency).toFixed(1)
                : '--'}
            </div>
          </div>
        </div>
      </div>

      <div style={styles.comparison}>
        <div style={styles.comparisonTitle}>Comparison</div>
        <div style={styles.comparisonBars}>
          <div style={styles.comparisonItem}>
            <div style={styles.comparisonLabel}>
              <span>This System</span>
              <span style={{ color: latencyColor }}>
                {isPredicting ? `${currentLatency.toFixed(1)}ms` : '--'}
              </span>
            </div>
            <div style={styles.barContainer}>
              <div
                style={{
                  ...styles.bar,
                  width: isPredicting ? `${Math.min((currentLatency / 100) * 100, 100)}%` : '0%',
                  background: `linear-gradient(90deg, ${latencyColor}, ${latencyColor}80)`,
                }}
              />
            </div>
          </div>

          <div style={styles.comparisonItem}>
            <div style={styles.comparisonLabel}>
              <span>Target (AV-grade)</span>
              <span style={{ color: 'var(--warning)' }}>{target}ms</span>
            </div>
            <div style={styles.barContainer}>
              <div
                style={{
                  ...styles.bar,
                  width: `${(target / 100) * 100}%`,
                  background: 'linear-gradient(90deg, var(--warning), var(--warning)80)',
                }}
              />
            </div>
          </div>

          <div style={styles.comparisonItem}>
            <div style={styles.comparisonLabel}>
              <span>Table Tennis Robot</span>
              <span style={{ color: 'var(--accent-purple)' }}>{tabletennis}ms</span>
            </div>
            <div style={styles.barContainer}>
              <div
                style={{
                  ...styles.bar,
                  width: `${(tabletennis / 100) * 100}%`,
                  background: 'linear-gradient(90deg, var(--accent-purple), var(--accent-purple)80)',
                }}
              />
            </div>
          </div>
        </div>
        <div style={styles.comparisonNote}>
          <span style={styles.noteIcon}>ℹ️</span>
          Nature's table tennis robot achieves 20ms prediction latency.
          AV-grade systems target &lt;50ms for safe pedestrian prediction.
        </div>
      </div>

      {!isPredicting && (
        <div style={styles.inactiveOverlay}>
          <div style={styles.inactiveText}>
            Start camera to see live metrics
          </div>
        </div>
      )}
    </div>
  );
};

const styles: { [key: string]: React.CSSProperties } = {
  container: {
    background: 'rgba(20, 26, 58, 0.6)',
    backdropFilter: 'blur(10px)',
    border: '1px solid var(--border-color)',
    borderRadius: '12px',
    padding: '20px',
    position: 'relative',
  },
  title: {
    fontSize: '18px',
    fontWeight: '600',
    marginBottom: '20px',
  },
  metrics: {
    display: 'flex',
    flexDirection: 'column',
    gap: '20px',
  },
  mainMetric: {
    textAlign: 'center',
    padding: '20px',
    background: 'rgba(10, 14, 39, 0.5)',
    borderRadius: '8px',
  },
  metricLabel: {
    fontSize: '14px',
    color: 'var(--text-secondary)',
    marginBottom: '8px',
  },
  metricValue: {
    fontSize: '48px',
    fontWeight: 'bold',
    lineHeight: 1,
    fontFamily: 'monospace',
  },
  unit: {
    fontSize: '24px',
    marginLeft: '4px',
  },
  metricSubtext: {
    fontSize: '12px',
    color: 'var(--text-muted)',
    marginTop: '8px',
  },
  statsGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(3, 1fr)',
    gap: '12px',
  },
  stat: {
    background: 'rgba(10, 14, 39, 0.5)',
    padding: '16px',
    borderRadius: '8px',
    textAlign: 'center',
  },
  statLabel: {
    fontSize: '12px',
    color: 'var(--text-secondary)',
    marginBottom: '8px',
  },
  statValue: {
    fontSize: '24px',
    fontWeight: 'bold',
    color: 'var(--accent-cyan)',
    fontFamily: 'monospace',
  },
  statUnit: {
    fontSize: '14px',
    marginLeft: '2px',
  },
  comparison: {
    marginTop: '24px',
    paddingTop: '24px',
    borderTop: '1px solid var(--border-color)',
  },
  comparisonTitle: {
    fontSize: '14px',
    fontWeight: '600',
    marginBottom: '16px',
    color: 'var(--text-secondary)',
  },
  comparisonBars: {
    display: 'flex',
    flexDirection: 'column',
    gap: '12px',
  },
  comparisonItem: {
    display: 'flex',
    flexDirection: 'column',
    gap: '6px',
  },
  comparisonLabel: {
    display: 'flex',
    justifyContent: 'space-between',
    fontSize: '12px',
    color: 'var(--text-secondary)',
  },
  barContainer: {
    width: '100%',
    height: '8px',
    background: 'rgba(10, 14, 39, 0.5)',
    borderRadius: '4px',
    overflow: 'hidden',
  },
  bar: {
    height: '100%',
    borderRadius: '4px',
    transition: 'width 0.3s ease',
  },
  comparisonNote: {
    marginTop: '16px',
    padding: '12px',
    background: 'rgba(139, 92, 246, 0.1)',
    border: '1px solid rgba(139, 92, 246, 0.3)',
    borderRadius: '6px',
    fontSize: '12px',
    color: 'var(--text-secondary)',
    display: 'flex',
    gap: '8px',
    alignItems: 'start',
  },
  noteIcon: {
    fontSize: '14px',
  },
  inactiveOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    background: 'rgba(10, 14, 39, 0.8)',
    backdropFilter: 'blur(4px)',
    borderRadius: '12px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
  inactiveText: {
    fontSize: '16px',
    color: 'var(--text-secondary)',
    textAlign: 'center',
  },
};

export default LatencyCounter;
