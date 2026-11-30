import { getScoreColor, SCORE_TYPES, VIRIDIS_COLORS } from '../layers/analysisLayers.js';

const SERVICE_COLORS = { school: '#db3447', hospital: '#3498db' };

export function showAccessibilityScore(score) {
  const panel = document.getElementById('info-elem');
  panel.hidden = !score;
  if (!score) return;

  const { min, max } = SCORE_TYPES[score];
  const legend = document.getElementById('legendDiv');
  const start = document.createElement('div');
  start.textContent = `${min} km`;
  const end = document.createElement('div');
  end.className = 'legend-end';
  end.textContent = `${max} km`;
  const colors = document.createElement('div');
  colors.className = 'score-colors';
  for (let i = 0; i <= 10; i++) {
    const distance = Math.max(min, 0.5) * (max / Math.max(min, 0.5)) ** (i / 10);
    const swatch = document.createElement('span');
    swatch.style.background = `rgb(${getScoreColor(distance, SCORE_TYPES[score]).join(', ')})`;
    colors.append(swatch);
  }
  legend.replaceChildren(start, colors, end);
}

export function showServiceDistances(services = []) {
  for (const type of Object.keys(SERVICE_COLORS)) {
    const output = document.getElementById(`${type}-distance-output`);
    output.replaceChildren();
    const service = services.find(service => service.type === type);
    if (!service) continue;

    const { closest } = service;
    if (!closest) {
      output.textContent = `Nearest ${type} distance unavailable.`;
      continue;
    }
    const row = document.createElement('div');
    row.className = 'service-distance';
    const bar = document.createElement('span');
    bar.className = 'service-distance-bar';
    bar.style.width = `${closest.distance * 10}px`;
    bar.style.background = SERVICE_COLORS[type];
    const label = document.createElement('span');
    label.textContent = `${closest.distance.toFixed(2)} km to nearest ${type}`;
    row.append(bar, label);
    output.append(row);
  }
}

export function setSimulationLoading(message) {
  const indicator = document.getElementById('loading');
  indicator.hidden = !message;
  indicator.textContent = message;
}

export function showSimulationResult({ rows, method, error }) {
  const status = document.getElementById('distance-method-status');
  if (!rows?.length) {
    status.textContent = `Distance visualization unavailable: ${error}`;
    return;
  }

  const distances = rows.map(row => row[2]).filter(Number.isFinite);
  const sum = distances.reduce((a, b) => a + b, 0);
  const sumSquares = distances.reduce((a, b) => a + b * b, 0);
  const equality = sumSquares ? sum * sum / (distances.length * sumSquares) : 1;
  document.getElementById('fairness').textContent = `Fairness Index: ${(1 - equality).toFixed(4)}`;
  document.getElementById('discrimination').textContent = `Discrimination Index: ${equality.toFixed(4)}`;

  const label = method === 'driving' ? 'Driving distance' : 'Straight-line distance';
  status.textContent = `${distances.length.toLocaleString()} residential buildings · ${label} (km)`;
  if (error) status.textContent += ` · Routing failed (${error})`;

  const legend = document.getElementById('distance-legend');
  const gradient = VIRIDIS_COLORS.map(rgb => `rgb(${rgb.join(', ')})`).join(', ');
  legend.querySelector('.distance-gradient').style.background = `linear-gradient(to right, ${gradient})`;
  legend.hidden = false;
}
