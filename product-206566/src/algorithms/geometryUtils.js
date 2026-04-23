/**
 * Geometry utilities for gripper design
 * Includes Bézier curve generation, mesh generation, and geometric operations
 */

/**
 * Evaluate cubic Bézier curve at parameter t
 * @param {Array} controlPoints - Array of 4 control points [p0, p1, p2, p3]
 * @param {number} t - Parameter in [0, 1]
 * @returns {Array} - Point [x, y] on the curve
 */
export function evaluateBezier(controlPoints, t) {
  const [p0, p1, p2, p3] = controlPoints;
  const u = 1 - t;
  const tt = t * t;
  const uu = u * u;
  const uuu = uu * u;
  const ttt = tt * t;

  return [
    uuu * p0[0] + 3 * uu * t * p1[0] + 3 * u * tt * p2[0] + ttt * p3[0],
    uuu * p0[1] + 3 * uu * t * p1[1] + 3 * u * tt * p2[1] + ttt * p3[1]
  ];
}

/**
 * Generate points along a Bézier curve
 * @param {Array} controlPoints - Array of control points
 * @param {number} numPoints - Number of points to generate
 * @returns {Array} - Array of points along the curve
 */
export function generateBezierCurve(controlPoints, numPoints = 50) {
  const points = [];
  for (let i = 0; i < numPoints; i++) {
    const t = i / (numPoints - 1);
    points.push(evaluateBezier(controlPoints, t));
  }
  return points;
}

/**
 * Create a 2D FEM mesh from gripper finger outline
 * @param {Array} outlinePoints - Points defining the gripper finger outline
 * @param {number} density - Mesh density (nodes per unit length)
 * @returns {Object} - {nodes, elements, boundary}
 */
export function createGripperMesh(outlinePoints, density = 5) {
  const nodes = [];
  const elements = [];
  const boundary = [];

  // Create layered mesh inside the outline
  const layers = 4;
  const numCircumferential = outlinePoints.length;

  // Generate nodes
  for (let layer = 0; layer < layers; layer++) {
    const scale = 1 - (layer / layers) * 0.8; // Inner layers shrink
    for (let i = 0; i < numCircumferential; i++) {
      const point = outlinePoints[i];
      // Move point toward centroid
      const centroid = calculateCentroid(outlinePoints);
      const x = centroid[0] + (point[0] - centroid[0]) * scale;
      const y = centroid[1] + (point[1] - centroid[1]) * scale;
      nodes.push({ id: nodes.length, x, y, vx: 0, vy: 0 });
    }
  }

  // Create triangular elements
  for (let layer = 0; layer < layers - 1; layer++) {
    for (let i = 0; i < numCircumferential; i++) {
      const next = (i + 1) % numCircumferential;
      const n0 = layer * numCircumferential + i;
      const n1 = layer * numCircumferential + next;
      const n2 = (layer + 1) * numCircumferential + i;
      const n3 = (layer + 1) * numCircumferential + next;

      // Two triangles per quad
      elements.push({ id: elements.length, nodes: [n0, n1, n2] });
      elements.push({ id: elements.length, nodes: [n1, n3, n2] });
    }
  }

  // Mark boundary nodes (outermost layer)
  for (let i = 0; i < numCircumferential; i++) {
    boundary.push(i);
  }

  return { nodes, elements, boundary };
}

/**
 * Create a deformable object mesh (fabric)
 * @param {number} width - Width of fabric
 * @param {number} height - Height of fabric
 * @param {Array} position - Center position [x, y]
 * @param {number} resolution - Mesh resolution
 * @returns {Object} - {nodes, elements}
 */
export function createFabricMesh(width, height, position, resolution = 8) {
  const nodes = [];
  const elements = [];
  const [cx, cy] = position;

  const nx = resolution;
  const ny = Math.ceil(resolution * (height / width));
  const dx = width / (nx - 1);
  const dy = height / (ny - 1);

  // Generate grid of nodes
  for (let j = 0; j < ny; j++) {
    for (let i = 0; i < nx; i++) {
      const x = cx - width / 2 + i * dx;
      const y = cy - height / 2 + j * dy;
      nodes.push({ id: nodes.length, x, y, vx: 0, vy: 0 });
    }
  }

  // Create triangular elements
  for (let j = 0; j < ny - 1; j++) {
    for (let i = 0; i < nx - 1; i++) {
      const n0 = j * nx + i;
      const n1 = j * nx + (i + 1);
      const n2 = (j + 1) * nx + i;
      const n3 = (j + 1) * nx + (i + 1);

      elements.push({ id: elements.length, nodes: [n0, n1, n2] });
      elements.push({ id: elements.length, nodes: [n1, n3, n2] });
    }
  }

  return { nodes, elements };
}

/**
 * Calculate centroid of a polygon
 */
function calculateCentroid(points) {
  let cx = 0, cy = 0;
  for (const [x, y] of points) {
    cx += x;
    cy += y;
  }
  return [cx / points.length, cy / points.length];
}

/**
 * Calculate area of a triangle
 */
export function triangleArea(p0, p1, p2) {
  return 0.5 * Math.abs(
    (p1[0] - p0[0]) * (p2[1] - p0[1]) - (p2[0] - p0[0]) * (p1[1] - p0[1])
  );
}

/**
 * Check if two line segments intersect (for contact detection)
 */
export function segmentsIntersect(a1, a2, b1, b2) {
  const det = (a2[0] - a1[0]) * (b2[1] - b1[1]) - (b2[0] - b1[0]) * (a2[1] - a1[1]);
  if (Math.abs(det) < 1e-10) return false;

  const t = ((b1[0] - a1[0]) * (b2[1] - b1[1]) - (b2[0] - b1[0]) * (b1[1] - a1[1])) / det;
  const u = -((a2[0] - a1[0]) * (a1[1] - b1[1]) - (a2[1] - a1[1]) * (a1[0] - b1[0])) / det;

  return t >= 0 && t <= 1 && u >= 0 && u <= 1;
}

/**
 * Calculate distance from point to line segment
 */
export function pointToSegmentDistance(point, segStart, segEnd) {
  const [px, py] = point;
  const [x1, y1] = segStart;
  const [x2, y2] = segEnd;

  const dx = x2 - x1;
  const dy = y2 - y1;
  const lenSq = dx * dx + dy * dy;

  if (lenSq < 1e-10) {
    return Math.sqrt((px - x1) ** 2 + (py - y1) ** 2);
  }

  let t = ((px - x1) * dx + (py - y1) * dy) / lenSq;
  t = Math.max(0, Math.min(1, t));

  const projX = x1 + t * dx;
  const projY = y1 + t * dy;

  return Math.sqrt((px - projX) ** 2 + (py - projY) ** 2);
}

/**
 * Export gripper geometry as STL format (ASCII)
 * @param {Object} mesh - Gripper mesh
 * @param {number} thickness - Extrusion thickness
 * @returns {string} - STL file content
 */
export function exportToSTL(mesh, thickness = 10) {
  let stl = 'solid gripper\n';

  const { nodes, elements } = mesh;

  // Extrude each 2D triangle into 3D prism
  for (const elem of elements) {
    const [i0, i1, i2] = elem.nodes;
    const n0 = nodes[i0];
    const n1 = nodes[i1];
    const n2 = nodes[i2];

    // Front face
    stl += createSTLFacet(
      [n0.x, n0.y, 0],
      [n1.x, n1.y, 0],
      [n2.x, n2.y, 0]
    );

    // Back face
    stl += createSTLFacet(
      [n0.x, n0.y, thickness],
      [n2.x, n2.y, thickness],
      [n1.x, n1.y, thickness]
    );
  }

  stl += 'endsolid gripper\n';
  return stl;
}

function createSTLFacet(p0, p1, p2) {
  // Calculate normal
  const v1 = [p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]];
  const v2 = [p2[0] - p0[0], p2[1] - p0[1], p2[2] - p0[2]];
  const normal = [
    v1[1] * v2[2] - v1[2] * v2[1],
    v1[2] * v2[0] - v1[0] * v2[2],
    v1[0] * v2[1] - v1[1] * v2[0]
  ];
  const len = Math.sqrt(normal[0] ** 2 + normal[1] ** 2 + normal[2] ** 2);
  normal[0] /= len;
  normal[1] /= len;
  normal[2] /= len;

  return `  facet normal ${normal[0].toFixed(6)} ${normal[1].toFixed(6)} ${normal[2].toFixed(6)}\n` +
         `    outer loop\n` +
         `      vertex ${p0[0].toFixed(6)} ${p0[1].toFixed(6)} ${p0[2].toFixed(6)}\n` +
         `      vertex ${p1[0].toFixed(6)} ${p1[1].toFixed(6)} ${p1[2].toFixed(6)}\n` +
         `      vertex ${p2[0].toFixed(6)} ${p2[1].toFixed(6)} ${p2[2].toFixed(6)}\n` +
         `    endloop\n` +
         `  endfacet\n`;
}

/**
 * Calculate pneumatic chamber influence on node
 * @param {Object} node - Node position
 * @param {Array} chambers - Array of pneumatic chambers
 * @returns {Array} - Force vector [fx, fy]
 */
export function calculatePneumaticForce(node, chambers) {
  let fx = 0, fy = 0;

  for (const chamber of chambers) {
    const dx = node.x - chamber.x;
    const dy = node.y - chamber.y;
    const distSq = dx * dx + dy * dy;
    const dist = Math.sqrt(distSq);

    if (dist < chamber.radius) {
      // Pressure force proportional to chamber pressure and distance
      const forceMag = chamber.pressure * (1 - dist / chamber.radius);
      const angle = Math.atan2(dy, dx);
      fx += forceMag * Math.cos(angle);
      fy += forceMag * Math.sin(angle);
    }
  }

  return [fx, fy];
}
