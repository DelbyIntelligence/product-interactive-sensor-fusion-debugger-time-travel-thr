// Mathematical utilities for FEM and physics simulations

export class Vector3 {
  constructor(x = 0, y = 0, z = 0) {
    this.x = x;
    this.y = y;
    this.z = z;
  }

  add(v) {
    return new Vector3(this.x + v.x, this.y + v.y, this.z + v.z);
  }

  sub(v) {
    return new Vector3(this.x - v.x, this.y - v.y, this.z - v.z);
  }

  scale(s) {
    return new Vector3(this.x * s, this.y * s, this.z * s);
  }

  dot(v) {
    return this.x * v.x + this.y * v.y + this.z * v.z;
  }

  cross(v) {
    return new Vector3(
      this.y * v.z - this.z * v.y,
      this.z * v.x - this.x * v.z,
      this.x * v.y - this.y * v.x
    );
  }

  length() {
    return Math.sqrt(this.x * this.x + this.y * this.y + this.z * this.z);
  }

  normalize() {
    const len = this.length();
    return len > 0 ? this.scale(1 / len) : new Vector3();
  }

  clone() {
    return new Vector3(this.x, this.y, this.z);
  }
}

export class Matrix3 {
  constructor(elements = null) {
    // Row-major order
    this.elements = elements || [
      1, 0, 0,
      0, 1, 0,
      0, 0, 1
    ];
  }

  multiply(m) {
    const a = this.elements;
    const b = m.elements;
    const result = new Array(9);

    for (let i = 0; i < 3; i++) {
      for (let j = 0; j < 3; j++) {
        result[i * 3 + j] =
          a[i * 3 + 0] * b[0 * 3 + j] +
          a[i * 3 + 1] * b[1 * 3 + j] +
          a[i * 3 + 2] * b[2 * 3 + j];
      }
    }

    return new Matrix3(result);
  }

  multiplyVector(v) {
    const m = this.elements;
    return new Vector3(
      m[0] * v.x + m[1] * v.y + m[2] * v.z,
      m[3] * v.x + m[4] * v.y + m[5] * v.z,
      m[6] * v.x + m[7] * v.y + m[8] * v.z
    );
  }

  transpose() {
    const m = this.elements;
    return new Matrix3([
      m[0], m[3], m[6],
      m[1], m[4], m[7],
      m[2], m[5], m[8]
    ]);
  }

  determinant() {
    const m = this.elements;
    return (
      m[0] * (m[4] * m[8] - m[5] * m[7]) -
      m[1] * (m[3] * m[8] - m[5] * m[6]) +
      m[2] * (m[3] * m[7] - m[4] * m[6])
    );
  }

  inverse() {
    const m = this.elements;
    const det = this.determinant();

    if (Math.abs(det) < 1e-10) {
      return new Matrix3(); // Return identity if singular
    }

    const invDet = 1 / det;
    return new Matrix3([
      (m[4] * m[8] - m[5] * m[7]) * invDet,
      (m[2] * m[7] - m[1] * m[8]) * invDet,
      (m[1] * m[5] - m[2] * m[4]) * invDet,
      (m[5] * m[6] - m[3] * m[8]) * invDet,
      (m[0] * m[8] - m[2] * m[6]) * invDet,
      (m[2] * m[3] - m[0] * m[5]) * invDet,
      (m[3] * m[7] - m[4] * m[6]) * invDet,
      (m[1] * m[6] - m[0] * m[7]) * invDet,
      (m[0] * m[4] - m[1] * m[3]) * invDet
    ]);
  }

  trace() {
    return this.elements[0] + this.elements[4] + this.elements[8];
  }
}

// Conjugate Gradient solver for sparse linear systems
export function conjugateGradientSolve(A, b, x0, maxIter = 1000, tol = 1e-6) {
  const n = b.length;
  const x = [...x0];
  const r = new Array(n);
  const p = new Array(n);
  const Ap = new Array(n);

  // r = b - A*x
  const Ax = multiplyMatrixVector(A, x);
  for (let i = 0; i < n; i++) {
    r[i] = b[i] - Ax[i];
    p[i] = r[i];
  }

  let rsold = dot(r, r);

  for (let iter = 0; iter < maxIter; iter++) {
    // Ap = A*p
    const Ap = multiplyMatrixVector(A, p);

    const alpha = rsold / dot(p, Ap);

    // x = x + alpha*p
    // r = r - alpha*Ap
    for (let i = 0; i < n; i++) {
      x[i] += alpha * p[i];
      r[i] -= alpha * Ap[i];
    }

    const rsnew = dot(r, r);

    if (Math.sqrt(rsnew) < tol) {
      break;
    }

    const beta = rsnew / rsold;

    // p = r + beta*p
    for (let i = 0; i < n; i++) {
      p[i] = r[i] + beta * p[i];
    }

    rsold = rsnew;
  }

  return x;
}

function multiplyMatrixVector(A, x) {
  const n = x.length;
  const result = new Array(n).fill(0);

  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      result[i] += A[i][j] * x[j];
    }
  }

  return result;
}

function dot(a, b) {
  return a.reduce((sum, val, i) => sum + val * b[i], 0);
}

// Compute deformation gradient F = I + grad(u)
export function computeDeformationGradient(restPos, currentPos) {
  // For a tetrahedron, compute gradient
  const dx = currentPos[0].sub(restPos[0]);
  const dy = currentPos[1].sub(restPos[1]);
  const dz = currentPos[2].sub(restPos[2]);

  // Simplified deformation gradient
  return new Matrix3([
    1 + dx.x / 10, dx.y / 10, dx.z / 10,
    dy.x / 10, 1 + dy.y / 10, dy.z / 10,
    dz.x / 10, dz.y / 10, 1 + dz.z / 10
  ]);
}

// Compute Green strain tensor E = 0.5 * (F^T F - I)
export function computeGreenStrain(F) {
  const FT = F.transpose();
  const C = FT.multiply(F); // Right Cauchy-Green tensor
  const I = new Matrix3();

  return new Matrix3(
    C.elements.map((val, i) => 0.5 * (val - I.elements[i]))
  );
}

// Linear interpolation
export function lerp(a, b, t) {
  return a + (b - a) * t;
}

// Clamp value between min and max
export function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

// Random number generation
export function randomInRange(min, max) {
  return min + Math.random() * (max - min);
}

// Gaussian random number (Box-Muller transform)
export function randomGaussian(mean = 0, stdDev = 1) {
  const u1 = Math.random();
  const u2 = Math.random();
  const z0 = Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
  return z0 * stdDev + mean;
}
