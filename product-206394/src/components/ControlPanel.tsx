/**
 * Control Panel - Playback and Settings
 */

import { useStore } from '../store/useStore';
import { Play, Pause, SkipForward, SkipBack, Settings } from 'lucide-react';

export function ControlPanel() {
  const isPlaying = useStore(state => state.isPlaying);
  const setPlaying = useStore(state => state.setPlaying);
  const currentTime = useStore(state => state.currentTime);
  const showFiltered = useStore(state => state.showFiltered);
  const setShowFiltered = useStore(state => state.setShowFiltered);
  const showPredictions = useStore(state => state.showPredictions);
  const setShowPredictions = useStore(state => state.setShowPredictions);
  const statistics = useStore(state => state.statistics);

  const formatTime = (ms: number) => {
    const seconds = Math.floor(ms / 1000);
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`;
  };

  return (
    <div className="control-panel">
      {/* Playback Controls */}
      <div className="controls-section">
        <h4>Playback</h4>
        <div className="playback-controls">
          <button className="control-btn" title="Skip Back">
            <SkipBack size={20} />
          </button>

          <button
            className="control-btn primary"
            onClick={() => setPlaying(!isPlaying)}
            title={isPlaying ? 'Pause' : 'Play'}
          >
            {isPlaying ? <Pause size={24} /> : <Play size={24} />}
          </button>

          <button className="control-btn" title="Skip Forward">
            <SkipForward size={20} />
          </button>
        </div>

        <div className="time-display">
          {formatTime(currentTime)}
        </div>
      </div>

      {/* Display Settings */}
      <div className="controls-section">
        <h4><Settings size={16} /> Display</h4>
        <div className="settings-grid">
          <label className="checkbox-label">
            <input
              type="checkbox"
              checked={showFiltered}
              onChange={(e) => setShowFiltered(e.target.checked)}
            />
            <span>Show Filtered (Kalman)</span>
          </label>

          <label className="checkbox-label">
            <input
              type="checkbox"
              checked={showPredictions}
              onChange={(e) => setShowPredictions(e.target.checked)}
            />
            <span>Show Predictions</span>
          </label>
        </div>
      </div>

      {/* Statistics */}
      <div className="controls-section">
        <h4>Statistics</h4>
        <div className="stats-grid">
          <div className="stat-item">
            <span className="stat-label">Avg Quality</span>
            <span className="stat-value">
              {(statistics.averageShotQuality * 100).toFixed(1)}%
            </span>
          </div>

          <div className="stat-item">
            <span className="stat-label">Active Cameras</span>
            <span className="stat-value">{statistics.activeCameras}</span>
          </div>

          <div className="stat-item">
            <span className="stat-label">Frames Processed</span>
            <span className="stat-value">{statistics.totalFramesProcessed}</span>
          </div>
        </div>

        {/* Top Patterns */}
        {statistics.topPatterns.length > 0 && (
          <div className="top-patterns">
            <h5>Top Shot Patterns</h5>
            {statistics.topPatterns.slice(0, 3).map((pattern, i) => (
              <div key={i} className="pattern-item">
                <span className="pattern-name">{pattern.pattern}</span>
                <span className="pattern-count">{pattern.count}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
