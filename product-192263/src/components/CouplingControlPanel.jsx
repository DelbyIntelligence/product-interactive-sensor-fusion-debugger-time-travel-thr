import React, { useMemo } from 'react';
import { Network, Cpu, Zap, TrendingUp } from 'lucide-react';
import useStore from '../store';
import { analyzeTendonRouting } from '../utils/couplingMatrix';

function CouplingControlPanel() {
  const {
    couplingArchitecture,
    couplingMatrix,
    setCouplingArchitecture
  } = useStore();

  const routingAnalysis = useMemo(() => {
    return analyzeTendonRouting(couplingMatrix);
  }, [couplingMatrix]);

  const architectures = [
    {
      id: 'independent',
      name: 'Independent',
      description: '20 actuators, full dexterity',
      actuators: 20,
      icon: <Network size={20} />
    },
    {
      id: 'synergy',
      name: 'Synergy',
      description: '4 actuators, human-like coordination',
      actuators: 4,
      icon: <Zap size={20} />
    },
    {
      id: 'hybrid',
      name: 'Hybrid',
      description: '10 actuators, thumb independent',
      actuators: 10,
      icon: <Cpu size={20} />
    }
  ];

  return (
    <div className="panel">
      <h2 className="panel-title">Coupling Architecture</h2>

      {/* Architecture Selector */}
      <div className="architecture-grid">
        {architectures.map((arch) => (
          <button
            key={arch.id}
            className={`architecture-card ${couplingArchitecture === arch.id ? 'active' : ''}`}
            onClick={() => setCouplingArchitecture(arch.id)}
          >
            <div className="arch-icon">{arch.icon}</div>
            <div className="arch-name">{arch.name}</div>
            <div className="arch-description">{arch.description}</div>
            <div className="arch-actuators">{arch.actuators} DOF</div>
          </button>
        ))}
      </div>

      {/* Coupling Matrix Visualization */}
      <div className="metric-card">
        <div className="metric-header">
          <span className="metric-name">Coupling Matrix</span>
          <span className="metric-badge">
            {couplingMatrix.length}×{couplingMatrix[0].length}
          </span>
        </div>

        <div className="coupling-matrix">
          {couplingMatrix.slice(0, 8).map((row, i) => (
            <div key={i} className="matrix-row">
              {row.map((value, j) => (
                <div
                  key={j}
                  className="matrix-cell"
                  style={{
                    backgroundColor: `rgba(79, 158, 255, ${Math.abs(value)})`,
                    opacity: Math.abs(value) > 0.01 ? 1 : 0.3
                  }}
                  title={`C[${i}][${j}] = ${value.toFixed(3)}`}
                />
              ))}
            </div>
          ))}
          {couplingMatrix.length > 8 && (
            <div className="matrix-more">
              ... {couplingMatrix.length - 8} more rows
            </div>
          )}
        </div>

        <div className="matrix-labels">
          <span className="matrix-label-y">Joints →</span>
          <span className="matrix-label-x">Actuators →</span>
        </div>
      </div>

      {/* Routing Analysis */}
      <div className="metric-card">
        <div className="metric-header">
          <span className="metric-name">
            <TrendingUp size={16} />
            Routing Analysis
          </span>
        </div>

        <div className="routing-metrics">
          <div className="routing-metric">
            <span className="routing-label">Controllability</span>
            <div className="routing-bar">
              <div
                className="routing-bar-fill"
                style={{ width: `${routingAnalysis.controllability * 100}%` }}
              />
            </div>
            <span className="routing-value">
              {(routingAnalysis.controllability * 100).toFixed(1)}%
            </span>
          </div>

          <div className="routing-metric">
            <span className="routing-label">Actuator Reduction</span>
            <div className="routing-bar">
              <div
                className="routing-bar-fill green"
                style={{ width: `${routingAnalysis.actuatorReduction * 100}%` }}
              />
            </div>
            <span className="routing-value">
              {(routingAnalysis.actuatorReduction * 100).toFixed(1)}%
            </span>
          </div>

          <div className="routing-metric">
            <span className="routing-label">Condition Number</span>
            <span className="routing-value">
              {routingAnalysis.conditionNumber.toFixed(2)}
            </span>
          </div>

          <div className="routing-metric">
            <span className="routing-label">Routing Complexity</span>
            <span className="routing-value">
              {routingAnalysis.routingComplexity} connections
            </span>
          </div>
        </div>
      </div>

      {/* Tendon Paths */}
      <div className="metric-card">
        <div className="metric-header">
          <span className="metric-name">Tendon Routing Paths</span>
          <span className="metric-badge">
            {routingAnalysis.routingPaths.length} tendons
          </span>
        </div>

        <div className="tendon-paths">
          {routingAnalysis.routingPaths.map((path, idx) => (
            <div key={idx} className="tendon-path">
              <div className="tendon-header">
                <span className="tendon-label">Tendon {idx + 1}</span>
                <span className="tendon-joints">{path.length} joints</span>
              </div>
              <div className="tendon-joints-list">
                {path.map((joint, jIdx) => (
                  <span
                    key={jIdx}
                    className="tendon-joint-badge"
                    style={{
                      opacity: 0.5 + joint.coupling * 0.5
                    }}
                  >
                    J{joint.joint}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Architecture Comparison */}
      <div className="metric-card">
        <h3 className="metric-name">Architecture Trade-offs</h3>

        <div className="comparison-table">
          <div className="comparison-row header">
            <span>Metric</span>
            <span>Independent</span>
            <span>Synergy</span>
            <span>Hybrid</span>
          </div>

          <div className="comparison-row">
            <span>Dexterity</span>
            <span className="comparison-value high">⭐⭐⭐⭐⭐</span>
            <span className="comparison-value low">⭐⭐</span>
            <span className="comparison-value medium">⭐⭐⭐⭐</span>
          </div>

          <div className="comparison-row">
            <span>Complexity</span>
            <span className="comparison-value high">High</span>
            <span className="comparison-value low">Low</span>
            <span className="comparison-value medium">Medium</span>
          </div>

          <div className="comparison-row">
            <span>Cost</span>
            <span className="comparison-value high">$$$$</span>
            <span className="comparison-value low">$</span>
            <span className="comparison-value medium">$$</span>
          </div>

          <div className="comparison-row">
            <span>Natural Motion</span>
            <span className="comparison-value low">⭐⭐</span>
            <span className="comparison-value high">⭐⭐⭐⭐⭐</span>
            <span className="comparison-value medium">⭐⭐⭐⭐</span>
          </div>
        </div>
      </div>

      {/* Technical Details */}
      <div className="info-card">
        <h4>About Coupling Matrices</h4>
        <p>
          The coupling matrix <strong>C</strong> maps actuator displacements to joint angles:
          <code>θ<sub>joint</sub> = C · u<sub>actuator</sub></code>
        </p>
        <p>
          <strong>Independent:</strong> Identity matrix (1:1 mapping)<br />
          <strong>Synergy:</strong> PCA-based from human hand dataset (Santello 1998)<br />
          <strong>Hybrid:</strong> Thumb independent, fingers coupled
        </p>
      </div>
    </div>
  );
}

export default CouplingControlPanel;
