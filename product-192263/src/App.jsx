import React, { useEffect } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls, Grid, Environment } from '@react-three/drei';
import useStore from './store';
import ShadowHand from './components/ShadowHand';
import ConnectorObject from './components/ConnectorObject';
import ManipulabilityViz from './components/ManipulabilityViz';
import GraspQualityPanel from './components/GraspQualityPanel';
import CouplingControlPanel from './components/CouplingControlPanel';
import Sim2RealPanel from './components/Sim2RealPanel';
import ConnectorLibrary from './components/ConnectorLibrary';
import Header from './components/Header';
import {
  ferrariCannyQuality,
  checkForceClosure,
  computeManipulabilityEllipsoid,
  predictGraspSuccess
} from './utils/graspQuality';
import { computeContactPoints } from './utils/kinematics';
import './App.css';

function App() {
  const {
    jointAngles,
    selectedConnector,
    couplingMatrix,
    couplingArchitecture,
    updateGraspMetrics,
    updateSim2RealMetrics,
    activeTab,
    showManipulabilityEllipsoid
  } = useStore();

  // Compute grasp quality metrics whenever hand configuration changes
  useEffect(() => {
    // Compute contact points
    const contacts = computeContactPoints(jointAngles, selectedConnector.geometry);
    const contactPositions = contacts.map(c => c.position);
    const contactNormals = contacts.map(c => c.normal);

    if (contacts.length > 0) {
      // Ferrari-Canny grasp quality
      const quality = ferrariCannyQuality(contactPositions, contactNormals, 0.5);

      // Force closure check
      const forceClosure = checkForceClosure(contactPositions, contactNormals, 0.5);

      // Manipulability ellipsoid
      const manipulability = computeManipulabilityEllipsoid(jointAngles, couplingMatrix);

      updateGraspMetrics({
        quality,
        forceClosure,
        contactPoints: contacts,
        manipulability
      });

      // Predict sim2real success
      const prediction = predictGraspSuccess(
        quality,
        contactPositions,
        selectedConnector.geometry,
        couplingArchitecture
      );

      updateSim2RealMetrics(prediction);
    } else {
      updateGraspMetrics({
        quality: 0,
        forceClosure: false,
        contactPoints: [],
        manipulability: null
      });

      updateSim2RealMetrics({
        simProbability: 0,
        realProbability: 0,
        gap: 0
      });
    }
  }, [jointAngles, selectedConnector, couplingMatrix, couplingArchitecture]);

  return (
    <div className="app">
      <Header />

      <div className="main-container">
        {/* 3D Viewport */}
        <div className="viewport">
          <Canvas
            camera={{ position: [0.3, 0.2, 0.4], fov: 50 }}
            gl={{ antialias: true, alpha: false }}
          >
            <color attach="background" args={['#0a0e1a']} />

            <ambientLight intensity={0.4} />
            <directionalLight position={[5, 5, 5]} intensity={0.8} castShadow />
            <directionalLight position={[-5, 3, -5]} intensity={0.3} />
            <pointLight position={[0, 0.2, 0]} intensity={0.5} color="#4f9eff" />

            <ShadowHand />
            <ConnectorObject />

            {showManipulabilityEllipsoid && <ManipulabilityViz />}

            <Grid
              args={[1, 1]}
              cellSize={0.05}
              cellThickness={0.5}
              cellColor="#1a2332"
              sectionSize={0.2}
              sectionThickness={1}
              sectionColor="#2a3342"
              fadeDistance={1.5}
              fadeStrength={1}
              followCamera={false}
              infiniteGrid={true}
              position={[0, -0.05, 0]}
            />

            <OrbitControls
              enablePan={true}
              enableZoom={true}
              enableRotate={true}
              minDistance={0.2}
              maxDistance={2}
              target={[0, 0.1, 0]}
            />

            <Environment preset="city" />
          </Canvas>

          {/* Viewport Overlays */}
          <div className="viewport-overlay">
            <div className="viewport-info">
              <div className="info-badge">
                <span className="info-label">Architecture:</span>
                <span className="info-value">{couplingArchitecture.toUpperCase()}</span>
              </div>
              <div className="info-badge">
                <span className="info-label">Connector:</span>
                <span className="info-value">{selectedConnector.name}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Control Panels */}
        <div className="control-panels">
          <div className="tab-buttons">
            <button
              className={activeTab === 'grasp' ? 'active' : ''}
              onClick={() => useStore.setState({ activeTab: 'grasp' })}
            >
              Grasp Quality
            </button>
            <button
              className={activeTab === 'coupling' ? 'active' : ''}
              onClick={() => useStore.setState({ activeTab: 'coupling' })}
            >
              Coupling Matrix
            </button>
            <button
              className={activeTab === 'sim2real' ? 'active' : ''}
              onClick={() => useStore.setState({ activeTab: 'sim2real' })}
            >
              Sim2Real
            </button>
            <button
              className={activeTab === 'library' ? 'active' : ''}
              onClick={() => useStore.setState({ activeTab: 'library' })}
            >
              Connector Library
            </button>
          </div>

          <div className="panel-content">
            {activeTab === 'grasp' && <GraspQualityPanel />}
            {activeTab === 'coupling' && <CouplingControlPanel />}
            {activeTab === 'sim2real' && <Sim2RealPanel />}
            {activeTab === 'library' && <ConnectorLibrary />}
          </div>
        </div>
      </div>
    </div>
  );
}

export default App;
