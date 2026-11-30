import { Deck } from '@deck.gl/core';
import { DATA_PATHS } from './config/dataPaths.js';
import { makeBasemap, makeBuildingLabels } from './layers/baseLayers.js';
import { makeBuildingLayer } from './layers/buildingLayer.js';
import { makeInfrastructureLayer, INFRASTRUCTURE } from './layers/infrastructureLayers.js';
import { makeDistanceLayer, makeRouteLayer, makeScoreLayer, SCORE_TYPES } from './layers/analysisLayers.js';
import { makeRoadLayer } from './layers/roadLayer.js';
import { getNearestServices } from './services/accessibilityService.js';
import { loadJson } from './services/dataService.js';
import { getDrivingRoute } from './services/routingService.js';
import { calculateDistances, getResidentialPoints } from './services/simulationService.js';
import { generatePolygonCoordinates, getFirstRing } from './utils/geometry.js';
import {
  setSimulationLoading, showAccessibilityScore, showServiceDistances, showSimulationResult
} from './ui/analysisPanel.js';
import { createBuildingTooltip } from './ui/buildingTooltip.js';

const byId = id => document.getElementById(id);
const SERVICE_ROUTE_COLORS = { school: [219, 52, 71], hospital: [52, 152, 219] };

async function loadRoute(id, start, end, color, signal) {
  const response = await getDrivingRoute(start, end, { signal });
  const feature = response.features?.[0];
  const kilometers = feature?.properties?.summary?.distance / 1000;
  const coordinates = feature?.geometry?.coordinates;
  if (!Number.isFinite(kilometers) || !coordinates?.length) {
    throw new Error('Routing service returned no route.');
  }
  return { layer: makeRouteLayer(id, coordinates, color), kilometers };
}

async function initializeApp() {
  const [polygonTemplate, { features }] = await Promise.all([
    loadJson(DATA_PATHS.polygon),
    loadJson(DATA_PATHS.houses)
  ]);
  const buildingsByLayer = Object.fromEntries(Object.entries(INFRASTRUCTURE).map(([id, { type }]) =>
    [id, features.filter(feature => feature.properties.building === type)]
  ));
  const basemap = makeBasemap();
  const labels = makeBuildingLabels(features);
  const roads = makeRoadLayer();
  const layerCheckboxes = [...document.querySelectorAll('input[name="layer"]')];
  const scoreCheckboxes = [...document.querySelectorAll('input[name="score"]')];
  const slider = byId('filter-slider');
  const form = byId('formId');
  const routeOutput = byId('distance');
  const showTooltip = createBuildingTooltip();

  let score = null;
  let serviceRoutes = [];
  let serviceRequest;
  let routeRequest;
  let routeStart;
  let choosingRoute = false;
  let plannedRoute;
  let simulation;
  let simulationRequest;
  let residentialPoints;

  const deck = new Deck({
    initialViewState: { longitude: 14.80906, latitude: 56.87767, zoom: 14 },
    canvas: 'deckGlCanvas',
    controller: true,
    onViewStateChange: () => showTooltip(),
    onClick: ({ coordinate }) => {
      if (!coordinate || !(score || byId('mapLayer').checked)) return;
      const location = coordinate.slice(0, 2);
      if (choosingRoute) {
        void chooseRoutePoint(location);
      } else if (byId('new-building-form').open) {
        const [longitude, latitude] = location;
        Object.entries({ longitude, latitude, radius: 30, height: 7, sides: 5 })
          .forEach(([id, value]) => { byId(id).value = value; });
      }
    },
    layers: []
  });

  function showBuilding(info) {
    if (choosingRoute || !info.object) return false;
    showTooltip(info);
    if (info.object.properties.building === 'house') void showHouseServices(info.object);
    return true;
  }

  function renderLayers() {
    const height = Number(slider.value);
    const infrastructure = id => makeInfrastructureLayer(
      id, buildingsByLayer[id], height, id === 'residential-buildings' ? showBuilding : undefined
    );
    if (score) {
      deck.setProps({ layers: [
        basemap, ...serviceRoutes, infrastructure(SCORE_TYPES[score].layer),
        makeScoreLayer(score, buildingsByLayer['residential-buildings'], height, showBuilding),
        plannedRoute
      ].filter(Boolean) });
      return;
    }

    const factories = {
      mapLayer: () => basemap,
      geojson: () => makeBuildingLayer({
        id: 'GeoJsonLayer', data: features, height, color: [130, 130, 130, 255], onClick: showBuilding,
        lineColor: [255, 255, 255], highlightColor: [60, 180, 60, 180]
      }),
      textLayer: () => labels,
      roadLayer: () => roads,
      schools: () => infrastructure('schools'),
      hospitals: () => infrastructure('hospitals'),
      'residential-buildings': () => infrastructure('residential-buildings')
    };
    const layers = layerCheckboxes.filter(input => input.checked).map(input => factories[input.value]());
    deck.setProps({
      layers: [...layers, ...serviceRoutes, plannedRoute, simulation?.building, simulation?.distances].filter(Boolean)
    });
  }

  async function showHouseServices(house) {
    serviceRequest?.abort();
    const controller = new AbortController();
    serviceRequest = controller;
    const { signal } = controller;
    const origin = getFirstRing(house)?.[0];
    serviceRoutes = [];
    showServiceDistances();
    renderLayers();
    if (!origin) return;

    try {
      const services = await getNearestServices(origin);
      if (signal.aborted) return;
      if (score) showServiceDistances(services);
      if (!score && !byId('schools').checked && !byId('hospitals').checked) {
        byId('schools').checked = true;
        byId('hospitals').checked = true;
        renderLayers();
      }

      const routes = await Promise.allSettled(services.filter(({ closest }) => closest).map(async ({ type, closest }) => {
        const destination = [closest.lon, closest.lat];
        return loadRoute(`${type}-route`, origin, destination, SERVICE_ROUTE_COLORS[type], signal);
      }));
      if (signal.aborted) return;
      serviceRoutes = routes.filter(route => route.status === 'fulfilled').map(route => route.value.layer);
      renderLayers();
    } catch (error) {
      if (signal.aborted) return;
      console.error('Unable to load building accessibility:', error);
      if (score) showServiceDistances([{ type: 'school' }, { type: 'hospital' }]);
    }
  }

  byId('path-btn').addEventListener('click', () => {
    if (!score && !byId('mapLayer').checked) {
      alert('Please select the map layer first.');
      return;
    }
    routeRequest?.abort();
    routeStart = undefined;
    choosingRoute = true;
    routeOutput.textContent = '';
  });

  async function chooseRoutePoint(location) {
    if (!routeStart) {
      routeStart = location;
      return;
    }
    const start = routeStart;
    routeStart = undefined;
    choosingRoute = false;
    const controller = new AbortController();
    routeRequest = controller;

    try {
      const { layer, kilometers } = await loadRoute('planned-route', start, location, [0, 255, 0], controller.signal);
      if (controller.signal.aborted) return;
      plannedRoute = layer;
      routeOutput.textContent = `${kilometers.toFixed(2)} km`;
      renderLayers();
    } catch (error) {
      if (controller.signal.aborted) return;
      console.error('Unable to calculate driving route:', error);
      routeOutput.textContent = 'Driving route unavailable.';
    }
  }

  async function updateSimulationDistances() {
    simulationRequest?.abort();
    const controller = new AbortController();
    simulationRequest = controller;
    const { signal } = controller;
    const driving = Boolean(byId('driving-distances')?.checked);
    const { origin } = simulation;

    setSimulationLoading('Calculating distances…');
    byId('fairness').textContent = '';
    byId('discrimination').textContent = '';
    byId('distance-method-status').textContent = '';
    byId('distance-legend').hidden = true;
    try {
      residentialPoints ??= getResidentialPoints(features);
      const result = await calculateDistances(origin, residentialPoints, {
        driving,
        signal,
        onProgress: (rows, done) => {
          if (signal.aborted) return;
          simulation.distances = makeDistanceLayer(rows);
          setSimulationLoading(`Calculating driving distances: ${done} of ${residentialPoints.length} buildings…`);
          renderLayers();
        }
      });
      if (signal.aborted) return;
      simulation.distances = makeDistanceLayer(result.rows);
      showSimulationResult(result);
      renderLayers();
    } catch (error) {
      if (!signal.aborted) showSimulationResult({ error: error.message });
    } finally {
      if (!signal.aborted) setSimulationLoading('');
    }
  }

  form.addEventListener('submit', event => {
    event.preventDefault();
    if (!form.reportValidity()) return;
    const origin = [byId('longitude').valueAsNumber, byId('latitude').valueAsNumber];
    const ring = generatePolygonCoordinates(origin, byId('radius').valueAsNumber, byId('sides').valueAsNumber);
    const data = {
      ...polygonTemplate,
      geometry: { ...polygonTemplate.geometry, coordinates: [[ring]] }
    };
    simulation = {
      origin,
      building: makeBuildingLayer({
        id: 'simulated-building', data, height: byId('height').valueAsNumber, color: [21, 184, 166, 235]
      })
    };
    setScore(null);
    form.reset();
    void updateSimulationDistances();
  });

  function setScore(nextScore) {
    if (score !== nextScore) {
      serviceRequest?.abort();
      serviceRoutes = [];
      showTooltip();
      showServiceDistances();
    }
    score = nextScore;
    scoreCheckboxes.forEach(input => { input.checked = input.value === score; });
    showAccessibilityScore(score);
    renderLayers();
  }

  scoreCheckboxes.forEach(input => input.addEventListener('change', () => setScore(input.checked ? input.value : null)));
  layerCheckboxes.forEach(input => input.addEventListener('change', () => setScore(null)));
  slider.addEventListener('input', () => {
    byId('value-display').textContent = slider.value;
    renderLayers();
  });
  byId('driving-distances')?.addEventListener('change', () => {
    if (simulation) void updateSimulationDistances();
  });

  renderLayers();
}

const sidebar = byId('mySidebar');
byId('closebtn').addEventListener('click', () => sidebar.classList.add('collapsed'));
byId('openbtn').addEventListener('click', () => sidebar.classList.remove('collapsed'));

initializeApp().catch(error => {
  console.error('Failed to initialize the visualization:', error);
  const status = byId('app-status');
  status.hidden = false;
  status.textContent = error.message;
});
