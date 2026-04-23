/**
 * Gesture Control Panel
 * Shows gesture-to-query mappings and current parameters
 */

import React from 'react';
import { GestureRecognition, GestureParameters } from '../types';

interface GesturePanelProps {
  gesture: GestureRecognition | null;
}

export default function GesturePanel({ gesture }: GesturePanelProps) {
  const params = gesture?.parameters;

  return (
    <div className="glass-panel" style={{
      padding: '20px',
      display: 'flex',
      flexDirection: 'column',
      gap: '16px'
    }}>
      <h3 style={{
        fontSize: '18px',
        fontWeight: '600',
        marginBottom: '8px',
        color: '#ffffff'
      }}>
        Gesture Grammar
      </h3>

      {/* Gesture mappings */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
        <GestureMapping
          icon="✌️"
          gesture="Pinch"
          mapping="Temporal Window"
          value={params?.thumbIndexDistance}
          unit="0-10s"
          active={gesture?.gestureType === 'pinch'}
        />
        <GestureMapping
          icon="🖐️"
          gesture="Spread"
          mapping="Spatial Bounds"
          value={params?.fingerSpread}
          unit="5-100m"
          active={gesture?.gestureType === 'spread'}
        />
        <GestureMapping
          icon="✊"
          gesture="Fist"
          mapping="Object Filter"
          value={params?.gripStrength}
          unit="all→vehicles"
          active={gesture?.gestureType === 'fist'}
        />
        <GestureMapping
          icon="🔄"
          gesture="Rotation"
          mapping="Playback Speed"
          value={params?.palmRotation}
          unit="0.1x-3x"
          active={gesture?.gestureType === 'rotation'}
        />
        <GestureMapping
          icon="🤏"
          gesture="Finger Curl"
          mapping="Confidence"
          value={params?.fingerCurlAverage}
          unit="0.5-0.95"
          active={false}
        />
      </div>

      {/* Instructions */}
      <div style={{
        marginTop: '12px',
        padding: '12px',
        background: 'rgba(0, 217, 255, 0.05)',
        borderRadius: '8px',
        border: '1px solid rgba(0, 217, 255, 0.2)',
        fontSize: '12px',
        color: '#a0aec0'
      }}>
        <div style={{ fontWeight: '600', color: '#00d9ff', marginBottom: '4px' }}>
          Demo Controls:
        </div>
        <div>• Move mouse to control hand position</div>
        <div>• Press 1: Open Palm | 2: Pinch | 3: Fist | 4: Spread</div>
        <div>• Mouse position controls palm orientation</div>
      </div>
    </div>
  );
}

interface GestureMappingProps {
  icon: string;
  gesture: string;
  mapping: string;
  value?: number;
  unit: string;
  active: boolean;
}

function GestureMapping({ icon, gesture, mapping, value, unit, active }: GestureMappingProps) {
  return (
    <div style={{
      display: 'flex',
      alignItems: 'center',
      gap: '12px',
      padding: '12px',
      background: active ? 'rgba(0, 217, 255, 0.1)' : 'rgba(255, 255, 255, 0.03)',
      borderRadius: '8px',
      border: active ? '1px solid rgba(0, 217, 255, 0.4)' : '1px solid transparent',
      transition: 'all 0.2s'
    }}>
      <div style={{ fontSize: '24px' }}>{icon}</div>
      <div style={{ flex: 1 }}>
        <div style={{
          fontSize: '14px',
          fontWeight: '600',
          color: active ? '#00d9ff' : '#ffffff',
          marginBottom: '2px'
        }}>
          {gesture} → {mapping}
        </div>
        <div style={{
          fontSize: '12px',
          color: '#718096',
          fontFamily: 'JetBrains Mono'
        }}>
          {unit}
        </div>
      </div>
      {value !== undefined && (
        <div style={{
          minWidth: '60px',
          textAlign: 'right'
        }}>
          <div style={{
            width: '60px',
            height: '6px',
            background: 'rgba(255, 255, 255, 0.1)',
            borderRadius: '3px',
            overflow: 'hidden'
          }}>
            <div style={{
              width: `${value * 100}%`,
              height: '100%',
              background: active
                ? 'linear-gradient(90deg, #00d9ff, #7b61ff)'
                : 'rgba(255, 255, 255, 0.3)',
              transition: 'width 0.2s'
            }} />
          </div>
          <div style={{
            fontSize: '11px',
            color: '#a0aec0',
            marginTop: '4px',
            fontFamily: 'JetBrains Mono'
          }}>
            {(value * 100).toFixed(0)}%
          </div>
        </div>
      )}
    </div>
  );
}
