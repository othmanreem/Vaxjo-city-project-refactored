export function getFirstRing(feature) {
  const geometry = feature?.geometry;
  switch (geometry?.type) {
    case 'Point': return [geometry.coordinates];
    case 'Polygon': return geometry.coordinates?.[0];
    case 'MultiPolygon': return geometry.coordinates?.[0]?.[0];
    default: return null;
  }
}

export function generatePolygonCoordinates([longitude, latitude], radius, sides) {
  const radians = Math.PI / 180;
  const centerLat = latitude * radians;
  const centerLon = longitude * radians;
  const angularDistance = radius / 6371000;
  const ring = [];

  for (let i = 0; i < sides; i++) {
    const angle = 2 * Math.PI * i / sides;
    const lat = Math.asin(
      Math.sin(centerLat) * Math.cos(angularDistance) +
      Math.cos(centerLat) * Math.sin(angularDistance) * Math.cos(angle)
    );
    const lon = centerLon + Math.atan2(
      Math.sin(angle) * Math.sin(angularDistance) * Math.cos(centerLat),
      Math.cos(angularDistance) - Math.sin(centerLat) * Math.sin(lat)
    );
    ring.push([lon / radians, lat / radians]);
  }

  ring.push(ring[0]);
  return ring;
}
