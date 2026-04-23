import { Routes, Route } from 'react-router-dom'
import Layout from './components/Layout'
import Landing from './pages/Landing'
import Dashboard from './pages/Dashboard'
import TimeTravel from './pages/TimeTravel'
import TrainingMonitor from './pages/TrainingMonitor'
import InferencePlayground from './pages/InferencePlayground'
import Documentation from './pages/Documentation'

function App() {
  return (
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route element={<Layout />}>
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/time-travel" element={<TimeTravel />} />
        <Route path="/training" element={<TrainingMonitor />} />
        <Route path="/inference" element={<InferencePlayground />} />
        <Route path="/docs" element={<Documentation />} />
      </Route>
    </Routes>
  )
}

export default App
