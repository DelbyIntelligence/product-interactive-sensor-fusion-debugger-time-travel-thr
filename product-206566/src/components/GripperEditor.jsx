/**
 * Interactive gripper topology editor with Bézier curve controls
 */

import { useRef, useEffect, useState, useCallback } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls, Line, Html } from '@react-three/drei';
import * as THREE from 'three';
import useStore from '../store/useStore';
import { generateBezierCurve } from '../algorithms/geometryUtils';

function GripperVisualization() {
  const gripperParams = useStore((state) => state.gripperParams);
  const updateControlPoint = useStore((state) => state.updateControlPoint);
  const [dragging, setDragging] = useState(null);
  const { camera, gl } = useThree();

  const curvePoints = generateBezierCurve(gripperParams.controlPoints, 50);

  const handlePointerDown = (index) => {
    setDragging(index);
  };

  const handlePointerUp = useCallback(() => {
    setDragging(null);
  }, []);

  const handlePointerMove = useCallback((event) => {
    if (dragging !== null) {
      const point = gripperParams.controlPoints[dragging];
      // Update based on mouse movement (simplified)
      const newX = point[0] + event.movementX * 0.05;
      const newY = point[1] - event.movementY * 0.05;
      updateControlPoint(dragging, newX, newY);
    }
  }, [dragging, gripperParams, updateControlPoint]);

  useEffect(() => {
    if (dragging !== null) {
      gl.domElement.addEventListener('pointermove', handlePointerMove);
      gl.domElement.addEventListener('pointerup', handlePointerUp);
      return () => {
        gl.domElement.removeEventListener('pointermove', handlePointerMove);
        gl.domElement.removeEventListener('pointerup', handlePointerUp);
      };
    }
  }, [dragging, gl.domElement, handlePointerMove, handlePointerUp]);

  return (
    <group>
      {/* Left gripper finger */}
      <group position={[-gripperParams.fingerSpacing / 2, 0, 0]}>
        {/* Curve */}
        <Line
          points={curvePoints.map(([x, y]) => [x, y, 0])}
          color="#00d4ff"
          lineWidth={3}
        />

        {/* Filled shape */}
        <mesh>
          <extrudeGeometry
            args={[
              new THREE.Shape(curvePoints.map(([x, y]) => new THREE.Vector2(x, y))),
              { depth: gripperParams.fingerWidth, bevelEnabled: false }
            ]}
          />
          <meshStandardMaterial
            color="#00d4ff"
            transparent
            opacity={0.3}
            side={THREE.DoubleSide}
          />
        </mesh>

        {/* Control points */}
        {gripperParams.controlPoints.map((point, i) => (
          <mesh
            key={i}
            position={[point[0], point[1], 0]}
            onPointerDown={() => handlePointerDown(i)}
          >
            <sphereGeometry args={[0.2, 16, 16]} />
            <meshStandardMaterial color={dragging === i ? "#ff00ff" : "#7c3aed"} />
            <Html distanceFactor={10}>
              <div style={{
                background: 'rgba(0, 0, 0, 0.8)',
                color: '#00d4ff',
                padding: '2px 6px',
                borderRadius: '4px',
                fontSize: '10px',
                whiteSpace: 'nowrap'
              }}>
                P{i}
              </div>
            </Html>
          </mesh>
        ))}

        {/* Control polygon */}
        <Line
          points={gripperParams.controlPoints.map(([x, y]) => [x, y, 0])}
          color="#7c3aed"
          lineWidth={1}
          dashed
          dashScale={2}
        />
      </group>

      {/* Right gripper finger (mirrored) */}
      <group position={[gripperParams.fingerSpacing / 2, 0, 0]} rotation={[0, 0, Math.PI]}>
        <Line
          points={curvePoints.map(([x, y]) => [x, y, 0])}
          color="#00d4ff"
          lineWidth={3}
        />
        <mesh>
          <extrudeGeometry
            args={[
              new THREE.Shape(curvePoints.map(([x, y]) => new THREE.Vector2(x, y))),
              { depth: gripperParams.fingerWidth, bevelEnabled: false }
            ]}
          />
          <meshStandardMaterial
            color="#00d4ff"
            transparent
            opacity={0.3}
            side={THREE.DoubleSide}
          />
        </mesh>
      </group>

      {/* Base platform */}
      <mesh position={[0, -0.5, 0]}>
        <boxGeometry args={[gripperParams.fingerSpacing + 2, 0.5, gripperParams.fingerWidth]} />
        <meshStandardMaterial color="#2d3748" />
      </mesh>

      {/* Grid */}
      <gridHelper args={[20, 20, '#2d3748', '#1a1f3a']} />
    </group>
  );
}

export default function GripperEditor() {
  return (
    <div style={{ width: '100%', height: '100%', position: 'relative' }}>
      <Canvas camera={{ position: [10, 10, 10], fov: 50 }}>
        <ambientLight intensity={0.5} />
        <directionalLight position={[10, 10, 5]} intensity={0.8} />
        <pointLight position={[-10, -10, -5]} intensity={0.3} />
        <GripperVisualization />
        <OrbitControls />
      </Canvas>
    </div>
  );
}
