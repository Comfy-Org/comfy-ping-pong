/**
 * Norfolk's places: what the map in the corner names, and what the stream walks between
 * (stream/Tour.js says what each word means, and has San Francisco's).
 *
 * Day 0 is the plaza and the four streets round it, and the green a few blocks south. The points
 * are in the scene's own frame (frame.js), on ground that can be stood on, and are only where to
 * aim for: the walk goes to the nearest place it can reach (stream/Nav.js).
 *
 * The ids are remembered by a stream that's loaded again part way round: a place that's renamed is
 * one the walk can't be picked up at.
 *
 * Nothing here needs a browser, or anything else of the game.
 */
export const STOPS = [
  // Where it begins: on the paving between the arena and Chrysler Hall.
  { id: 'plaza', name: 'Scope Plaza', at: [26, 36], linger: 12, look: [-14.8, -37.1], w: 1.6, icon: 'Scope Plaza', hot: /\bplaza\b/i },
  // Under the dome's rim, by the struts on its south side.
  { id: 'arena', name: 'Scope Arena', at: [-14, 38], linger: 14, look: [-14.8, -37.1], w: 2.0, icon: 'Scope Arena', hot: /\bscope\b|\barena\b|\bdome\b/i },
  // In front of the hall's piers.
  { id: 'chrysler-hall', name: 'Chrysler Hall', at: [44, 62], linger: 12, look: [88, 62], w: 1.8, icon: 'Chrysler Hall', hot: /\bchrysler\b|\bhall\b/i },
  // Round the plaza by its four streets.
  { id: 'monticello', name: 'Monticello Avenue', at: [-88, 30], linger: 7, w: 0.8, hot: /\bmonticello\b/i },
  { id: 'brambleton', name: 'Brambleton Avenue', at: [8, -110], linger: 8, look: [-14.8, -37.1], w: 0.9, hot: /\bbrambleton\b/i },
  { id: 'st-pauls', name: 'Saint Pauls Boulevard', at: [66, -56], linger: 7, look: [-14.8, -37.1], w: 0.8, hot: /\bst\.?\s+paul|\bsaint\s+paul/i },
  { id: 'charlotte', name: 'Charlotte Street', at: [0, 91], linger: 7, look: [-14.8, -37.1], w: 0.8, hot: /\bcharlotte\b/i },
  // South past the bank's tower to the green.
  { id: 'macarthur-green', name: 'MacArthur Green', at: [-25, 300], linger: 10, w: 1.0, hot: /\bmacarthur\b|\bgreen\b/i },
];

/** Which places are next to which: from either you can walk straight to the other. */
export const LINKS = [
  ['plaza', 'arena'],
  ['plaza', 'chrysler-hall'],
  ['plaza', 'charlotte'],
  ['plaza', 'st-pauls'],
  ['arena', 'monticello'],
  ['arena', 'charlotte'],
  ['monticello', 'brambleton'],
  ['brambleton', 'st-pauls'],
  ['chrysler-hall', 'charlotte'],
  ['monticello', 'charlotte'],
  ['charlotte', 'macarthur-green'],
];

/** The places the city is for. However the walk wanders, it's never long without each of these. */
export const ICONIC = ['Scope Arena', 'Chrysler Hall', 'Scope Plaza'];

/** Where the walk begins, and what its laps are counted by. */
export const HOME = 'plaza';
