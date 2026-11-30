import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { setTimeout as delay } from 'node:timers/promises';
import 'dotenv/config';
import { getFirstRing } from '../app/utils/geometry.js';

const LEGACY_DATASET = new URL(
  '../public/data/buildings/wgs84-vaxjo-osm-building-heights-ym-subtract-mhm-15-11-2024.geojson',
  import.meta.url
);
const MATRIX_URL = 'https://api.openrouteservice.org/v2/matrix/driving-car';
const SAVE_URL = 'http://localhost:3001/save';
const BATCH_SIZE = 40;

async function requestDistances(origin, destinations, apiKey) {
  const response = await fetch(MATRIX_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: apiKey },
    body: JSON.stringify({
      locations: [origin, ...destinations],
      metrics: ['distance'],
      units: 'km',
      sources: [0]
    })
  });
  if (!response.ok) throw new Error(`Distance matrix request failed (HTTP ${response.status}).`);
  const { distances } = await response.json();
  const row = distances?.[0];
  if (!Array.isArray(row) || row.length !== destinations.length + 1) {
    throw new Error('Incomplete distance matrix response.');
  }
  return row.slice(1);
}

async function saveBatch(data) {
  const response = await fetch(SAVE_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ data })
  });
  if (!response.ok) throw new Error(`Saving distances failed (HTTP ${response.status}).`);
}

export async function init(dataset = LEGACY_DATASET) {
  const apiKey = process.env.ORS_API_KEY;
  if (!apiKey) throw new Error('Set ORS_API_KEY before generating hospital distances.');

  const { features } = JSON.parse(await readFile(dataset, 'utf8'));
  const coordinatesFor = type => features
    .filter(feature => feature.properties.building === type)
    .map(feature => getFirstRing(feature)?.[0])
    .filter(pair => pair?.length === 2 && pair.every(Number.isFinite));
  const houses = coordinatesFor('house');
  const hospitals = coordinatesFor('hospital');
  if (!houses.length || !hospitals.length) {
    throw new Error('The dataset must contain houses and hospitals with valid coordinates.');
  }

  let firstRequest = true;
  for (let i = 0; i < houses.length; i += BATCH_SIZE) {
    const points = houses.slice(i, i + BATCH_SIZE);
    const batch = points.map(([long, lati]) => ({ long, lati, hospitals: [] }));
    for (const [lon, lat] of hospitals) {
      if (!firstRequest) await delay(2500);
      firstRequest = false;
      const distances = await requestDistances([lon, lat], points, apiKey);
      batch.forEach((house, j) => {
        house.hospitals.push({ lon, lat, distance: distances[j] });
      });
    }
    await saveBatch(batch);
  }
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  init(process.argv[2]).catch(error => {
    console.error(`Could not generate hospital distances: ${error.message}`);
    process.exitCode = 1;
  });
}
