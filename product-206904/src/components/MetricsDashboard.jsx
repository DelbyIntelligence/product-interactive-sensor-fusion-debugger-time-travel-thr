import React, { useMemo } from 'react';
import './MetricsDashboard.css';

/**
 * Real-time metrics visualization
 */
export default function MetricsDashboard({ sensorData, prediction, energyData }) {
  // Compute aggregate metrics
  const metrics = useMemo(() => {
    if (!sensorData || !sensorData.pressure) {
      return null;
    }

    const totalPressure = sensorData.pressure.reduce((sum, z) => sum + z.pressure, 0);
    const avgPressure = totalPressure / sensorData.pressure.length;
    const maxPressure = Math.max(...sensorData.pressure.map(z => z.pressure));

    // IMU metrics
    let avgAcceleration = 0;
    let maxAngularVel = 0;
    if (sensorData.imu) {
      sensorData.imu.forEach(imu => {
        const accMag = Math.sqrt(
          imu.acceleration.x ** 2 +
          imu.acceleration.y ** 2 +
          imu.acceleration.z ** 2
        );
        avgAcceleration += accMag;

        const angVelMag = Math.sqrt(
          imu.angularVelocity.x ** 2 +
          imu.angularVelocity.y ** 2 +
          imu.angularVelocity.z ** 2
        );
        maxAngularVel = Math.max(maxAngularVel, angVelMag);
      });
      avgAcceleration /= sensorData.imu.length;
    }

    return {
      avgPressure,
      maxPressure,
      totalPressure,
      avgAcceleration,
      maxAngularVel
    };
  }, [sensorData]);

  // Failure prediction
  const failureMetrics = useMemo(() => {
    if (!prediction || !prediction.failureProbs) {
      return null;
    }

    const maxProb = Math.max(...prediction.failureProbs);
    const avgProb = prediction.failureProbs.reduce((a, b) => a + b, 0) / prediction.failureProbs.length;
    const criticalFrame = prediction.criticalFrame;

    return {
      maxProb,
      avgProb,
      criticalFrame,
      timeToFailure: criticalFrame * 10 // ms
    };
  }, [prediction]);

  if (!metrics) {
    return (
      <div className="metrics-dashboard glass">
        <p className="no-data">No metrics available</p>
      </div>
    );
  }

  return (
    <div className="metrics-dashboard glass">
      {/* Glove Sensor Metrics */}
      <div className="metrics-section">
        <h4>Sensor Telemetry</h4>
        <div className="metrics-grid">
          <MetricCard
            label="Avg Pressure"
            value={metrics.avgPressure.toFixed(1)}
            unit="kPa"
            color="#00d4ff"
            percentage={metrics.avgPressure / 150}
          />
          <MetricCard
            label="Max Pressure"
            value={metrics.maxPressure.toFixed(1)}
            unit="kPa"
            color="#0066ff"
            percentage={metrics.maxPressure / 150}
          />
          <MetricCard
            label="Acceleration"
            value={metrics.avgAcceleration.toFixed(2)}
            unit="m/s²"
            color="#00ff88"
            percentage={Math.min(metrics.avgAcceleration / 20, 1)}
          />
          <MetricCard
            label="Angular Velocity"
            value={metrics.maxAngularVel.toFixed(2)}
            unit="rad/s"
            color="#ffaa00"
            percentage={Math.min(metrics.maxAngularVel / 10, 1)}
          />
        </div>
      </div>

      {/* Energy Harvesting */}
      {energyData && (
        <div className="metrics-section">
          <h4>Energy Harvesting</h4>
          <div className="metrics-grid">
            <MetricCard
              label="Power"
              value={(energyData.instantaneousPower * 1000).toFixed(2)}
              unit="mW"
              color="#00ff88"
              percentage={Math.min(energyData.instantaneousPower * 1000 / 50, 1)}
            />
            <MetricCard
              label="Battery"
              value={energyData.batteryLevel.toFixed(0)}
              unit="%"
              color="#0066ff"
              percentage={energyData.batteryLevel / 100}
            />
          </div>
        </div>
      )}

      {/* Failure Prediction */}
      {failureMetrics && (
        <div className="metrics-section">
          <h4>Grasp Failure Prediction</h4>
          <div className="metrics-grid">
            <MetricCard
              label="Failure Risk"
              value={(failureMetrics.maxProb * 100).toFixed(1)}
              unit="%"
              color={failureMetrics.maxProb > 0.7 ? '#ff4444' : failureMetrics.maxProb > 0.4 ? '#ffaa00' : '#00ff88'}
              percentage={failureMetrics.maxProb}
              warning={failureMetrics.maxProb > 0.7}
            />
            <MetricCard
              label="Time to Failure"
              value={failureMetrics.timeToFailure}
              unit="ms"
              color="#ffaa00"
              percentage={1 - failureMetrics.timeToFailure / 200}
            />
          </div>

          {failureMetrics.maxProb > 0.7 && (
            <div className="warning-banner">
              ⚠️ High grasp failure probability detected! Consider adjusting grip force.
            </div>
          )}
        </div>
      )}

      {/* Prediction Timeline */}
      {prediction && prediction.failureProbs && (
        <div className="metrics-section">
          <h4>Failure Probability Timeline</h4>
          <div className="timeline-chart">
            {prediction.failureProbs.map((prob, idx) => (
              <div
                key={idx}
                className="timeline-bar"
                style={{
                  height: `${prob * 100}%`,
                  backgroundColor: prob > 0.7 ? '#ff4444' : prob > 0.4 ? '#ffaa00' : '#00ff88',
                  opacity: 0.8
                }}
                title={`${(idx * 10)}ms: ${(prob * 100).toFixed(1)}%`}
              />
            ))}
          </div>
          <div className="timeline-axis">
            <span>Now</span>
            <span>+200ms</span>
          </div>
        </div>
      )}
    </div>
  );
}

/**
 * Individual metric card with progress bar
 */
function MetricCard({ label, value, unit, color, percentage, warning = false }) {
  return (
    <div className={`metric-card ${warning ? 'warning' : ''}`}>
      <div className="metric-header">
        <span className="metric-label">{label}</span>
      </div>
      <div className="metric-value">
        <span className="value" style={{ color }}>{value}</span>
        <span className="unit">{unit}</span>
      </div>
      <div className="metric-progress">
        <div
          className="progress-fill"
          style={{
            width: `${Math.min(percentage * 100, 100)}%`,
            backgroundColor: color
          }}
        />
      </div>
    </div>
  );
}
