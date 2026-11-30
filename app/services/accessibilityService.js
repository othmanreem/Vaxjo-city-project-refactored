import { DATA_PATHS } from '../config/dataPaths.js';
import { loadJson } from './dataService.js';

const SERVICES = ['school', 'hospital'];

export async function getNearestServices([longitude, latitude]) {
  const data = await loadJson(DATA_PATHS.scores);
  const location = data.find(entry =>
    Math.abs(entry.long - longitude) < 1e-6 && Math.abs(entry.lati - latitude) < 1e-6
  );

  return SERVICES.map(type => {
    const closest = location?.[`${type}s`]?.reduce((nearest, candidate) => {
      if (!Number.isFinite(candidate.distance)) return nearest;
      return !nearest || candidate.distance < nearest.distance ? candidate : nearest;
    }, null);
    return { type, closest };
  });
}
