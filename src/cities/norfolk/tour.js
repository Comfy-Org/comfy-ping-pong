/**
 * Norfolk's walk: the places the stream wanders between, and which are next to which. The same
 * shape as San Francisco's (stream/Tour.js: TOUR, LINKS, ICONIC, HOME), and handed to it by
 * cities/index.js when this page is Norfolk.
 *
 * Covers Scope Plaza, Scope Arena, Chrysler Hall, and the surrounding downtown street grid
 * (Monticello, Brambleton, Saint Pauls, Charlotte, Granby, Boush, Freemason, Bute, Bank,
 * Olney, and MacArthur Green), with two approaches to the Elizabeth River.
 *
 * Nothing here needs three.js, or a browser.
 */

export const STOPS = [
  // Scope Plaza & landmarks.
  { id: 'plaza', name: 'Scope Plaza', at: [26, 36], linger: 10, look: [-14.8, -37.1], w: 1.25, icon: 'Scope Plaza', hot: /\bplaza\b/i },
  { id: 'arena', name: 'Scope Arena', at: [-14, 38], linger: 12, look: [-14.8, -37.1], w: 1.4, icon: 'Scope Arena', hot: /\bscope\b|\barena\b|\bdome\b/i },
  { id: 'chrysler-hall', name: 'Chrysler Hall', at: [44, 62], linger: 10, look: [88, 62], w: 1.35, icon: 'Chrysler Hall', hot: /\bchrysler\b|\bhall\b/i },
  // Immediate streets round Scope Plaza.
  { id: 'monticello', name: 'Monticello Avenue', at: [-88, 30], linger: 7, w: 1.0, hot: /\bmonticello\b/i },
  { id: 'brambleton', name: 'Brambleton Avenue', at: [8, -110], linger: 8, look: [-14.8, -37.1], w: 1.0, hot: /\bbrambleton\b/i },
  { id: 'st-pauls', name: 'Saint Pauls Boulevard', at: [66, -56], linger: 7, look: [-14.8, -37.1], w: 1.0, hot: /\bst\.?\s+paul|\bsaint\s+paul/i },
  { id: 'charlotte', name: 'Charlotte Street', at: [0, 91], linger: 7, look: [-14.8, -37.1], w: 1.0, hot: /\bcharlotte\b/i },
  // Granby Street & Boush Street (west downtown).
  { id: 'granby-north', name: 'Granby Street', at: [-202, -73], linger: 8, w: 1.05, hot: /\bgranby\b/i },
  { id: 'bute-west', name: 'Bute Street', at: [-200, 71], linger: 7, w: 1.0, hot: /\bbute\b|\bgranby\b/i },
  { id: 'granby-south', name: 'Granby Street', at: [-168, 274], linger: 8, w: 1.05, hot: /\bgranby\b/i },
  { id: 'boush-north', name: 'Boush Street', at: [-364, 0], linger: 8, w: 1.05, hot: /\bboush\b/i },
  { id: 'boush-south', name: 'Boush Street', at: [-300, 273], linger: 8, w: 1.05, hot: /\bboush\b|\bfreemason\b/i },
  // North, east & south corridors (Brambleton East, Olney, Saint Pauls South, Bank, Freemason, MacArthur Green).
  { id: 'brambleton-east', name: 'Brambleton Avenue', at: [118, -158], linger: 7, w: 1.0, hot: /\bbrambleton\b/i },
  { id: 'olney-north', name: 'Olney Road', at: [-92, -349], linger: 7, w: 0.95, hot: /\bolney\b|\bmonticello\b/i },
  { id: 'st-pauls-south', name: 'Saint Pauls Boulevard', at: [199, 101], linger: 8, w: 1.0, hot: /\bst\.?\s+paul|\bsaint\s+paul/i },
  { id: 'bank-st', name: 'Bank Street', at: [84, 212], linger: 7, w: 0.95, hot: /\bbank\b/i },
  { id: 'freemason-east', name: 'Freemason Street', at: [91, 276], linger: 8, w: 1.0, hot: /\bfreemason\b/i },
  { id: 'macarthur-green', name: 'MacArthur Green', at: [-25, 300], linger: 10, w: 1.15, hot: /\bmacarthur\b|\bgreen\b/i },
  // South along Granby and back by the museum and Boush.
  { id: 'granby-college', name: 'Granby Street', at: [-174, 423], linger: 5, w: 1 },
  { id: 'granby-city', name: 'Granby Street', at: [-174, 659], linger: 5, w: 1 },
  { id: 'main-street', name: 'Main Street', at: [-176, 852], linger: 7, w: 1, hot: /\bmain street\b/i },
  { id: 'waterside-drive', name: 'Waterside Drive', at: [-174, 960], linger: 6, look: [-188, 1012], w: 1 },
  { id: 'waterside', name: 'Waterside District', at: [-80, 990], linger: 9, look: [-7, 1026], w: 1.2, hot: /\bwaterside\b/i },
  { id: 'marina', name: 'Waterside Marina', at: [16, 1073], linger: 9, look: [-104, 1098], w: 1.1, hot: /\bmarina\b/i },
  { id: 'riverfront', name: 'Elizabeth River', at: [-129, 1073], linger: 9, look: [-222, 1064], w: 1.1, hot: /\briver\b/i },
  { id: 'inlet', name: 'Town Point Promenade', at: [-188, 1007], linger: 7, look: [-163, 1078], w: 1.1 },
  { id: 'promenade', name: 'Town Point Promenade', at: [-207, 1067], linger: 8, look: [-342, 1024], w: 1.1, hot: /\bpromenade\b/i },
  { id: 'river-walk', name: 'River Walk', at: [-318, 1043], linger: 7, look: [-405, 982], w: 1 },
  { id: 'town-point-park', name: 'Town Point Park', at: [-350, 913], linger: 10, look: [-371, 961], w: 1.2, hot: /\btown point|\bpark\b/i },
  { id: 'nauticus', name: 'Nauticus', at: [-365, 823], linger: 10, look: [-424, 821], w: 1.2, hot: /\bnauticus|museum/i },
  { id: 'battleship-pier', name: 'Battleship Pier', at: [-427.5, 777], linger: 12, look: [-479, 751], w: 1.25, hot: /battleship|wisconsin|\bpier\b/i },
  { id: 'quay', name: 'Museum Quay', at: [-345, 790], linger: 8, look: [-461, 750], w: 1 },
  { id: 'boush-main', name: 'Boush Street', at: [-319, 852], linger: 6, w: 1 },
  { id: 'plume', name: 'Plume Street', at: [-317, 752], linger: 6, w: 1 },
  { id: 'brooke', name: 'Brooke Avenue', at: [-311, 609], linger: 5, w: 1 },
  { id: 'boush-college', name: 'Boush Street', at: [-317, 425], linger: 5, w: 1 },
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
  // West downtown (Granby, Bute, Boush).
  ['monticello', 'granby-north'],
  ['brambleton', 'granby-north'],
  ['monticello', 'bute-west'],
  ['charlotte', 'bute-west'],
  ['granby-north', 'bute-west'],
  ['granby-north', 'boush-north'],
  ['bute-west', 'boush-north'],
  ['bute-west', 'granby-south'],
  ['boush-north', 'boush-south'],
  ['boush-south', 'granby-south'],
  ['granby-south', 'macarthur-green'],
  // North, east & south corridors.
  ['brambleton', 'brambleton-east'],
  ['st-pauls', 'brambleton-east'],
  ['brambleton', 'olney-north'],
  ['brambleton-east', 'olney-north'],
  ['granby-north', 'olney-north'],
  ['st-pauls', 'st-pauls-south'],
  ['chrysler-hall', 'st-pauls-south'],
  ['chrysler-hall', 'bank-st'],
  ['charlotte', 'bank-st'],
  ['st-pauls-south', 'bank-st'],
  ['st-pauls-south', 'freemason-east'],
  ['bank-st', 'freemason-east'],
  ['bank-st', 'macarthur-green'],
  ['freemason-east', 'macarthur-green'],
  // The two approaches meet on Main. Both the park and the
  // market have a second way out so the walk can circle back.
  ['granby-south', 'granby-college'],
  ['granby-college', 'granby-city'],
  ['granby-city', 'main-street'],
  ['main-street', 'boush-main'],
  ['main-street', 'waterside-drive'],
  ['waterside-drive', 'waterside'],
  ['waterside-drive', 'inlet'],
  ['waterside', 'marina'],
  ['marina', 'riverfront'],
  ['riverfront', 'inlet'],
  ['inlet', 'waterside'],
  ['inlet', 'promenade'],
  ['promenade', 'river-walk'],
  ['river-walk', 'town-point-park'],
  ['town-point-park', 'inlet'],
  ['town-point-park', 'nauticus'],
  ['town-point-park', 'boush-main'],
  ['nauticus', 'battleship-pier'],
  ['nauticus', 'quay'],
  ['battleship-pier', 'quay'],
  ['quay', 'plume'],
  ['boush-main', 'plume'],
  ['plume', 'brooke'],
  ['brooke', 'boush-college'],
  ['boush-college', 'boush-south'],
];

/** The places the city is for. However the walk wanders, it's never long without each of these. */
export const ICONIC = ['Scope Arena', 'Chrysler Hall', 'Scope Plaza'];

/** Where the walk begins, and what its laps are counted by. */
export const HOME = 'plaza';
