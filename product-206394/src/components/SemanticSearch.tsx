/**
 * Semantic Search Component
 * Search for shots by natural language description
 */

import { useState } from 'react';
import { useStore } from '../store/useStore';
import { Search, Camera, TrendingUp } from 'lucide-react';

export function SemanticSearch() {
  const [query, setQuery] = useState('');
  const searchResults = useStore(state => state.searchResults);
  const setSearchResults = useStore(state => state.setSearchResults);

  // Sample search queries
  const exampleQueries = [
    'tracking zoom tight',
    'wide shot static',
    'close-up smooth',
    'sideline tracking fast'
  ];

  const handleSearch = () => {
    // In a real implementation, this would call the telemetry processor
    // For demo, we'll show sample results based on query keywords
    const mockResults = [
      {
        cameraId: 'cam-1',
        timestamp: 15320,
        pattern: 'tracking-zoom',
        confidence: 0.92,
        shotQuality: 0.87
      },
      {
        cameraId: 'cam-3',
        timestamp: 23450,
        pattern: 'tracking-shot',
        confidence: 0.88,
        shotQuality: 0.81
      },
      {
        cameraId: 'cam-0',
        timestamp: 31200,
        pattern: 'close-up',
        confidence: 0.79,
        shotQuality: 0.75
      }
    ];

    setSearchResults(mockResults);
  };

  const formatTimestamp = (ms: number) => {
    const seconds = Math.floor(ms / 1000);
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`;
  };

  return (
    <div className="semantic-search">
      <div className="search-header">
        <Search size={20} />
        <h3>Semantic Search</h3>
      </div>

      {/* Search Input */}
      <div className="search-input-container">
        <input
          type="text"
          className="search-input"
          placeholder="Search: 'sideline tracking shot, tight zoom, following receiver'"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
        />
        <button
          className="search-btn"
          onClick={handleSearch}
          disabled={!query.trim()}
        >
          <Search size={18} />
          Search
        </button>
      </div>

      {/* Example Queries */}
      <div className="example-queries">
        <span className="example-label">Try:</span>
        {exampleQueries.map((example, i) => (
          <button
            key={i}
            className="example-chip"
            onClick={() => setQuery(example)}
          >
            {example}
          </button>
        ))}
      </div>

      {/* Search Results */}
      {searchResults.length > 0 && (
        <div className="search-results">
          <h4>Found {searchResults.length} matching shots</h4>
          <div className="results-list">
            {searchResults.map((result, i) => (
              <div key={i} className="result-item">
                <div className="result-header">
                  <div className="result-camera">
                    <Camera size={16} />
                    <span>{result.cameraId.toUpperCase()}</span>
                  </div>
                  <div className="result-time">{formatTimestamp(result.timestamp)}</div>
                </div>

                <div className="result-info">
                  <div className="result-pattern">
                    <span className="pattern-badge">{result.pattern}</span>
                    <span className="confidence-badge">
                      {(result.confidence * 100).toFixed(0)}% match
                    </span>
                  </div>

                  <div className="result-quality">
                    <TrendingUp size={14} />
                    <span>Quality: {(result.shotQuality * 100).toFixed(0)}%</span>
                  </div>
                </div>

                <div className="result-actions">
                  <button className="action-btn">View</button>
                  <button className="action-btn secondary">Export</button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Info Text */}
      <div className="search-info">
        <p>
          <strong>Semantic search</strong> uses AI to find broadcast moments by natural
          language description. Search for specific camera movements, zoom patterns,
          or shot characteristics across thousands of hours of archived footage.
        </p>
        <p className="search-stats">
          Indexing <strong>12-20 cameras</strong> × <strong>8 hours/game</strong> ×{' '}
          <strong>30 fps</strong> = <strong>~10M frames/game</strong>
        </p>
      </div>
    </div>
  );
}
