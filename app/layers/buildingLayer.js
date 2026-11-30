import { GeoJsonLayer } from '@deck.gl/layers';

export function makeBuildingLayer({
  id, data, height = 1, color, onClick, updateTriggers,
  lineColor = [248, 250, 252, 160], highlightColor = [20, 184, 166, 210]
}) {
  return new GeoJsonLayer({
    id,
    data,
    filled: true,
    stroked: true,
    extruded: true,
    getFillColor: color,
    getLineColor: lineColor,
    getElevation: feature => (Number(feature.properties?._mean) || 0) * height,
    pickable: true,
    autoHighlight: true,
    highlightColor,
    onClick,
    updateTriggers: { getElevation: height, ...updateTriggers }
  });
}
