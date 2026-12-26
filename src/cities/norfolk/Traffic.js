import { CatmullRomCurve3, Vector3 } from 'three';

// Saint Pauls Boulevard in the Scope frame. Follow the through lane as
// the turn pockets open. Sample each span separately so the stop bars
// remain exact stations even at the closely spaced junction nodes.
function carriageway(nodes, fleet) {
  const steps = 6;
  const curve = new CatmullRomCurve3(nodes.map(([x, z]) => new Vector3(x, 0, z)));
  const points = curve.getPoints(steps * (nodes.length - 1)).map(p => [p.x, p.z]);
  const stops = nodes.flatMap(([, , signal], i) => signal ? [{ index: i * steps, signal }] : []);
  return { points, stops, y: -1.65, closed: false, kerb: 'right', fleet };
}

export const norfolkRoutes = [
  carriageway([
    [331.6,235], [284.7,179.1], [254,143], [235.8,119.4], [214.1,93.6],
    [204.1,81.8], [197,72.6], [191.1,64.6], [178.5,46], [162.5,21.5],
    [150.9,-.1], [132.3,-34.3], [126.7,-44.7], [117.6,-65.7], [106.8,-95.2],
    [100.8,-114.1], [95.5,-133.8,'saintPauls'], [91.1,-150.2], [87.7,-163.4],
    [82.1,-180.2], [73.5,-202.9], [62.6,-228.1], [51.5,-250],
  ], [
    { at: 45, kind: 'suv', max: 9.5 }, { at: 172, kind: 'sedan', color: '#8e1c21' },
    { at: 301, kind: 'van', max: 8 }, { at: 422, kind: 'hatch', color: '#33475f' },
    { at: 505, kind: 'boxTruck', max: 7.5 },
  ]),
  carriageway([
    [48,-227], [55.3,-210.2], [63.5,-188.5], [69.1,-170,'saintPauls'],
    [71.8,-158.8], [74,-145.4], [77.6,-131.2], [83.1,-112.2], [89.6,-91.6],
    [97.5,-69.3], [109.3,-40.8], [115.7,-26.6], [124.5,-8.8], [133.4,8],
    [146.5,30.6], [161,52.8], [179.4,78.4], [198.9,100.8], [245.7,159.1],
    [271.6,190.6], [295.7,219.3], [317.6,245.4],
  ], [
    { at: 21, kind: 'pickup', color: '#2e4a3c', max: 8.5 }, { at: 153, kind: 'bus', max: 7 },
    { at: 295, kind: 'fastback', color: '#eeeeea', max: 9.5 }, { at: 425, kind: 'suvL', color: '#3f6ea3' },
    { at: 492, kind: 'wagon', color: '#5e6368' },
  ]),
];

// Opposing approaches share an amber interval and two seconds of all-red
// clearance before the other road is released. Start on the original view.
export function junctionPhase(seconds) {
  const t = seconds % 42;
  return {
    brambleton: t < 12 ? 'g' : t < 15 ? 'y' : 'r',
    saintPauls: t < 17 ? 'r' : t < 37 ? 'g' : t < 40 ? 'y' : 'r',
  };
}
