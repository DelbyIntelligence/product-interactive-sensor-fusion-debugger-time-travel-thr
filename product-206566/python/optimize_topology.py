#!/usr/bin/env python3
"""
Gripper topology optimization using CMA-ES
Finds Pareto-optimal gripper designs for multi-material handling
"""

import numpy as np
from typing import Callable, Dict, List, Tuple
import json
from dataclasses import dataclass
import pickle


@dataclass
class OptimizationResult:
    """Optimization result"""
    best_params: Dict[str, float]
    best_fitness: float
    generation: int
    fitness_history: List[float]
    pareto_front: List[Dict]


class CMAES:
    """CMA-ES optimizer"""

    def __init__(self, dimension: int, initial_mean: np.ndarray, initial_sigma: float = 0.3):
        self.dimension = dimension
        self.mean = initial_mean.copy()
        self.sigma = initial_sigma

        # Population parameters
        self.lambda_ = 4 + int(3 * np.log(dimension))
        self.mu = self.lambda_ // 2

        # Weights
        self.weights = np.log(self.mu + 0.5) - np.log(np.arange(1, self.mu + 1))
        self.weights /= np.sum(self.weights)
        self.mu_eff = 1 / np.sum(self.weights ** 2)

        # Adaptation parameters
        self.cs = (self.mu_eff + 2) / (dimension + self.mu_eff + 5)
        self.damps = 1 + 2 * max(0, np.sqrt((self.mu_eff - 1) / (dimension + 1)) - 1) + self.cs

        self.cc = (4 + self.mu_eff / dimension) / (dimension + 4 + 2 * self.mu_eff / dimension)
        self.c1 = 2 / ((dimension + 1.3) ** 2 + self.mu_eff)
        self.cmu = min(1 - self.c1, 2 * (self.mu_eff - 2 + 1 / self.mu_eff) / ((dimension + 2) ** 2 + self.mu_eff))

        # Evolution paths
        self.ps = np.zeros(dimension)
        self.pc = np.zeros(dimension)

        # Covariance matrix
        self.C = np.eye(dimension)
        self.B = np.eye(dimension)
        self.D = np.ones(dimension)

        self.eigeneval = 0
        self.generation = 0
        self.best_fitness = np.inf
        self.best_solution = None
        self.fitness_history = []

    def sample_population(self) -> List[np.ndarray]:
        """Generate new population"""
        population = []

        for _ in range(self.lambda_):
            z = np.random.randn(self.dimension)
            y = self.B @ (self.D * z)
            x = self.mean + self.sigma * y
            population.append(x)

        return population

    def update(self, population: List[np.ndarray], fitness: np.ndarray):
        """Update distribution parameters"""

        # Sort by fitness
        indices = np.argsort(fitness)
        population = [population[i] for i in indices]
        fitness = fitness[indices]

        # Update best
        if fitness[0] < self.best_fitness:
            self.best_fitness = fitness[0]
            self.best_solution = population[0].copy()

        # Recombination
        old_mean = self.mean.copy()
        self.mean = np.zeros(self.dimension)
        for i in range(self.mu):
            self.mean += self.weights[i] * population[i]

        # Update evolution paths
        mean_shift = (self.mean - old_mean) / self.sigma

        # ps update
        C_inv_half = self.B @ np.diag(1 / self.D) @ self.B.T
        self.ps = (1 - self.cs) * self.ps + \
                  np.sqrt(self.cs * (2 - self.cs) * self.mu_eff) * (C_inv_half @ mean_shift)

        # pc update
        ps_norm = np.linalg.norm(self.ps)
        expected_norm = np.sqrt(self.dimension) * (1 - 1 / (4 * self.dimension) + 1 / (21 * self.dimension ** 2))
        hsig = ps_norm / np.sqrt(1 - (1 - self.cs) ** (2 * (self.generation + 1))) < \
               (1.4 + 2 / (self.dimension + 1)) * expected_norm

        self.pc = (1 - self.cc) * self.pc
        if hsig:
            self.pc += np.sqrt(self.cc * (2 - self.cc) * self.mu_eff) * mean_shift

        # Adapt covariance matrix
        rank_one = np.outer(self.pc, self.pc)

        rank_mu = np.zeros((self.dimension, self.dimension))
        for i in range(self.mu):
            diff = (population[i] - old_mean) / self.sigma
            rank_mu += self.weights[i] * np.outer(diff, diff)

        self.C = (1 - self.c1 - self.cmu) * self.C + self.c1 * rank_one + self.cmu * rank_mu

        # Adapt step size
        self.sigma *= np.exp((self.cs / self.damps) * (ps_norm / expected_norm - 1))

        # Update eigendecomposition periodically
        if self.generation - self.eigeneval > 1 / (self.c1 + self.cmu) / self.dimension / 10:
            self.eigeneval = self.generation
            self.C = (self.C + self.C.T) / 2  # Ensure symmetry
            self.D, self.B = np.linalg.eigh(self.C)
            self.D = np.sqrt(np.maximum(0, self.D))

        self.generation += 1
        self.fitness_history.append(self.best_fitness)


def optimize_gripper(
    objective_fn: Callable,
    bounds: Dict[str, Tuple[float, float]],
    max_generations: int = 50,
    verbose: bool = True
) -> OptimizationResult:
    """Optimize gripper design using CMA-ES"""

    # Setup
    param_names = list(bounds.keys())
    dimension = len(param_names)

    # Initial mean (center of bounds)
    initial_mean = np.array([(bounds[k][0] + bounds[k][1]) / 2 for k in param_names])

    # Transform to unbounded space
    def transform_to_bounded(x):
        """Transform from unbounded to bounded space"""
        params = {}
        for i, name in enumerate(param_names):
            low, high = bounds[name]
            # Sigmoid transformation
            sigmoid = 1 / (1 + np.exp(-x[i]))
            params[name] = low + sigmoid * (high - low)
        return params

    def objective_transformed(x):
        """Objective in unbounded space"""
        params = transform_to_bounded(x)
        return objective_fn(params)

    # Initialize CMA-ES
    cmaes = CMAES(dimension, np.zeros(dimension), initial_sigma=0.5)

    if verbose:
        print(f"Starting CMA-ES optimization")
        print(f"Parameters: {param_names}")
        print(f"Population size: {cmaes.lambda_}")
        print(f"Max generations: {max_generations}")
        print()

    # Optimization loop
    for gen in range(max_generations):
        # Sample population
        population = cmaes.sample_population()

        # Evaluate fitness
        fitness = np.array([objective_transformed(x) for x in population])

        # Update
        cmaes.update(population, fitness)

        if verbose and gen % 10 == 0:
            print(f"Generation {gen:3d}: Best fitness = {cmaes.best_fitness:.6f}, "
                  f"Sigma = {cmaes.sigma:.4f}")

    # Extract best parameters
    best_params = transform_to_bounded(cmaes.best_solution)

    if verbose:
        print(f"\nOptimization complete!")
        print(f"Best fitness: {cmaes.best_fitness:.6f}")
        print(f"Best parameters:")
        for name, value in best_params.items():
            print(f"  {name}: {value:.4f}")

    return OptimizationResult(
        best_params=best_params,
        best_fitness=cmaes.best_fitness,
        generation=cmaes.generation,
        fitness_history=cmaes.fitness_history,
        pareto_front=[]
    )


def multi_objective_optimization(
    objective_fns: List[Callable],
    bounds: Dict[str, Tuple[float, float]],
    population_size: int = 30,
    generations: int = 50,
    verbose: bool = True
) -> List[Dict]:
    """Multi-objective Pareto optimization"""

    param_names = list(bounds.keys())

    # Initialize population
    population = []
    for _ in range(population_size):
        individual = {
            name: np.random.uniform(bounds[name][0], bounds[name][1])
            for name in param_names
        }
        population.append(individual)

    if verbose:
        print(f"Starting multi-objective optimization")
        print(f"Objectives: {len(objective_fns)}")
        print(f"Population: {population_size}")
        print()

    # Evolution
    for gen in range(generations):
        # Evaluate objectives
        evaluated = []
        for individual in population:
            objectives = [f(individual) for f in objective_fns]
            evaluated.append({
                'params': individual,
                'objectives': objectives
            })

        # Find Pareto front
        pareto_front = []
        for candidate in evaluated:
            dominated = False

            for other in evaluated:
                if candidate == other:
                    continue

                # Check if other dominates candidate
                better_in_all = all(
                    other['objectives'][i] <= candidate['objectives'][i]
                    for i in range(len(objective_fns))
                )
                better_in_any = any(
                    other['objectives'][i] < candidate['objectives'][i]
                    for i in range(len(objective_fns))
                )

                if better_in_all and better_in_any:
                    dominated = True
                    break

            if not dominated:
                pareto_front.append(candidate)

        # Generate next population
        population = []

        # Keep best from Pareto front
        for ind in pareto_front[:5]:
            population.append(ind['params'].copy())

        # Generate offspring
        while len(population) < population_size:
            parent1 = pareto_front[np.random.randint(len(pareto_front))]
            parent2 = pareto_front[np.random.randint(len(pareto_front))]

            offspring = {}
            for name in param_names:
                # Crossover
                alpha = np.random.random()
                value = alpha * parent1['params'][name] + (1 - alpha) * parent2['params'][name]

                # Mutation
                if np.random.random() < 0.1:
                    low, high = bounds[name]
                    value += np.random.normal(0, (high - low) * 0.1)

                # Clamp
                low, high = bounds[name]
                offspring[name] = np.clip(value, low, high)

            population.append(offspring)

        if verbose and gen % 10 == 0:
            print(f"Generation {gen:3d}: Pareto front size = {len(pareto_front)}")

    if verbose:
        print(f"\nOptimization complete!")
        print(f"Final Pareto front size: {len(pareto_front)}")

    return pareto_front


def main():
    """Example optimization"""

    # Load trained model for fitness evaluation
    try:
        with open('grasp_predictor_model.pkl', 'rb') as f:
            model_data = pickle.load(f)
        print("Loaded trained model for fitness evaluation")
    except FileNotFoundError:
        print("Warning: Model not found, using heuristic fitness")
        model_data = None

    # Define optimization bounds
    bounds = {
        'finger_length': (3.0, 8.0),
        'finger_width': (0.5, 3.0),
        'durometer': (10.0, 70.0),
        'curvature': (0.0, 1.0),
        'finger_spacing': (1.0, 4.0)
    }

    # Single-objective: maximize grasp success for cotton
    def cotton_grasp_quality(params):
        """Fitness function for cotton fabric"""

        # Heuristic quality (in production: use trained model + FEM)
        score = (
            params['finger_length'] * 0.05 +
            params['finger_width'] * 0.1 +
            (60 - abs(params['durometer'] - 30)) * 0.01 +
            params['curvature'] * 0.3 -
            abs(params['finger_spacing'] - 2) * 0.1
        )

        return -score  # Minimize negative score

    # Run optimization
    result = optimize_gripper(
        cotton_grasp_quality,
        bounds,
        max_generations=50,
        verbose=True
    )

    # Save result
    with open('optimized_gripper_cotton.json', 'w') as f:
        json.dump({
            'parameters': result.best_params,
            'fitness': result.best_fitness,
            'generation': result.generation,
            'fitness_history': result.fitness_history
        }, f, indent=2)

    print("\nOptimization result saved to optimized_gripper_cotton.json")

    # Multi-objective: optimize for multiple fabrics
    print("\n" + "=" * 60)
    print("Running multi-objective optimization...")
    print("=" * 60 + "\n")

    def cotton_fitness(params):
        return -cotton_grasp_quality(params)

    def polyester_fitness(params):
        # Different optimal parameters for polyester
        score = (
            params['finger_length'] * 0.04 +
            params['finger_width'] * 0.08 +
            (60 - abs(params['durometer'] - 45)) * 0.01 +
            params['curvature'] * 0.25
        )
        return -score

    def nylon_fitness(params):
        score = (
            params['finger_length'] * 0.06 +
            params['finger_width'] * 0.12 +
            (60 - abs(params['durometer'] - 35)) * 0.01 +
            params['curvature'] * 0.35
        )
        return -score

    pareto_front = multi_objective_optimization(
        [cotton_fitness, polyester_fitness, nylon_fitness],
        bounds,
        population_size=30,
        generations=50,
        verbose=True
    )

    # Save Pareto front
    with open('pareto_front.json', 'w') as f:
        json.dump([
            {
                'params': p['params'],
                'objectives': p['objectives']
            }
            for p in pareto_front
        ], f, indent=2)

    print("\nPareto front saved to pareto_front.json")


if __name__ == '__main__':
    main()
