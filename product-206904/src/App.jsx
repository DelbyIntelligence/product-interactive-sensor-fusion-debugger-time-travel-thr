import React, { useState, useEffect, useRef } from 'react';
import GloveSensorVisualization from './components/GloveSensorVisualization';
import SoftGripperVisualization from './components/SoftGripperVisualization';
import ControlPanel from './components/ControlPanel';
import MetricsDashboard from './components/MetricsDashboard';
import { GloveSensorSimulator } from './utils/sensorData';
import { ContactForcePredictor } from './utils/unetTransformer';
import { TopologyOptimizer, FEMSimulator } from './utils/softGripper';
import { DatasetGenerator } from './utils/datasetGenerator';
import './App.css';

function App() {
  // Simulation state
  const [isRunning, setIsRunning] = useState(false);
  const [currentTask, setCurrentTask] = useState('cable-insertion');
  const [sensorData, setSensorData] = useState(null);
  const [prediction, setPrediction] = useState(null);
  const [gripperMesh, setGripperMesh] = useState(null);
  const [chamberPressures, setChamberPressures] = useState([0, 0, 0]);
  const [optimizerProgress, setOptimizerProgress] = useState(null);
  const [datasetSize, setDatasetSize] = useState(null);

  // Refs for persistent objects
  const gloveSimRef = useRef(null);
  const predictorRef = useRef(null);
  const optimizerRef = useRef(null);
  const datasetGenRef = useRef(null);
  const simulatorRef = useRef(null);
  const animationFrameRef = useRef(null);
  const updateCounterRef = useRef(0);

  // Initialize systems
  useEffect(() => {
    gloveSimRef.current = new GloveSensorSimulator(currentTask);
    predictorRef.current = new ContactForcePredictor();
    optimizerRef.current = new TopologyOptimizer();
    datasetGenRef.current = new DatasetGenerator();

    // Initial sensor data
    const initialData = gloveSimRef.current.generateFrame();
    setSensorData(initialData);

    // Initialize gripper
    const mesh = optimizerRef.current.getMesh();
    setGripperMesh(mesh);
    simulatorRef.current = new FEMSimulator(mesh);

    return () => {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
    };
  }, []);

  // Main simulation loop
  useEffect(() => {
    if (!isRunning) return;

    let lastTime = performance.now();
    const targetFrameTime = 1000 / 30; // 30 FPS for visualization

    const animate = (currentTime) => {
      const deltaTime = currentTime - lastTime;

      if (deltaTime >= targetFrameTime) {
        // Generate sensor data at 100Hz (but render at 30 FPS)
        const framesPerUpdate = Math.floor(100 / 30);

        for (let i = 0; i < framesPerUpdate; i++) {
          // Update glove sensors
          const frame = gloveSimRef.current.generateFrame();

          // Update U-Net Transformer prediction
          const pred = predictorRef.current.update(frame.pressure);
          if (pred) {
            setPrediction(pred);
          }

          // Periodic topology optimization (every 10 updates)
          if (updateCounterRef.current % 10 === 0) {
            optimizerRef.current.setTarget(frame.pressure);
            const optResult = optimizerRef.current.optimize();
            setOptimizerProgress(optResult);

            // Update gripper mesh
            const updatedMesh = optimizerRef.current.getMesh();
            setGripperMesh(updatedMesh);
          }

          // Simulate gripper with pressure control
          // Map prediction to chamber pressures (simplified control policy)
          if (pred && pred.predictions.length > 0) {
            const avgForce = pred.predictions[0].reduce((a, b) => a + b, 0) / pred.predictions[0].length;
            const pressures = [
              avgForce * 0.3,
              avgForce * 0.5,
              avgForce * 0.2
            ];
            setChamberPressures(pressures);

            if (simulatorRef.current) {
              pressures.forEach((p, idx) => simulatorRef.current.setPressure(idx, p));
              for (let step = 0; step < 5; step++) {
                simulatorRef.current.step();
              }
            }
          }

          // Add to dataset
          const successLabel = pred ? pred.failureProbs[pred.failureProbs.length - 1] < 0.5 : true;
          datasetGenRef.current.addSample(
            frame,
            gripperMesh,
            {
              task: frame.task,
              chamberPressures: chamberPressures,
              contactForces: pred ? pred.predictions[0] : []
            },
            successLabel
          );

          updateCounterRef.current++;
        }

        // Update UI with latest frame
        const displayFrame = gloveSimRef.current.generateFrame();
        setSensorData(displayFrame);

        // Update dataset size
        setDatasetSize(datasetGenRef.current.getSize());

        lastTime = currentTime;
      }

      animationFrameRef.current = requestAnimationFrame(animate);
    };

    animationFrameRef.current = requestAnimationFrame(animate);

    return () => {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
    };
  }, [isRunning, gripperMesh, chamberPressures]);

  // Handle task change
  const handleTaskChange = (task) => {
    setCurrentTask(task);
    if (gloveSimRef.current) {
      gloveSimRef.current.setTask(task);
    }
  };

  // Handle reset
  const handleReset = () => {
    setIsRunning(false);

    if (gloveSimRef.current) gloveSimRef.current.reset();
    if (predictorRef.current) predictorRef.current.reset();
    if (optimizerRef.current) optimizerRef.current.reset();
    if (datasetGenRef.current) datasetGenRef.current.clear();
    if (simulatorRef.current) simulatorRef.current.reset();

    updateCounterRef.current = 0;

    const initialData = gloveSimRef.current.generateFrame();
    setSensorData(initialData);
    setPrediction(null);
    setOptimizerProgress(null);
    setDatasetSize(null);
    setChamberPressures([0, 0, 0]);

    // Reset gripper mesh
    const mesh = optimizerRef.current.getMesh();
    setGripperMesh(mesh);
  };

  // Handle dataset export
  const handleExportDataset = (format) => {
    if (datasetGenRef.current) {
      datasetGenRef.current.download(format);
    }
  };

  return (
    <div className="app">
      {/* Header */}
      <header className="app-header">
        <div className="header-content">
          <div className="logo">
            <div className="logo-icon">D</div>
            <div className="logo-text">
              <h1>Delby AI</h1>
              <p>Sensor Data Platform for Autonomous Vehicles</p>
            </div>
          </div>
          <div className="header-title">
            <h2 className="text-gradient">Tactile Cortex</h2>
            <p>Energy-Harvesting Smart Glove + Soft-Gripper Inverse Designer</p>
          </div>
        </div>
      </header>

      {/* Main content */}
      <main className="app-main">
        {/* Left sidebar - Controls */}
        <aside className="sidebar-left">
          <ControlPanel
            isRunning={isRunning}
            onToggleRunning={() => setIsRunning(!isRunning)}
            currentTask={currentTask}
            onTaskChange={handleTaskChange}
            onReset={handleReset}
            onExportDataset={handleExportDataset}
            datasetSize={datasetSize}
            modelInfo={predictorRef.current?.getModelInfo()}
            optimizerProgress={optimizerProgress}
          />
        </aside>

        {/* Center - 3D Visualizations */}
        <div className="visualization-container">
          {/* Top section */}
          <div className="vis-row">
            <div className="vis-panel glass">
              <div className="panel-header">
                <h3>Glove Sensor Telemetry</h3>
                <span className="panel-badge">16 Zones + 9-Axis IMU</span>
              </div>
              <div className="vis-content">
                <GloveSensorVisualization sensorData={sensorData} />
              </div>
            </div>

            <div className="vis-panel glass">
              <div className="panel-header">
                <h3>Soft Gripper Design</h3>
                <span className="panel-badge">FEM + SIMP Topology Optimization</span>
              </div>
              <div className="vis-content">
                <SoftGripperVisualization
                  mesh={gripperMesh}
                  chamberPressures={chamberPressures}
                  showForces={isRunning}
                />
              </div>
            </div>
          </div>

          {/* Bottom metrics */}
          <div className="vis-row">
            <MetricsDashboard
              sensorData={sensorData}
              prediction={prediction}
              energyData={sensorData?.energy}
            />
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="app-footer">
        <div className="footer-content">
          <div className="footer-section">
            <h4>Technology</h4>
            <ul>
              <li>Energy-harvesting piezoelectric sensors</li>
              <li>U-Net Transformer (45K params, 100x efficient)</li>
              <li>Neo-Hookean FEM simulation</li>
              <li>SIMP topology optimization</li>
            </ul>
          </div>
          <div className="footer-section">
            <h4>Output</h4>
            <ul>
              <li>Synchronized multi-modal dataset</li>
              <li>Real-time grasp failure prediction (200ms ahead)</li>
              <li>Optimal soft gripper geometries</li>
              <li>Physical AI training data</li>
            </ul>
          </div>
          <div className="footer-section">
            <h4>Applications</h4>
            <ul>
              <li>Manufacturing automation</li>
              <li>Deformable object manipulation</li>
              <li>Human demonstration capture</li>
              <li>Sim-to-real transfer</li>
            </ul>
          </div>
        </div>
        <div className="footer-bottom">
          <p>© 2026 Delby AI | Bridging Human Dexterity and Robot Deployment</p>
        </div>
      </footer>
    </div>
  );
}

export default App;
