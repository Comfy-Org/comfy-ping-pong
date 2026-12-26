/**
 * Opens a city's public interiors, if it has any. This is all of the system that's in the game's
 * own code from the start (world/Explore.js calls it once, as it puts up the street): a few lines,
 * nothing of three.js. The rest is fetched here, and only for a city that asks.
 *
 * A city asks by a line in its manifest (cities/<id>/index.js), as it does for its scene:
 *
 *   interiors: () => import('./interiors/index.js'),    // → { interiors: [defineInterior({ … }), …] }
 *
 * A city without that line has none, and nothing is fetched or done for it: San Francisco's path
 * through the code is the one it always took, until San Francisco adds the line.
 *
 * Resolves with the manager (Interiors.js), which is also `explore.interiors` from then on; or
 * null, where there's nothing to open.
 */
export function openInteriors(game, explore) {
  const list = game.city?.interiors;
  if (typeof list !== 'function') return Promise.resolve(null);
  return (explore.interiorsReady = Promise.all([import('./Interiors.js'), list()])
    .then(([{ Interiors }, city]) => {
      const street = explore.lobby;
      const interiors = city?.interiors ?? [];
      if (!street || !interiors.length) return null;
      return (explore.interiors = new Interiors(game, explore, street, interiors));
    })
    .catch((e) => {
      // A city is still a city without its interiors: the doors stay shut, and it says why.
      console.error('[interiors]', e);
      return null;
    }));
}
