import React, { useMemo } from 'react';
import useStore from '../store';

function ManipulabilityViz() {
  const { manipulabilityEllipsoid } = useStore();

  const ellipsoidScale = useMemo(() => {
    if (!manipulabilityEllipsoid) return [0.01, 0.01, 0.01];

    const { eigenvalues } = manipulabilityEllipsoid;

    // Scale eigenvalues for visualization
    const scale = 0.05;
    return [
      Math.sqrt(Math.abs(eigenvalues[0])) * scale,
      Math.sqrt(Math.abs(eigenvalues[1])) * scale,
      Math.sqrt(Math.abs(eigenvalues[2])) * scale
    ];
  }, [manipulabilityEllipsoid]);

  if (!manipulabilityEllipsoid) return null;

  return (
    <group position={[0, 0.05, 0]}>
      {/* Manipulability ellipsoid */}
      <mesh scale={ellipsoidScale}>
        <sphereGeometry args={[1, 32, 32]} />
        <meshStandardMaterial
          color="#4f9eff"
          transparent
          opacity={0.3}
          wireframe={false}
          emissive="#2a5f9f"
          emissiveIntensity={0.2}
        />
      </mesh>

      {/* Wireframe overlay */}
      <mesh scale={ellipsoidScale}>
        <sphereGeometry args={[1, 16, 16]} />
        <meshBasicMaterial
          color="#6fbfff"
          wireframe
          transparent
          opacity={0.6}
        />
      </mesh>

      {/* Principal axes */}
      <PrincipalAxis direction={[1, 0, 0]} length={ellipsoidScale[0]} color="#ff6b6b" />
      <PrincipalAxis direction={[0, 1, 0]} length={ellipsoidScale[1]} color="#4ecdc4" />
      <PrincipalAxis direction={[0, 0, 1]} length={ellipsoidScale[2]} color="#45b7d1" />
    </group>
  );
}

function PrincipalAxis({ direction, length, color }) {
  const [x, y, z] = direction;

  // Calculate rotation for cylinder to align with direction
  const rotation = x !== 0 ? [0, 0, Math.PI/2] :
                   z !== 0 ? [Math.PI/2, 0, 0] :
                   [0, 0, 0];

  return (
    <>
      {/* Axis line */}
      <mesh position={[x * length / 2, y * length / 2, z * length / 2]} rotation={rotation}>
        <cylinderGeometry args={[0.0005, 0.0005, length, 4]} />
        <meshBasicMaterial color={color} />
      </mesh>

      {/* Arrow head */}
      <mesh position={[x * length, y * length, z * length]} rotation={rotation}>
        <coneGeometry args={[0.003, 0.005, 4]} />
        <meshBasicMaterial color={color} />
      </mesh>
    </>
  );
}

export default ManipulabilityViz;
