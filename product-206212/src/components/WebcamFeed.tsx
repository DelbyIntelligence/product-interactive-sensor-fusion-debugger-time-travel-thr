import React, { useRef, useEffect, useState } from 'react';
import { Results } from '@mediapipe/pose';
import { drawConnectors, drawLandmarks } from '@mediapipe/drawing_utils';
import { POSE_CONNECTIONS } from '@mediapipe/pose';
import { MediaPipeSetup, convertMediaPipeLandmarks } from '../utils/mediapipeSetup';
import { useStore } from '../store';
import { PosePredictor } from '../algorithms/posePredictor';

interface WebcamFeedProps {
  predictor: PosePredictor;
}

const WebcamFeed: React.FC<WebcamFeedProps> = ({ predictor }) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [error, setError] = useState<string>('');
  const [isLoading, setIsLoading] = useState(false);

  const {
    isWebcamActive,
    isPredicting,
    setWebcamActive,
    setPredicting,
    updatePrediction,
    updatePose,
    updateLatency,
  } = useStore();

  const mediaPipeRef = useRef<MediaPipeSetup | null>(null);

  useEffect(() => {
    return () => {
      if (mediaPipeRef.current) {
        mediaPipeRef.current.cleanup();
      }
    };
  }, []);

  const handleResults = async (results: Results) => {
    if (!canvasRef.current || !results.poseLandmarks) return;

    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Clear canvas
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Draw landmarks and connections
    drawConnectors(ctx, results.poseLandmarks, POSE_CONNECTIONS, {
      color: '#00d9ff',
      lineWidth: 2,
    });
    drawLandmarks(ctx, results.poseLandmarks, {
      color: '#ff006e',
      lineWidth: 1,
      radius: 3,
    });

    // Convert and process pose data
    if (isPredicting) {
      const poseData = convertMediaPipeLandmarks(results);
      updatePose(poseData);

      try {
        const prediction = await predictor.predict(poseData);
        updatePrediction(prediction);
        updateLatency(prediction.latency);
      } catch (err) {
        console.error('Prediction error:', err);
      }
    }
  };

  const startWebcam = async () => {
    if (!videoRef.current || !canvasRef.current) return;

    setIsLoading(true);
    setError('');

    try {
      const mediaPipe = new MediaPipeSetup();
      mediaPipeRef.current = mediaPipe;

      const pose = await mediaPipe.initializePose(undefined, handleResults);
      mediaPipe.setupCamera(videoRef.current, pose);
      await mediaPipe.startCamera();

      setWebcamActive(true);
      setPredicting(true);
    } catch (err) {
      console.error('Webcam error:', err);
      setError('Failed to start webcam. Please check permissions.');
    } finally {
      setIsLoading(false);
    }
  };

  const stopWebcam = () => {
    if (mediaPipeRef.current) {
      mediaPipeRef.current.cleanup();
      mediaPipeRef.current = null;
    }
    setWebcamActive(false);
    setPredicting(false);
    predictor.reset();
  };

  return (
    <div style={styles.container}>
      <div style={styles.header}>
        <h2 style={styles.title}>Live Webcam Feed</h2>
        <div style={styles.controls}>
          {!isWebcamActive ? (
            <button
              className="btn btn-primary"
              onClick={startWebcam}
              disabled={isLoading}
              style={styles.button}
            >
              {isLoading ? 'Starting...' : '▶ Start Camera'}
            </button>
          ) : (
            <button
              className="btn btn-secondary"
              onClick={stopWebcam}
              style={styles.button}
            >
              ⏸ Stop Camera
            </button>
          )}
        </div>
      </div>

      {error && (
        <div style={styles.error}>
          ⚠️ {error}
        </div>
      )}

      <div style={styles.videoContainer}>
        <video
          ref={videoRef}
          style={{
            ...styles.video,
            display: isWebcamActive ? 'block' : 'none',
          }}
          playsInline
        />
        <canvas
          ref={canvasRef}
          width={640}
          height={480}
          style={{
            ...styles.canvas,
            display: isWebcamActive ? 'block' : 'none',
          }}
        />

        {!isWebcamActive && !isLoading && (
          <div style={styles.placeholder}>
            <div style={styles.placeholderIcon}>📹</div>
            <p style={styles.placeholderText}>Click "Start Camera" to begin</p>
            <p style={styles.placeholderSubtext}>
              Your camera feed is processed locally - no data is sent to servers
            </p>
          </div>
        )}

        {isLoading && (
          <div style={styles.placeholder}>
            <div style={styles.loader}></div>
            <p style={styles.placeholderText}>Initializing MediaPipe...</p>
          </div>
        )}
      </div>

      <div style={styles.instructions}>
        <div style={styles.instructionItem}>
          <span style={styles.instructionIcon}>💡</span>
          <span>Turn your head slowly to see direction prediction</span>
        </div>
        <div style={styles.instructionItem}>
          <span style={styles.instructionIcon}>💡</span>
          <span>Raise your hand to simulate phone-checking (distraction)</span>
        </div>
        <div style={styles.instructionItem}>
          <span style={styles.instructionIcon}>💡</span>
          <span>Step forward/backward to test trajectory prediction</span>
        </div>
      </div>
    </div>
  );
};

const styles: { [key: string]: React.CSSProperties } = {
  container: {
    background: 'rgba(20, 26, 58, 0.6)',
    backdropFilter: 'blur(10px)',
    border: '1px solid var(--border-color)',
    borderRadius: '12px',
    padding: '20px',
  },
  header: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '16px',
    flexWrap: 'wrap',
    gap: '12px',
  },
  title: {
    fontSize: '20px',
    fontWeight: '600',
    margin: 0,
  },
  controls: {
    display: 'flex',
    gap: '12px',
  },
  button: {
    minWidth: '140px',
  },
  error: {
    background: 'rgba(239, 68, 68, 0.1)',
    border: '1px solid var(--error)',
    borderRadius: '8px',
    padding: '12px',
    marginBottom: '16px',
    color: 'var(--error)',
  },
  videoContainer: {
    position: 'relative',
    width: '100%',
    aspectRatio: '4/3',
    background: 'var(--bg-primary)',
    borderRadius: '8px',
    overflow: 'hidden',
  },
  video: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: '100%',
    height: '100%',
    objectFit: 'cover',
  },
  canvas: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: '100%',
    height: '100%',
  },
  placeholder: {
    position: 'absolute',
    top: '50%',
    left: '50%',
    transform: 'translate(-50%, -50%)',
    textAlign: 'center',
    color: 'var(--text-secondary)',
  },
  placeholderIcon: {
    fontSize: '64px',
    marginBottom: '16px',
  },
  placeholderText: {
    fontSize: '18px',
    marginBottom: '8px',
  },
  placeholderSubtext: {
    fontSize: '14px',
    color: 'var(--text-muted)',
  },
  loader: {
    width: '48px',
    height: '48px',
    border: '4px solid var(--border-color)',
    borderTop: '4px solid var(--accent-cyan)',
    borderRadius: '50%',
    animation: 'spin 1s linear infinite',
    margin: '0 auto 16px',
  },
  instructions: {
    marginTop: '16px',
    display: 'flex',
    flexDirection: 'column',
    gap: '8px',
  },
  instructionItem: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    fontSize: '14px',
    color: 'var(--text-secondary)',
  },
  instructionIcon: {
    fontSize: '16px',
  },
};

// Add keyframes for loader animation
const styleSheet = document.createElement('style');
styleSheet.textContent = `
  @keyframes spin {
    to { transform: rotate(360deg); }
  }
`;
document.head.appendChild(styleSheet);

export default WebcamFeed;
