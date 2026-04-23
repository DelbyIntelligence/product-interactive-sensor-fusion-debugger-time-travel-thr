/**
 * 3D Point Cloud Visualization using Three.js
 */

import React, { useRef, useMemo, useEffect } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls, PerspectiveCamera } from '@react-three/drei';
import * as THREE from 'three';
import { LiDARFrame, QueryAST } from '../types';

interface PointCloudProps {
  frame: LiDARFrame;
  query: QueryAST;
  playbackSpeed: number;
}

/**
 * Point cloud mesh component
 */
function PointCloud({ frame, query }: { frame: LiDARFrame; query: QueryAST }) {
  const pointsRef = useRef<THREE.Points>(null);

  // Create geometry and material from frame data
  const { geometry, material } = useMemo(() => {
    const positions = new Float32Array(frame.points.length * 3);
    const colors = new Float32Array(frame.points.length * 3);
    const sizes = new Float32Array(frame.points.length);

    frame.points.forEach((point, i) => {
      positions[i * 3] = point.x;
      positions[i * 3 + 1] = point.y;
      positions[i * 3 + 2] = point.z;

      if (point.color) {
        colors[i * 3] = point.color[0] / 255;
        colors[i * 3 + 1] = point.color[1] / 255;
        colors[i * 3 + 2] = point.color[2] / 255;
      } else {
        const intensity = point.intensity ?? 0.5;
        colors[i * 3] = intensity;
        colors[i * 3 + 1] = intensity;
        colors[i * 3 + 2] = intensity;
      }

      sizes[i] = (point.intensity ?? 0.5) * 3 + 1;
    });

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geo.setAttribute('size', new THREE.BufferAttribute(sizes, 1));

    const mat = new THREE.PointsMaterial({
      size: 0.15,
      vertexColors: true,
      sizeAttenuation: true,
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending
    });

    return { geometry: geo, material: mat };
  }, [frame]);

  // Animate points
  useFrame((state) => {
    if (pointsRef.current) {
      const time = state.clock.getElapsedTime();
      pointsRef.current.rotation.z = Math.sin(time * 0.1) * 0.02;
    }
  });

  return <points ref={pointsRef} geometry={geometry} material={material} />;
}

/**
 * Query bounds visualization
 */
function QueryBounds({ query }: { query: QueryAST }) {
  const { bounds } = query.spatial;

  const size = [
    bounds.max[0] - bounds.min[0],
    bounds.max[1] - bounds.min[1],
    bounds.max[2] - bounds.min[2]
  ] as [number, number, number];

  const center = [
    (bounds.max[0] + bounds.min[0]) / 2,
    (bounds.max[1] + bounds.min[1]) / 2,
    (bounds.max[2] + bounds.min[2]) / 2
  ] as [number, number, number];

  return (
    <mesh position={center}>
      <boxGeometry args={size} />
      <meshBasicMaterial
        color="#00d9ff"
        wireframe
        transparent
        opacity={0.3}
      />
    </mesh>
  );
}

/**
 * Coordinate grid
 */
function Grid() {
  return (
    <>
      <gridHelper args={[100, 50, '#2d3748', '#1a2234']} rotation={[0, 0, 0]} />
      <axesHelper args={[20]} />
    </>
  );
}

/**
 * Main point cloud visualization component
 */
export default function PointCloudVisualization({
  frame,
  query,
  playbackSpeed
}: PointCloudProps) {
  const controlsRef = useRef<any>();

  // Update camera based on query
  useEffect(() => {
    if (controlsRef.current) {
      const { pitch, yaw } = query.spatial.cameraAngle;
      const radius = 30;

      const x = radius * Math.cos(pitch) * Math.sin(yaw);
      const y = radius * Math.sin(pitch);
      const z = radius * Math.cos(pitch) * Math.cos(yaw);

      // Smooth camera transition
      controlsRef.current.object.position.lerp(
        new THREE.Vector3(x, y, z),
        0.1
      );
    }
  }, [query.spatial.cameraAngle]);

  return (
    <div style={{ width: '100%', height: '100%', background: '#0a0e1a' }}>
      <Canvas>
        <PerspectiveCamera makeDefault position={[20, 15, 20]} />
        <OrbitControls
          ref={controlsRef}
          enableDamping
          dampingFactor={0.05}
          maxDistance={100}
          minDistance={5}
        />

        {/* Lighting */}
        <ambientLight intensity={0.3} />
        <directionalLight position={[10, 10, 5]} intensity={0.5} />
        <pointLight position={[-10, -10, -5]} intensity={0.3} color="#00d9ff" />

        {/* Scene elements */}
        <Grid />
        <PointCloud frame={frame} query={query} />
        <QueryBounds query={query} />

        {/* Fog for depth */}
        <fog attach="fog" args={['#0a0e1a', 50, 100]} />
      </Canvas>

      {/* Playback indicator */}
      <div
        style={{
          position: 'absolute',
          bottom: '20px',
          right: '20px',
          color: '#00d9ff',
          fontFamily: 'JetBrains Mono',
          fontSize: '14px',
          background: 'rgba(0, 217, 255, 0.1)',
          padding: '8px 16px',
          borderRadius: '8px',
          border: '1px solid rgba(0, 217, 255, 0.3)'
        }}
      >
        {playbackSpeed.toFixed(2)}x speed | Frame {frame.frameId}
      </div>
    </div>
  );
}
