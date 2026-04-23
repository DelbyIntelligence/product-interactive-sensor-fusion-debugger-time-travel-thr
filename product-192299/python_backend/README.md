# Python Backend for FEM & RL Training

This directory contains Python implementations for high-performance FEM solving and RL training that can be used for production deployments or research.

## Structure

```
python_backend/
├── fem/
│   ├── solver.py          # FEniCS/SolidsPy FEM solver
│   ├── materials.py       # Neo-Hookean material models
│   └── mesh_generator.py  # TetWild mesh generation
├── rl/
│   ├── ppo_agent.py       # PPO implementation (PyTorch)
│   ├── sac_agent.py       # SAC implementation
│   ├── td3_agent.py       # TD3 implementation
│   ├── environments.py    # Grasp environments
│   └── train.py           # Training loop
├── physics/
│   ├── pbd_solver.py      # Position-Based Dynamics
│   └── contact.py         # Contact detection and response
├── api/
│   ├── server.py          # FastAPI server
│   └── websocket.py       # Real-time updates
└── requirements.txt       # Python dependencies
```

## Installation

```bash
pip install -r requirements.txt
```

## Usage

### Run FEM Simulation
```bash
python fem/solver.py --stiffness-map stiffness.npy --pressure 30000
```

### Train RL Agents
```bash
python rl/train.py --algorithm PPO --episodes 1000 --object cable
```

### Start API Server
```bash
uvicorn api.server:app --reload
```

## Integration with Frontend

The frontend can connect to the Python backend via:
1. **REST API**: Submit jobs, poll results
2. **WebSocket**: Real-time training progress
3. **File Export**: Export stiffness maps as .npy for Python processing

## Production Deployment

For competition submissions or research:
1. Use Python backend for heavy computation
2. Frontend for visualization and interaction
3. Docker container with FEniCS + PyTorch
4. GPU acceleration for RL training

## Dependencies

- FEniCS (FEM solving)
- PyTorch (deep learning)
- NumPy, SciPy (numerical computing)
- FastAPI (web framework)
- Pydantic (validation)
