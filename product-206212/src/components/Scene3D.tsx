import React, { useRef, useMemo } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls, Grid, Text } from '@react-three/drei';
import * as THREE from 'three';
import { useStore } from '../store';

const Pedestrian: React.FC<{ position: [number, number, number] }> = ({ position }) => {
  const meshRef = useRef<THREE.Group>(null);

  useFrame((state) => {
    if (meshRef.current) {
      meshRef.current.rotation.y = Math.sin(state.clock.elapsedTime * 2) * 0.1;
    }
  });

  return (
    <group ref={meshRef} position={position}>
      {/* Body */}
      <mesh position={[0, 0.8, 0]}>
        <capsuleGeometry args={[0.3, 0.8, 8, 16]} />
        <meshStandardMaterial color="#00d9ff" />
      </mesh>
      {/* Head */}
      <mesh position={[0, 1.6, 0]}>
        <sphereGeometry args={[0.25, 16, 16]} />
        <meshStandardMaterial color="#ff006e" />
      </mesh>
      {/* Glow effect */}
      <pointLight intensity={0.5} color="#00d9ff" distance={3} />
    </group>
  );
};

const TrajectoryLine: React.FC<{
  points: Array<{ x: number; y: number; z: number; confidence: number }>;
  color: string;
}> = ({ points, color }) => {
  const vertices = useMemo(() => {
    return new Float32Array(points.flatMap((p) => [p.x * 5, p.y * 5, -p.z * 5]));
  }, [points]);

  const lineGeometry = useMemo(() => {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(vertices, 3));
    return geometry;
  }, [vertices]);

  const lineMaterial = useMemo(() => {
    return new THREE.LineBasicMaterial({
      color: color,
      linewidth: 2,
      transparent: true,
      opacity: 0.8,
      depthTest: true,
    });
  }, [color]);

  return <primitive object={new THREE.Line(lineGeometry, lineMaterial)} />;
};

const Scene: React.FC = () => {
  const { currentPrediction, isPredicting } = useStore();

  const trajectoryPoints = useMemo(() => {
    if (!currentPrediction?.microAdjustments || currentPrediction.microAdjustments.length === 0) {
      return [];
    }
    return currentPrediction.microAdjustments;
  }, [currentPrediction]);

  return (
    <>
      {/* Lighting */}
      <ambientLight intensity={0.4} />
      <directionalLight position={[10, 10, 5]} intensity={1} castShadow />
      <hemisphereLight color="#ffffff" groundColor="#444444" intensity={0.5} />

      {/* Ground */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
        <planeGeometry args={[20, 20]} />
        <meshStandardMaterial color="#1e2749" />
      </mesh>

      {/* Grid */}
      <Grid
        args={[20, 20]}
        cellSize={1}
        cellThickness={0.5}
        cellColor="#2d3561"
        sectionSize={5}
        sectionThickness={1}
        sectionColor="#00d9ff"
        fadeDistance={25}
        fadeStrength={1}
        followCamera={false}
        infiniteGrid={false}
      />

      {/* Pedestrian */}
      <Pedestrian position={[0, 0, 0]} />

      {/* Trajectory visualization */}
      {isPredicting && trajectoryPoints.length > 1 && (
        <>
          <TrajectoryLine points={trajectoryPoints} color="#00d9ff" />

          {/* Endpoint marker */}
          <mesh position={[
            trajectoryPoints[trajectoryPoints.length - 1].x * 5,
            trajectoryPoints[trajectoryPoints.length - 1].y * 5,
            -trajectoryPoints[trajectoryPoints.length - 1].z * 5
          ]}>
            <sphereGeometry args={[0.15, 16, 16]} />
            <meshStandardMaterial
              color="#ff006e"
              emissive="#ff006e"
              emissiveIntensity={1}
            />
          </mesh>
        </>
      )}

      {/* Street markers */}
      <mesh position={[-4, 0.01, -5]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[0.5, 3]} />
        <meshStandardMaterial color="#f59e0b" />
      </mesh>
      <mesh position={[4, 0.01, -5]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[0.5, 3]} />
        <meshStandardMaterial color="#f59e0b" />
      </mesh>

      {/* Labels */}
      <Text
        position={[0, 2.5, 0]}
        fontSize={0.3}
        color="#00d9ff"
        anchorX="center"
        anchorY="middle"
      >
        Pedestrian
      </Text>

      {/* Camera controls */}
      <OrbitControls
        enablePan={true}
        enableZoom={true}
        enableRotate={true}
        minDistance={5}
        maxDistance={20}
        maxPolarAngle={Math.PI / 2.2}
      />
    </>
  );
};

const Scene3D: React.FC = () => {
  const { isPredicting } = useStore();

  return (
    <div style={styles.container}>
      <h3 style={styles.title}>🎬 3D Trajectory Visualization</h3>

      <div style={styles.canvasContainer}>
        <Canvas
          camera={{ position: [8, 6, 8], fov: 50 }}
          shadows
          style={styles.canvas}
        >
          <Scene />
        </Canvas>

        {!isPredicting && (
          <div style={styles.overlay}>
            <div style={styles.overlayContent}>
              <div style={styles.overlayIcon}>🎮</div>
              <div style={styles.overlayText}>3D Scene Ready</div>
              <div style={styles.overlaySubtext}>
                Start camera to see live trajectory predictions
              </div>
            </div>
          </div>
        )}
      </div>

      <div style={styles.legend}>
        <div style={styles.legendItem}>
          <div style={{ ...styles.legendColor, background: '#00d9ff' }} />
          <span>Predicted Path (high confidence)</span>
        </div>
        <div style={styles.legendItem}>
          <div style={{ ...styles.legendColor, background: '#ff006e' }} />
          <span>Endpoint (0.5s ahead)</span>
        </div>
        <div style={styles.legendItem}>
          <div style={{ ...styles.legendColor, background: '#f59e0b' }} />
          <span>Street Crossing Zone</span>
        </div>
      </div>

      <div style={styles.controls}>
        <div style={styles.controlHint}>
          🖱️ <strong>Left Click + Drag:</strong> Rotate view
        </div>
        <div style={styles.controlHint}>
          🖱️ <strong>Right Click + Drag:</strong> Pan view
        </div>
        <div style={styles.controlHint}>
          🖱️ <strong>Scroll:</strong> Zoom in/out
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
  title: {
    fontSize: '18px',
    fontWeight: '600',
    marginBottom: '16px',
  },
  canvasContainer: {
    position: 'relative',
    width: '100%',
    height: '400px',
    background: 'var(--bg-primary)',
    borderRadius: '8px',
    overflow: 'hidden',
    border: '1px solid var(--border-color)',
  },
  canvas: {
    width: '100%',
    height: '100%',
  },
  overlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    background: 'rgba(10, 14, 39, 0.8)',
    backdropFilter: 'blur(4px)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    pointerEvents: 'none',
  },
  overlayContent: {
    textAlign: 'center',
    color: 'var(--text-secondary)',
  },
  overlayIcon: {
    fontSize: '48px',
    marginBottom: '16px',
  },
  overlayText: {
    fontSize: '18px',
    fontWeight: '600',
    marginBottom: '8px',
  },
  overlaySubtext: {
    fontSize: '14px',
    color: 'var(--text-muted)',
  },
  legend: {
    display: 'flex',
    gap: '20px',
    marginTop: '16px',
    flexWrap: 'wrap',
  },
  legendItem: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    fontSize: '13px',
    color: 'var(--text-secondary)',
  },
  legendColor: {
    width: '16px',
    height: '16px',
    borderRadius: '4px',
  },
  controls: {
    marginTop: '16px',
    padding: '12px',
    background: 'rgba(10, 14, 39, 0.3)',
    borderRadius: '8px',
    display: 'flex',
    gap: '16px',
    flexWrap: 'wrap',
  },
  controlHint: {
    fontSize: '12px',
    color: 'var(--text-secondary)',
  },
};

export default Scene3D;
