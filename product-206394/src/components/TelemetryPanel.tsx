/**
 * Real-Time Telemetry Panel
 * Shows detailed camera metrics and predictions
 */

import { useStore } from '../store/useStore';
import { Activity, TrendingUp, Target, Zap } from 'lucide-react';

export function TelemetryPanel() {
  const processedTelemetry = useStore(state => state.processedTelemetry);
  const selectedCamera = useStore(state => state.selectedCamera);
  const showFiltered = useStore(state => state.showFiltered);
  const showPredictions = useStore(state => state.showPredictions);

  // Find selected camera or show first one
  const telemetry = selectedCamera
    ? processedTelemetry.find(t => t.raw.id === selectedCamera)
    : processedTelemetry[0];

  if (!telemetry) {
    return (
      <div className="telemetry-panel">
        <div className="panel-header">
          <Activity size={20} />
          <h3>Telemetry</h3>
        </div>
        <div className="no-data">No camera selected</div>
      </div>
    );
  }

  const { raw, filtered, predicted, shotQuality, pattern } = telemetry;

  return (
    <div className="telemetry-panel">
      <div className="panel-header">
        <Activity size={20} />
        <h3>{raw.id.toUpperCase()} Telemetry</h3>
      </div>

      {/* Position Data */}
      <div className="telemetry-section">
        <h4><Target size={16} /> Position (PTZ)</h4>
        <div className="telemetry-grid">
          <div className="telemetry-item">
            <span className="label">Pan</span>
            <span className="value raw">{raw.pan.toFixed(2)}°</span>
            {showFiltered && (
              <span className="value filtered">{filtered.pan.toFixed(2)}°</span>
            )}
            {showPredictions && (
              <span className="value predicted">{predicted.pan.toFixed(2)}°</span>
            )}
          </div>

          <div className="telemetry-item">
            <span className="label">Tilt</span>
            <span className="value raw">{raw.tilt.toFixed(2)}°</span>
            {showFiltered && (
              <span className="value filtered">{filtered.tilt.toFixed(2)}°</span>
            )}
            {showPredictions && (
              <span className="value predicted">{predicted.tilt.toFixed(2)}°</span>
            )}
          </div>

          <div className="telemetry-item">
            <span className="label">Zoom</span>
            <span className="value raw">{raw.zoom.toFixed(2)}x</span>
            {showFiltered && (
              <span className="value filtered">{filtered.zoom.toFixed(2)}x</span>
            )}
            {showPredictions && (
              <span className="value predicted">{predicted.zoom.toFixed(2)}x</span>
            )}
          </div>
        </div>
      </div>

      {/* Velocity Data */}
      <div className="telemetry-section">
        <h4><TrendingUp size={16} /> Velocity</h4>
        <div className="telemetry-grid">
          <div className="telemetry-item">
            <span className="label">Pan Rate</span>
            <span className="value filtered">{filtered.panVelocity.toFixed(2)}°/s</span>
          </div>

          <div className="telemetry-item">
            <span className="label">Tilt Rate</span>
            <span className="value filtered">{filtered.tiltVelocity.toFixed(2)}°/s</span>
          </div>

          <div className="telemetry-item">
            <span className="label">Zoom Rate</span>
            <span className="value filtered">{filtered.zoomVelocity.toFixed(2)}x/s</span>
          </div>
        </div>
      </div>

      {/* Shot Quality */}
      <div className="telemetry-section">
        <h4><Zap size={16} /> AI Shot Quality</h4>
        <div className="quality-meter">
          <div className="quality-bar-large">
            <div
              className="quality-fill-large"
              style={{
                width: `${shotQuality * 100}%`,
                background: `hsl(${shotQuality * 120}, 70%, 50%)`
              }}
            />
          </div>
          <div className="quality-value">{(shotQuality * 100).toFixed(1)}%</div>
        </div>

        <div className="pattern-info">
          <span className="pattern-label">Pattern:</span>
          <span className="pattern-value">{pattern.type}</span>
          <span className="confidence">{(pattern.confidence * 100).toFixed(0)}% conf</span>
        </div>

        <div className="characteristics">
          {pattern.characteristics.map((char, i) => (
            <span key={i} className="characteristic-tag">{char}</span>
          ))}
        </div>
      </div>

      {/* Camera Info */}
      <div className="telemetry-section">
        <h4>Camera Info</h4>
        <div className="info-grid">
          <div><span>Focus:</span> {raw.focus.toFixed(1)}</div>
          <div><span>Iris:</span> f/{raw.iris.toFixed(1)}</div>
          <div>
            <span>Position:</span>{' '}
            ({raw.position[0].toFixed(1)}, {raw.position[1].toFixed(1)}, {raw.position[2].toFixed(1)})
          </div>
        </div>
      </div>

      {/* Legend */}
      <div className="telemetry-legend">
        <div><span className="legend-dot raw"></span> Raw</div>
        {showFiltered && <div><span className="legend-dot filtered"></span> Filtered</div>}
        {showPredictions && <div><span className="legend-dot predicted"></span> Predicted</div>}
      </div>
    </div>
  );
}
