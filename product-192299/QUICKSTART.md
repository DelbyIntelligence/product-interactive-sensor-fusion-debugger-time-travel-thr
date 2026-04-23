# Quick Start Guide

## 🚀 Get Running in 3 Steps

### 1. Install Dependencies
```bash
npm install
```

### 2. Start Development Server
```bash
npm run dev
```

Open http://localhost:3000 in your browser.

### 3. Build for Production
```bash
npm run build
```

Output in `dist/` directory.

## 📖 User Workflow

### Step 1: Design Gripper (Stiffness Painter)
1. Click and drag to paint stiffness on the gripper surface
2. Darker = softer (10 kPa), Brighter = stiffer (1 MPa)
3. Try presets: gradient, fingertips, radial, chambers
4. Adjust brush size and strength
5. Click **"Proceed to FEM Simulation"**

### Step 2: Simulate Deformation (FEM Visualizer)
1. Set target pneumatic pressure (0-50 kPa)
2. Click **"Start Simulation"** to see gripper deform
3. Watch real-time FEM solve with Neo-Hookean material
4. Observe strain metrics and energy
5. Use mouse to rotate 3D view
6. Simulation automatically proceeds to RL Arena

### Step 3: Train RL Policies (RL Arena)
1. Select task scenario (cable/gasket/fabric)
2. Click **"Start Training"** to launch three RL agents
3. Watch PPO, SAC, and TD3 compete
4. Observe loss curves in real-time
5. See which algorithm achieves lowest damage score
6. Automatically proceeds to Dashboard

### Step 4: Analyze Results (Dashboard)
1. View winner statistics
2. Compare all three algorithms
3. See stiffness map, FEM results, RL metrics
4. Review detailed results table
5. Click **"Start New Design"** to iterate

## 🎮 Controls

### Stiffness Painter
- **Left Click + Drag**: Paint to increase stiffness
- **Brush Size Slider**: Adjust brush radius (1-10)
- **Brush Strength Slider**: Adjust paint intensity (0.1-1.0)
- **Preset Buttons**: Apply predefined patterns

### FEM Visualizer
- **Mouse Drag**: Rotate 3D view
- **Scroll**: Zoom in/out
- **Pressure Slider**: Set target pressure (10-50 kPa)
- **Start/Pause**: Control simulation
- **Reset**: Return to initial state

### RL Arena
- **Task Dropdown**: Choose object type and difficulty
- **Start Training**: Begin RL competition
- **Stop**: Halt training early

## 📊 Understanding the Results

### FEM Metrics
- **Avg Strain**: Mean deformation across all nodes
- **Max Strain**: Largest deformation (potential failure point)
- **Total Energy**: Strain energy stored in gripper

### RL Metrics
- **Avg Reward**: Higher = better performance (less damage)
- **Avg Damage**: Lower = less damage to handled object
- **Success Rate**: Percentage of successful grasps
- **Sample Efficiency**: How quickly algorithm learns

## 🎯 Design Tips

### For Soft Grasping (cables, fabric)
- Use **soft fingertips** preset
- Lower stiffness at contact regions
- Higher stiffness for structural support

### For Firm Grasping (rigid parts)
- Use **gradient** or **radial** preset
- Increase overall stiffness
- Maintain soft compliance at tips

### For Multi-Object Handling
- Use **chambers** preset
- Allows independent pressure control
- Better adaptability

## 🔧 Customization

### Adjust Resolution
In `StiffnessPainter.jsx`:
```javascript
const [resolution, setResolution] = useState(32) // Change to 16, 32, 64
```

### Change Material Properties
In `src/data/materialProperties.js`:
```javascript
export const SOFT_MATERIALS = {
  silicone_soft: {
    youngsModulus: 68000, // Modify Pa values
    // ...
  }
}
```

### Add New RL Algorithm
In `src/algorithms/rlAgents.js`:
```javascript
export class NewAgent extends RLAgent {
  // Implement selectAction() and update()
}
```

Then add to `RLArena.jsx`:
```javascript
setAgents([
  { agent: new PPOAgent(...), color: AGENT_COLORS.PPO },
  { agent: new SACAgent(...), color: AGENT_COLORS.SAC },
  { agent: new TD3Agent(...), color: AGENT_COLORS.TD3 },
  { agent: new NewAgent(...), color: '#ff0000' } // Add here
])
```

## 🐛 Troubleshooting

### Build fails
```bash
rm -rf node_modules package-lock.json
npm install
npm run build
```

### Simulation too slow
- Reduce mesh resolution in `generateGripperMesh(8)` → `generateGripperMesh(6)`
- Reduce RL episodes in `RLArena.jsx`

### Canvas not drawing
- Check browser console for errors
- Ensure canvas element has correct dimensions
- Verify mouse event handlers are attached

## 📚 Learn More

### Mathematical Background
- **FEM**: "Finite Element Analysis" by Zienkiewicz & Taylor
- **Neo-Hookean**: "Nonlinear Solid Mechanics" by Holzapfel
- **PBD**: "Position Based Dynamics" by Müller et al.
- **PPO**: Schulman et al., 2017
- **SAC**: Haarnoja et al., 2018
- **TD3**: Fujimoto et al., 2018

### Related Projects
- FEniCS: Open-source FEM solver
- MuJoCo: Physics simulation for robotics
- Stable Baselines3: RL implementations
- TetWild: Tetrahedral mesh generation

## 🤝 Contributing

This is a competition demo project. For production use:
1. Replace JavaScript FEM with FEniCS (Python)
2. Use PyTorch for RL training
3. Connect to real robot via ROS
4. Add camera-based state estimation

## 📧 Support

Built by Delby AI for robotics competitions.
Questions? Check the README.md and PROJECT_SUMMARY.md.

---

**Happy Gripper Designing! 🤖**
