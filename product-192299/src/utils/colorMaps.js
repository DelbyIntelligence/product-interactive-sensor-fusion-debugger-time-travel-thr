// Color mapping utilities for visualization

/**
 * Convert scalar value to color using various colormaps
 */
export function valueToColor(value, colormap = 'viridis', min = 0, max = 1) {
  const normalized = Math.max(0, Math.min(1, (value - min) / (max - min)));

  switch (colormap) {
    case 'viridis':
      return viridis(normalized);
    case 'plasma':
      return plasma(normalized);
    case 'turbo':
      return turbo(normalized);
    case 'coolwarm':
      return coolwarm(normalized);
    case 'jet':
      return jet(normalized);
    default:
      return viridis(normalized);
  }
}

/**
 * Viridis colormap
 */
function viridis(t) {
  const c0 = [0.267004, 0.004874, 0.329415];
  const c1 = [0.127568, 0.566949, 0.550556];
  const c2 = [0.993248, 0.906157, 0.143936];

  if (t < 0.5) {
    const s = t * 2;
    return interpolateColor(c0, c1, s);
  } else {
    const s = (t - 0.5) * 2;
    return interpolateColor(c1, c2, s);
  }
}

/**
 * Plasma colormap
 */
function plasma(t) {
  const c0 = [0.050383, 0.029803, 0.527975];
  const c1 = [0.888793, 0.275191, 0.410821];
  const c2 = [0.940015, 0.975158, 0.131326];

  if (t < 0.5) {
    const s = t * 2;
    return interpolateColor(c0, c1, s);
  } else {
    const s = (t - 0.5) * 2;
    return interpolateColor(c1, c2, s);
  }
}

/**
 * Turbo colormap (improved rainbow)
 */
function turbo(t) {
  const r = Math.max(0, Math.min(1,
    1.13 * t - 0.03 +
    -5.78 * t ** 2 + 10.25 * t ** 3 +
    -7.75 * t ** 4 + 2.18 * t ** 5
  ));

  const g = Math.max(0, Math.min(1,
    0.01 + 1.88 * t +
    -9.07 * t ** 2 + 17.48 * t ** 3 +
    -14.83 * t ** 4 + 4.53 * t ** 5
  ));

  const b = Math.max(0, Math.min(1,
    0.34 + 1.03 * t +
    1.02 * t ** 2 - 8.51 * t ** 3 +
    11.71 * t ** 4 - 4.59 * t ** 5
  ));

  return rgbToHex(r, g, b);
}

/**
 * Cool-warm diverging colormap
 */
function coolwarm(t) {
  const r = (0.23 + 0.2196 * (1 + Math.cos((t + 0.25) * Math.PI * 2)));
  const g = (0.299 + 0.30804 * (1 + Math.cos(t * Math.PI * 2)));
  const b = (0.754 - 0.754 * t);

  return rgbToHex(
    Math.max(0, Math.min(1, r)),
    Math.max(0, Math.min(1, g)),
    Math.max(0, Math.min(1, b))
  );
}

/**
 * Jet colormap (classic rainbow)
 */
function jet(t) {
  let r, g, b;

  if (t < 0.25) {
    r = 0;
    g = 4 * t;
    b = 1;
  } else if (t < 0.5) {
    r = 0;
    g = 1;
    b = 1 - 4 * (t - 0.25);
  } else if (t < 0.75) {
    r = 4 * (t - 0.5);
    g = 1;
    b = 0;
  } else {
    r = 1;
    g = 1 - 4 * (t - 0.75);
    b = 0;
  }

  return rgbToHex(r, g, b);
}

/**
 * Interpolate between two RGB colors
 */
function interpolateColor(c1, c2, t) {
  const r = c1[0] + (c2[0] - c1[0]) * t;
  const g = c1[1] + (c2[1] - c1[1]) * t;
  const b = c1[2] + (c2[2] - c1[2]) * t;

  return rgbToHex(r, g, b);
}

/**
 * Convert RGB (0-1) to hex color
 */
function rgbToHex(r, g, b) {
  const toHex = (x) => {
    const hex = Math.round(x * 255).toString(16);
    return hex.length === 1 ? '0' + hex : hex;
  };

  return '#' + toHex(r) + toHex(g) + toHex(b);
}

/**
 * Get colormap legend data
 */
export function getColormapLegend(colormap, numSteps = 256) {
  const data = [];
  for (let i = 0; i < numSteps; i++) {
    const t = i / (numSteps - 1);
    data.push({
      value: t,
      color: valueToColor(t, colormap)
    });
  }
  return data;
}

/**
 * Categorical colors for different agents
 */
export const AGENT_COLORS = {
  PPO: '#3b82f6', // Blue
  SAC: '#10b981', // Green
  TD3: '#8b5cf6'  // Purple
};

/**
 * Material type colors
 */
export const MATERIAL_COLORS = {
  cable: '#2d3561',
  gasket: '#c44569',
  fabric: '#786fa6'
};

/**
 * Stiffness to color (for stiffness painting)
 */
export function stiffnessToColor(stiffness) {
  // Low stiffness = blue/purple, high stiffness = red/orange
  const r = Math.floor(stiffness * 255);
  const g = Math.floor((1 - stiffness) * 100);
  const b = Math.floor((1 - stiffness) * 255);

  return `rgb(${r}, ${g}, ${b})`;
}
