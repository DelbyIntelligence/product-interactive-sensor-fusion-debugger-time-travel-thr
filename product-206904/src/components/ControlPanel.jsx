import React from 'react';
import { GRASP_PATTERNS } from '../utils/sensorData';
import './ControlPanel.css';

export default function ControlPanel({
  isRunning,
  onToggleRunning,
  currentTask,
  onTaskChange,
  onReset,
  onExportDataset,
  datasetSize,
  modelInfo,
  optimizerProgress
}) {
  const tasks = Object.keys(GRASP_PATTERNS);

  return (
    <div className="control-panel glass">
      <div className="panel-section">
        <h3>Simulation Control</h3>

        <div className="button-group">
          <button
            className={`btn-primary ${isRunning ? 'btn-danger' : 'btn-success'}`}
            onClick={onToggleRunning}
          >
            {isRunning ? '⏸ Pause' : '▶ Start'} Simulation
          </button>

          <button
            className="btn-secondary"
            onClick={onReset}
          >
            🔄 Reset
          </button>
        </div>
      </div>

      <div className="panel-section">
        <h3>Task Selection</h3>
        <div className="task-selector">
          {tasks.map(task => (
            <button
              key={task}
              className={`task-button ${currentTask === task ? 'active' : ''}`}
              onClick={() => onTaskChange(task)}
              disabled={isRunning}
            >
              <div className="task-name">{GRASP_PATTERNS[task].name}</div>
              <div className="task-desc">{GRASP_PATTERNS[task].description}</div>
            </button>
          ))}
        </div>
      </div>

      <div className="panel-section">
        <h3>U-Net Transformer</h3>
        {modelInfo && (
          <div className="info-grid">
            <div className="info-item">
              <span className="label">Parameters:</span>
              <span className="value">{(modelInfo.parameters / 1000).toFixed(1)}K</span>
            </div>
            <div className="info-item">
              <span className="label">Layers:</span>
              <span className="value">{modelInfo.layers}</span>
            </div>
            <div className="info-item">
              <span className="label">Latent Dim:</span>
              <span className="value">{modelInfo.latentDim}</span>
            </div>
            <div className="info-item">
              <span className="label">Prediction:</span>
              <span className="value">{modelInfo.predictionHorizon * 10}ms ahead</span>
            </div>
          </div>
        )}
      </div>

      <div className="panel-section">
        <h3>Topology Optimizer</h3>
        {optimizerProgress && (
          <div className="optimizer-status">
            <div className="info-item">
              <span className="label">Iteration:</span>
              <span className="value">{optimizerProgress.iteration}</span>
            </div>
            <div className="info-item">
              <span className="label">Objective:</span>
              <span className="value">{optimizerProgress.objective?.toFixed(2) || 'N/A'}</span>
            </div>
            <div className="info-item">
              <span className="label">Status:</span>
              <span className={`value ${optimizerProgress.converged ? 'converged' : 'optimizing'}`}>
                {optimizerProgress.converged ? '✓ Converged' : '⟳ Optimizing'}
              </span>
            </div>
          </div>
        )}
      </div>

      <div className="panel-section">
        <h3>Dataset Export</h3>
        {datasetSize && (
          <div className="info-grid">
            <div className="info-item">
              <span className="label">Samples:</span>
              <span className="value">{datasetSize.samples}</span>
            </div>
            <div className="info-item">
              <span className="label">Duration:</span>
              <span className="value">{datasetSize.duration?.toFixed(1)}s</span>
            </div>
            <div className="info-item">
              <span className="label">Size:</span>
              <span className="value">{datasetSize.estimatedSizeKB?.toFixed(0)}KB</span>
            </div>
          </div>
        )}

        <div className="export-buttons">
          <button
            className="btn-export"
            onClick={() => onExportDataset('json')}
            disabled={!datasetSize || datasetSize.samples === 0}
          >
            📄 JSON
          </button>
          <button
            className="btn-export"
            onClick={() => onExportDataset('csv')}
            disabled={!datasetSize || datasetSize.samples === 0}
          >
            📊 CSV
          </button>
          <button
            className="btn-export"
            onClick={() => onExportDataset('hdf5')}
            disabled={!datasetSize || datasetSize.samples === 0}
          >
            🗄️ HDF5
          </button>
        </div>

        <p className="export-note">
          Dataset format: (glove_pressure, glove_imu, gripper_design, success_label)
          for Physical AI training
        </p>
      </div>
    </div>
  );
}
