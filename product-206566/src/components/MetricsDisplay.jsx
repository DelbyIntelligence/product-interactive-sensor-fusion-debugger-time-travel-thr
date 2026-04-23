/**
 * Real-time grasp quality metrics display
 */

import useStore from '../store/useStore';

export default function MetricsDisplay() {
  const simulationState = useStore((state) => state.simulationState);
  const graspQuality = useStore((state) => state.graspQuality);
  const pneumaticPressure = useStore((state) => state.pneumaticPressure);

  if (!simulationState) {
    return null;
  }

  const { contacts, time } = simulationState;

  const getMetricClass = (value, thresholds) => {
    if (value >= thresholds.good) return 'good';
    if (value >= thresholds.warning) return 'warning';
    return 'poor';
  };

  const contactForce = contacts.reduce((sum, c) => sum + c.force, 0);

  return (
    <div className="metrics-panel">
      <h4>Real-Time Metrics</h4>

      <div className="metric-row">
        <span className="metric-label">Simulation Time</span>
        <span className="metric-value">{time.toFixed(2)}s</span>
      </div>

      <div className="metric-row">
        <span className="metric-label">Pneumatic Pressure</span>
        <span className="metric-value">{pneumaticPressure} kPa</span>
      </div>

      <div className="metric-row">
        <span className="metric-label">Active Contacts</span>
        <span className={`metric-value ${getMetricClass(contacts.length, { good: 5, warning: 3 })}`}>
          {contacts.length}
        </span>
      </div>

      <div className="metric-row">
        <span className="metric-label">Total Contact Force</span>
        <span className={`metric-value ${getMetricClass(contactForce, { good: 10, warning: 5 })}`}>
          {contactForce.toFixed(1)} N
        </span>
      </div>

      {graspQuality && (
        <>
          <div style={{
            margin: '0.75rem 0',
            padding: '0.75rem 0',
            borderTop: '1px solid var(--border-color)',
            borderBottom: '1px solid var(--border-color)'
          }}>
            <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginBottom: '0.5rem' }}>
              OVERALL QUALITY
            </div>
            <div style={{ fontSize: '1.8rem', fontWeight: '700', color: 'var(--accent-success)' }}>
              {graspQuality.overallScore}
              <span style={{ fontSize: '1rem', fontWeight: '400' }}>/100</span>
            </div>
          </div>

          <div className="metric-row">
            <span className="metric-label">Contact Area</span>
            <span className={`metric-value ${getMetricClass(graspQuality.metrics.contactArea, { good: 8, warning: 5 })}`}>
              {graspQuality.metrics.contactArea.toFixed(1)}
            </span>
          </div>

          <div className="metric-row">
            <span className="metric-label">Wrapping Index</span>
            <span className={`metric-value ${getMetricClass(graspQuality.metrics.wrappingIndex, { good: 0.7, warning: 0.5 })}`}>
              {(graspQuality.metrics.wrappingIndex * 100).toFixed(0)}%
            </span>
          </div>

          <div className="metric-row">
            <span className="metric-label">Pressure Uniformity</span>
            <span className={`metric-value ${getMetricClass(graspQuality.metrics.pressureUniformity, { good: 0.7, warning: 0.5 })}`}>
              {(graspQuality.metrics.pressureUniformity * 100).toFixed(0)}%
            </span>
          </div>

          <div className="metric-row">
            <span className="metric-label">Force Closure</span>
            <span className={`metric-value ${graspQuality.metrics.forceClosure ? 'good' : 'poor'}`}>
              {graspQuality.metrics.forceClosure ? '✓ Yes' : '✗ No'}
            </span>
          </div>

          <div className="metric-row">
            <span className="metric-label">Grasp Stiffness</span>
            <span className={`metric-value ${getMetricClass(graspQuality.metrics.stiffness, { good: 50, warning: 20 })}`}>
              {graspQuality.metrics.stiffness.toFixed(1)}
            </span>
          </div>

          <div className="metric-row">
            <span className="metric-label">Max Strain</span>
            <span className={`metric-value ${getMetricClass(1 - graspQuality.metrics.deformation.maxStrain, { good: 0.8, warning: 0.5 })}`}>
              {(graspQuality.metrics.deformation.maxStrain * 100).toFixed(1)}%
            </span>
          </div>
        </>
      )}
    </div>
  );
}
