import { PathLayer, ScatterplotLayer } from '@deck.gl/layers';
import { makeBuildingLayer } from './buildingLayer.js';

export const SCORE_TYPES = {
  nearest_school: { layer: 'schools', min: 0, max: 8.18 },
  nearest_hospital: { layer: 'hospitals', min: 2.31, max: 22.3 }
};

export const VIRIDIS_COLORS = [
  [68, 1, 84], [72, 35, 116], [64, 67, 135], [52, 94, 141], [41, 120, 142],
  [32, 144, 140], [34, 167, 132], [68, 190, 112], [121, 209, 81], [181, 222, 43]
];

const SCORE_COLORS = [[175, 141, 195], [127, 191, 123], [145, 207, 96]];
const clamp = value => Math.max(0, Math.min(1, value));

export function getScoreColor(distance, { min, max }) {
  const logMin = Math.log(Math.max(min, 0.5));
  const value = clamp((Math.log(Math.max(distance, 0.5)) - logMin) / (Math.log(max) - logMin));
  const index = value < 0.5 ? 0 : 1;
  const fraction = value * 2 - index;
  return SCORE_COLORS[index].map((channel, i) =>
    Math.round(channel + fraction * (SCORE_COLORS[index + 1][i] - channel))
  );
}

export function makeScoreLayer(score, features, height, onClick) {
  return makeBuildingLayer({
    id: 'scoreLayer',
    data: features,
    height,
    color: feature => getScoreColor(feature.properties[`${score}_distance`], SCORE_TYPES[score]),
    onClick,
    lineColor: [255, 255, 255],
    highlightColor: [60, 180, 60, 180],
    updateTriggers: { getFillColor: score }
  });
}

export function makeRouteLayer(id, coordinates, color) {
  return new PathLayer({
    id,
    data: [coordinates],
    getPath: path => path,
    getColor: color,
    getWidth: 1,
    widthMinPixels: 4,
    parameters: { depthMask: false },
    pickable: true
  });
}

export function makeDistanceLayer(rows) {
  let min = Infinity;
  let max = -Infinity;
  for (const [, , distance] of rows) {
    if (!Number.isFinite(distance)) continue;
    min = Math.min(min, distance);
    max = Math.max(max, distance);
  }
  const span = max - min || 1;
  return new ScatterplotLayer({
    id: 'simulated-building-distance',
    data: rows,
    getPosition: row => [row[0], row[1]],
    getFillColor: row => {
      const index = Math.floor(clamp((row[2] - min) / span) * (VIRIDIS_COLORS.length - 1));
      return [...(VIRIDIS_COLORS[index] ?? VIRIDIS_COLORS.at(-1)), 215];
    },
    getRadius: 12,
    radiusUnits: 'meters',
    radiusMinPixels: 3,
    radiusMaxPixels: 16,
    pickable: true,
    updateTriggers: { getFillColor: [min, max] }
  });
}
