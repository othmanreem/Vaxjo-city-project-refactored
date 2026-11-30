import { makeBuildingLayer } from './buildingLayer.js';

export const INFRASTRUCTURE = {
  schools: { type: 'school', color: [244, 155, 81, 230] },
  hospitals: { type: 'hospital', color: [230, 95, 118, 230] },
  'residential-buildings': { type: 'house', color: [103, 136, 160, 210] }
};

export function makeInfrastructureLayer(id, features, height, onClick) {
  return makeBuildingLayer({ id, data: features, height, color: INFRASTRUCTURE[id].color, onClick });
}
