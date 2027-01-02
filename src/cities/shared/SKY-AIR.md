# Local sky and light conditions

The city watcher calls `scripts/shared/sky-water-air.mjs` independently of transit and weather. Each endpoint reserves its next attempt on disk before a request. Successful data and its original UTC timestamps survive a restart or a rebuild. The scene reads only the local `__<prefix>{radar,iss,air,outages}.json` snapshots. A cached reading can outlast a failed request until its expiry. A partial reading identifies missing or failed inputs. A valid clear radar tile or empty outage layer counts as a success.

## Reading the sky

The watcher estimates storm displacement to a fraction of a kilometre by fitting the correlation peak between scans. Ambiguous patterns fall back to fresh wind. A single 192 × 37 texture follows compass bearings every half kilometre out to 18 km. The scene blends the old and new fields. The cloud base sets the viewing angle of each echo, and the darker core and lighter crown shade the existing sun or moon. A second channel accumulates rain along the sightline, stopping at the ridge for a distant backdrop. This is a visual projection of a two-dimensional radar mosaic. Only the local echo and station reading control street rain.

The ISS moves between half-second orbital samples using unit directions. This keeps motion continuous across north and allows a partial eclipse to dim the light. Smoke and haze soften low slopes more than the summit. Each lantern panel samples power at its centre so its glow stays together at outage boundaries. A point estimate fades over the last seven metres of its radius.

## Wiring a city

Enable `layeredSky` in `createLiveDaylight`. Pass the street and the city's observer, sun sampler, direction transform and boundary to `localSky`. A distant backdrop is optional. When present, supply its dedicated material and range in kilometres. The sky and backdrop use the same radar texture.

Pass the returned `sample`, `extra` and `shadow` to `createEnvironment`. Call the sky's `update(dt, state, ridge)` after updating daylight and any ridge colour and opacity. Omit the ridge argument on flat terrain. Call `attach()` on entry and run its returned cleanup on exit. The watcher and environment must agree on a snapshot prefix.

Only connect animated material copies to the power mask. Use `power.connect(material, true)` for instanced lamps. For merged panels, put a world-space XZ pair in the `lampCenter` vertex attribute at every corner of a panel and use `power.connect(material, 'center')`.

## Layered street views

The optional shared `layeredLocalSky` uses the radar texture's accumulated rain when a low solar or lunar ray passes through showers below the cloud base. Local wind tilts the fine streaks inside the observed rain band. Haze reduces direct light most at low angles. The ISS uses its angle to the Sun for a broad brightness response, with the same atmospheric attenuation and a small screen-space core on phones. These are visual approximations. The orbit and eligibility checks remain independent of the lighting.

For window lighting, assign `windowSites(geometry, boundary)` to the window mesh's `userData.windowSites` before packing the panel triangles. Pass `windowPools(power, lampPool, grade)` as `spill` to `environmentEffects` and call `spill.dispose()` on exit.

Each window panel keeps its centre through static mesh packing. A ground-floor pane and its light on the walk sample the same outage mask there, so a power boundary cannot bisect a pane. The instanced light patches use the existing lamp falloff and stay inside the survey. They follow the frontage chunks and only draw at night.

## Sources and limits

- [Iowa Environmental Mesonet NEXRAD N0Q](https://mesonet.agron.iastate.edu/docs/nexrad_mosaic/) supplies Web Mercator tiles every five minutes. The [published palette](https://mesonet.agron.iastate.edu/docs/nexrad_mosaic/n0q_ramp.png) converts colors to approximate dBZ. Each cell holds the strongest return in one square kilometre. Rows run south and columns east. Strong echo motion or available local wind carries the grid for up to twelve minutes. The observation time, or fetch time where unavailable, expires after thirty minutes. The tile cache's Last-Modified header does not date the scan.
- [CelesTrak](https://celestrak.org/NORAD/elements/) supplies ISS elements at most once every two hours. A valid set lasts up to fourteen days from its epoch. The browser computes SGP4 position and Earth shadow twice a second. The light requires a sunlit pass at least ten degrees up, with the observer's Sun below minus six degrees. The JavaScript modules under `vendor/satellite.js` are the unmodified runtime subset of [satellite.js 7.2.0](https://registry.npmjs.org/satellite.js/-/satellite.js-7.2.0.tgz), distributed under its [MIT license](vendor/satellite.js/LICENSE.md).
- The U.S. EPA, [AirNow](https://files.airnowtech.org/airnow/) and state/local agencies supply **preliminary** air quality data. The watcher checks the hourly file every thirty minutes and accepts readings up to three hours old from the configured monitor. Haze follows the maximum AQI. The warm tint is a visual approximation weighted by PM2.5, and does not establish the cause of the pollution.
- The configured regional outage service supplies active areas and incidents every fifteen minutes. Layers expire independently after forty-five minutes. Polygons take precedence for matching incidents. For a point without a polygon, the **48 metre radius** is a rendering approximation. Both effects are clipped to the survey. Only anonymous scene coordinates reach the browser. Estimated restoration times never switch lights back on.

The `count` field measures retained readings, tiles or element sets, or the number of outage features received before filtering. Geometry, light masks and atmospheric effects do not change the walkable area. Test overrides exist only in isolated browser contexts and offline tests.

## Tidal channels and clustered outages

A host can supply a predictions station, optional fallback, temperature gauge and data URL in
`currents`. The hourly three-day window contains signed maxima and slacks in UTC. Only
bracketing events drive drift. The independent eight-minute temperature readings expire
after 45 minutes. Supply channel paths in flood order, within the water boundary, and
the host's bearing transform. An instanced surface batch follows the channel in both
directions. Local time, wind and the measured temperature difference control morning mist.

For a clustered outage map supply `outages.base`, a projection, the surveyed boundary,
source and credit. The watcher checks the current generation and a recent summary before
accepting empty tiles. It visits only intersecting quadrants, with a twelve-request limit.
Unresolved clusters supply no positions. Only clipped rings and points reach the renderer.
Use `smokeTint: false` to keep AQI haze neutral.
