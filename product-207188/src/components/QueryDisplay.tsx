/**
 * Query Display Component
 * Shows the generated query AST and execution metrics
 */

import React from 'react';
import { QueryAST, QueryResult } from '../types';

interface QueryDisplayProps {
  query: QueryAST;
  result: QueryResult | null;
  isExecuting: boolean;
}

export default function QueryDisplay({ query, result, isExecuting }: QueryDisplayProps) {
  return (
    <div className="glass-panel" style={{
      padding: '20px',
      display: 'flex',
      flexDirection: 'column',
      gap: '16px',
      fontFamily: 'JetBrains Mono',
      fontSize: '13px'
    }}>
      <h3 style={{
        fontSize: '18px',
        fontWeight: '600',
        fontFamily: 'Inter',
        color: '#ffffff',
        marginBottom: '8px'
      }}>
        Query AST
      </h3>

      {/* Temporal section */}
      <Section title="Temporal">
        <QueryParam
          label="Time Window"
          value={`${(query.temporal.endTime - query.temporal.startTime).toFixed(2)}s`}
        />
        <QueryParam
          label="Playback Speed"
          value={`${query.temporal.playbackSpeed.toFixed(2)}x`}
        />
      </Section>

      {/* Spatial section */}
      <Section title="Spatial">
        <QueryParam
          label="Bounds"
          value={`${Math.abs(query.spatial.bounds.max[0] - query.spatial.bounds.min[0]).toFixed(1)}m³`}
        />
        <QueryParam
          label="Camera Pitch"
          value={`${(query.spatial.cameraAngle.pitch * 180 / Math.PI).toFixed(1)}°`}
        />
        <QueryParam
          label="Camera Yaw"
          value={`${(query.spatial.cameraAngle.yaw * 180 / Math.PI).toFixed(1)}°`}
        />
      </Section>

      {/* Filters section */}
      <Section title="Filters">
        <QueryParam
          label="Object Types"
          value={query.filters.objectTypes.join(', ')}
          fullWidth
        />
        <QueryParam
          label="Confidence"
          value={`≥${(query.filters.confidenceThreshold * 100).toFixed(0)}%`}
        />
        <QueryParam
          label="Sensors"
          value={query.filters.sensorTypes.join(', ')}
          fullWidth
        />
      </Section>

      {/* Results section */}
      {result && (
        <>
          <div style={{
            height: '1px',
            background: 'rgba(255, 255, 255, 0.1)',
            margin: '8px 0'
          }} />

          <Section title="Results">
            <QueryParam
              label="Matched Frames"
              value={result.matchedFrames.lidar.length.toString()}
            />
            <QueryParam
              label="Similarity"
              value={`${(result.similarity * 100).toFixed(1)}%`}
            />
            <QueryParam
              label="Latency"
              value={`${result.executionTime.toFixed(1)}ms`}
            />
          </Section>
        </>
      )}

      {/* Executing indicator */}
      {isExecuting && (
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
          padding: '12px',
          background: 'rgba(0, 217, 255, 0.1)',
          borderRadius: '8px',
          color: '#00d9ff'
        }}>
          <div className="spinner" style={{
            width: '16px',
            height: '16px',
            borderWidth: '2px'
          }} />
          <span>Executing query...</span>
        </div>
      )}
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <div style={{
        fontSize: '12px',
        fontWeight: '600',
        color: '#7b61ff',
        marginBottom: '8px',
        fontFamily: 'Inter',
        textTransform: 'uppercase',
        letterSpacing: '0.5px'
      }}>
        {title}
      </div>
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))',
        gap: '8px'
      }}>
        {children}
      </div>
    </div>
  );
}

interface QueryParamProps {
  label: string;
  value: string;
  fullWidth?: boolean;
}

function QueryParam({ label, value, fullWidth }: QueryParamProps) {
  return (
    <div style={{
      gridColumn: fullWidth ? '1 / -1' : 'auto',
      display: 'flex',
      flexDirection: 'column',
      gap: '4px'
    }}>
      <div style={{ fontSize: '11px', color: '#718096' }}>
        {label}
      </div>
      <div style={{
        color: '#ffffff',
        fontSize: '13px',
        padding: '6px 10px',
        background: 'rgba(255, 255, 255, 0.05)',
        borderRadius: '6px',
        border: '1px solid rgba(255, 255, 255, 0.1)',
        overflow: 'hidden',
        textOverflow: 'ellipsis',
        whiteSpace: 'nowrap'
      }}>
        {value}
      </div>
    </div>
  );
}
