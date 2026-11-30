import { getFirstRing } from '../utils/geometry.js';

function formatAddress(otherTags) {
  if (!otherTags) return 'Address not provided';
  const tags = Object.fromEntries(
    otherTags.replaceAll('"', '').split(',').map(tag => tag.split('=>').map(value => value.trim()))
      .filter(pair => pair.length === 2)
  );
  const city = tags['addr:city'] || 'Unknown City';
  const street = tags['addr:street'] || 'N/A';
  const number = tags['addr:housenumber'] || 'N/A';
  const postcode = tags['addr:postcode'] || 'N/A';
  return `${city}, ${street}. ${number}, ${postcode}, `;
}

export function createBuildingTooltip() {
  const tooltip = document.createElement('div');
  tooltip.className = 'building-tooltip';
  tooltip.hidden = true;
  document.getElementById('map').append(tooltip);

  return ({ object, x, y } = {}) => {
    tooltip.hidden = !object;
    if (!object) return;
    tooltip.style.left = `${x}px`;
    tooltip.style.top = `${y}px`;
    tooltip.textContent = [
      getFirstRing(object)?.[0], object.properties.building, formatAddress(object.properties.other_tags)
    ].join('\n');
  };
}
