import React from 'react';
import { CheckCircle, XCircle, Activity, Maximize2 } from 'lucide-react';
import useStore from '../store';

function GraspQualityPanel() {
  const {
    graspQuality,
    forceClosure,
    contactPoints,
    manipulabilityEllipsoid,
    actuatorInputs,
    setActuatorInputs,
    couplingArchitecture,
    showManipulabilityEllipsoid,
    toggleManipulabilityEllipsoid,
    showTendonRouting,
    toggleTendonRouting,
    showForceVectors,
    toggleForceVectors
  } = useStore();

  const numActuators = actuatorInputs.length;

  const qualityColor = graspQuality > 0.7 ? '#4ade80' :
                       graspQuality > 0.4 ? '#fbbf24' : '#ef4444';

  return (
    <div className="panel">
      <h2 className="panel-title">Grasp Quality Metrics</h2>

      {/* Ferrari-Canny Quality */}
      <div className="metric-card">
        <div className="metric-header">
          <span className="metric-name">Ferrari-Canny Quality</span>
          <span className="metric-value" style={{ color: qualityColor }}>
            {(graspQuality * 100).toFixed(1)}%
          </span>
        </div>
        <div className="metric-bar">
          <div
            className="metric-bar-fill"
            style={{ width: `${graspQuality * 100}%`, backgroundColor: qualityColor }}
          />
        </div>
        <p className="metric-description">
          Measures largest perturbation wrench that can be resisted
        </p>
      </div>

      {/* Force Closure */}
      <div className="metric-card">
        <div className="metric-header">
          <span className="metric-name">Force Closure</span>
          <span className="metric-badge">
            {forceClosure ? (
              <>
                <CheckCircle size={16} color="#4ade80" />
                <span style={{ color: '#4ade80' }}>Achieved</span>
              </>
            ) : (
              <>
                <XCircle size={16} color="#ef4444" />
                <span style={{ color: '#ef4444' }}>Not Achieved</span>
              </>
            )}
          </span>
        </div>
        <p className="metric-description">
          Grasp can resist arbitrary external wrenches
        </p>
      </div>

      {/* Contact Points */}
      <div className="metric-card">
        <div className="metric-header">
          <span className="metric-name">Contact Points</span>
          <span className="metric-value">{contactPoints.length}</span>
        </div>
        <div className="contact-list">
          {contactPoints.map((contact, idx) => (
            <div key={idx} className="contact-item">
              <span className="contact-finger">{contact.finger}</span>
              <span className="contact-depth">
                {(contact.depth * 1000).toFixed(1)}mm
              </span>
            </div>
          ))}
          {contactPoints.length === 0 && (
            <p className="no-contacts">No contacts detected</p>
          )}
        </div>
      </div>

      {/* Manipulability */}
      {manipulabilityEllipsoid && (
        <div className="metric-card">
          <div className="metric-header">
            <span className="metric-name">Manipulability Index</span>
            <span className="metric-value">
              {manipulabilityEllipsoid.volume.toFixed(4)}
            </span>
          </div>
          <div className="eigenvalues">
            <div className="eigenvalue">
              <span className="eigen-label">λ₁:</span>
              <span className="eigen-value">
                {manipulabilityEllipsoid.eigenvalues[0].toFixed(3)}
              </span>
            </div>
            <div className="eigenvalue">
              <span className="eigen-label">λ₂:</span>
              <span className="eigen-value">
                {manipulabilityEllipsoid.eigenvalues[1].toFixed(3)}
              </span>
            </div>
            <div className="eigenvalue">
              <span className="eigen-label">λ₃:</span>
              <span className="eigen-value">
                {manipulabilityEllipsoid.eigenvalues[2].toFixed(3)}
              </span>
            </div>
          </div>
          <p className="metric-description">
            Volume of manipulability ellipsoid (larger = more dexterous)
          </p>
        </div>
      )}

      {/* Actuator Controls */}
      <div className="control-card">
        <h3 className="control-title">
          <Activity size={16} />
          Actuator Inputs ({numActuators} DOF)
        </h3>
        <p className="control-description">
          Control {numActuators} actuators using {couplingArchitecture} coupling
        </p>

        {actuatorInputs.map((value, idx) => (
          <div key={idx} className="slider-control">
            <label className="slider-label">
              <span>Actuator {idx + 1}</span>
              <span className="slider-value">{(value * 180 / Math.PI).toFixed(0)}°</span>
            </label>
            <input
              type="range"
              min="0"
              max={Math.PI / 2}
              step="0.01"
              value={value}
              onChange={(e) => {
                const newInputs = [...actuatorInputs];
                newInputs[idx] = parseFloat(e.target.value);
                setActuatorInputs(newInputs);
              }}
              className="slider"
            />
          </div>
        ))}

        {/* Preset Poses */}
        <div className="preset-buttons">
          <button
            className="preset-button"
            onClick={() => setActuatorInputs(Array(numActuators).fill(0))}
          >
            Open
          </button>
          <button
            className="preset-button"
            onClick={() => setActuatorInputs(Array(numActuators).fill(0.8))}
          >
            Power Grasp
          </button>
          <button
            className="preset-button"
            onClick={() => {
              const preset = Array(numActuators).fill(0.4);
              if (numActuators >= 2) preset[0] = 0.8;
              setActuatorInputs(preset);
            }}
          >
            Precision
          </button>
        </div>
      </div>

      {/* Visualization Toggles */}
      <div className="toggle-card">
        <h3 className="control-title">
          <Maximize2 size={16} />
          Visualization Options
        </h3>

        <label className="toggle-option">
          <input
            type="checkbox"
            checked={showManipulabilityEllipsoid}
            onChange={toggleManipulabilityEllipsoid}
          />
          <span>Show Manipulability Ellipsoid</span>
        </label>

        <label className="toggle-option">
          <input
            type="checkbox"
            checked={showTendonRouting}
            onChange={toggleTendonRouting}
          />
          <span>Show Tendon Routing</span>
        </label>

        <label className="toggle-option">
          <input
            type="checkbox"
            checked={showForceVectors}
            onChange={toggleForceVectors}
          />
          <span>Show Force Vectors</span>
        </label>
      </div>
    </div>
  );
}

export default GraspQualityPanel;
