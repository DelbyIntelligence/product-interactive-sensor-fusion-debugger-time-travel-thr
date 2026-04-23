/**
 * Multi-Camera Feed Grid
 * Shows simulated video feeds with telemetry overlay
 */

import { useStore } from '../store/useStore';
import { Video, Circle } from 'lucide-react';

export function CameraFeedGrid() {
  const processedTelemetry = useStore(state => state.processedTelemetry);
  const selectedCamera = useStore(state => state.selectedCamera);
  const setSelectedCamera = useStore(state => state.setSelectedCamera);

  // Generate feed preview (simulated)
  const getFeedPreview = (telemetry: any) => {
    const { raw, shotQuality } = telemetry;

    // Calculate brightness based on position (higher = better lighting)
    const brightness = Math.min(100, 50 + raw.position[1] * 2);

    // Calculate color based on shot quality
    const qualityColor = `hsl(${shotQuality * 120}, 70%, 50%)`; // Red to green

    return { brightness, qualityColor };
  };

  const filteredTelemetry = selectedCamera
    ? processedTelemetry.filter(t => t.raw.id === selectedCamera)
    : processedTelemetry;

  return (
    <div className="camera-grid">
      {filteredTelemetry.map((telemetry) => {
        const { brightness, qualityColor } = getFeedPreview(telemetry);
        const isSelected = telemetry.raw.id === selectedCamera;

        return (
          <div
            key={telemetry.raw.id}
            className={`camera-feed ${isSelected ? 'selected' : ''}`}
            onClick={() => setSelectedCamera(isSelected ? null : telemetry.raw.id)}
          >
            {/* Video feed placeholder */}
            <div
              className="feed-video"
              style={{
                background: `linear-gradient(135deg,
                  hsl(120, 30%, ${brightness}%) 0%,
                  hsl(100, 40%, ${brightness * 0.8}%) 100%)`,
                border: `2px solid ${qualityColor}`
              }}
            >
              <Video size={48} className="feed-icon" />

              {/* Recording indicator */}
              <div className="rec-indicator">
                <Circle size={12} fill="#ef4444" stroke="none" />
                <span>REC</span>
              </div>

              {/* Shot quality bar */}
              <div className="quality-bar">
                <div
                  className="quality-fill"
                  style={{
                    width: `${telemetry.shotQuality * 100}%`,
                    background: qualityColor
                  }}
                />
              </div>
            </div>

            {/* Telemetry overlay */}
            <div className="feed-overlay">
              <div className="feed-header">
                <span className="camera-id">{telemetry.raw.id.toUpperCase()}</span>
                <span className="quality-score">
                  {(telemetry.shotQuality * 100).toFixed(0)}
                </span>
              </div>

              <div className="feed-telemetry">
                <div className="telemetry-row">
                  <span>PAN:</span>
                  <span>{telemetry.filtered.pan.toFixed(1)}°</span>
                </div>
                <div className="telemetry-row">
                  <span>TILT:</span>
                  <span>{telemetry.filtered.tilt.toFixed(1)}°</span>
                </div>
                <div className="telemetry-row">
                  <span>ZOOM:</span>
                  <span>{telemetry.filtered.zoom.toFixed(1)}x</span>
                </div>
              </div>

              {/* Pattern tag */}
              <div className="pattern-tag" style={{ borderColor: qualityColor }}>
                {telemetry.pattern.type}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
