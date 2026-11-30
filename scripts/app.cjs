const proj4 = require('proj4');

const webMercatorCoordinates = [
  [1633164.087021, 7723604.629157],
  [1660673.679445, 7755733.502829]
];

webMercatorCoordinates
  .map(coordinate => proj4('EPSG:3857', 'WGS84', coordinate))
  .forEach(([longitude, latitude], index) => {
    console.log(`Coordinate ${index + 1}: Longitude = ${longitude}, Latitude = ${latitude}`);
  });
