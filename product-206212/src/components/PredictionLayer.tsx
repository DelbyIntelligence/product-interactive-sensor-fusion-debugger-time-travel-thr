import React, { useMemo } from 'react';
import { useStore } from '../store';

const PredictionLayer: React.FC = () => {
  const { currentPrediction, isPredicting } = useStore();

  const topAttentions = useMemo(() => {
    if (!currentPrediction?.attentionWeights) return [];

    const entries = Array.from(currentPrediction.attentionWeights.entries());
    return entries
      .sort((a, b) => b[1] - a[1])
      .slice(0, 8)
      .map(([part, weight]) => ({
        part: part.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase()),
        weight,
        percentage: (weight * 100).toFixed(1),
      }));
  }, [currentPrediction]);

  const getIntentInfo = () => {
    if (!currentPrediction) return null;

    const direction = currentPrediction.intendedDirection;
    const mag = Math.sqrt(direction.x ** 2 + direction.y ** 2 + direction.z ** 2);

    if (mag < 0.01) {
      return { intent: 'Standing Still', color: 'var(--text-muted)', icon: '⏸' };
    }

    // Determine primary direction
    if (Math.abs(direction.x) > Math.abs(direction.y) * 2) {
      return {
        intent: direction.x > 0 ? 'Moving Right' : 'Moving Left',
        color: 'var(--accent-cyan)',
        icon: direction.x > 0 ? '→' : '←',
      };
    } else if (Math.abs(direction.y) > Math.abs(direction.x) * 2) {
      return {
        intent: direction.y > 0 ? 'Moving Down' : 'Moving Up',
        color: 'var(--accent-magenta)',
        icon: direction.y > 0 ? '↓' : '↑',
      };
    } else {
      return {
        intent: 'Diagonal Movement',
        color: 'var(--accent-purple)',
        icon: '↗',
      };
    }
  };

  const intentInfo = getIntentInfo();

  return (
    <div style={styles.container}>
      <h3 style={styles.title}>🎯 Temporal Attention Map</h3>

      <div style={styles.content}>
        <div style={styles.description}>
          <p style={styles.descText}>
            Multi-head attention mechanism identifies which body parts are most predictive
            of future movement. Head orientation and hand position are weighted heavily.
          </p>
        </div>

        {isPredicting && currentPrediction ? (
          <>
            <div style={styles.intentSection}>
              <div style={styles.intentLabel}>Predicted Intent</div>
              <div style={styles.intentDisplay}>
                <span style={{ ...styles.intentIcon, color: intentInfo?.color }}>
                  {intentInfo?.icon}
                </span>
                <span style={{ ...styles.intentText, color: intentInfo?.color }}>
                  {intentInfo?.intent}
                </span>
              </div>
              <div style={styles.confidenceBar}>
                <div style={styles.confidenceLabel}>
                  Confidence: {(currentPrediction.confidence * 100).toFixed(0)}%
                </div>
                <div style={styles.confidenceTrack}>
                  <div
                    style={{
                      ...styles.confidenceFill,
                      width: `${currentPrediction.confidence * 100}%`,
                      background:
                        currentPrediction.confidence > 0.7
                          ? 'var(--success)'
                          : currentPrediction.confidence > 0.4
                          ? 'var(--warning)'
                          : 'var(--error)',
                    }}
                  />
                </div>
              </div>
            </div>

            <div style={styles.attentionSection}>
              <div style={styles.sectionLabel}>Body Part Attention Weights</div>
              <div style={styles.attentionList}>
                {topAttentions.map((item, idx) => (
                  <div key={item.part} style={styles.attentionItem}>
                    <div style={styles.attentionHeader}>
                      <span style={styles.attentionRank}>#{idx + 1}</span>
                      <span style={styles.attentionPart}>{item.part}</span>
                      <span style={styles.attentionWeight}>{item.percentage}%</span>
                    </div>
                    <div style={styles.attentionBarTrack}>
                      <div
                        style={{
                          ...styles.attentionBarFill,
                          width: `${item.percentage}%`,
                          background: `linear-gradient(90deg, var(--accent-cyan), var(--accent-magenta))`,
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div style={styles.statsGrid}>
              <div style={styles.statCard}>
                <div style={styles.statIcon}>📍</div>
                <div style={styles.statLabel}>Direction X</div>
                <div style={styles.statValue}>
                  {currentPrediction.intendedDirection.x.toFixed(3)}
                </div>
              </div>
              <div style={styles.statCard}>
                <div style={styles.statIcon}>📍</div>
                <div style={styles.statLabel}>Direction Y</div>
                <div style={styles.statValue}>
                  {currentPrediction.intendedDirection.y.toFixed(3)}
                </div>
              </div>
              <div style={styles.statCard}>
                <div style={styles.statIcon}>📍</div>
                <div style={styles.statLabel}>Direction Z</div>
                <div style={styles.statValue}>
                  {currentPrediction.intendedDirection.z.toFixed(3)}
                </div>
              </div>
            </div>
          </>
        ) : (
          <div style={styles.inactive}>
            <div style={styles.inactiveIcon}>👁️</div>
            <div style={styles.inactiveText}>Waiting for pose data...</div>
            <div style={styles.inactiveSubtext}>
              Start the camera to see real-time attention weights
            </div>
          </div>
        )}
      </div>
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
  },
  title: {
    fontSize: '18px',
    fontWeight: '600',
    marginBottom: '16px',
  },
  content: {
    display: 'flex',
    flexDirection: 'column',
    gap: '20px',
  },
  description: {
    padding: '12px',
    background: 'rgba(0, 217, 255, 0.05)',
    border: '1px solid rgba(0, 217, 255, 0.2)',
    borderRadius: '8px',
  },
  descText: {
    fontSize: '13px',
    color: 'var(--text-secondary)',
    lineHeight: 1.5,
    margin: 0,
  },
  intentSection: {
    padding: '16px',
    background: 'rgba(10, 14, 39, 0.5)',
    borderRadius: '8px',
  },
  intentLabel: {
    fontSize: '12px',
    color: 'var(--text-secondary)',
    marginBottom: '8px',
  },
  intentDisplay: {
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
    marginBottom: '12px',
  },
  intentIcon: {
    fontSize: '32px',
  },
  intentText: {
    fontSize: '24px',
    fontWeight: 'bold',
  },
  confidenceBar: {
    marginTop: '12px',
  },
  confidenceLabel: {
    fontSize: '12px',
    color: 'var(--text-secondary)',
    marginBottom: '6px',
  },
  confidenceTrack: {
    width: '100%',
    height: '8px',
    background: 'rgba(10, 14, 39, 0.8)',
    borderRadius: '4px',
    overflow: 'hidden',
  },
  confidenceFill: {
    height: '100%',
    borderRadius: '4px',
    transition: 'width 0.3s ease',
  },
  attentionSection: {
    display: 'flex',
    flexDirection: 'column',
    gap: '12px',
  },
  sectionLabel: {
    fontSize: '13px',
    fontWeight: '600',
    color: 'var(--text-secondary)',
  },
  attentionList: {
    display: 'flex',
    flexDirection: 'column',
    gap: '8px',
  },
  attentionItem: {
    padding: '10px',
    background: 'rgba(10, 14, 39, 0.3)',
    borderRadius: '6px',
  },
  attentionHeader: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    marginBottom: '6px',
  },
  attentionRank: {
    fontSize: '11px',
    color: 'var(--text-muted)',
    fontWeight: '600',
    minWidth: '24px',
  },
  attentionPart: {
    fontSize: '13px',
    color: 'var(--text-primary)',
    flex: 1,
  },
  attentionWeight: {
    fontSize: '13px',
    color: 'var(--accent-cyan)',
    fontWeight: 'bold',
    fontFamily: 'monospace',
  },
  attentionBarTrack: {
    width: '100%',
    height: '4px',
    background: 'rgba(10, 14, 39, 0.8)',
    borderRadius: '2px',
    overflow: 'hidden',
  },
  attentionBarFill: {
    height: '100%',
    borderRadius: '2px',
    transition: 'width 0.3s ease',
  },
  statsGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(3, 1fr)',
    gap: '12px',
  },
  statCard: {
    padding: '12px',
    background: 'rgba(10, 14, 39, 0.3)',
    borderRadius: '6px',
    textAlign: 'center',
  },
  statIcon: {
    fontSize: '20px',
    marginBottom: '6px',
  },
  statLabel: {
    fontSize: '11px',
    color: 'var(--text-muted)',
    marginBottom: '4px',
  },
  statValue: {
    fontSize: '16px',
    color: 'var(--accent-cyan)',
    fontWeight: 'bold',
    fontFamily: 'monospace',
  },
  inactive: {
    padding: '40px 20px',
    textAlign: 'center',
    color: 'var(--text-muted)',
  },
  inactiveIcon: {
    fontSize: '48px',
    marginBottom: '16px',
  },
  inactiveText: {
    fontSize: '16px',
    marginBottom: '8px',
  },
  inactiveSubtext: {
    fontSize: '13px',
    color: 'var(--text-muted)',
  },
};

export default PredictionLayer;
