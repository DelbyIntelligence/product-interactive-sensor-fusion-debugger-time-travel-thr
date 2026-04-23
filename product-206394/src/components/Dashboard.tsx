/**
 * Main Dashboard - Split Screen Layout
 */

import { lazy, Suspense } from 'react';
import { CameraFeedGrid } from './CameraFeedGrid';
import { TelemetryPanel } from './TelemetryPanel';
import { ControlPanel } from './ControlPanel';
import { SemanticSearch } from './SemanticSearch';

const Stadium3D = lazy(() => import('./Stadium3D').then(m => ({ default: m.Stadium3D })));

export function Dashboard() {
  return (
    <div className="dashboard">
      {/* Left Column - 3D Visualization */}
      <div className="dashboard-left">
        <div className="section-header">
          <h2>3D Stadium View</h2>
          <span className="section-subtitle">Real-time camera positions & FOV</span>
        </div>
        <div className="stadium-container">
          <Suspense fallback={
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', color: '#a0a0a0' }}>
              Loading 3D visualization...
            </div>
          }>
            <Stadium3D />
          </Suspense>
        </div>
      </div>

      {/* Center Column - Camera Feeds */}
      <div className="dashboard-center">
        <div className="section-header">
          <h2>Multi-Camera Feeds</h2>
          <span className="section-subtitle">Synchronized telemetry overlay</span>
        </div>
        <CameraFeedGrid />

        {/* Semantic Search Below Feeds */}
        <div className="search-section">
          <SemanticSearch />
        </div>
      </div>

      {/* Right Column - Telemetry & Controls */}
      <div className="dashboard-right">
        <TelemetryPanel />
        <ControlPanel />
      </div>
    </div>
  );
}
