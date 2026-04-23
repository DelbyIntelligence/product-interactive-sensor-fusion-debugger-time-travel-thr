/**
 * Simulation Engine Hook
 * Orchestrates camera simulation and telemetry processing
 */

import { useEffect, useRef } from 'react';
import { useStore } from '../store/useStore';
import { CameraSimulator, GameEvent } from '../utils/cameraSimulator';
import { TelemetryProcessor } from '../utils/telemetryProcessor';

export function useSimulation() {
  const isPlaying = useStore(state => state.isPlaying);
  const currentTime = useStore(state => state.currentTime);
  const setCurrentTime = useStore(state => state.setCurrentTime);
  const setGameEvents = useStore(state => state.setGameEvents);
  const setRawTelemetry = useStore(state => state.setRawTelemetry);
  const setProcessedTelemetry = useStore(state => state.setProcessedTelemetry);
  const setStatistics = useStore(state => state.setStatistics);

  const simulatorRef = useRef<CameraSimulator>();
  const processorRef = useRef<TelemetryProcessor>();
  const gameEventsRef = useRef<GameEvent[]>([]);
  const animationFrameRef = useRef<number>();
  const lastUpdateRef = useRef<number>(0);

  // Initialize simulation
  useEffect(() => {
    simulatorRef.current = new CameraSimulator();
    processorRef.current = new TelemetryProcessor();

    // Generate game events for 60 seconds
    gameEventsRef.current = CameraSimulator.generateGameEvents(60000);
    setGameEvents(gameEventsRef.current);

    // Start at time 0
    lastUpdateRef.current = Date.now();

    return () => {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
    };
  }, [setGameEvents]);

  // Animation loop
  useEffect(() => {
    const animate = () => {
      if (isPlaying) {
        const now = Date.now();
        const deltaTime = now - lastUpdateRef.current;
        lastUpdateRef.current = now;

        // Update simulation time (real-time playback)
        const newTime = (currentTime + deltaTime) % 60000; // Loop after 60 seconds
        setCurrentTime(newTime);

        // Generate telemetry frame
        if (simulatorRef.current && processorRef.current) {
          const rawTelemetry = simulatorRef.current.generateFrame(
            gameEventsRef.current,
            newTime
          );
          setRawTelemetry(rawTelemetry);

          // Process telemetry
          const processedTelemetry = processorRef.current.process(rawTelemetry);
          setProcessedTelemetry(processedTelemetry);

          // Update statistics every 10 frames
          if (Math.floor(newTime / 33) % 10 === 0) {
            const stats = processorRef.current.getStatistics();
            setStatistics(stats);
          }
        }
      }

      animationFrameRef.current = requestAnimationFrame(animate);
    };

    animationFrameRef.current = requestAnimationFrame(animate);

    return () => {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
    };
  }, [
    isPlaying,
    currentTime,
    setCurrentTime,
    setRawTelemetry,
    setProcessedTelemetry,
    setStatistics
  ]);

  // Generate initial frame
  useEffect(() => {
    if (simulatorRef.current && processorRef.current && currentTime === 0) {
      const rawTelemetry = simulatorRef.current.generateFrame(gameEventsRef.current, 0);
      setRawTelemetry(rawTelemetry);

      const processedTelemetry = processorRef.current.process(rawTelemetry);
      setProcessedTelemetry(processedTelemetry);

      const stats = processorRef.current.getStatistics();
      setStatistics(stats);
    }
  }, [currentTime, setRawTelemetry, setProcessedTelemetry, setStatistics]);
}
