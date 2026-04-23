/**
 * Control panel for gripper design parameters
 */

import { exportToSTL } from '../algorithms/geometryUtils';
import useStore from '../store/useStore';

export default function ControlPanel() {
  const gripperParams = useStore((state) => state.gripperParams);
  const updateGripperParam = useStore((state) => state.updateGripperParam);
  const pneumaticPressure = useStore((state) => state.pneumaticPressure);
  const setPneumaticPressure = useStore((state) => state.setPneumaticPressure);
  const fabricType = useStore((state) => state.fabricType);
  const setFabricType = useStore((state) => state.setFabricType);
  const mode = useStore((state) => state.mode);
  const initializeSimulation = useStore((state) => state.initializeSimulation);
  const runFullSimulation = useStore((state) => state.runFullSimulation);
  const resetSimulation = useStore((state) => state.resetSimulation);
  const predictGraspSuccess = useStore((state) => state.predictGraspSuccess);
  const prediction = useStore((state) => state.prediction);
  const isSimulating = useStore((state) => state.isSimulating);
  const simulationProgress = useStore((state) => state.simulationProgress);
  const graspQuality = useStore((state) => state.graspQuality);

  const handleExportSTL = () => {
    const { controlPoints } = gripperParams;
    const curvePoints = [];
    // Generate simple curve for export
    for (let i = 0; i <= 30; i++) {
      const t = i / 30;
      const point = evaluateBezierSimple(controlPoints, t);
      curvePoints.push(point);
    }

    // Create simple mesh for export
    const nodes = curvePoints.map((p, i) => ({ id: i, x: p[0], y: p[1] }));
    const elements = [];
    for (let i = 0; i < nodes.length - 2; i++) {
      elements.push({ id: i, nodes: [i, i + 1, i + 2] });
    }

    const mesh = { nodes, elements };
    const stl = exportToSTL(mesh, 10);

    // Download file
    const blob = new Blob([stl], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'gripper_design.stl';
    a.click();
    URL.revokeObjectURL(url);
  };

  const evaluateBezierSimple = (controlPoints, t) => {
    const [p0, p1, p2, p3] = controlPoints;
    const u = 1 - t;
    return [
      u ** 3 * p0[0] + 3 * u ** 2 * t * p1[0] + 3 * u * t ** 2 * p2[0] + t ** 3 * p3[0],
      u ** 3 * p0[1] + 3 * u ** 2 * t * p1[1] + 3 * u * t ** 2 * p2[1] + t ** 3 * p3[1]
    ];
  };

  const handlePredict = () => {
    predictGraspSuccess();
  };

  const handleSimulate = async () => {
    await runFullSimulation();
  };

  return (
    <div className="control-panel">
      <div className="control-section">
        <h3>Gripper Geometry</h3>

        <div className="control-group">
          <label>
            Finger Length
            <span className="control-value">{gripperParams.fingerLength.toFixed(1)} mm</span>
          </label>
          <input
            type="range"
            min="3"
            max="8"
            step="0.1"
            value={gripperParams.fingerLength}
            onChange={(e) => updateGripperParam('fingerLength', parseFloat(e.target.value))}
          />
        </div>

        <div className="control-group">
          <label>
            Finger Width
            <span className="control-value">{gripperParams.fingerWidth.toFixed(1)} mm</span>
          </label>
          <input
            type="range"
            min="0.5"
            max="3"
            step="0.1"
            value={gripperParams.fingerWidth}
            onChange={(e) => updateGripperParam('fingerWidth', parseFloat(e.target.value))}
          />
        </div>

        <div className="control-group">
          <label>
            Finger Spacing
            <span className="control-value">{gripperParams.fingerSpacing.toFixed(1)} mm</span>
          </label>
          <input
            type="range"
            min="1"
            max="4"
            step="0.1"
            value={gripperParams.fingerSpacing}
            onChange={(e) => updateGripperParam('fingerSpacing', parseFloat(e.target.value))}
          />
        </div>

        <div className="control-group">
          <label>
            Curvature
            <span className="control-value">{gripperParams.curvature.toFixed(2)}</span>
          </label>
          <input
            type="range"
            min="0"
            max="1"
            step="0.05"
            value={gripperParams.curvature}
            onChange={(e) => updateGripperParam('curvature', parseFloat(e.target.value))}
          />
        </div>
      </div>

      <div className="control-section">
        <h3>Material Properties</h3>

        <div className="control-group">
          <label>
            Silicone Durometer (Shore A)
            <span className="control-value">{gripperParams.durometer}</span>
          </label>
          <input
            type="range"
            min="10"
            max="70"
            step="5"
            value={gripperParams.durometer}
            onChange={(e) => updateGripperParam('durometer', parseInt(e.target.value))}
          />
        </div>

        <div className="control-group">
          <label>Fabric Material</label>
          <select
            value={fabricType}
            onChange={(e) => setFabricType(e.target.value)}
            style={{
              width: '100%',
              padding: '0.5rem',
              background: 'var(--bg-tertiary)',
              color: 'var(--text-primary)',
              border: '1px solid var(--border-color)',
              borderRadius: '4px',
              marginTop: '0.5rem'
            }}
          >
            <option value="cotton">Cotton Canvas</option>
            <option value="polyester">Polyester Fabric</option>
            <option value="nylon">Nylon Ripstop</option>
            <option value="silicone">Silicone Sheet</option>
          </select>
        </div>
      </div>

      <div className="control-section">
        <h3>Pneumatic Control</h3>

        <div className="control-group">
          <label>
            Chamber Pressure
            <span className="control-value">{pneumaticPressure} kPa</span>
          </label>
          <input
            type="range"
            min="0"
            max="150"
            step="5"
            value={pneumaticPressure}
            onChange={(e) => setPneumaticPressure(parseInt(e.target.value))}
          />
        </div>
      </div>

      {mode === 'design' && (
        <div className="control-section">
          <h3>Actions</h3>

          <button className="btn" onClick={handlePredict} disabled={isSimulating}>
            🧠 Predict Grasp Success
          </button>

          {prediction && (
            <div style={{
              marginTop: '1rem',
              padding: '1rem',
              background: 'var(--bg-tertiary)',
              borderRadius: '6px',
              border: `2px solid ${prediction.success ? 'var(--accent-success)' : 'var(--accent-danger)'}`
            }}>
              <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '0.5rem' }}>
                Neural Prediction
              </div>
              <div style={{ fontSize: '1.2rem', fontWeight: '600', color: prediction.success ? 'var(--accent-success)' : 'var(--accent-danger)' }}>
                {prediction.success ? '✓ Likely Success' : '✗ Likely Failure'}
              </div>
              <div style={{ fontSize: '0.85rem', marginTop: '0.5rem' }}>
                Probability: {(prediction.probability * 100).toFixed(1)}%
              </div>
              <div style={{ fontSize: '0.85rem' }}>
                Confidence: {(prediction.confidence * 100).toFixed(0)}%
              </div>
            </div>
          )}

          <button className="btn btn-secondary" onClick={handleExportSTL}>
            📥 Export STL
          </button>
        </div>
      )}

      {mode === 'simulate' && (
        <div className="control-section">
          <h3>Simulation</h3>

          {!isSimulating ? (
            <>
              <button className="btn" onClick={initializeSimulation}>
                ▶ Initialize
              </button>
              <button className="btn" onClick={handleSimulate}>
                🚀 Run Full Simulation
              </button>
              <button className="btn btn-secondary" onClick={resetSimulation}>
                ↻ Reset
              </button>
            </>
          ) : (
            <div style={{
              padding: '1rem',
              background: 'var(--bg-tertiary)',
              borderRadius: '6px',
              textAlign: 'center'
            }}>
              <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '0.5rem' }}>
                Computing FEM...
              </div>
              <div style={{ fontSize: '1.5rem', fontWeight: '600', color: 'var(--accent-primary)' }}>
                {(simulationProgress * 100).toFixed(0)}%
              </div>
              <div style={{
                width: '100%',
                height: '4px',
                background: 'var(--bg-primary)',
                borderRadius: '2px',
                marginTop: '0.5rem',
                overflow: 'hidden'
              }}>
                <div style={{
                  width: `${simulationProgress * 100}%`,
                  height: '100%',
                  background: 'linear-gradient(90deg, var(--accent-primary), var(--accent-secondary))',
                  transition: 'width 0.3s'
                }} />
              </div>
            </div>
          )}

          {graspQuality && !isSimulating && (
            <div style={{
              marginTop: '1rem',
              padding: '1rem',
              background: 'var(--bg-tertiary)',
              borderRadius: '6px'
            }}>
              <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '0.5rem' }}>
                Grasp Quality Score
              </div>
              <div style={{ fontSize: '2rem', fontWeight: '700', color: 'var(--accent-success)' }}>
                {graspQuality.overallScore}/100
              </div>
              <div style={{ fontSize: '0.75rem', marginTop: '0.5rem', color: 'var(--text-secondary)' }}>
                Contacts: {graspQuality.metrics.numContacts} |
                Wrapping: {(graspQuality.metrics.wrappingIndex * 100).toFixed(0)}%
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
