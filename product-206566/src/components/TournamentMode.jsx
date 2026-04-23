/**
 * Tournament mode: compare custom gripper against baseline designs
 */

import { useEffect } from 'react';
import useStore from '../store/useStore';

export default function TournamentMode() {
  const runTournament = useStore((state) => state.runTournament);
  const tournamentResults = useStore((state) => state.tournamentResults);
  const isSimulating = useStore((state) => state.isSimulating);

  useEffect(() => {
    if (tournamentResults.length === 0 && !isSimulating) {
      runTournament();
    }
  }, []);

  if (isSimulating) {
    return (
      <div className="tournament-container">
        <div className="loading-overlay">
          <div className="loading-spinner" />
          <div className="loading-text">Running Tournament Simulations...</div>
          <div style={{ marginTop: '1rem', color: 'var(--text-secondary)' }}>
            Evaluating {4} gripper designs
          </div>
        </div>
      </div>
    );
  }

  if (tournamentResults.length === 0) {
    return (
      <div className="tournament-container">
        <h2 style={{ color: 'var(--accent-primary)', marginBottom: '1rem' }}>
          Gripper Design Tournament
        </h2>
        <p style={{ color: 'var(--text-secondary)' }}>
          Compare your custom gripper against baseline designs on standardized fabric manipulation tasks.
        </p>
        <button
          className="btn"
          onClick={runTournament}
          style={{ marginTop: '2rem', maxWidth: '300px' }}
        >
          🏁 Start Tournament
        </button>
      </div>
    );
  }

  const winner = tournamentResults[0];
  const isCustomWinner = winner.type === 'custom';

  return (
    <div className="tournament-container">
      <h2 style={{ color: 'var(--accent-primary)', marginBottom: '0.5rem' }}>
        Tournament Results
      </h2>
      <p style={{ color: 'var(--text-secondary)', marginBottom: '2rem' }}>
        Standardized fabric manipulation task (MERGING H2020 dataset)
      </p>

      {isCustomWinner && (
        <div style={{
          background: 'linear-gradient(135deg, rgba(16, 185, 129, 0.2), rgba(0, 212, 255, 0.2))',
          border: '2px solid var(--accent-success)',
          borderRadius: '12px',
          padding: '1.5rem',
          marginBottom: '2rem',
          textAlign: 'center'
        }}>
          <div style={{ fontSize: '2rem', marginBottom: '0.5rem' }}>🏆</div>
          <div style={{ fontSize: '1.3rem', fontWeight: '700', color: 'var(--accent-success)' }}>
            Your Design Wins!
          </div>
          <div style={{ marginTop: '0.5rem', color: 'var(--text-secondary)' }}>
            Score: {winner.quality.overallScore}/100
          </div>
        </div>
      )}

      <div className="tournament-grid">
        {tournamentResults.map((result, index) => {
          const isWinner = index === 0;
          const quality = result.quality;

          return (
            <div key={result.name} className={`gripper-card ${isWinner ? 'winner' : ''}`}>
              <div className="gripper-name">
                {isWinner && '🏆 '}
                {result.name}
                {result.type === 'custom' && ' (You)'}
              </div>

              <div style={{
                fontSize: '2rem',
                fontWeight: '700',
                color: isWinner ? 'var(--accent-success)' : 'var(--text-primary)',
                margin: '1rem 0'
              }}>
                {quality.overallScore}/100
              </div>

              <div className="gripper-stats">
                <div className="stat-bar">
                  <span className="stat-label">Contact Area</span>
                  <div className="stat-progress">
                    <div
                      className="stat-fill"
                      style={{ width: `${Math.min(100, quality.metrics.contactArea * 10)}%` }}
                    />
                  </div>
                  <span className="stat-value">{quality.metrics.contactArea.toFixed(1)}</span>
                </div>

                <div className="stat-bar">
                  <span className="stat-label">Wrapping</span>
                  <div className="stat-progress">
                    <div
                      className="stat-fill"
                      style={{ width: `${quality.metrics.wrappingIndex * 100}%` }}
                    />
                  </div>
                  <span className="stat-value">{(quality.metrics.wrappingIndex * 100).toFixed(0)}%</span>
                </div>

                <div className="stat-bar">
                  <span className="stat-label">Uniformity</span>
                  <div className="stat-progress">
                    <div
                      className="stat-fill"
                      style={{ width: `${quality.metrics.pressureUniformity * 100}%` }}
                    />
                  </div>
                  <span className="stat-value">{(quality.metrics.pressureUniformity * 100).toFixed(0)}%</span>
                </div>

                <div className="stat-bar">
                  <span className="stat-label">Stiffness</span>
                  <div className="stat-progress">
                    <div
                      className="stat-fill"
                      style={{ width: `${Math.min(100, quality.metrics.stiffness)}%` }}
                    />
                  </div>
                  <span className="stat-value">{quality.metrics.stiffness.toFixed(1)}</span>
                </div>

                <div className="stat-bar">
                  <span className="stat-label">Force Closure</span>
                  <div className="stat-progress">
                    <div
                      className="stat-fill"
                      style={{ width: quality.metrics.forceClosure ? '100%' : '0%' }}
                    />
                  </div>
                  <span className="stat-value">{quality.metrics.forceClosure ? '✓' : '✗'}</span>
                </div>

                <div className="stat-bar">
                  <span className="stat-label">Contacts</span>
                  <div className="stat-progress">
                    <div
                      className="stat-fill"
                      style={{ width: `${Math.min(100, quality.metrics.numContacts * 10)}%` }}
                    />
                  </div>
                  <span className="stat-value">{quality.metrics.numContacts}</span>
                </div>
              </div>

              <div style={{
                marginTop: '1rem',
                paddingTop: '1rem',
                borderTop: '1px solid var(--border-color)',
                fontSize: '0.75rem',
                color: 'var(--text-secondary)'
              }}>
                Max Strain: {quality.metrics.deformation.maxStrain.toFixed(2)} |
                Avg Strain: {quality.metrics.deformation.avgStrain.toFixed(2)}
              </div>
            </div>
          );
        })}
      </div>

      <button
        className="btn btn-secondary"
        onClick={runTournament}
        style={{ marginTop: '2rem', maxWidth: '300px' }}
      >
        ↻ Run Again
      </button>
    </div>
  );
}
