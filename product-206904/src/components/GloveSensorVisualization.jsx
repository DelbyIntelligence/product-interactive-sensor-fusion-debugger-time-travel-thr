import React, { useRef, useEffect, useMemo } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls, Text } from '@react-three/drei';
import * as THREE from 'three';

/**
 * Pressure zone sphere with color-mapped intensity
 */
function PressureZone({ zone, maxPressure }) {
  const meshRef = useRef();
  const intensity = zone.pressure / maxPressure;

  // Color gradient: blue (low) -> green -> yellow -> red (high)
  const color = useMemo(() => {
    if (intensity < 0.33) {
      // Blue to green
      const t = intensity / 0.33;
      return new THREE.Color(0, t, 1 - t);
    } else if (intensity < 0.66) {
      // Green to yellow
      const t = (intensity - 0.33) / 0.33;
      return new THREE.Color(t, 1, 0);
    } else {
      // Yellow to red
      const t = (intensity - 0.66) / 0.34;
      return new THREE.Color(1, 1 - t, 0);
    }
  }, [intensity]);

  useFrame(() => {
    if (meshRef.current) {
      // Subtle pulse based on pressure
      const scale = 1 + intensity * 0.2;
      meshRef.current.scale.setScalar(scale);
    }
  });

  return (
    <mesh
      ref={meshRef}
      position={[zone.location.x * 0.4, zone.location.y * 0.5 - 1.5, zone.location.z * 0.4]}
    >
      <sphereGeometry args={[0.08, 16, 16]} />
      <meshStandardMaterial
        color={color}
        emissive={color}
        emissiveIntensity={intensity * 0.5}
        roughness={0.3}
        metalness={0.1}
      />
    </mesh>
  );
}

/**
 * Finger skeleton visualization
 */
function FingerSkeleton({ imuData }) {
  const lines = useMemo(() => {
    const fingerPositions = {
      thumb: [-0.8, 0, 0],
      index: [-0.4, 0, 0],
      middle: [0, 0, 0],
      ring: [0.4, 0, 0],
      pinky: [0.8, 0, 0]
    };

    return imuData.map(imu => {
      const basePos = fingerPositions[imu.finger];
      if (!basePos) return null;

      // Create finger segments based on orientation
      const quat = new THREE.Quaternion(
        imu.orientation.x,
        imu.orientation.y,
        imu.orientation.z,
        imu.orientation.w
      );

      const dir = new THREE.Vector3(0, -1, 0);
      dir.applyQuaternion(quat);

      const points = [
        new THREE.Vector3(basePos[0] * 0.4, -0.5, basePos[2]),
        new THREE.Vector3(
          basePos[0] * 0.4 + dir.x * 0.5,
          -0.5 + dir.y * 0.5,
          basePos[2] + dir.z * 0.5
        ),
        new THREE.Vector3(
          basePos[0] * 0.4 + dir.x * 1.0,
          -0.5 + dir.y * 1.0,
          basePos[2] + dir.z * 1.0
        )
      ];

      return { points, finger: imu.finger };
    }).filter(Boolean);
  }, [imuData]);

  return (
    <group>
      {lines.map((line, idx) => (
        <line key={idx}>
          <bufferGeometry>
            <bufferAttribute
              attach="attributes-position"
              count={line.points.length}
              array={new Float32Array(line.points.flatMap(p => [p.x, p.y, p.z]))}
              itemSize={3}
            />
          </bufferGeometry>
          <lineBasicMaterial color="#00d4ff" linewidth={2} />
        </line>
      ))}
    </group>
  );
}

/**
 * Hand palm base
 */
function HandPalm() {
  return (
    <mesh position={[0, 0.5, 0]} rotation={[-Math.PI / 2, 0, 0]}>
      <cylinderGeometry args={[0.4, 0.5, 0.1, 32]} />
      <meshStandardMaterial
        color="#1a2332"
        roughness={0.7}
        metalness={0.2}
        transparent
        opacity={0.6}
      />
    </mesh>
  );
}

/**
 * Main glove sensor visualization component
 */
export default function GloveSensorVisualization({ sensorData }) {
  const maxPressure = useMemo(() => {
    if (!sensorData || !sensorData.pressure) return 150;
    return Math.max(...sensorData.pressure.map(z => z.pressure), 150);
  }, [sensorData]);

  if (!sensorData) {
    return (
      <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <p style={{ color: '#8892b0' }}>No sensor data</p>
      </div>
    );
  }

  return (
    <Canvas
      camera={{ position: [0, 0, 4], fov: 50 }}
      style={{ background: 'transparent' }}
    >
      <ambientLight intensity={0.5} />
      <pointLight position={[10, 10, 10]} intensity={1} />
      <pointLight position={[-10, -10, -10]} intensity={0.5} />

      {/* Pressure zones */}
      {sensorData.pressure && sensorData.pressure.map((zone, idx) => (
        <PressureZone key={idx} zone={zone} maxPressure={maxPressure} />
      ))}

      {/* Finger skeleton */}
      {sensorData.imu && <FingerSkeleton imuData={sensorData.imu} />}

      {/* Hand palm */}
      <HandPalm />

      {/* Title */}
      <Text
        position={[0, 2.5, 0]}
        fontSize={0.2}
        color="#00d4ff"
        anchorX="center"
        anchorY="middle"
      >
        Delby Smart Glove Telemetry
      </Text>

      {/* Task label */}
      <Text
        position={[0, 2.1, 0]}
        fontSize={0.12}
        color="#8892b0"
        anchorX="center"
        anchorY="middle"
      >
        {sensorData.task || 'Real-Time Sensor Data'}
      </Text>

      <OrbitControls
        enableZoom={true}
        enablePan={false}
        minDistance={2}
        maxDistance={8}
      />
    </Canvas>
  );
}
