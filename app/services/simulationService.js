import { getFirstRing } from '../utils/geometry.js';
import { getDrivingMatrix } from './routingService.js';

const RESIDENTIAL_TYPES = new Set([
  'house', 'yes', 'residential', 'apartments', 'detached', 'semidetached_house', 'terrace'
]);

function centroid(feature) {
  const ring = getFirstRing(feature);
  const points = ring?.filter(point =>
    Array.isArray(point) && Number.isFinite(Number(point[0])) && Number.isFinite(Number(point[1]))
  );
  if (!points?.length) return null;

  const first = points[0];
  const last = points.at(-1);
  if (points.length > 1 && first[0] === last[0] && first[1] === last[1]) points.pop();

  const [longitude, latitude] = points.reduce(
    ([lon, lat], point) => [lon + Number(point[0]), lat + Number(point[1])], [0, 0]
  );
  return [longitude / points.length, latitude / points.length];
}

export function getResidentialPoints(features) {
  return features
    .filter(feature => RESIDENTIAL_TYPES.has(String(feature.properties?.building).toLowerCase()))
    .map(centroid)
    .filter(Boolean);
}

function haversineKm(a, b) {
  const rad = Math.PI / 180;
  const dLat = (b[1] - a[1]) * rad;
  const dLon = (b[0] - a[0]) * rad;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a[1] * rad) * Math.cos(b[1] * rad) * Math.sin(dLon / 2) ** 2;
  return 6371.0088 * 2 * Math.asin(Math.min(1, Math.sqrt(h)));
}

export async function calculateDistances(origin, points, { driving, signal, onProgress }) {
  if (!points.length) throw new Error('No residential buildings found.');
  const direct = points.map(point => haversineKm(origin, point));
  const makeRows = distances => points.map((point, i) => [...point, distances[i]]);
  const straightLineRows = makeRows(direct);
  if (!driving) return { rows: straightLineRows, method: 'straight-line' };

  const distances = [...direct];
  const batchSize = 40;
  try {
    onProgress(straightLineRows, 0);
    for (let i = 0; i < points.length; i += batchSize) {
      signal.throwIfAborted();
      const chunk = points.slice(i, i + batchSize);
      const result = await getDrivingMatrix([origin, ...chunk], { signal });
      const matrix = result?.distances?.[0];
      if (!Array.isArray(matrix) || matrix.length !== chunk.length + 1) {
        throw new Error('Incomplete routing matrix response');
      }
      chunk.forEach((_, j) => {
        if (Number.isFinite(matrix[j + 1])) distances[i + j] = matrix[j + 1];
      });
      onProgress(makeRows(distances), i + chunk.length);
    }
    return { rows: makeRows(distances), method: 'driving' };
  } catch (error) {
    if (signal.aborted || error.name === 'AbortError') throw error;
    return { rows: straightLineRows, method: 'straight-line', error: error.message };
  }
}
