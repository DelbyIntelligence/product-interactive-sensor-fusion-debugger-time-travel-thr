/**
 * Header Component
 * Delby AI branding and application title
 */

import React from 'react';

interface HeaderProps {
  fps: number;
  latency: number;
  isTracking: boolean;
}

export default function Header({ fps, latency, isTracking }: HeaderProps) {
  return (
    <header style={{
      padding: '20px 40px',
      background: 'linear-gradient(135deg, rgba(18, 24, 39, 0.95), rgba(26, 34, 52, 0.95))',
      backdropFilter: 'blur(12px)',
      borderBottom: '1px solid rgba(0, 217, 255, 0.2)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      flexWrap: 'wrap',
      gap: '20px'
    }}>
      {/* Logo and title */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
        <div style={{
          width: '48px',
          height: '48px',
          background: 'linear-gradient(135deg, #00d9ff, #7b61ff)',
          borderRadius: '12px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontSize: '24px',
          fontWeight: 'bold',
          color: '#ffffff'
        }}>
          D
        </div>
        <div>
          <h1 style={{
            fontSize: '24px',
            fontWeight: '800',
            margin: 0,
            background: 'linear-gradient(135deg, #00d9ff, #7b61ff)',
            WebkitBackgroundClip: 'text',
            backgroundClip: 'text',
            WebkitTextFillColor: 'transparent'
          }}>
            GestureQL
          </h1>
          <p style={{
            margin: 0,
            fontSize: '13px',
            color: '#a0aec0'
          }}>
            Delby AI • Sensor Data Platform for Autonomous Vehicles
          </p>
        </div>
      </div>

      {/* Status indicators */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        gap: '20px',
        fontFamily: 'JetBrains Mono',
        fontSize: '13px'
      }}>
        <StatusBadge
          label="Tracking"
          value={isTracking ? 'Active' : 'Inactive'}
          color={isTracking ? '#48bb78' : '#718096'}
        />
        <StatusBadge
          label="FPS"
          value={fps.toFixed(0)}
          color="#00d9ff"
        />
        <StatusBadge
          label="Latency"
          value={`${latency.toFixed(0)}ms`}
          color={latency < 100 ? '#48bb78' : latency < 200 ? '#ed8936' : '#f56565'}
        />
      </div>
    </header>
  );
}

interface StatusBadgeProps {
  label: string;
  value: string;
  color: string;
}

function StatusBadge({ label, value, color }: StatusBadgeProps) {
  return (
    <div style={{
      display: 'flex',
      alignItems: 'center',
      gap: '8px',
      padding: '6px 12px',
      background: 'rgba(255, 255, 255, 0.05)',
      borderRadius: '8px',
      border: '1px solid rgba(255, 255, 255, 0.1)'
    }}>
      <div style={{
        width: '8px',
        height: '8px',
        borderRadius: '50%',
        background: color,
        boxShadow: `0 0 8px ${color}`
      }} />
      <span style={{ color: '#718096' }}>{label}:</span>
      <span style={{ color: '#ffffff', fontWeight: '600' }}>{value}</span>
    </div>
  );
}
