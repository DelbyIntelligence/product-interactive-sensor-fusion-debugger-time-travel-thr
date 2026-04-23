import React, { useRef, useMemo } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls, Text } from '@react-three/drei';
import * as THREE from 'three';

/**
 * Soft gripper mesh visualization with topology density coloring
 */
function GripperMesh({ mesh }) {
  const meshRef = useRef();

  const geometry = useMemo(() => {
    if (!mesh || !mesh.elements) return null;

    const positions = [];
    const colors = [];
    const indices = [];

    let vertexIndex = 0;

    // Create triangulated mesh from hexahedral elements
    for (const element of mesh.elements) {
      if (element.density < 0.1) continue; // Skip void elements

      const nodes = element.nodes.map(idx => mesh.nodes[idx]);

      // Color based on density (SIMP topology optimization)
      const color = new THREE.Color();
      if (element.density > 0.8) {
        color.setRGB(0, 0.8, 1); // Solid - cyan
      } else if (element.density > 0.5) {
        color.setRGB(0, 0.4 + element.density * 0.4, 0.5 + element.density * 0.5);
      } else {
        color.setRGB(0, element.density * 0.4, element.density * 0.5); // Sparse - dark
      }

      // Create faces for hex element (12 triangles, 6 faces)
      const faces = [
        [0, 1, 2, 3], // bottom
        [4, 5, 6, 7], // top
        [0, 1, 5, 4], // front
        [2, 3, 7, 6], // back
        [0, 3, 7, 4], // left
        [1, 2, 6, 5]  // right
      ];

      for (const face of faces) {
        const baseIdx = vertexIndex;

        // Add 4 vertices for quad
        for (const nodeIdx of face) {
          const node = nodes[nodeIdx];
          positions.push(node.position.x, node.position.y, node.position.z);
          colors.push(color.r, color.g, color.b);
        }

        // Triangulate quad
        indices.push(
          baseIdx, baseIdx + 1, baseIdx + 2,
          baseIdx, baseIdx + 2, baseIdx + 3
        );

        vertexIndex += 4;
      }
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    geo.setIndex(indices);
    geo.computeVertexNormals();

    return geo;
  }, [mesh]);

  useFrame((state) => {
    if (meshRef.current) {
      // Gentle rotation
      meshRef.current.rotation.y = Math.sin(state.clock.elapsedTime * 0.2) * 0.3;
    }
  });

  if (!geometry) {
    return null;
  }

  return (
    <mesh ref={meshRef} geometry={geometry}>
      <meshStandardMaterial
        vertexColors
        roughness={0.4}
        metalness={0.3}
        side={THREE.DoubleSide}
      />
    </mesh>
  );
}

/**
 * Pneumatic chamber indicators
 */
function ChamberIndicators({ pressures }) {
  if (!pressures) return null;

  return (
    <group>
      {pressures.map((pressure, idx) => {
        const y = -0.04 + idx * 0.04;
        const intensity = pressure / 100.0; // Normalize to 0-1

        return (
          <group key={idx} position={[-0.15, y, 0]}>
            {/* Chamber label */}
            <Text
              position={[-0.05, 0, 0]}
              fontSize={0.015}
              color="#8892b0"
              anchorX="right"
              anchorY="middle"
            >
              {`C${idx + 1}`}
            </Text>

            {/* Pressure bar */}
            <mesh position={[0.025 * intensity, 0, 0]}>
              <boxGeometry args={[0.05 * intensity, 0.005, 0.005]} />
              <meshBasicMaterial color={new THREE.Color(0, intensity, 1 - intensity)} />
            </mesh>

            {/* Pressure value */}
            <Text
              position={[0.06, 0, 0]}
              fontSize={0.012}
              color="#00d4ff"
              anchorX="left"
              anchorY="middle"
            >
              {`${pressure.toFixed(0)} kPa`}
            </Text>
          </group>
        );
      })}
    </group>
  );
}

/**
 * Contact force visualization
 */
function ContactForces({ mesh }) {
  const forces = useMemo(() => {
    if (!mesh || !mesh.nodes) return [];

    return mesh.nodes
      .filter(n => n.position.y > 0.08 && n.force.length() > 0.1)
      .slice(0, 20) // Limit for performance
      .map(n => ({
        position: n.position.clone(),
        force: n.force.clone().normalize().multiplyScalar(0.02)
      }));
  }, [mesh]);

  return (
    <group>
      {forces.map((f, idx) => (
        <group key={idx}>
          {/* Force arrow */}
          <mesh
            position={[
              f.position.x + f.force.x * 0.5,
              f.position.y + f.force.y * 0.5,
              f.position.z + f.force.z * 0.5
            ]}
          >
            <cylinderGeometry args={[0.001, 0.001, f.force.length(), 8]} />
            <meshBasicMaterial color="#ff4444" />
          </mesh>
        </group>
      ))}
    </group>
  );
}

/**
 * Main soft gripper visualization component
 */
export default function SoftGripperVisualization({ mesh, chamberPressures, showForces = false }) {
  if (!mesh) {
    return (
      <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <p style={{ color: '#8892b0' }}>Initializing gripper...</p>
      </div>
    );
  }

  return (
    <Canvas
      camera={{ position: [0.2, 0.1, 0.3], fov: 50 }}
      style={{ background: 'transparent' }}
    >
      <ambientLight intensity={0.6} />
      <directionalLight position={[5, 5, 5]} intensity={0.8} />
      <directionalLight position={[-5, -5, -5]} intensity={0.3} />

      {/* Gripper mesh */}
      <GripperMesh mesh={mesh} />

      {/* Contact forces */}
      {showForces && <ContactForces mesh={mesh} />}

      {/* Chamber pressure indicators */}
      <ChamberIndicators pressures={chamberPressures} />

      {/* Title */}
      <Text
        position={[0, 0.15, 0]}
        fontSize={0.015}
        color="#00d4ff"
        anchorX="center"
        anchorY="middle"
      >
        Soft Gripper Design
      </Text>

      {/* Subtitle */}
      <Text
        position={[0, 0.135, 0]}
        fontSize={0.01}
        color="#8892b0"
        anchorX="center"
        anchorY="middle"
      >
        Topology-Optimized (SIMP)
      </Text>

      {/* Grid */}
      <gridHelper args={[0.4, 10, '#0066ff22', '#0066ff11']} position={[0, -0.02, 0]} />

      <OrbitControls
        enableZoom={true}
        enablePan={false}
        minDistance={0.2}
        maxDistance={0.8}
      />
    </Canvas>
  );
}
