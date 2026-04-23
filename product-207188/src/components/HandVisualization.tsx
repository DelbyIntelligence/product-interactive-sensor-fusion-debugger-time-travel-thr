/**
 * Hand Visualization Component
 * Shows hand landmarks and current gesture
 */

import React from 'react';
import { HandData, GestureRecognition } from '../types';

interface HandVisualizationProps {
  handData: HandData | null;
  gesture: GestureRecognition | null;
  width?: number;
  height?: number;
}

export default function HandVisualization({
  handData,
  gesture,
  width = 320,
  height = 240
}: HandVisualizationProps) {
  const canvasRef = React.useRef<HTMLCanvasElement>(null);

  // Draw hand landmarks on canvas
  React.useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !handData) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Clear canvas
    ctx.fillStyle = '#121827';
    ctx.fillRect(0, 0, width, height);

    // Draw connections
    const connections = [
      // Palm
      [0, 1], [0, 5], [0, 9], [0, 13], [0, 17],
      // Thumb
      [1, 2], [2, 3], [3, 4],
      // Index
      [5, 6], [6, 7], [7, 8],
      // Middle
      [9, 10], [10, 11], [11, 12],
      // Ring
      [13, 14], [14, 15], [15, 16],
      // Pinky
      [17, 18], [18, 19], [19, 20],
      // Palm connections
      [5, 9], [9, 13], [13, 17]
    ];

    ctx.strokeStyle = '#00d9ff';
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';

    connections.forEach(([i, j]) => {
      const start = handData.landmarks[i];
      const end = handData.landmarks[j];

      ctx.beginPath();
      ctx.moveTo(start.x * width, start.y * height);
      ctx.lineTo(end.x * width, end.y * height);
      ctx.stroke();
    });

    // Draw landmarks
    handData.landmarks.forEach((landmark, i) => {
      const x = landmark.x * width;
      const y = landmark.y * height;

      // Landmark circle
      ctx.beginPath();
      ctx.arc(x, y, i === 0 ? 6 : 4, 0, 2 * Math.PI);
      ctx.fillStyle = i === 0 ? '#ff6b9d' : '#7b61ff';
      ctx.fill();

      // Highlight tips
      if ([4, 8, 12, 16, 20].includes(i)) {
        ctx.beginPath();
        ctx.arc(x, y, 7, 0, 2 * Math.PI);
        ctx.strokeStyle = '#00d9ff';
        ctx.lineWidth = 2;
        ctx.stroke();
      }
    });

    // Draw gesture indicator
    if (gesture) {
      ctx.font = 'bold 14px Inter';
      ctx.fillStyle = '#00d9ff';
      ctx.fillText(gesture.gestureType.toUpperCase(), 10, 25);

      // Confidence bar
      const barWidth = 100;
      const barHeight = 6;
      ctx.fillStyle = 'rgba(255, 255, 255, 0.1)';
      ctx.fillRect(10, 35, barWidth, barHeight);
      ctx.fillStyle = '#00d9ff';
      ctx.fillRect(10, 35, barWidth * gesture.confidence, barHeight);
    }
  }, [handData, gesture, width, height]);

  return (
    <div style={{
      position: 'relative',
      width: `${width}px`,
      height: `${height}px`,
      borderRadius: '12px',
      overflow: 'hidden',
      border: '1px solid #2d3748'
    }}>
      <canvas
        ref={canvasRef}
        width={width}
        height={height}
        style={{ display: 'block' }}
      />
      {!handData && (
        <div style={{
          position: 'absolute',
          top: '50%',
          left: '50%',
          transform: 'translate(-50%, -50%)',
          color: '#718096',
          fontSize: '14px',
          textAlign: 'center'
        }}>
          <div>Move mouse to control</div>
          <div style={{ fontSize: '12px', marginTop: '8px' }}>
            Press 1-4 for gestures
          </div>
        </div>
      )}
    </div>
  );
}
