/**
 * CMA-ES (Covariance Matrix Adaptation Evolution Strategy)
 * For topology optimization of gripper designs
 */

export class CMAES {
  constructor(dimension, initialMean, initialSigma = 0.3) {
    this.dimension = dimension;
    this.mean = [...initialMean];
    this.sigma = initialSigma;

    // Population parameters
    this.lambda = 4 + Math.floor(3 * Math.log(dimension)); // Population size
    this.mu = Math.floor(this.lambda / 2); // Number of parents

    // Adaptation parameters
    this.weights = this.initializeWeights();
    this.mueff = 1 / this.weights.reduce((sum, w) => sum + w * w, 0);

    // Step size control parameters
    this.cs = (this.mueff + 2) / (dimension + this.mueff + 5);
    this.damps = 1 + 2 * Math.max(0, Math.sqrt((this.mueff - 1) / (dimension + 1)) - 1) + this.cs;

    // Covariance matrix adaptation parameters
    this.cc = (4 + this.mueff / dimension) / (dimension + 4 + 2 * this.mueff / dimension);
    this.c1 = 2 / (Math.pow(dimension + 1.3, 2) + this.mueff);
    this.cmu = Math.min(1 - this.c1, 2 * (this.mueff - 2 + 1 / this.mueff) / (Math.pow(dimension + 2, 2) + this.mueff));

    // Dynamic state variables
    this.ps = new Array(dimension).fill(0); // Evolution path for sigma
    this.pc = new Array(dimension).fill(0); // Evolution path for covariance
    this.C = this.identityMatrix(dimension); // Covariance matrix
    this.B = this.identityMatrix(dimension); // Eigenvectors
    this.D = new Array(dimension).fill(1); // Eigenvalues (sqrt)

    this.eigeneval = 0;
    this.generation = 0;

    // History
    this.bestFitness = Infinity;
    this.bestSolution = null;
    this.fitnessHistory = [];
  }

  /**
   * Initialize recombination weights
   */
  initializeWeights() {
    const weights = [];
    for (let i = 0; i < this.mu; i++) {
      weights.push(Math.log(this.mu + 0.5) - Math.log(i + 1));
    }
    const sum = weights.reduce((a, b) => a + b, 0);
    return weights.map(w => w / sum);
  }

  /**
   * Create identity matrix
   */
  identityMatrix(n) {
    const matrix = [];
    for (let i = 0; i < n; i++) {
      matrix[i] = [];
      for (let j = 0; j < n; j++) {
        matrix[i][j] = i === j ? 1 : 0;
      }
    }
    return matrix;
  }

  /**
   * Generate new population
   */
  samplePopulation() {
    const population = [];

    for (let i = 0; i < this.lambda; i++) {
      // Sample from N(0, I)
      const z = [];
      for (let j = 0; j < this.dimension; j++) {
        z.push(this.randn());
      }

      // Transform to N(m, σ²C)
      const y = this.transform(z);
      const x = this.mean.map((m, idx) => m + this.sigma * y[idx]);

      population.push({ x, z, fitness: null });
    }

    return population;
  }

  /**
   * Transform N(0,I) to N(0,C) using B*D
   */
  transform(z) {
    const y = new Array(this.dimension).fill(0);

    for (let i = 0; i < this.dimension; i++) {
      for (let j = 0; j < this.dimension; j++) {
        y[i] += this.B[i][j] * this.D[j] * z[j];
      }
    }

    return y;
  }

  /**
   * Box-Muller transform for normal distribution
   */
  randn() {
    const u1 = Math.random();
    const u2 = Math.random();
    return Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
  }

  /**
   * Update distribution parameters
   */
  update(population) {
    // Sort by fitness
    population.sort((a, b) => a.fitness - b.fitness);

    // Update best
    if (population[0].fitness < this.bestFitness) {
      this.bestFitness = population[0].fitness;
      this.bestSolution = [...population[0].x];
    }

    // Recombination: weighted average of top mu individuals
    const oldMean = [...this.mean];
    this.mean.fill(0);

    for (let i = 0; i < this.mu; i++) {
      for (let j = 0; j < this.dimension; j++) {
        this.mean[j] += this.weights[i] * population[i].x[j];
      }
    }

    // Cumulation: update evolution paths
    const meanShift = this.mean.map((m, i) => (m - oldMean[i]) / this.sigma);

    // Update ps (for sigma adaptation)
    const BDinv = this.computeBDinv();
    const Cinv_half_meanShift = this.matvec(BDinv, meanShift);

    for (let i = 0; i < this.dimension; i++) {
      this.ps[i] = (1 - this.cs) * this.ps[i] +
                   Math.sqrt(this.cs * (2 - this.cs) * this.mueff) * Cinv_half_meanShift[i];
    }

    // Update pc (for covariance adaptation)
    const hsig = this.vecnorm(this.ps) / Math.sqrt(1 - Math.pow(1 - this.cs, 2 * (this.generation + 1))) <
                 (1.4 + 2 / (this.dimension + 1)) * this.expectedNorm();

    for (let i = 0; i < this.dimension; i++) {
      this.pc[i] = (1 - this.cc) * this.pc[i];
      if (hsig) {
        this.pc[i] += Math.sqrt(this.cc * (2 - this.cc) * this.mueff) * meanShift[i];
      }
    }

    // Adapt covariance matrix
    this.adaptCovariance(population, oldMean, hsig);

    // Adapt step size
    this.adaptStepSize();

    // Update eigendecomposition periodically
    if (this.generation - this.eigeneval > 1 / (this.c1 + this.cmu) / this.dimension / 10) {
      this.eigeneval = this.generation;
      this.updateEigen();
    }

    this.generation++;
    this.fitnessHistory.push(this.bestFitness);
  }

  /**
   * Adapt covariance matrix
   */
  adaptCovariance(population, oldMean, hsig) {
    // Rank-one update
    const rank1 = this.outerProduct(this.pc, this.pc);

    // Rank-mu update
    const rankmu = this.identityMatrix(this.dimension);
    for (let k = 0; k < this.mu; k++) {
      const diff = population[k].x.map((x, i) => (x - oldMean[i]) / this.sigma);
      const outer = this.outerProduct(diff, diff);

      for (let i = 0; i < this.dimension; i++) {
        for (let j = 0; j < this.dimension; j++) {
          rankmu[i][j] += this.weights[k] * outer[i][j];
        }
      }
    }

    // Update C
    const c1a = hsig ? 0 : this.c1 * this.cc * (2 - this.cc);

    for (let i = 0; i < this.dimension; i++) {
      for (let j = 0; j < this.dimension; j++) {
        this.C[i][j] = (1 - this.c1 - this.cmu + c1a) * this.C[i][j] +
                       this.c1 * rank1[i][j] +
                       this.cmu * rankmu[i][j];
      }
    }
  }

  /**
   * Adapt step size using cumulative path length
   */
  adaptStepSize() {
    const psNorm = this.vecnorm(this.ps);
    const expectedNorm = this.expectedNorm();

    this.sigma *= Math.exp((this.cs / this.damps) * (psNorm / expectedNorm - 1));
  }

  /**
   * Update eigendecomposition of C
   * Simplified: use power iteration for dominant eigenvector
   */
  updateEigen() {
    // Simplified eigendecomposition
    // In production, use proper SVD/eigenvalue decomposition
    for (let i = 0; i < this.dimension; i++) {
      this.D[i] = Math.sqrt(Math.max(0, this.C[i][i]));
      for (let j = 0; j < this.dimension; j++) {
        this.B[i][j] = i === j ? 1 : 0;
      }
    }
  }

  /**
   * Compute B * D^(-1)
   */
  computeBDinv() {
    const BDinv = [];
    for (let i = 0; i < this.dimension; i++) {
      BDinv[i] = [];
      for (let j = 0; j < this.dimension; j++) {
        BDinv[i][j] = this.B[i][j] / (this.D[j] + 1e-10);
      }
    }
    return BDinv;
  }

  /**
   * Matrix-vector multiplication
   */
  matvec(matrix, vec) {
    const result = new Array(this.dimension).fill(0);
    for (let i = 0; i < this.dimension; i++) {
      for (let j = 0; j < this.dimension; j++) {
        result[i] += matrix[i][j] * vec[j];
      }
    }
    return result;
  }

  /**
   * Outer product of two vectors
   */
  outerProduct(v1, v2) {
    const result = [];
    for (let i = 0; i < v1.length; i++) {
      result[i] = [];
      for (let j = 0; j < v2.length; j++) {
        result[i][j] = v1[i] * v2[j];
      }
    }
    return result;
  }

  /**
   * Vector norm
   */
  vecnorm(vec) {
    return Math.sqrt(vec.reduce((sum, x) => sum + x * x, 0));
  }

  /**
   * Expected norm of N(0,I)
   */
  expectedNorm() {
    const n = this.dimension;
    return Math.sqrt(n) * (1 - 1 / (4 * n) + 1 / (21 * n * n));
  }

  /**
   * Get current best solution
   */
  getBest() {
    return {
      solution: this.bestSolution,
      fitness: this.bestFitness,
      generation: this.generation
    };
  }
}

/**
 * Optimize gripper topology for multi-objective performance
 * @param {Function} objectiveFunction - f(gripperParams) -> fitness score
 * @param {Object} bounds - Parameter bounds
 * @param {number} maxGenerations - Maximum generations
 * @returns {Object} - Optimization result
 */
export function optimizeGripperTopology(objectiveFunction, bounds, maxGenerations = 50) {
  const dimension = Object.keys(bounds).length;

  // Initialize with center of bounds
  const initialMean = Object.keys(bounds).map(key => {
    const [min, max] = bounds[key];
    return (min + max) / 2;
  });

  const optimizer = new CMAES(dimension, initialMean, 0.3);

  console.log(`Starting CMA-ES optimization (${dimension}D, ${maxGenerations} generations)...`);

  for (let gen = 0; gen < maxGenerations; gen++) {
    // Sample population
    const population = optimizer.samplePopulation();

    // Evaluate fitness
    for (const individual of population) {
      // Map to bounded space
      const params = {};
      const keys = Object.keys(bounds);
      keys.forEach((key, i) => {
        const [min, max] = bounds[key];
        // Sigmoid transform to bounds
        const sigmoid = 1 / (1 + Math.exp(-individual.x[i]));
        params[key] = min + sigmoid * (max - min);
      });

      individual.fitness = objectiveFunction(params);
    }

    // Update distribution
    optimizer.update(population);

    if (gen % 10 === 0) {
      const best = optimizer.getBest();
      console.log(`Generation ${gen}: Best fitness = ${best.fitness.toFixed(4)}`);
    }
  }

  const result = optimizer.getBest();

  // Map best solution back to parameter space
  const bestParams = {};
  const keys = Object.keys(bounds);
  keys.forEach((key, i) => {
    const [min, max] = bounds[key];
    const sigmoid = 1 / (1 + Math.exp(-result.solution[i]));
    bestParams[key] = min + sigmoid * (max - min);
  });

  return {
    parameters: bestParams,
    fitness: result.fitness,
    generation: result.generation,
    history: optimizer.fitnessHistory
  };
}

/**
 * Multi-objective Pareto optimization
 * Find Pareto-optimal gripper designs
 */
export function paretoOptimization(objectiveFunctions, bounds, populationSize = 20, generations = 30) {
  const dimension = Object.keys(bounds).length;
  const paretoFront = [];

  console.log(`Starting Pareto optimization (${objectiveFunctions.length} objectives)...`);

  // Initialize random population
  let population = [];
  for (let i = 0; i < populationSize; i++) {
    const individual = {};
    Object.keys(bounds).forEach(key => {
      const [min, max] = bounds[key];
      individual[key] = min + Math.random() * (max - min);
    });
    population.push(individual);
  }

  for (let gen = 0; gen < generations; gen++) {
    // Evaluate all objectives
    const evaluated = population.map(params => {
      const objectives = objectiveFunctions.map(f => f(params));
      return { params, objectives };
    });

    // Find non-dominated solutions
    const nonDominated = [];
    for (const candidate of evaluated) {
      let isDominated = false;

      for (const other of evaluated) {
        if (candidate === other) continue;

        // Check if other dominates candidate
        let betterInAll = true;
        let betterInAny = false;

        for (let obj = 0; obj < candidate.objectives.length; obj++) {
          if (other.objectives[obj] > candidate.objectives[obj]) {
            betterInAll = false;
          }
          if (other.objectives[obj] < candidate.objectives[obj]) {
            betterInAny = true;
          }
        }

        if (betterInAll && betterInAny) {
          isDominated = true;
          break;
        }
      }

      if (!isDominated) {
        nonDominated.push(candidate);
      }
    }

    // Update Pareto front
    paretoFront.push(...nonDominated);

    // Generate new population (mutation + crossover)
    population = generateNextGeneration(nonDominated, populationSize, bounds);

    if (gen % 10 === 0) {
      console.log(`Generation ${gen}: Pareto front size = ${nonDominated.length}`);
    }
  }

  return paretoFront;
}

/**
 * Generate next generation through mutation and crossover
 */
function generateNextGeneration(parents, populationSize, bounds) {
  const nextGen = [];

  // Keep best parents
  nextGen.push(...parents.slice(0, Math.min(5, parents.length)).map(p => ({ ...p.params })));

  // Generate offspring
  while (nextGen.length < populationSize) {
    const parent1 = parents[Math.floor(Math.random() * parents.length)];
    const parent2 = parents[Math.floor(Math.random() * parents.length)];

    const offspring = {};
    Object.keys(bounds).forEach(key => {
      // Crossover
      const alpha = Math.random();
      let value = alpha * parent1.params[key] + (1 - alpha) * parent2.params[key];

      // Mutation
      if (Math.random() < 0.1) {
        const [min, max] = bounds[key];
        const range = max - min;
        value += (Math.random() - 0.5) * range * 0.2;
      }

      // Clamp to bounds
      const [min, max] = bounds[key];
      offspring[key] = Math.max(min, Math.min(max, value));
    });

    nextGen.push(offspring);
  }

  return nextGen;
}
