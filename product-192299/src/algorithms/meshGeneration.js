// TetWild-style tetrahedral mesh generation for soft gripper

import { Vector3 } from '../utils/mathUtils';

/**
 * Generate tetrahedral mesh for soft gripper geometry
 */
export function generateGripperMesh(resolution = 10, width = 1.0, height = 0.5, depth = 0.3) {
  const nodes = [];
  const elements = [];
  const nodeMap = new Map();

  // Helper to get or create node
  const getNodeIndex = (x, y, z) => {
    const key = `${x.toFixed(4)},${y.toFixed(4)},${z.toFixed(4)}`;
    if (nodeMap.has(key)) {
      return nodeMap.get(key);
    }

    const idx = nodes.length;
    const pos = new Vector3(x, y, z);

    // Determine if node is on surface
    const isSurface = (
      Math.abs(x) >= width / 2 - 0.01 ||
      Math.abs(y) >= height / 2 - 0.01 ||
      Math.abs(z) >= depth / 2 - 0.01
    );

    // Determine if node is fixed (bottom face)
    const isFixed = y <= -height / 2 + 0.01;

    // Compute outward normal for surface nodes
    let normal = null;
    if (isSurface) {
      normal = new Vector3(0, 0, 0);
      if (Math.abs(x - width / 2) < 0.01) normal.x = 1;
      if (Math.abs(x + width / 2) < 0.01) normal.x = -1;
      if (Math.abs(y - height / 2) < 0.01) normal.y = 1;
      if (Math.abs(y + height / 2) < 0.01) normal.y = -1;
      if (Math.abs(z - depth / 2) < 0.01) normal.z = 1;
      if (Math.abs(z + depth / 2) < 0.01) normal.z = -1;
      normal = normal.normalize();
    }

    nodes.push({
      pos: pos.clone(),
      restPos: pos.clone(),
      velocity: new Vector3(0, 0, 0),
      force: new Vector3(0, 0, 0),
      mass: 0.001,
      fixed: isFixed,
      isSurface,
      normal
    });

    nodeMap.set(key, idx);
    return idx;
  };

  // Generate regular grid of nodes
  const dx = width / resolution;
  const dy = height / resolution;
  const dz = depth / resolution;

  for (let i = 0; i <= resolution; i++) {
    for (let j = 0; j <= resolution; j++) {
      for (let k = 0; k <= resolution; k++) {
        const x = -width / 2 + i * dx;
        const y = -height / 2 + j * dy;
        const z = -depth / 2 + k * dz;
        getNodeIndex(x, y, z);
      }
    }
  }

  // Generate tetrahedral elements from grid
  // Each cube is divided into 5 tetrahedra
  for (let i = 0; i < resolution; i++) {
    for (let j = 0; j < resolution; j++) {
      for (let k = 0; k < resolution; k++) {
        const x0 = -width / 2 + i * dx;
        const y0 = -height / 2 + j * dy;
        const z0 = -depth / 2 + k * dz;
        const x1 = x0 + dx;
        const y1 = y0 + dy;
        const z1 = z0 + dz;

        // 8 vertices of cube
        const v000 = getNodeIndex(x0, y0, z0);
        const v001 = getNodeIndex(x0, y0, z1);
        const v010 = getNodeIndex(x0, y1, z0);
        const v011 = getNodeIndex(x0, y1, z1);
        const v100 = getNodeIndex(x1, y0, z0);
        const v101 = getNodeIndex(x1, y0, z1);
        const v110 = getNodeIndex(x1, y1, z0);
        const v111 = getNodeIndex(x1, y1, z1);

        // 5 tetrahedra per cube (better mesh quality than 6)
        elements.push({ nodes: [v000, v100, v110, v111] });
        elements.push({ nodes: [v000, v100, v101, v111] });
        elements.push({ nodes: [v000, v001, v101, v111] });
        elements.push({ nodes: [v000, v010, v110, v111] });
        elements.push({ nodes: [v000, v011, v010, v111] });
        elements.push({ nodes: [v000, v001, v011, v111] });
      }
    }
  }

  return { nodes, elements };
}

/**
 * Generate tetrahedral mesh for deformable object (cable, gasket, fabric)
 */
export function generateObjectMesh(type, resolution = 8) {
  switch (type) {
    case 'cable':
      return generateCableMesh(resolution);
    case 'gasket':
      return generateGasketMesh(resolution);
    case 'fabric':
      return generateFabricMesh(resolution);
    default:
      return generateCableMesh(resolution);
  }
}

function generateCableMesh(resolution) {
  const nodes = [];
  const elements = [];
  const length = 1.5;
  const radius = 0.05;

  // Generate nodes along cable
  for (let i = 0; i <= resolution; i++) {
    const t = i / resolution;
    const x = -length / 2 + t * length;

    // Circular cross-section
    const numCircle = 6;
    for (let j = 0; j < numCircle; j++) {
      const angle = (j / numCircle) * 2 * Math.PI;
      const y = radius * Math.cos(angle);
      const z = radius * Math.sin(angle);

      nodes.push({
        pos: new Vector3(x, y, z),
        restPos: new Vector3(x, y, z),
        velocity: new Vector3(0, 0, 0),
        mass: 0.0005
      });
    }
  }

  // Generate elements
  for (let i = 0; i < resolution; i++) {
    const numCircle = 6;
    for (let j = 0; j < numCircle; j++) {
      const j1 = (j + 1) % numCircle;
      const base = i * numCircle;
      const next = (i + 1) * numCircle;

      // Create tetrahedra
      elements.push({
        nodes: [base + j, base + j1, next + j, next + j1]
      });
    }
  }

  return { nodes, elements, type: 'cable' };
}

function generateGasketMesh(resolution) {
  const nodes = [];
  const elements = [];
  const outerRadius = 0.4;
  const innerRadius = 0.2;
  const thickness = 0.05;

  // Generate toroidal mesh
  for (let i = 0; i <= resolution; i++) {
    const theta = (i / resolution) * 2 * Math.PI;
    const cx = outerRadius * Math.cos(theta);
    const cz = outerRadius * Math.sin(theta);

    for (let j = 0; j <= resolution / 2; j++) {
      const phi = (j / (resolution / 2)) * 2 * Math.PI;
      const r = innerRadius + thickness * Math.cos(phi);
      const y = thickness * Math.sin(phi);

      const x = cx + r * Math.cos(theta);
      const z = cz + r * Math.sin(theta);

      nodes.push({
        pos: new Vector3(x, y, z),
        restPos: new Vector3(x, y, z),
        velocity: new Vector3(0, 0, 0),
        mass: 0.0008
      });
    }
  }

  // Generate elements (simplified)
  const stride = resolution / 2 + 1;
  for (let i = 0; i < resolution; i++) {
    for (let j = 0; j < resolution / 2; j++) {
      const base = i * stride + j;
      const next = ((i + 1) % resolution) * stride + j;

      elements.push({
        nodes: [base, base + 1, next, next + 1]
      });
    }
  }

  return { nodes, elements, type: 'gasket' };
}

function generateFabricMesh(resolution) {
  const nodes = [];
  const elements = [];
  const width = 1.0;
  const height = 1.0;
  const layers = 2;

  // Generate fabric sheet with thickness
  for (let layer = 0; layer < layers; layer++) {
    const z = layer * 0.02;

    for (let i = 0; i <= resolution; i++) {
      for (let j = 0; j <= resolution; j++) {
        const x = -width / 2 + (i / resolution) * width;
        const y = -height / 2 + (j / resolution) * height;

        nodes.push({
          pos: new Vector3(x, y, z),
          restPos: new Vector3(x, y, z),
          velocity: new Vector3(0, 0, 0),
          mass: 0.0003
        });
      }
    }
  }

  // Generate elements
  const stride = resolution + 1;
  for (let layer = 0; layer < layers - 1; layer++) {
    const offset = layer * stride * stride;

    for (let i = 0; i < resolution; i++) {
      for (let j = 0; j < resolution; j++) {
        const n00 = offset + i * stride + j;
        const n01 = n00 + 1;
        const n10 = n00 + stride;
        const n11 = n10 + 1;
        const n00Next = n00 + stride * stride;

        elements.push({ nodes: [n00, n01, n10, n00Next] });
        elements.push({ nodes: [n01, n11, n10, n00Next] });
      }
    }
  }

  return { nodes, elements, type: 'fabric' };
}

/**
 * Optimize mesh quality (simplified)
 */
export function optimizeMesh(mesh) {
  // Remove degenerate elements
  mesh.elements = mesh.elements.filter(elem => {
    const nodes = elem.nodes.map(idx => mesh.nodes[idx]);
    const volume = computeTetVolume(nodes);
    return volume > 1e-8;
  });

  return mesh;
}

function computeTetVolume(nodes) {
  const p0 = nodes[0].pos;
  const p1 = nodes[1].pos;
  const p2 = nodes[2].pos;
  const p3 = nodes[3].pos;

  const a = p1.sub(p0);
  const b = p2.sub(p0);
  const c = p3.sub(p0);

  return Math.abs(a.cross(b).dot(c)) / 6;
}

/**
 * Extract surface mesh for rendering
 */
export function extractSurfaceMesh(mesh) {
  const surfaceFaces = new Map();

  // Find faces that appear only once (boundary faces)
  mesh.elements.forEach(elem => {
    const faces = [
      [elem.nodes[0], elem.nodes[1], elem.nodes[2]],
      [elem.nodes[0], elem.nodes[1], elem.nodes[3]],
      [elem.nodes[0], elem.nodes[2], elem.nodes[3]],
      [elem.nodes[1], elem.nodes[2], elem.nodes[3]]
    ];

    faces.forEach(face => {
      const key = face.slice().sort().join(',');
      surfaceFaces.set(key, (surfaceFaces.get(key) || 0) + 1);
    });
  });

  const surfaceTriangles = [];
  surfaceFaces.forEach((count, key) => {
    if (count === 1) {
      surfaceTriangles.push(key.split(',').map(Number));
    }
  });

  return surfaceTriangles;
}
