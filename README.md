# Växjö City Project — Refactored

An interactive 3D geospatial visualization application for exploring Växjö's urban infrastructure, residential buildings, accessibility, and spatial relationships.

The project uses **deck.gl**, JavaScript, and Vite to visualize geographic data and support interactive urban analysis.

## Features

- **Interactive 3D map:** Explore buildings, roads, and geographic infrastructure.
- **Layer controls:** Toggle residential buildings, schools, hospitals, roads, and basemap layers.
- **Building simulation:** Create virtual buildings at selected locations.
- **Distance visualization:** Visualize residential buildings as color-coded scatterplots based on their distance to a simulated building.
- **Route planning:** Calculate and visualize driving routes between two selected locations.
- **Accessibility analysis:** Explore distance-based accessibility scores for schools and hospitals.

## Prerequisites

Before running the project, make sure you have:

- [Node.js](https://nodejs.org/) and npm installed.
- An API key from [OpenRouteService (ORS)](https://openrouteservice.org/dev/#/signup).
- Any required map-provider credentials. See [OpenStreetMap](https://www.openstreetmap.org/) for OSM information. OpenStreetMap itself does not issue a general-purpose API key.
- The required GeoJSON and JSON datasets.

## Installation and Setup

### 1. Clone the repository

```bash
git clone <https://github.com/othmanreem/Vaxjo-city-project-refactored.git>
cd Vaxjo-city-project-refactored
```

Alternatively, download and extract the project ZIP.

### 2. Configure API keys

Obtain your own API credentials and add them to the `.env` file in the project root.

```dotenv
ORS_API_KEY=your_openrouteservice_api_key
VITE_CARTO_API_KEY=
```

Replace the placeholder values with your credentials where required.



### 3. Install dependencies

```bash
npm install
```

### 4. Build the project

```bash
npm run build
```

This generates the production build in the `dist/` directory.

### 5. Start the application

```bash
npm run start
```

Open the local URL displayed in the terminal. Alternatively, if your `package.json` provides a development script, use `npm run dev`.

## Project Structure

```text
Vaxjo-city-project-refactored/
├── app/
│   ├── app.js                           # Explorer controls and map state
│   ├── config/
│   │   ├── api.js                       # Basemap API configuration
│   │   └── dataPaths.js                 # Public dataset URLs
│   ├── layers/
│   │   ├── analysisLayers.js            # Scores, routes, and distance scatterplots
│   │   ├── baseLayers.js                # Basemap and building labels
│   │   ├── buildingLayer.js             # Shared 3D building layer
│   │   ├── infrastructureLayers.js      # Schools, hospitals, and homes
│   │   └── roadLayer.js                 # Road network
│   ├── services/
│   │   ├── accessibilityService.js      # Nearest school and hospital lookup
│   │   ├── dataService.js               # Cached JSON loading
│   │   ├── routingService.js            # OpenRouteService requests
│   │   └── simulationService.js         # Simulated building distances
│   ├── ui/
│   │   ├── analysisPanel.js             # Legends, metrics, and distance summaries
│   │   └── buildingTooltip.js           # Building details on the map
│   └── utils/
│       └── geometry.js                  # Shared GeoJSON and polygon helpers
├── public/
│   └── data/
│       ├── buildings/
│       │   ├── polygon.geojson          # Simulated building template
│       │   └── updated_houses.geojson   # Building footprints and attributes
│       ├── roads/
│       │   └── roads2.geojson           # Road network geometry
│       └── scores/
│           └── output.json              # Precomputed service distances
├── scripts/
│   ├── app.cjs                          # Sample coordinate conversion
│   └── distance_matrix.js               # Offline hospital distance generation
├── styles/
│   └── styles.css                       # Shared application styles
├── index.html                           # Interactive map explorer
├── welcome.html                         # Overview page
├── about.html                           # About page
├── info.html                            # Research page
├── .env                                 # Local environment configuration (gitignored)
├── .gitignore
├── package.json
├── package-lock.json
├── vite.config.js                       # Build entry points and routing proxy
└── README.md
```

## Offline data tools

The explorer reads the checked-in datasets under `public/data/`. The optional
`npm run watch -- /path/to/buildings.geojson` command calculates hospital
distances for an input dataset using `ORS_API_KEY`. It posts each completed
batch to a separate save service at `http://localhost:3001/save`. Running the
command without an input path expects the original building-heights dataset,
which is separate from the checked-in data.

Run `node scripts/app.cjs` to convert the sample Web Mercator coordinates to
longitude and latitude.

## Troubleshooting

**Port already in use:** Run `npm run dev -- --port 3001`.

**Build errors:** Make sure dependencies are installed and your Node.js version is compatible. Inspect the terminal output for the specific error.

## Technologies

JavaScript (ES Modules), HTML5, CSS3, Vite, deck.gl, GeoJSON, OpenRouteService, and OpenStreetMap-based geographic data.

## Research Context

This project explores interactive geospatial visualization for urban infrastructure analysis. It supports investigation of spatial accessibility and the potential impact of simulated buildings on surrounding residential areas.


