/**
 * Main Application Component
 * Orchestrates hand tracking, gesture recognition, query building, and visualization
 */

import React, { useState, useEffect, useCallback } from 'react';
import Header from './components/Header';
import HandVisualization from './components/HandVisualization';
import GesturePanel from './components/GesturePanel';
import QueryDisplay from './components/QueryDisplay';
import PointCloudVisualization from './components/PointCloudVisualization';
import { createHandTracker } from './algorithms/handTracking';
import { createGestureRecognizer } from './algorithms/gestureRecognition';
import { buildQueryAST, generateQueryEmbedding, cosineSimilarity } from './algorithms/queryBuilder';
import { generateSyntheticDataset, generateScenarioEmbeddings } from './data/syntheticData';
import type {
  HandData,
  GestureRecognition,
  QueryAST,
  QueryResult,
  AVDataset,
  VectorEmbedding
} from './types';

// Initialize singletons
const handTracker = createHandTracker();
const gestureRecognizer = createGestureRecognizer();

export default function App() {
  // State
  const [isTracking, setIsTracking] = useState(false);
  const [handData, setHandData] = useState<HandData | null>(null);
  const [gesture, setGesture] = useState<GestureRecognition | null>(null);
  const [query, setQuery] = useState<QueryAST>(getDefaultQuery());
  const [queryResult, setQueryResult] = useState<QueryResult | null>(null);
  const [isExecuting, setIsExecuting] = useState(false);
  const [dataset, setDataset] = useState<AVDataset | null>(null);
  const [embeddings, setEmbeddings] = useState<VectorEmbedding[]>([]);
  const [currentFrame, setCurrentFrame] = useState(0);
  const [fps, setFps] = useState(60);
  const [latency, setLatency] = useState(0);

  // Initialize dataset and embeddings
  useEffect(() => {
    console.log('Generating synthetic AV dataset...');
    const data = generateSyntheticDataset(10, 10);
    setDataset(data);

    console.log('Generating scenario embeddings...');
    const embs = generateScenarioEmbeddings(100);
    setEmbeddings(embs);

    console.log('Dataset initialized:', {
      lidarFrames: data.lidarFrames.length,
      cameraFrames: data.cameraFrames.length,
      imuReadings: data.imuReadings.length,
      embeddings: embs.length
    });
  }, []);

  // Start hand tracking
  useEffect(() => {
    handTracker.start();
    setIsTracking(true);

    return () => {
      handTracker.stop();
    };
  }, []);

  // Main update loop
  useEffect(() => {
    let frameCount = 0;
    let lastFpsUpdate = Date.now();

    const update = () => {
      const startTime = performance.now();

      // Get current hand data
      const currentHand = handTracker.getCurrentHand();
      if (currentHand) {
        setHandData(currentHand);

        // Recognize gesture
        const currentGesture = gestureRecognizer.recognize(currentHand);
        setGesture(currentGesture);

        // Build query from gesture
        if (currentGesture.confidence > 0.5) {
          const newQuery = buildQueryAST(currentGesture.parameters);
          setQuery(newQuery);

          // Execute query asynchronously
          executeQuery(newQuery);
        }
      }

      // Update FPS
      frameCount++;
      const now = Date.now();
      if (now - lastFpsUpdate > 1000) {
        setFps(frameCount);
        frameCount = 0;
        lastFpsUpdate = now;
      }

      // Update latency
      const endTime = performance.now();
      setLatency(endTime - startTime);

      requestAnimationFrame(update);
    };

    const animationId = requestAnimationFrame(update);

    return () => {
      cancelAnimationFrame(animationId);
    };
  }, [dataset, embeddings]);

  // Execute query
  const executeQuery = useCallback(async (queryAST: QueryAST) => {
    if (!dataset || embeddings.length === 0) return;

    setIsExecuting(true);
    const execStart = performance.now();

    // Simulate async query execution
    await new Promise(resolve => setTimeout(resolve, 10));

    // Generate query embedding
    const queryVector = generateQueryEmbedding(queryAST);

    // Find most similar scenario
    let bestMatch = embeddings[0];
    let bestSimilarity = cosineSimilarity(queryVector, bestMatch.embedding);

    embeddings.forEach(emb => {
      const similarity = cosineSimilarity(queryVector, emb.embedding);
      if (similarity > bestSimilarity) {
        bestSimilarity = similarity;
        bestMatch = emb;
      }
    });

    // Filter dataset based on query
    const filteredLidar = dataset.lidarFrames.filter(frame => {
      const inTimeBounds =
        frame.timestamp >= queryAST.temporal.startTime &&
        frame.timestamp <= queryAST.temporal.endTime;

      return inTimeBounds;
    });

    const filteredCamera = dataset.cameraFrames.filter(frame => {
      const inTimeBounds =
        frame.timestamp >= queryAST.temporal.startTime &&
        frame.timestamp <= queryAST.temporal.endTime;

      const hasMatchingObjects = frame.objects.some(obj =>
        queryAST.filters.objectTypes.includes(obj.type) &&
        obj.confidence >= queryAST.filters.confidenceThreshold
      );

      return inTimeBounds && (hasMatchingObjects || queryAST.filters.objectTypes.length === 6);
    });

    const filteredIMU = dataset.imuReadings.filter(reading =>
      reading.timestamp >= queryAST.temporal.startTime &&
      reading.timestamp <= queryAST.temporal.endTime
    );

    const execTime = performance.now() - execStart;

    setQueryResult({
      matchedFrames: {
        lidar: filteredLidar,
        camera: filteredCamera,
        imu: filteredIMU
      },
      queryVector,
      similarity: bestSimilarity,
      executionTime: execTime
    });

    setIsExecuting(false);

    // Update current frame for visualization
    if (filteredLidar.length > 0) {
      const frameIndex = Math.floor(
        (Date.now() / 100) % filteredLidar.length
      );
      setCurrentFrame(frameIndex);
    }
  }, [dataset, embeddings]);

  // Update visualization frame
  useEffect(() => {
    if (!queryResult || !query) return;

    const interval = setInterval(() => {
      const speed = query.temporal.playbackSpeed;
      const frameCount = queryResult.matchedFrames.lidar.length;
      if (frameCount > 0) {
        setCurrentFrame(prev => (prev + 1) % frameCount);
      }
    }, 1000 / (10 * query.temporal.playbackSpeed)); // Base 10fps, scaled by speed

    return () => clearInterval(interval);
  }, [queryResult, query]);

  // Get current frame for visualization
  const currentLidarFrame = queryResult?.matchedFrames.lidar[currentFrame] || dataset?.lidarFrames[0];

  if (!dataset || !currentLidarFrame) {
    return (
      <div style={{
        width: '100vw',
        height: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: '#0a0e1a'
      }}>
        <div className="spinner" />
      </div>
    );
  }

  return (
    <div style={{
      width: '100vw',
      height: '100vh',
      display: 'flex',
      flexDirection: 'column',
      background: '#0a0e1a',
      overflow: 'hidden'
    }}>
      {/* Header */}
      <Header fps={fps} latency={latency} isTracking={isTracking} />

      {/* Main content */}
      <div style={{
        flex: 1,
        display: 'grid',
        gridTemplateColumns: '320px 1fr 360px',
        gap: '20px',
        padding: '20px',
        overflow: 'hidden'
      }}>
        {/* Left panel */}
        <div style={{
          display: 'flex',
          flexDirection: 'column',
          gap: '20px',
          overflow: 'auto'
        }}>
          <div className="glass-panel" style={{ padding: '20px' }}>
            <h3 style={{
              fontSize: '16px',
              fontWeight: '600',
              marginBottom: '12px'
            }}>
              Hand Tracking
            </h3>
            <HandVisualization handData={handData} gesture={gesture} />
          </div>

          <GesturePanel gesture={gesture} />
        </div>

        {/* Center - 3D visualization */}
        <div className="glass-panel" style={{
          position: 'relative',
          overflow: 'hidden'
        }}>
          <PointCloudVisualization
            frame={currentLidarFrame}
            query={query}
            playbackSpeed={query.temporal.playbackSpeed}
          />

          {/* Info overlay */}
          <div style={{
            position: 'absolute',
            top: '20px',
            left: '20px',
            background: 'rgba(0, 0, 0, 0.7)',
            backdropFilter: 'blur(8px)',
            padding: '16px',
            borderRadius: '12px',
            border: '1px solid rgba(0, 217, 255, 0.3)',
            maxWidth: '300px'
          }}>
            <h4 style={{
              fontSize: '14px',
              fontWeight: '600',
              marginBottom: '8px',
              color: '#00d9ff'
            }}>
              Live Point Cloud
            </h4>
            <div style={{ fontSize: '12px', color: '#a0aec0', lineHeight: '1.6' }}>
              <div>Points: {currentLidarFrame.points.length.toLocaleString()}</div>
              <div>Scenario: {dataset.metadata.scenarioId}</div>
              <div>Location: {dataset.metadata.location}</div>
              <div>Weather: {dataset.metadata.weather}</div>
            </div>
          </div>
        </div>

        {/* Right panel */}
        <div style={{
          display: 'flex',
          flexDirection: 'column',
          gap: '20px',
          overflow: 'auto'
        }}>
          <QueryDisplay
            query={query}
            result={queryResult}
            isExecuting={isExecuting}
          />

          {/* About section */}
          <div className="glass-panel" style={{ padding: '20px' }}>
            <h3 style={{
              fontSize: '16px',
              fontWeight: '600',
              marginBottom: '12px'
            }}>
              About GestureQL
            </h3>
            <div style={{
              fontSize: '13px',
              color: '#a0aec0',
              lineHeight: '1.6'
            }}>
              <p style={{ marginBottom: '12px' }}>
                Query petabyte-scale autonomous vehicle sensor data using natural hand gestures.
                Different hand poses map to query operators with &lt;100ms latency.
              </p>
              <p style={{ marginBottom: '12px' }}>
                <strong style={{ color: '#00d9ff' }}>Technology:</strong><br />
                MediaPipe hand tracking → Gesture recognition → Query AST →
                Vector similarity search → Real-time 3D visualization
              </p>
              <p>
                <strong style={{ color: '#7b61ff' }}>Pipeline:</strong><br />
                21 hand landmarks → Kalman filtering → Gesture classification →
                Query embedding → CLIP vector search → Multi-sensor retrieval
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Mobile warning */}
      <div style={{
        position: 'fixed',
        bottom: 0,
        left: 0,
        right: 0,
        padding: '12px',
        background: 'rgba(237, 137, 54, 0.9)',
        color: '#ffffff',
        textAlign: 'center',
        fontSize: '13px',
        display: 'none'
      }}
      className="mobile-warning">
        Best experienced on desktop • Use mouse and keyboard for interaction
      </div>
    </div>
  );
}

/**
 * Default query for initialization
 */
function getDefaultQuery(): QueryAST {
  const now = Date.now() / 1000;
  return {
    temporal: {
      startTime: now - 5,
      endTime: now + 5,
      playbackSpeed: 1
    },
    spatial: {
      bounds: {
        min: [-50, -50, -5],
        max: [50, 50, 5]
      },
      cameraAngle: {
        pitch: Math.PI / 6,
        yaw: 0
      }
    },
    filters: {
      objectTypes: ['vehicle', 'pedestrian', 'cyclist', 'traffic_sign', 'traffic_light', 'obstacle'],
      confidenceThreshold: 0.7,
      sensorTypes: ['lidar', 'camera', 'imu']
    }
  };
}
