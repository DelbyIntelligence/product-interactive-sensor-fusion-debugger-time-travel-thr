import React from 'react';
import useStore from '../store';

function ConnectorObject() {
  const { selectedConnector } = useStore();
  const { geometry } = selectedConnector;
  const { bodyRadius, bodyHeight, flangeRadius, position } = geometry;

  return (
    <group position={[position.x, position.y, position.z]}>
      {/* Main connector body */}
      <mesh castShadow receiveShadow>
        <cylinderGeometry args={[bodyRadius, bodyRadius, bodyHeight, 16]} />
        <meshStandardMaterial
          color="#1a1a2e"
          metalness={0.8}
          roughness={0.3}
        />
      </mesh>

      {/* Top flange */}
      <mesh position={[0, bodyHeight / 2, 0]} castShadow>
        <cylinderGeometry args={[flangeRadius, flangeRadius, 0.003, 16]} />
        <meshStandardMaterial
          color="#16213e"
          metalness={0.9}
          roughness={0.2}
        />
      </mesh>

      {/* Bottom flange */}
      <mesh position={[0, -bodyHeight / 2, 0]} castShadow>
        <cylinderGeometry args={[flangeRadius, flangeRadius, 0.003, 16]} />
        <meshStandardMaterial
          color="#16213e"
          metalness={0.9}
          roughness={0.2}
        />
      </mesh>

      {/* Connector pins (visual only) */}
      {Array.from({ length: Math.min(8, selectedConnector.properties.pinCount) }).map((_, i) => {
        const angle = (i / 8) * Math.PI * 2;
        const pinRadius = bodyRadius * 0.7;

        return (
          <mesh
            key={i}
            position={[
              Math.cos(angle) * pinRadius,
              bodyHeight / 2 - 0.008,
              Math.sin(angle) * pinRadius
            ]}
            castShadow
          >
            <cylinderGeometry args={[0.0015, 0.0015, 0.012, 6]} />
            <meshStandardMaterial color="#d4af37" metalness={0.9} roughness={0.1} />
          </mesh>
        );
      })}

      {/* Connector label ring */}
      <mesh position={[0, 0, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[bodyRadius * 1.1, 0.0005, 8, 32]} />
        <meshBasicMaterial color="#00ff88" />
      </mesh>
    </group>
  );
}

export default ConnectorObject;
