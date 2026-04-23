/**
 * 3D Stadium Visualization with Camera Positions and FOV
 */

import { Canvas } from '@react-three/fiber';
import { OrbitControls, Grid, Text, Line } from '@react-three/drei';
import { useStore } from '../store/useStore';
import * as THREE from 'three';

// Camera frustum visualization
function CameraFrustum({ telemetry, selected, onClick }: any) {
  const { position, pan, tilt, zoom } = telemetry;

  // Calculate FOV from zoom (inverse relationship)
  const fov = 60 / (zoom / 20); // Larger zoom = smaller FOV
  const aspect = 16 / 9;
  const near = 1;
  const far = 30;

  // Calculate camera rotation from pan/tilt
  const rotation = [
    THREE.MathUtils.degToRad(-tilt),
    THREE.MathUtils.degToRad(pan),
    0
  ] as [number, number, number];

  // Color based on selection
  const color = selected ? '#00ff00' : '#3b82f6';
  const opacity = selected ? 0.6 : 0.3;

  return (
    <group position={position} rotation={rotation} onClick={onClick}>
      {/* Camera body */}
      <mesh>
        <boxGeometry args={[0.5, 0.3, 0.8]} />
        <meshStandardMaterial color={color} />
      </mesh>

      {/* FOV indicator lines */}
      <group>
        {/* Near plane */}
        <Line
          points={[
            [-Math.tan(THREE.MathUtils.degToRad(fov / 2)) * near * aspect, Math.tan(THREE.MathUtils.degToRad(fov / 2)) * near, -near],
            [Math.tan(THREE.MathUtils.degToRad(fov / 2)) * near * aspect, Math.tan(THREE.MathUtils.degToRad(fov / 2)) * near, -near],
            [Math.tan(THREE.MathUtils.degToRad(fov / 2)) * near * aspect, -Math.tan(THREE.MathUtils.degToRad(fov / 2)) * near, -near],
            [-Math.tan(THREE.MathUtils.degToRad(fov / 2)) * near * aspect, -Math.tan(THREE.MathUtils.degToRad(fov / 2)) * near, -near],
            [-Math.tan(THREE.MathUtils.degToRad(fov / 2)) * near * aspect, Math.tan(THREE.MathUtils.degToRad(fov / 2)) * near, -near],
          ]}
          color={color}
          lineWidth={1}
        />

        {/* Far plane (smaller visualization)  */}
        <Line
          points={[
            [-Math.tan(THREE.MathUtils.degToRad(fov / 2)) * (far * 0.3) * aspect, Math.tan(THREE.MathUtils.degToRad(fov / 2)) * (far * 0.3), -(far * 0.3)],
            [Math.tan(THREE.MathUtils.degToRad(fov / 2)) * (far * 0.3) * aspect, Math.tan(THREE.MathUtils.degToRad(fov / 2)) * (far * 0.3), -(far * 0.3)],
            [Math.tan(THREE.MathUtils.degToRad(fov / 2)) * (far * 0.3) * aspect, -Math.tan(THREE.MathUtils.degToRad(fov / 2)) * (far * 0.3), -(far * 0.3)],
            [-Math.tan(THREE.MathUtils.degToRad(fov / 2)) * (far * 0.3) * aspect, -Math.tan(THREE.MathUtils.degToRad(fov / 2)) * (far * 0.3), -(far * 0.3)],
            [-Math.tan(THREE.MathUtils.degToRad(fov / 2)) * (far * 0.3) * aspect, Math.tan(THREE.MathUtils.degToRad(fov / 2)) * (far * 0.3), -(far * 0.3)],
          ]}
          color={color}
          lineWidth={1}
          opacity={0.5}
        />

        {/* Connecting lines */}
        <Line points={[[0, 0, 0], [-Math.tan(THREE.MathUtils.degToRad(fov / 2)) * (far * 0.3) * aspect, Math.tan(THREE.MathUtils.degToRad(fov / 2)) * (far * 0.3), -(far * 0.3)]]} color={color} lineWidth={0.5} opacity={opacity} />
        <Line points={[[0, 0, 0], [Math.tan(THREE.MathUtils.degToRad(fov / 2)) * (far * 0.3) * aspect, Math.tan(THREE.MathUtils.degToRad(fov / 2)) * (far * 0.3), -(far * 0.3)]]} color={color} lineWidth={0.5} opacity={opacity} />
        <Line points={[[0, 0, 0], [Math.tan(THREE.MathUtils.degToRad(fov / 2)) * (far * 0.3) * aspect, -Math.tan(THREE.MathUtils.degToRad(fov / 2)) * (far * 0.3), -(far * 0.3)]]} color={color} lineWidth={0.5} opacity={opacity} />
        <Line points={[[0, 0, 0], [-Math.tan(THREE.MathUtils.degToRad(fov / 2)) * (far * 0.3) * aspect, -Math.tan(THREE.MathUtils.degToRad(fov / 2)) * (far * 0.3), -(far * 0.3)]]} color={color} lineWidth={0.5} opacity={opacity} />
      </group>

      {/* Camera ID label */}
      <Text
        position={[0, 1, 0]}
        fontSize={0.5}
        color={color}
        anchorX="center"
        anchorY="middle"
      >
        {telemetry.id}
      </Text>
    </group>
  );
}

// Football field
function Field() {
  return (
    <group>
      {/* Field surface */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 50]}>
        <planeGeometry args={[53.3, 120]} />
        <meshStandardMaterial color="#2d5016" />
      </mesh>

      {/* Yard lines */}
      {Array.from({ length: 11 }, (_, i) => i * 10).map(yard => (
        <Line
          key={yard}
          points={[[-25, 0.01, yard], [25, 0.01, yard]]}
          color="#ffffff"
          lineWidth={yard % 50 === 0 ? 2 : 1}
        />
      ))}

      {/* Hash marks */}
      {Array.from({ length: 120 }, (_, i) => i).map(yard => (
        <group key={`hash-${yard}`}>
          <Line points={[[-1, 0.01, yard], [1, 0.01, yard]]} color="#ffffff" lineWidth={0.5} />
        </group>
      ))}

      {/* End zones */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -5]}>
        <planeGeometry args={[53.3, 10]} />
        <meshStandardMaterial color="#1e3a8a" />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 115]}>
        <planeGeometry args={[53.3, 10]} />
        <meshStandardMaterial color="#1e3a8a" />
      </mesh>

      {/* Goal posts */}
      <group position={[0, 0, 0]}>
        <mesh position={[0, 5, 0]}>
          <cylinderGeometry args={[0.1, 0.1, 10]} />
          <meshStandardMaterial color="#ffff00" />
        </mesh>
        <mesh position={[-9.1, 10, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.1, 0.1, 18.2]} />
          <meshStandardMaterial color="#ffff00" />
        </mesh>
      </group>
      <group position={[0, 0, 110]}>
        <mesh position={[0, 5, 0]}>
          <cylinderGeometry args={[0.1, 0.1, 10]} />
          <meshStandardMaterial color="#ffff00" />
        </mesh>
        <mesh position={[-9.1, 10, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.1, 0.1, 18.2]} />
          <meshStandardMaterial color="#ffff00" />
        </mesh>
      </group>
    </group>
  );
}

export function Stadium3D() {
  const rawTelemetry = useStore(state => state.rawTelemetry);
  const selectedCamera = useStore(state => state.selectedCamera);
  const setSelectedCamera = useStore(state => state.setSelectedCamera);

  return (
    <div style={{ width: '100%', height: '100%', background: '#0a0a0a' }}>
      <Canvas
        camera={{ position: [60, 40, 50], fov: 50 }}
        shadows
      >
        <ambientLight intensity={0.5} />
        <directionalLight position={[50, 50, 25]} intensity={1} castShadow />
        <pointLight position={[0, 20, 50]} intensity={0.5} />

        <Field />

        {/* Render all cameras */}
        {rawTelemetry.map((telem) => (
          <CameraFrustum
            key={telem.id}
            telemetry={telem}
            selected={telem.id === selectedCamera}
            onClick={() => setSelectedCamera(telem.id === selectedCamera ? null : telem.id)}
          />
        ))}

        <Grid
          args={[200, 200]}
          cellSize={5}
          cellThickness={0.5}
          cellColor="#404040"
          sectionSize={10}
          sectionThickness={1}
          sectionColor="#606060"
          fadeDistance={100}
          fadeStrength={1}
          followCamera={false}
          position={[0, -0.01, 50]}
        />

        <OrbitControls
          makeDefault
          minPolarAngle={0}
          maxPolarAngle={Math.PI / 2}
          enableDamping
          dampingFactor={0.05}
        />
      </Canvas>
    </div>
  );
}
