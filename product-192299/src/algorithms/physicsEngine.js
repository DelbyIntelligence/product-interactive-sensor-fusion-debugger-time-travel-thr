// Position-Based Dynamics for deformable object simulation

import { Vector3 } from '../utils/mathUtils';

/**
 * Position-Based Dynamics solver for flexible materials
 */
export class PBDSolver {
  constructor(mesh, materialType) {
    this.mesh = mesh;
    this.materialType = materialType;
    this.dt = 0.01;
    this.gravity = new Vector3(0, -9.81, 0);
    this.numIterations = 5;

    // Material properties
    this.stiffness = this.getMaterialStiffness(materialType);
    this.damping = 0.98;

    this.initializeConstraints();
  }

  getMaterialStiffness(type) {
    switch (type) {
      case 'cable': return { stretch: 0.9, bend: 0.3 };
      case 'gasket': return { stretch: 0.7, bend: 0.5 };
      case 'fabric': return { stretch: 0.5, bend: 0.2 };
      default: return { stretch: 0.8, bend: 0.4 };
    }
  }

  initializeConstraints() {
    this.constraints = [];

    // Distance constraints (stretch resistance)
    const edges = new Set();
    this.mesh.elements.forEach(elem => {
      const nodes = elem.nodes;

      // Add all edges of tetrahedron
      for (let i = 0; i < nodes.length; i++) {
        for (let j = i + 1; j < nodes.length; j++) {
          const edge = [Math.min(nodes[i], nodes[j]), Math.max(nodes[i], nodes[j])].join(',');

          if (!edges.has(edge)) {
            edges.add(edge);

            const n0 = this.mesh.nodes[nodes[i]];
            const n1 = this.mesh.nodes[nodes[j]];
            const restLength = n0.restPos.sub(n1.restPos).length();

            this.constraints.push({
              type: 'distance',
              nodes: [nodes[i], nodes[j]],
              restLength,
              stiffness: this.stiffness.stretch
            });
          }
        }
      }
    });

    // Bending constraints
    this.addBendingConstraints();
  }

  addBendingConstraints() {
    // Find hinges (edges shared by two faces)
    const edgeFaces = new Map();

    this.mesh.elements.forEach((elem, elemIdx) => {
      const faces = [
        [elem.nodes[0], elem.nodes[1], elem.nodes[2]],
        [elem.nodes[0], elem.nodes[1], elem.nodes[3]],
        [elem.nodes[0], elem.nodes[2], elem.nodes[3]],
        [elem.nodes[1], elem.nodes[2], elem.nodes[3]]
      ];

      faces.forEach((face, faceIdx) => {
        const edges = [
          [face[0], face[1]],
          [face[1], face[2]],
          [face[2], face[0]]
        ];

        edges.forEach(edge => {
          const key = [Math.min(edge[0], edge[1]), Math.max(edge[0], edge[1])].join(',');

          if (!edgeFaces.has(key)) {
            edgeFaces.set(key, []);
          }

          edgeFaces.get(key).push({ elem: elemIdx, face: faceIdx, opposite: face[2] });
        });
      });
    });

    // Add bending constraints for hinges
    edgeFaces.forEach((faces, edgeKey) => {
      if (faces.length === 2) {
        const [n0, n1] = edgeKey.split(',').map(Number);
        const n2 = faces[0].opposite;
        const n3 = faces[1].opposite;

        // Compute rest dihedral angle
        const p0 = this.mesh.nodes[n0].restPos;
        const p1 = this.mesh.nodes[n1].restPos;
        const p2 = this.mesh.nodes[n2].restPos;
        const p3 = this.mesh.nodes[n3].restPos;

        const restAngle = this.computeDihedralAngle(p0, p1, p2, p3);

        this.constraints.push({
          type: 'bending',
          nodes: [n0, n1, n2, n3],
          restAngle,
          stiffness: this.stiffness.bend
        });
      }
    });
  }

  computeDihedralAngle(p0, p1, p2, p3) {
    const e = p1.sub(p0).normalize();
    const n1 = p2.sub(p0).cross(e).normalize();
    const n2 = e.cross(p3.sub(p0)).normalize();

    const cosAngle = n1.dot(n2);
    return Math.acos(Math.max(-1, Math.min(1, cosAngle)));
  }

  /**
   * Simulate one time step
   */
  step() {
    // Store previous positions
    this.mesh.nodes.forEach(node => {
      node.prevPos = node.pos.clone();
    });

    // External forces (gravity)
    this.mesh.nodes.forEach(node => {
      node.velocity = node.velocity.add(this.gravity.scale(this.dt));
    });

    // Damping
    this.mesh.nodes.forEach(node => {
      node.velocity = node.velocity.scale(this.damping);
    });

    // Predict positions
    this.mesh.nodes.forEach(node => {
      node.pos = node.pos.add(node.velocity.scale(this.dt));
    });

    // Apply collision constraints with gripper
    this.applyCollisionConstraints();

    // Project constraints
    for (let iter = 0; iter < this.numIterations; iter++) {
      this.constraints.forEach(constraint => {
        if (constraint.type === 'distance') {
          this.projectDistanceConstraint(constraint);
        } else if (constraint.type === 'bending') {
          this.projectBendingConstraint(constraint);
        }
      });
    }

    // Update velocities
    this.mesh.nodes.forEach(node => {
      node.velocity = node.pos.sub(node.prevPos).scale(1 / this.dt);
    });

    return this.computeDamageMetrics();
  }

  projectDistanceConstraint(constraint) {
    const { nodes, restLength, stiffness } = constraint;
    const n0 = this.mesh.nodes[nodes[0]];
    const n1 = this.mesh.nodes[nodes[1]];

    const dir = n0.pos.sub(n1.pos);
    const currentLength = dir.length();

    if (currentLength < 1e-6) return;

    const diff = (currentLength - restLength) / currentLength;
    const correction = dir.scale(-stiffness * diff * 0.5);

    n0.pos = n0.pos.add(correction);
    n1.pos = n1.pos.sub(correction);
  }

  projectBendingConstraint(constraint) {
    const { nodes, restAngle, stiffness } = constraint;
    const [n0, n1, n2, n3] = nodes.map(idx => this.mesh.nodes[idx]);

    const p0 = n0.pos;
    const p1 = n1.pos;
    const p2 = n2.pos;
    const p3 = n3.pos;

    const currentAngle = this.computeDihedralAngle(p0, p1, p2, p3);
    const diff = currentAngle - restAngle;

    if (Math.abs(diff) < 1e-6) return;

    // Simplified bending correction
    const e = p1.sub(p0).normalize();
    const correction = e.scale(stiffness * diff * 0.01);

    n2.pos = n2.pos.add(correction);
    n3.pos = n3.pos.sub(correction);
  }

  applyCollisionConstraints() {
    // Simple ground plane collision
    this.mesh.nodes.forEach(node => {
      if (node.pos.y < -1.0) {
        node.pos.y = -1.0;
        node.velocity.y = Math.max(0, node.velocity.y);
      }
    });
  }

  /**
   * Compute damage metrics (strain, stress concentration)
   */
  computeDamageMetrics() {
    let totalStrain = 0;
    let maxStrain = 0;
    let strainConcentration = 0;

    this.constraints.forEach(constraint => {
      if (constraint.type === 'distance') {
        const n0 = this.mesh.nodes[constraint.nodes[0]];
        const n1 = this.mesh.nodes[constraint.nodes[1]];

        const currentLength = n0.pos.sub(n1.pos).length();
        const strain = Math.abs(currentLength - constraint.restLength) / constraint.restLength;

        totalStrain += strain;
        maxStrain = Math.max(maxStrain, strain);

        // Damage occurs at high strain
        if (strain > 0.3) {
          strainConcentration += (strain - 0.3) ** 2;
        }
      }
    });

    const avgStrain = totalStrain / this.constraints.length;

    // Damage score: weighted combination of metrics
    const damageScore = avgStrain * 100 + maxStrain * 200 + strainConcentration * 50;

    return {
      avgStrain,
      maxStrain,
      strainConcentration,
      damageScore
    };
  }

  /**
   * Apply gripper forces to object
   */
  applyGripperForces(gripperNodes, gripperForces) {
    // Find closest object nodes to gripper contact points
    gripperNodes.forEach((gripperPos, idx) => {
      let closestNode = null;
      let minDist = Infinity;

      this.mesh.nodes.forEach(node => {
        const dist = node.pos.sub(gripperPos).length();
        if (dist < minDist) {
          minDist = dist;
          closestNode = node;
        }
      });

      // Apply contact force if close enough
      if (closestNode && minDist < 0.1) {
        const force = gripperForces[idx];
        closestNode.velocity = closestNode.velocity.add(force.scale(this.dt));
      }
    });
  }

  reset() {
    this.mesh.nodes.forEach(node => {
      node.pos = node.restPos.clone();
      node.velocity = new Vector3(0, 0, 0);
    });
  }
}

/**
 * Grasp environment for RL training
 */
export class GraspEnvironment {
  constructor(objectType, gripperMesh) {
    this.objectType = objectType;
    this.gripperMesh = gripperMesh;
    this.reset();
  }

  reset() {
    // Generate new object mesh
    const { generateObjectMesh } = require('./meshGeneration');
    this.objectMesh = generateObjectMesh(this.objectType);

    this.pbdSolver = new PBDSolver(this.objectMesh, this.objectType);

    // Random initial object position
    const offset = new Vector3(
      (Math.random() - 0.5) * 0.2,
      0.3 + Math.random() * 0.2,
      (Math.random() - 0.5) * 0.2
    );

    this.objectMesh.nodes.forEach(node => {
      node.pos = node.pos.add(offset);
      node.restPos = node.restPos.add(offset);
    });

    this.step_count = 0;
    this.totalDamage = 0;

    return this.getState();
  }

  getState() {
    // State: object center, velocity, gripper positions, contact forces
    const objectCenter = this.computeObjectCenter();
    const objectVelocity = this.computeObjectVelocity();
    const gripperCenter = this.computeGripperCenter();

    return [
      objectCenter.x, objectCenter.y, objectCenter.z,
      objectVelocity.x, objectVelocity.y, objectVelocity.z,
      gripperCenter.x, gripperCenter.y, gripperCenter.z
    ];
  }

  step(action) {
    // Action: [pressure, dx, dy, dz] - gripper control
    const [pressure, dx, dy, dz] = action;

    // Simulate gripper deformation (simplified)
    // In full implementation, would use FEM solver

    // Simulate object dynamics
    const damageMetrics = this.pbdSolver.step();

    this.totalDamage += damageMetrics.damageScore;
    this.step_count++;

    // Reward: negative damage
    const reward = -damageMetrics.damageScore * 0.01;

    // Check if task is complete
    const done = this.step_count >= 100 || this.isObjectGrasped();

    return {
      state: this.getState(),
      reward,
      done,
      info: damageMetrics
    };
  }

  isObjectGrasped() {
    const objectCenter = this.computeObjectCenter();
    const targetHeight = 0.5;
    return Math.abs(objectCenter.y - targetHeight) < 0.05;
  }

  computeObjectCenter() {
    const sum = this.objectMesh.nodes.reduce(
      (acc, node) => acc.add(node.pos),
      new Vector3(0, 0, 0)
    );
    return sum.scale(1 / this.objectMesh.nodes.length);
  }

  computeObjectVelocity() {
    const sum = this.objectMesh.nodes.reduce(
      (acc, node) => acc.add(node.velocity),
      new Vector3(0, 0, 0)
    );
    return sum.scale(1 / this.objectMesh.nodes.length);
  }

  computeGripperCenter() {
    const sum = this.gripperMesh.nodes.reduce(
      (acc, node) => acc.add(node.pos),
      new Vector3(0, 0, 0)
    );
    return sum.scale(1 / this.gripperMesh.nodes.length);
  }
}
