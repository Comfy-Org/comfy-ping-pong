// Saint Pauls Boulevard, metres in Norfolk's Scope Plaza frame. Samples
// along the two one-way carriageways of the existing OSM street plan.
// Stay in the central lanes and recycle at the ends, off the plaza.
export const norfolkRoutes = [
  {
    y: -1.65, closed: false,
    points: [[332,235],[285,179],[240,125],[214.3,94],[191,64],[163.3,21],[150.4,.3],
      [126.4,-44.8],[117.5,-65.6],[106.5,-95.6],[95.6,-132.4],[87.5,-163.5],[73.5,-202.6],[51.4,-249.7]],
    fleet: [{ at: 45, kind: 'suv' }, { at: 207, kind: 'sedan' }, { at: 354, kind: 'van' }],
  },
  {
    y: -1.65, closed: false,
    points: [[46,-226],[61,-188],[74,-145],[83,-112],[97,-69],[116,-27],[133,8],
      [154,43],[179,78],[199,101],[246,159],[296,219],[318,245]],
    fleet: [{ at: 82, kind: 'sedan' }, { at: 235, kind: 'bus', max: 7 }, { at: 392, kind: 'suv' }],
  },
];
