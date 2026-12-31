import { market, museum, outline, pavilions, ship, shore, waterfront } from '../WaterfrontLayout.js';
import { Flat } from '../geometry.js';
import * as surface from '../materials.js';
import { battleship, maritimeMuseum, museumApron } from './Nauticus.js';
import { parkWalks, parkPavilion } from './TownPointDetails.js';
import { marketHalls, marinaPavilion, marketCourt } from './WatersideMarket.js';

export function watersideWaterfront(mass, lay) {
  const river = new Flat().shape([...outline([[-2450, -1250], [-1340, -450], [-944, 300]]),
    ...shore, ...outline([[630, 1210], [1210, 2150], [-2450, 2150]])]);
  const fill = rings => rings.reduce((layer, ring) => layer.shape(ring), new Flat());
  const bands = runs => runs.reduce((layer, { pts, width }) => layer.ribbon(pts, width), new Flat());
  const { stone, lawns, meadow, drives, walks, decks } = waterfront;
  lay(river, surface.water(), 'Elizabeth River');
  lay(fill(stone), surface.kerb(), 'Market apron');
  lay(new Flat().shape(waterfront.forecourt), surface.greenFlags(), 'Museum forecourt', 4.8);
  // The first segment leads into the turning loop. Leave the asphalt
  // and the through walk above its grass island.
  const turf = fill(lawns).shape(waterfront.dropOff.pts.slice(1, -1));
  lay(turf, surface.riverTurf(), 'Town Point Park', 22);
  lay(fill(meadow), surface.festivalTurf(), 'Festival lawn', 120);
  lay(fill(waterfront.terraces), surface.greenFlags(), 'Town Point pavilion aprons', 4.8);
  // The museum entrance clears the lawns and terraces. Share the brick
  // draw with the market, keeping the two sites in separate spatial runs.
  const paving = new Flat().shape(museumApron(museum));
  const asphalt = bands(drives), flags = new Flat();
  marketCourt(mass, market, paving, flags, asphalt);
  lay(paving, surface.promenadeBrick(), 'Museum and market brickwork', surface.PROMENADE_TILE);
  // These narrower layers have their own bounds in the street manifest.
  const riverWalk = bands(walks), gardens = parkWalks(waterfront.park.paths);
  for (const { pts, width } of decks) flags.ribbon(pts, width);
  for (const { ring, top } of pavilions) parkPavilion(mass, ring, top);
  marinaPavilion(mass, waterfront.cafe);
  const { pts, width } = waterfront.pier;
  const pier = new Flat().ribbon(pts, width - .72);
  battleship(mass, ship, shore);
  maritimeMuseum(mass, museum);
  return { asphalt, riverWalk, gardens, flags, pier };
}

// Use the downtown masonry and reflective glazing batches for the
// river elevations as well. Keep the underlying collision rings intact.
export function watersideBuildings(mass, bricks, glass, shadows) {
  marketHalls(mass, market, bricks, glass, shadows);
}
