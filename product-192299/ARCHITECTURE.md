# System Architecture

## 🏗️ High-Level Overview

```
┌─────────────────────────────────────────────────────────────────┐
│                    FLEXWEAVE STIFFNESS SCULPTOR                  │
│              Interactive Soft Robotics Gripper Design             │
└─────────────────────────────────────────────────────────────────┘
                                 │
                    ┌────────────┴────────────┐
                    │                         │
            ┌───────▼────────┐       ┌────────▼────────┐
            │   FRONTEND     │       │  PYTHON BACKEND │
            │   React + Vite │       │   (Optional)    │
            │   Three.js     │       │  FEniCS + PyTorch│
            └───────┬────────┘       └────────┬────────┘
                    │                         │
        ┌───────────┴───────────┐            │
        │                       │            │
┌───────▼────────┐     ┌────────▼────────┐  │
│ STIFFNESS      │────▶│ FEM SIMULATOR    │  │
│ PAINTER        │     │ Neo-Hookean      │  │
│ - Canvas       │     │ Pneumatic        │  │
│ - Presets      │     │ Deformation      │  │
└────────────────┘     └────────┬────────┘  │
                                │            │
                       ┌────────▼────────┐  │
                       │ RL ARENA        │◀─┘
                       │ PPO / SAC / TD3 │
                       │ Competition     │
                       └────────┬────────┘
                                │
                       ┌────────▼────────┐
                       │ DASHBOARD       │
                       │ Results         │
                       │ Comparison      │
                       └─────────────────┘
```

## 📦 Module Dependencies

```
App.jsx
 ├─ Navigation.jsx
 ├─ StiffnessPainter.jsx
 │   ├─ presets.js
 │   └─ colorMaps.js
 ├─ FEMVisualizer.jsx
 │   ├─ femSolver.js
 │   │   ├─ materialModels.js
 │   │   │   └─ mathUtils.js
 │   │   └─ meshGeneration.js
 │   └─ Three.js (Canvas, OrbitControls)
 ├─ RLArena.jsx
 │   ├─ rlAgents.js (PPO, SAC, TD3)
 │   │   └─ mathUtils.js
 │   ├─ physicsEngine.js (PBD, GraspEnvironment)
 │   │   └─ meshGeneration.js
 │   └─ presets.js (scenarios)
 └─ Dashboard.jsx
     ├─ colorMaps.js
     └─ All previous results
```

## 🔄 Data Flow

### 1. Stiffness Design Phase
```
User Interaction
      │
      ├─ Canvas painting
      ├─ Brush parameters
      └─ Preset selection
      │
      ▼
Stiffness Map (32×32 array)
      │ values in [0, 1]
      │ mapped to Young's modulus
      │
      ▼
VariableStiffnessMaterial
      │ spatially-varying E
      │
      ▼
Pass to FEM Solver
```

### 2. FEM Simulation Phase
```
Stiffness Map + Mesh
      │
      ▼
generateGripperMesh()
      │ creates tetrahedral mesh
      │ ~5000 elements
      │
      ▼
FEMSolver.initialize()
      │ compute rest volumes
      │ set initial conditions
      │
      ▼
FEMSolver.step() [×100 steps]
      │
      ├─ Compute elastic forces (Neo-Hookean)
      │   F → P → forces
      │
      ├─ Add pneumatic pressure forces
      │   p × area × normal
      │
      ├─ Add gravity
      │
      ├─ Time integration (semi-implicit Euler)
      │   v += a × dt
      │   x += v × dt
      │
      └─ Compute metrics
          (strain, energy)
      │
      ▼
Deformed Mesh + History
```

### 3. RL Training Phase
```
Gripper Mesh + Task Scenario
      │
      ▼
GraspEnvironment
      │ object mesh (cable/gasket/fabric)
      │ PBD solver
      │
      ▼
Initialize 3 Agents (PPO, SAC, TD3)
      │ neural networks (2 layers)
      │ optimizers
      │
      ▼
Training Loop [50 episodes × 100 steps]
      │
      ├─ For each agent:
      │   │
      │   ├─ state = env.reset()
      │   │
      │   ├─ action = agent.selectAction(state)
      │   │   └─ forward pass through policy network
      │   │
      │   ├─ next_state, reward, done = env.step(action)
      │   │   │
      │   │   ├─ PBD simulation
      │   │   │   ├─ distance constraints
      │   │   │   └─ bending constraints
      │   │   │
      │   │   └─ compute damage score
      │   │       (avg strain + max strain + concentration)
      │   │
      │   └─ agent.update(batch)
      │       └─ gradient descent on loss
      │
      └─ Record metrics
          (reward, damage, success)
      │
      ▼
Training Results + Loss Curves
```

### 4. Dashboard Phase
```
All Previous Results
      │
      ├─ Stiffness Map
      ├─ FEM Metrics
      └─ RL Training Data
      │
      ▼
Visualization & Analysis
      │
      ├─ Stiffness preview (canvas)
      ├─ Comparison charts
      ├─ Loss curves
      └─ Results table
```

## 🧮 Algorithm Pipeline

### FEM Solver (Neo-Hookean)

```
1. Deformation Gradient
   F = ∂x/∂X (current to rest)

2. Right Cauchy-Green Tensor
   C = F^T F

3. Invariants
   I₁ = tr(C)
   J = det(F)

4. Strain Energy
   W = (μ/2)(I₁ - 3) - μ ln(J) + (λ/2)(ln(J))²

5. Stress Tensor
   P = ∂W/∂F = μ(F - F^(-T)) + λ ln(J) F^(-T)

6. Forces
   f = -∫ P : ∇φ dV  (weak form)

7. Time Integration
   v^(n+1) = v^n + dt × f/m
   x^(n+1) = x^n + dt × v^(n+1)
```

### PBD Solver

```
1. External Forces
   v += dt × (f_gravity + f_external) / m

2. Predict Positions
   x* = x + dt × v

3. Constraint Projection (iterate 5×)
   For each constraint:
     compute C (distance or bending)
     compute correction Δx
     x += Δx

4. Update Velocities
   v = (x - x_prev) / dt

5. Collision Response
   if y < ground: y = ground, v_y = 0
```

### PPO Algorithm

```
1. Collect Trajectories
   for t in episode:
     a_t = π(s_t) + noise
     s_(t+1), r_t ~ env.step(a_t)

2. Compute Advantages
   A_t = ∑ γ^k δ_(t+k)
   where δ_t = r_t + γV(s_(t+1)) - V(s_t)

3. Update Policy
   L = E[min(r(θ)A, clip(r(θ), 1-ε, 1+ε)A)]
   where r(θ) = π_new(a|s) / π_old(a|s)

4. Update Value Function
   L_v = E[(V(s) - target)²]
```

## 🎨 Rendering Pipeline

```
Three.js Scene
      │
      ├─ Camera (perspective, orbit controls)
      │
      ├─ Lights
      │   ├─ Ambient (0.5 intensity)
      │   ├─ Directional (1.0 intensity)
      │   └─ Point (0.5 intensity)
      │
      ├─ Gripper Mesh
      │   ├─ BufferGeometry
      │   │   ├─ positions (from FEM nodes)
      │   │   └─ indices (from elements)
      │   │
      │   └─ MeshStandardMaterial
      │       ├─ color (strain-mapped)
      │       └─ opacity (0.8)
      │
      └─ Grid
          └─ Infinite grid helper
```

## 💾 State Management

```javascript
App.jsx (main state)
├─ currentPage: 'painter' | 'fem' | 'arena' | 'dashboard'
├─ stiffnessMap: number[][] (32×32)
├─ simulationResults: {
│     mesh: { nodes, elements },
│     history: [...],
│     finalMetrics: { strain, energy }
│  }
└─ trainingResults: {
      agents: [PPO, SAC, TD3],
      metrics: { episode, reward, damage, success },
      history: [...]
   }
```

## 🔌 Extension Points

### Add New Material Model
```javascript
// In materialModels.js
export class MooneyRivlinMaterial {
  computeStrainEnergy(F) {
    // W = C₁(I₁ - 3) + C₂(I₂ - 3) + ...
  }
}
```

### Add New RL Algorithm
```javascript
// In rlAgents.js
export class DDPGAgent extends RLAgent {
  selectAction(state) { ... }
  update(batch) { ... }
}
```

### Add New Task Scenario
```javascript
// In presets.js
export const TASK_SCENARIOS = [
  // ...
  {
    id: 'wire_harness',
    objectType: 'cable',
    difficulty: 'extreme',
    numCables: 8
  }
]
```

## 📊 Performance Characteristics

| Component | Time | Memory | Notes |
|-----------|------|--------|-------|
| Mesh Generation | ~50ms | 5 MB | 8³ resolution |
| FEM Step | ~20ms | - | Per iteration |
| RL Forward Pass | ~5ms | - | Per action |
| RL Update | ~50ms | - | Per batch |
| Rendering | 60 FPS | - | Three.js |

## 🔐 Data Types

```typescript
// Type definitions (conceptual)

interface StiffnessMap {
  values: number[][]  // [0, 1] range
  resolution: number  // 32
}

interface Mesh {
  nodes: Array<{
    pos: Vector3
    restPos: Vector3
    velocity: Vector3
    force: Vector3
    mass: number
    fixed: boolean
  }>
  elements: Array<{
    nodes: [number, number, number, number]  // tet indices
  }>
}

interface FEMMetrics {
  avgStrain: number
  maxStrain: number
  totalEnergy: number
  pressure: number
}

interface RLMetrics {
  episode: number
  avgReward: number
  avgDamage: number
  successRate: number
}
```

---

**This architecture enables:**
- ✅ Interactive real-time design
- ✅ Physically accurate simulation
- ✅ Competitive RL training
- ✅ Comprehensive analysis
- ✅ Easy extensibility
