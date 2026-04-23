import React, { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import useStore from '../store';
import { computeHandFK, SHADOW_HAND_SPEC } from '../utils/kinematics';

function ShadowHand() {
  const { jointAngles, contactPoints, showForceVectors } = useStore();

  // Compute forward kinematics
  const fingertips = useMemo(() => {
    return computeHandFK(jointAngles);
  }, [jointAngles]);

  return (
    <group position={[0, 0, 0]}>
      {/* Palm */}
      <mesh position={[0, 0, 0]} castShadow>
        <boxGeometry args={[0.08, 0.02, 0.1]} />
        <meshStandardMaterial color="#2a3f5f" metalness={0.3} roughness={0.7} />
      </mesh>

      {/* Render each finger */}
      {SHADOW_HAND_SPEC.fingers.map((fingerName, fingerIdx) => {
        const fingerAngles = jointAngles.slice(fingerIdx * 4, (fingerIdx + 1) * 4);
        return (
          <Finger
            key={fingerName}
            name={fingerName}
            angles={fingerAngles}
            fingertip={fingertips[fingerName]}
          />
        );
      })}

      {/* Contact points visualization */}
      {contactPoints.map((contact, idx) => (
        <group key={idx}>
          {/* Contact sphere */}
          <mesh position={[contact.position.x, contact.position.y, contact.position.z]}>
            <sphereGeometry args={[0.004, 16, 16]} />
            <meshStandardMaterial
              color="#00ff88"
              emissive="#00ff88"
              emissiveIntensity={0.5}
            />
          </mesh>

          {/* Contact normal (force direction) */}
          {showForceVectors && (
            <ContactNormal position={contact.position} normal={contact.normal} />
          )}
        </group>
      ))}

      {/* Tendon routing visualization (simplified) */}
      {useStore.getState().showTendonRouting && (
        <TendonRouting jointAngles={jointAngles} />
      )}
    </group>
  );
}

function Finger({ name, angles, fingertip }) {
  const linkLengths = SHADOW_HAND_SPEC.linkLengths[name];
  const basePos = SHADOW_HAND_SPEC.basePositions[name];

  // Compute link positions using FK
  const linkPositions = useMemo(() => {
    if (!fingertip) return [];
    return fingertip.jointPositions || [];
  }, [fingertip]);

  if (linkPositions.length === 0) return null;

  return (
    <group position={[basePos.x, basePos.y, basePos.z]} rotation={[0, 0, basePos.baseAngle]}>
      {/* Render links */}
      {linkLengths.map((length, idx) => {
        if (idx >= linkPositions.length - 1) return null;

        const start = linkPositions[idx];
        const end = linkPositions[idx + 1];

        const midpoint = {
          x: (start.x + end.x) / 2,
          y: (start.y + end.y) / 2,
          z: (start.z + end.z) / 2
        };

        const dx = end.x - start.x;
        const dy = end.y - start.y;
        const dz = end.z - start.z;
        const linkLength = Math.sqrt(dx*dx + dy*dy + dz*dz);
        const angle = Math.atan2(dy, dx);

        return (
          <group key={idx}>
            {/* Link */}
            <mesh
              position={[midpoint.x - basePos.x, midpoint.y - basePos.y, midpoint.z - basePos.z]}
              rotation={[0, 0, angle + Math.PI/2]}
              castShadow
            >
              <cylinderGeometry args={[0.006, 0.006, linkLength, 8]} />
              <meshStandardMaterial
                color={name === 'thumb' ? '#3b5f8f' : '#2a3f5f'}
                metalness={0.4}
                roughness={0.6}
              />
            </mesh>

            {/* Joint sphere */}
            <mesh position={[start.x - basePos.x, start.y - basePos.y, start.z - basePos.z]} castShadow>
              <sphereGeometry args={[0.007, 12, 12]} />
              <meshStandardMaterial color="#4a6f9f" metalness={0.5} roughness={0.5} />
            </mesh>
          </group>
        );
      })}

      {/* Fingertip */}
      {linkPositions.length > 0 && (
        <mesh
          position={[
            linkPositions[linkPositions.length - 1].x - basePos.x,
            linkPositions[linkPositions.length - 1].y - basePos.y,
            linkPositions[linkPositions.length - 1].z - basePos.z
          ]}
          castShadow
        >
          <sphereGeometry args={[0.008, 12, 12]} />
          <meshStandardMaterial
            color="#5a8fcf"
            metalness={0.3}
            roughness={0.7}
            emissive="#2a4f7f"
            emissiveIntensity={0.2}
          />
        </mesh>
      )}
    </group>
  );
}

function ContactNormal({ position, normal }) {
  const length = 0.02;
  const angle = Math.atan2(normal.y, normal.x);

  return (
    <group position={[position.x, position.y, position.z]}>
      {/* Arrow shaft */}
      <mesh rotation={[0, 0, angle + Math.PI/2]}>
        <cylinderGeometry args={[0.0005, 0.0005, length, 4]} />
        <meshBasicMaterial color="#ffaa00" />
      </mesh>

      {/* Arrow head */}
      <mesh position={[normal.x * length, normal.y * length, normal.z * length]} rotation={[0, 0, angle - Math.PI/2]}>
        <coneGeometry args={[0.002, 0.005, 4]} />
        <meshBasicMaterial color="#ffaa00" />
      </mesh>
    </group>
  );
}

function TendonRouting({ jointAngles }) {
  const { couplingMatrix } = useStore();

  // Visualize tendon paths through hand
  const tendonPaths = useMemo(() => {
    const paths = [];
    const numActuators = couplingMatrix[0].length;

    for (let actuatorIdx = 0; actuatorIdx < numActuators; actuatorIdx++) {
      const path = [];

      // Find joints controlled by this actuator
      for (let jointIdx = 0; jointIdx < couplingMatrix.length; jointIdx++) {
        const coupling = couplingMatrix[jointIdx][actuatorIdx];

        if (Math.abs(coupling) > 0.1) {
          const fingerIdx = Math.floor(jointIdx / 4);
          const jointInFinger = jointIdx % 4;

          const basePos = Object.values(SHADOW_HAND_SPEC.basePositions)[fingerIdx];

          // Approximate joint position
          path.push({
            x: basePos.x + jointInFinger * 0.025,
            y: 0.01,
            z: basePos.z,
            coupling
          });
        }
      }

      if (path.length > 1) {
        paths.push(path);
      }
    }

    return paths;
  }, [couplingMatrix]);

  return (
    <group>
      {tendonPaths.map((path, pathIdx) => (
        <TendonPath key={pathIdx} path={path} color={getTendonColor(pathIdx)} />
      ))}
    </group>
  );
}

function TendonPath({ path, color }) {
  const points = path.map(p => new THREE.Vector3(p.x, p.y, p.z));
  const curve = new THREE.CatmullRomCurve3(points);
  const tubeGeometry = new THREE.TubeGeometry(curve, 20, 0.0008, 4, false);

  return (
    <mesh geometry={tubeGeometry}>
      <meshBasicMaterial color={color} transparent opacity={0.6} />
    </mesh>
  );
}

function getTendonColor(index) {
  const colors = ['#ff6b6b', '#4ecdc4', '#45b7d1', '#f7b731'];
  return colors[index % colors.length];
}

export default ShadowHand;
