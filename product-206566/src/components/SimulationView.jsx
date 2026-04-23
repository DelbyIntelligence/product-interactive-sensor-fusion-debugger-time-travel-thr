/**
 * Real-time FEM simulation visualization
 * Shows gripper and fabric deformation with contact forces
 */

import { useRef, useEffect } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls, Line } from '@react-three/drei';
import * as THREE from 'three';
import useStore from '../store/useStore';

function FEMVisualization() {
  const simulationState = useStore((state) => state.simulationState);
  const pneumaticPressure = useStore((state) => state.pneumaticPressure);

  if (!simulationState) {
    return (
      <group>
        <mesh>
          <boxGeometry args={[1, 1, 1]} />
          <meshStandardMaterial color="#2d3748" />
        </mesh>
        <gridHelper args={[20, 20, '#2d3748', '#1a1f3a']} />
      </group>
    );
  }

  const { gripperMesh, fabricMesh, contacts } = simulationState;

  // Convert node positions to Three.js format
  const gripperPositions = gripperMesh.nodes.map(n => [n.x, n.y, 0]);
  const fabricPositions = fabricMesh.nodes.map(n => [n.x, n.y, 0]);

  return (
    <group>
      {/* Gripper mesh */}
      <group>
        {gripperMesh.elements.map((elem, i) => {
          const [i0, i1, i2] = elem.nodes;
          const n0 = gripperMesh.nodes[i0];
          const n1 = gripperMesh.nodes[i1];
          const n2 = gripperMesh.nodes[i2];

          const points = [
            [n0.x, n0.y, 0],
            [n1.x, n1.y, 0],
            [n2.x, n2.y, 0],
            [n0.x, n0.y, 0]
          ];

          // Calculate strain for color mapping
          const dx0 = n0.x - n0.x0;
          const dy0 = n0.y - n0.y0;
          const strain = Math.sqrt(dx0 * dx0 + dy0 * dy0);
          const hue = Math.min(1, strain * 10);

          return (
            <Line
              key={`gripper-${i}`}
              points={points}
              color={new THREE.Color().setHSL(0.55 + hue * 0.3, 0.8, 0.5)}
              lineWidth={2}
            />
          );
        })}

        {/* Gripper nodes with pressure heatmap */}
        {gripperMesh.nodes.map((node, i) => {
          // Pneumatic pressure visualization
          const pressureScale = pneumaticPressure / 100;

          return (
            <mesh key={`gnode-${i}`} position={[node.x, node.y, 0]}>
              <sphereGeometry args={[0.1, 8, 8]} />
              <meshStandardMaterial
                color={new THREE.Color().setHSL(0.0, pressureScale, 0.5)}
                emissive={new THREE.Color().setHSL(0.0, pressureScale, 0.3)}
              />
            </mesh>
          );
        })}
      </group>

      {/* Fabric mesh */}
      <group>
        {fabricMesh.elements.map((elem, i) => {
          const [i0, i1, i2] = elem.nodes;
          const n0 = fabricMesh.nodes[i0];
          const n1 = fabricMesh.nodes[i1];
          const n2 = fabricMesh.nodes[i2];

          const points = [
            [n0.x, n0.y, 0],
            [n1.x, n1.y, 0],
            [n2.x, n2.y, 0],
            [n0.x, n0.y, 0]
          ];

          // Calculate deformation for color
          const dx0 = n0.x - n0.x0;
          const dy0 = n0.y - n0.y0;
          const deform = Math.sqrt(dx0 * dx0 + dy0 * dy0);
          const intensity = Math.min(1, deform * 2);

          return (
            <Line
              key={`fabric-${i}`}
              points={points}
              color={new THREE.Color().setHSL(0.1, 0.7, 0.3 + intensity * 0.4)}
              lineWidth={2}
            />
          );
        })}

        {/* Fabric nodes */}
        {fabricMesh.nodes.map((node, i) => (
          <mesh key={`fnode-${i}`} position={[node.x, node.y, 0]}>
            <sphereGeometry args={[0.08, 6, 6]} />
            <meshStandardMaterial color="#f59e0b" />
          </mesh>
        ))}
      </group>

      {/* Contact forces visualization */}
      {contacts.map((contact, i) => {
        const fabricNode = fabricMesh.nodes[contact.fabricNode];
        const gripperNode = gripperMesh.nodes[contact.gripperNode];

        if (!fabricNode || !gripperNode) return null;

        const points = [
          [fabricNode.x, fabricNode.y, 0],
          [gripperNode.x, gripperNode.y, 0]
        ];

        const forceMagnitude = Math.min(1, contact.force / 10);

        return (
          <group key={`contact-${i}`}>
            <Line
              points={points}
              color={new THREE.Color().setHSL(0, 0.8, 0.5)}
              lineWidth={4}
            />
            <mesh position={[fabricNode.x, fabricNode.y, 0]}>
              <sphereGeometry args={[0.15, 8, 8]} />
              <meshStandardMaterial
                color={new THREE.Color().setHSL(0, 1, 0.5)}
                emissive={new THREE.Color().setHSL(0, 1, 0.3)}
              />
            </mesh>
          </group>
        );
      })}

      {/* Ground plane */}
      <mesh position={[0, -5.5, -0.5]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[30, 30]} />
        <meshStandardMaterial color="#1a1f3a" side={THREE.DoubleSide} />
      </mesh>

      {/* Grid */}
      <gridHelper args={[20, 20, '#2d3748', '#1a1f3a']} position={[0, -5, 0]} />
    </group>
  );
}

export default function SimulationView() {
  const stepSimulation = useStore((state) => state.stepSimulation);
  const isSimulating = useStore((state) => state.isSimulating);

  useEffect(() => {
    let frameId;
    let lastTime = Date.now();

    const animate = () => {
      if (!isSimulating) {
        // Throttle to ~30 fps for consistent simulation speed
        const now = Date.now();
        if (now - lastTime >= 33) {
          stepSimulation();
          lastTime = now;
        }
      }
      frameId = requestAnimationFrame(animate);
    };

    frameId = requestAnimationFrame(animate);

    return () => {
      if (frameId) cancelAnimationFrame(frameId);
    };
  }, [isSimulating, stepSimulation]);

  return (
    <div style={{ width: '100%', height: '100%', position: 'relative' }}>
      <Canvas camera={{ position: [0, 0, 25], fov: 50 }}>
        <ambientLight intensity={0.4} />
        <directionalLight position={[10, 10, 5]} intensity={0.8} />
        <pointLight position={[-10, 10, 5]} intensity={0.5} color="#00d4ff" />
        <FEMVisualization />
        <OrbitControls />
      </Canvas>
    </div>
  );
}
