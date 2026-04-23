import React, { useState } from 'react';
import { Package, Zap, Filter } from 'lucide-react';
import useStore from '../store';
import {
  CONNECTOR_LIBRARY,
  CONNECTOR_CATEGORIES,
  GRASP_DIFFICULTY_COLORS,
  predictConnectorGraspSuccess
} from '../data/connectors';

function ConnectorLibrary() {
  const {
    selectedConnectorIndex,
    setSelectedConnector,
    couplingArchitecture
  } = useStore();

  const [selectedCategory, setSelectedCategory] = useState('All');
  const [sortBy, setSortBy] = useState('name');

  // Filter and sort connectors
  const filteredConnectors = CONNECTOR_LIBRARY
    .filter(conn => selectedCategory === 'All' || conn.category === selectedCategory)
    .sort((a, b) => {
      if (sortBy === 'name') return a.name.localeCompare(b.name);
      if (sortBy === 'difficulty') {
        const diffOrder = { 'easy': 0, 'medium': 1, 'hard': 2, 'very-hard': 3 };
        return diffOrder[a.graspDifficulty] - diffOrder[b.graspDifficulty];
      }
      if (sortBy === 'success') {
        const successA = predictConnectorGraspSuccess(a, couplingArchitecture);
        const successB = predictConnectorGraspSuccess(b, couplingArchitecture);
        return successB - successA;
      }
      return 0;
    });

  return (
    <div className="panel">
      <h2 className="panel-title">
        <Package size={20} />
        Industrial Connector Library
      </h2>

      {/* Filters */}
      <div className="connector-filters">
        <div className="filter-group">
          <label className="filter-label">
            <Filter size={14} />
            Category
          </label>
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="filter-select"
          >
            {CONNECTOR_CATEGORIES.map(cat => (
              <option key={cat} value={cat}>{cat}</option>
            ))}
          </select>
        </div>

        <div className="filter-group">
          <label className="filter-label">Sort By</label>
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="filter-select"
          >
            <option value="name">Name</option>
            <option value="difficulty">Difficulty</option>
            <option value="success">Predicted Success</option>
          </select>
        </div>
      </div>

      {/* Statistics */}
      <div className="library-stats">
        <div className="stat">
          <span className="stat-value">{CONNECTOR_LIBRARY.length}</span>
          <span className="stat-label">Total Connectors</span>
        </div>
        <div className="stat">
          <span className="stat-value">{filteredConnectors.length}</span>
          <span className="stat-label">Showing</span>
        </div>
        <div className="stat">
          <span className="stat-value">
            {(filteredConnectors.reduce((sum, conn) =>
              sum + predictConnectorGraspSuccess(conn, couplingArchitecture), 0
            ) / filteredConnectors.length * 100).toFixed(0)}%
          </span>
          <span className="stat-label">Avg Success</span>
        </div>
      </div>

      {/* Connector Grid */}
      <div className="connector-grid">
        {filteredConnectors.map((connector, idx) => {
          const globalIdx = CONNECTOR_LIBRARY.indexOf(connector);
          const isSelected = globalIdx === selectedConnectorIndex;
          const successRate = predictConnectorGraspSuccess(connector, couplingArchitecture);

          return (
            <div
              key={connector.id}
              className={`connector-card ${isSelected ? 'selected' : ''}`}
              onClick={() => setSelectedConnector(globalIdx)}
            >
              {/* Header */}
              <div className="connector-header">
                <h3 className="connector-name">{connector.name}</h3>
                <span
                  className="difficulty-badge"
                  style={{
                    backgroundColor: GRASP_DIFFICULTY_COLORS[connector.graspDifficulty]
                  }}
                >
                  {connector.graspDifficulty}
                </span>
              </div>

              {/* Category */}
              <div className="connector-category">{connector.category}</div>

              {/* Properties */}
              <div className="connector-properties">
                <div className="property">
                  <span className="property-label">Pins:</span>
                  <span className="property-value">{connector.properties.pinCount}</span>
                </div>
                <div className="property">
                  <span className="property-label">Current:</span>
                  <span className="property-value">{connector.properties.currentRating}</span>
                </div>
                <div className="property">
                  <span className="property-label">Mass:</span>
                  <span className="property-value">
                    {(connector.properties.mass * 1000).toFixed(1)}g
                  </span>
                </div>
              </div>

              {/* Geometry */}
              <div className="connector-geometry">
                <div className="geometry-item">
                  <span>Body: ⌀{(connector.geometry.bodyRadius * 1000).toFixed(1)}mm</span>
                </div>
                <div className="geometry-item">
                  <span>Height: {(connector.geometry.bodyHeight * 1000).toFixed(1)}mm</span>
                </div>
              </div>

              {/* Success Prediction */}
              <div className="connector-success">
                <div className="success-header">
                  <Zap size={12} />
                  <span>Predicted Success</span>
                </div>
                <div className="success-bar">
                  <div
                    className="success-bar-fill"
                    style={{
                      width: `${successRate * 100}%`,
                      backgroundColor: successRate > 0.7 ? '#4ade80' :
                                      successRate > 0.4 ? '#fbbf24' : '#ef4444'
                    }}
                  />
                </div>
                <span className="success-value">{(successRate * 100).toFixed(0)}%</span>
              </div>

              {/* Optimal Grasp */}
              <div className="connector-optimal">
                <span className="optimal-label">Optimal:</span>
                <span className="optimal-value">{connector.optimalGraspType}</span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Legend */}
      <div className="connector-legend">
        <h4>Difficulty Levels</h4>
        <div className="legend-items">
          {Object.entries(GRASP_DIFFICULTY_COLORS).map(([difficulty, color]) => (
            <div key={difficulty} className="legend-item">
              <span className="legend-color" style={{ backgroundColor: color }} />
              <span className="legend-label">{difficulty}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Info */}
      <div className="info-card">
        <h4>About This Library</h4>
        <p>
          Curated collection of <strong>industrial connectors</strong> from automotive,
          aerospace, and high-density applications.
        </p>
        <p>
          Success predictions are based on connector geometry, grasp difficulty,
          and current coupling architecture (<strong>{couplingArchitecture}</strong>).
        </p>
        <p>
          <strong>Data Sources:</strong> Molex, TE Connectivity, Harwin, Samtec, Phoenix Contact datasheets
        </p>
      </div>
    </div>
  );
}

export default ConnectorLibrary;
