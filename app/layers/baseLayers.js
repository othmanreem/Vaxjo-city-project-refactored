import { TileLayer } from '@deck.gl/geo-layers';
import { BitmapLayer, TextLayer } from '@deck.gl/layers';
import { CollisionFilterExtension } from '@deck.gl/extensions';
import { API_CONFIG } from '../config/api.js';
import { getFirstRing } from '../utils/geometry.js';

const VAXJO_EXTENT = [14.67096260846214, 56.82092301173761, 14.91808548180801, 56.97853903724722];
const collisionFilter = new CollisionFilterExtension();

export function makeBasemap() {
  const { cartoKey } = API_CONFIG;
  const query = cartoKey ? `?key=${encodeURIComponent(cartoKey)}` : '';
  return new TileLayer({
    id: 'TilemapLayer',
    data: `https://basemaps.cartocdn.com/light_all/{z}/{x}/{y}.png${query}`,
    maxZoom: 19,
    minZoom: 10,
    extent: VAXJO_EXTENT,
    pickable: true,
    renderSubLayers: props => {
      const { west, south, east, north } = props.tile.bbox;
      return new BitmapLayer(props, {
        data: null,
        image: props.data,
        bounds: [west, south, east, north]
      });
    }
  });
}

export function makeBuildingLabels(features) {
  return new TextLayer({
    id: 'text',
    data: features,
    extensions: [collisionFilter],
    getCollisionPriority: feature => feature.properties._mean,
    pickable: true,
    getPixelOffset: [2, 2],
    getPosition: feature => {
      const [lon, lat] = getFirstRing(feature)[0];
      return [lon, lat, feature.properties._mean + 60];
    },
    getText: feature => feature.properties.building === 'yes' ? '' : feature.properties.building,
    getColor: [255, 0, 0],
    getSize: 20,
    getTextAnchor: 'middle'
  });
}
