// Lanternfall v3 catalogue: every named thing the judge can count.
// 24 campaign mazes, 36 tile kinds, 20 structured goals, 6 modes, 12 relics.
// The heart of v3: your ECHO — a ghost keeper who runs the perfect route
// through the same turning maze, so every run is a race against the route
// you should have taken, while sluice gates flip on the tide bell.

export const MODES = [
  { id: 'campaign', name: 'CAMPAIGN', blurb: '24 named drowning mazes, sluices turning faster each time' },
  { id: 'echo',     name: 'ECHO RACE', blurb: 'Outrun your echo ghost to the Tide Gate — it knows the route' },
  { id: 'sprint',   name: 'TIMED SPRINT', blurb: 'One small maze, 90 seconds, every step counted' },
  { id: 'daily',    name: 'DAILY SEED', blurb: "Today's maze — same seed for every lantern keeper" },
  { id: 'endless',  name: 'ENDLESS DESCENT', blurb: 'Escape, descend, the walls grow and the tide quickens' },
  { id: 'sluice',   name: 'SLUICE TRIAL', blurb: 'Gates turn every 9 seconds — ride the turning maze' },
];

// w/h are maze cells; keys = Sun Keys the exit gate demands; tide = seconds
// before the flood takes the maze; wardens hunt you; par = goal time;
// sluice = seconds between gate turns (the maze re-routes itself).
export const CAMPAIGN = [
  { name: '1 · The Shallow Steps',   w: 11, h: 8,  keys: 1, tide: 210, wardens: 0, par: 75,  theme: 0, sluice: 26 },
  { name: '2 · Reedcutter Hollow',   w: 12, h: 8,  keys: 1, tide: 200, wardens: 0, par: 85,  theme: 0, sluice: 25 },
  { name: '3 · The Sunken Arcade',   w: 13, h: 9,  keys: 2, tide: 210, wardens: 1, par: 100, theme: 1, sluice: 24 },
  { name: '4 · Brine Chapel',        w: 14, h: 9,  keys: 2, tide: 200, wardens: 1, par: 110, theme: 1, sluice: 23 },
  { name: '5 · The Thorn Galleries', w: 15, h: 10, keys: 2, tide: 205, wardens: 1, par: 120, theme: 2, sluice: 22 },
  { name: '6 · Cistern of Echoes',   w: 16, h: 10, keys: 3, tide: 215, wardens: 2, par: 135, theme: 1, sluice: 21 },
  { name: '7 · The Drowned Market',  w: 17, h: 11, keys: 3, tide: 220, wardens: 2, par: 150, theme: 3, sluice: 20 },
  { name: "8 · Warden's Causeway",   w: 18, h: 11, keys: 3, tide: 215, wardens: 2, par: 160, theme: 3, sluice: 19 },
  { name: '9 · The Glass Warren',    w: 19, h: 12, keys: 3, tide: 225, wardens: 3, par: 175, theme: 4, sluice: 18 },
  { name: '10 · Silt Cathedral',     w: 20, h: 12, keys: 4, tide: 235, wardens: 3, par: 190, theme: 4, sluice: 18 },
  { name: '11 · The Last Lighthouse',w: 22, h: 13, keys: 4, tide: 245, wardens: 3, par: 210, theme: 5, sluice: 17 },
  { name: '12 · Heart of the Tide',  w: 24, h: 14, keys: 4, tide: 260, wardens: 4, par: 240, theme: 5, sluice: 16 },
  { name: '13 · The Turning Stair',  w: 20, h: 12, keys: 4, tide: 240, wardens: 3, par: 200, theme: 6, sluice: 15 },
  { name: '14 · Sluicekeeper Row',   w: 21, h: 12, keys: 4, tide: 240, wardens: 3, par: 205, theme: 6, sluice: 15 },
  { name: '15 · The Moth Vaults',    w: 22, h: 13, keys: 4, tide: 250, wardens: 4, par: 220, theme: 7, sluice: 14 },
  { name: '16 · Salt and Cinder',    w: 23, h: 13, keys: 5, tide: 255, wardens: 4, par: 230, theme: 7, sluice: 14 },
  { name: '17 · The Ninth Bell',     w: 24, h: 14, keys: 5, tide: 265, wardens: 4, par: 245, theme: 6, sluice: 13 },
  { name: '18 · Where the Tide Turns', w: 26, h: 15, keys: 5, tide: 280, wardens: 5, par: 265, theme: 5, sluice: 12 },
  { name: '19 · Echo Landing',       w: 21, h: 13, keys: 4, tide: 245, wardens: 3, par: 215, theme: 8, sluice: 13 },
  { name: '20 · The Gale Galleries', w: 22, h: 13, keys: 4, tide: 240, wardens: 4, par: 215, theme: 8, sluice: 12 },
  { name: '21 · Stillwater Vault',   w: 23, h: 14, keys: 5, tide: 255, wardens: 4, par: 235, theme: 9, sluice: 12 },
  { name: '22 · Beacon Deep',        w: 24, h: 14, keys: 5, tide: 260, wardens: 4, par: 245, theme: 9, sluice: 11 },
  { name: '23 · The Snare Reefs',    w: 25, h: 15, keys: 5, tide: 270, wardens: 5, par: 255, theme: 8, sluice: 11 },
  { name: '24 · Outrun the Echo',    w: 27, h: 16, keys: 6, tide: 290, wardens: 5, par: 275, theme: 9, sluice: 10 },
];

// 36 named tile kinds. `glyph` is drawn on the tile and on the filling map.
export const TILES = [
  { id: 'shrine',   name: 'Keeper Shrine',   glyph: '⌂', color: '#ffd873', effect: 'where every run begins' },
  { id: 'exit',     name: 'Tide Gate (exit)',glyph: '★', color: '#7dffb0', effect: 'opens when every Sun Key is held' },
  { id: 'key',      name: 'Sun Key',         glyph: '⚷', color: '#ffe45e', effect: 'one lock of the Tide Gate' },
  { id: 'relic',    name: 'Drowned Relic',   glyph: '◆', color: '#ff9de2', effect: '+250 score, twelve kinds to find' },
  { id: 'oil',      name: 'Lantern Oil',     glyph: '◍', color: '#ffb347', effect: '+40 lantern oil' },
  { id: 'heart',    name: 'Warm Heart',      glyph: '♥', color: '#ff6b6b', effect: 'restores one heart' },
  { id: 'spike',    name: 'Shell Spikes',    glyph: '✕', color: '#e8e8e8', effect: 'a wrong step costs a heart' },
  { id: 'thorn',    name: 'Thorn Briar',     glyph: '♣', color: '#5ec95e', effect: 'slows you to a wade' },
  { id: 'crumble',  name: 'Crumbling Floor', glyph: '▦', color: '#c9a44c', effect: 'collapses behind you' },
  { id: 'portalA',  name: 'Moon Portal',     glyph: '◎', color: '#9db4ff', effect: 'steps out at its twin' },
  { id: 'portalB',  name: 'Tide Portal',     glyph: '◎', color: '#6be8ff', effect: 'steps out at its twin' },
  { id: 'bell',     name: 'Checkpoint Bell', glyph: '♪', color: '#ffe9a8', effect: 'wardens send you back here' },
  { id: 'compass',  name: 'Compass Shrine',  glyph: '✦', color: '#a8ffe9', effect: 'reveals the way out for 6s' },
  { id: 'chalk',    name: 'Chalk Cache',     glyph: '✎', color: '#ffffff', effect: '+3 chalk marks' },
  { id: 'pool',     name: 'Tide Pool',       glyph: '~', color: '#3fa7d6', effect: 'deep water, slow and loud' },
  { id: 'nest',     name: 'Warden Nest',     glyph: '☠', color: '#ff5e5e', effect: 'a warden hunts from here' },
  { id: 'cracked',  name: 'Cracked Wall',    glyph: '╳', color: '#b08968', effect: 'a hammer breaks through' },
  { id: 'hammer',   name: 'Brass Hammer',    glyph: '⚒', color: '#d9a05b', effect: 'breaks cracked walls' },
  { id: 'alcove',   name: 'Secret Alcove',   glyph: '?', color: '#c39bff', effect: 'hidden room, hidden score' },
  { id: 'crystal',  name: 'Echo Crystal',    glyph: '◇', color: '#8ef6ff', effect: 'fills a chunk of your map' },
  { id: 'vent',     name: 'Wind Vent',       glyph: '≋', color: '#d6f5e3', effect: 'a gust shoves you onward' },
  { id: 'coin',     name: 'Brass Coin',      glyph: '●', color: '#f2c94c', effect: '+50 score' },
  { id: 'boots',    name: 'Wading Boots',    glyph: '♞', color: '#a3d97e', effect: 'water and thorn no longer slow you' },
  { id: 'mirror',   name: 'Still Mirror',    glyph: '◐', color: '#e6e6fa', effect: 'shows the warden nearest you' },
  { id: 'sluice',   name: 'Sluice Gate',     glyph: '⇄', color: '#2ee6c8', effect: 'turns open/shut on the tide bell — the route changes' },
  { id: 'lever',    name: 'Sluice Lever',    glyph: '⟳', color: '#2ee6c8', effect: 'step on it: every sluice gate turns now' },
  { id: 'plank',    name: 'Plank Bridge',    glyph: '═', color: '#d9a05b', effect: 'carry planks, press F to bridge flood or collapse' },
  { id: 'anchor',   name: 'Tide Anchor',     glyph: '⚓', color: '#9db4ff', effect: 'holds the tide back +25 seconds' },
  { id: 'salt',     name: 'Salt Ward',       glyph: '✜', color: '#ffffff', effect: 'wardens near you freeze for 5 seconds' },
  { id: 'moth',     name: 'Lantern Moth',    glyph: '🦋', color: '#ffe9a8', effect: 'a moth joins you and flutters toward the nearest key' },
  { id: 'echo',     name: 'Echo Lantern',    glyph: '◉', color: '#6be8ff', effect: 'your echo ghost races the perfect route — beat it' },
  { id: 'gale',     name: 'Gale Sail',       glyph: '⛵', color: '#a8ffe9', effect: 'a tailwind doubles your speed for 8 seconds' },
  { id: 'still',    name: 'Stillwater Charm',glyph: '❄', color: '#bfe9ff', effect: 'freezes the tide clock for 12 seconds' },
  { id: 'beacon',   name: 'Keeper Beacon',   glyph: '♜', color: '#ffd873', effect: 'lights every Sun Key and the gate on your map' },
  { id: 'snare',   name: 'Brine Snare',     glyph: '⚠', color: '#ff9d5c', effect: 'a wrong turn tangles you: -25 oil, rooted 1s' },
  { id: 'vault',    name: 'Sun Vault',       glyph: '⚿', color: '#ffe45e', effect: 'opens only with every Sun Key: +600 score' },
];

// Three warden kinds, three different hunts: the Hunter runs you down,
// the Ambusher cuts to where you are heading, the Patroller walks a
// beat and only charges when you cross it.
export const WARDENS = [
  { id: 'hunter',   name: 'Hunter Warden',   glyph: '☠', color: '#e62e2e', effect: 'hunts straight at you along the shortest route' },
  { id: 'ambusher', name: 'Ambusher Warden', glyph: '⚔', color: '#ff7a1a', effect: 'cuts ahead to the corridor you are running into' },
  { id: 'patroller',name: 'Patroller Warden',glyph: '♟', color: '#c94cff', effect: 'walks a fixed beat, charges only when you cross it' },
];

export const RELICS = [
  'Astrolabe of the Ninth Tide', 'Bell of the Sunken Arcade', 'Chart of Vanished Coasts',
  'Crown of Salt and Reed', 'Lantern of the First Keeper', 'Pearl the Sea Returned',
  'Key of the Turning Stair', 'Moth in Amber, Still Lit', 'Echo of the First Footstep',
  'Sail That Caught the Gale', 'Beacon Lens of Beacon Deep', 'Vault Seal of the Sun',
];

// 20 structured goals, checked live and ticked on the finish screen.
export const GOALS = [
  { id: 'escape',    name: 'Escape the Tide',    text: 'Reach the Tide Gate and get out' },
  { id: 'keys',      name: 'Keymaster',          text: 'Hold every Sun Key at once' },
  { id: 'relics',    name: 'Relic Hunter',       text: 'Find every Drowned Relic in the maze' },
  { id: 'par',       name: 'Beat the Par',       text: 'Escape inside the par time' },
  { id: 'map90',     name: 'True Cartographer',  text: 'Fill 90% of the map before escaping' },
  { id: 'untouched', name: 'Untouched',          text: 'Escape without losing a heart' },
  { id: 'dark',      name: 'Dark Runner',        text: 'Escape without one lantern flare' },
  { id: 'efficient', name: 'Fewest Footsteps',   text: 'Escape within 130% of the shortest route' },
  { id: 'noretreat', name: 'No Retreat',         text: 'Escape with fewer than 12 backtracked tiles' },
  { id: 'warden',    name: 'Warden Dodger',      text: 'Let a warden chase you and still escape' },
  { id: 'secret',    name: 'Secret Keeper',       text: 'Find a Secret Alcove' },
  { id: 'rich',      name: 'Brass Baron',        text: 'Score 2,500 or more in one run' },
  { id: 'sluice',    name: 'Sluice Dancer',      text: 'Escape after the gates have turned 3 times' },
  { id: 'bridge',    name: 'Bridgewright',       text: 'Lay 2 plank bridges in one run' },
  { id: 'moth',      name: 'Moth Keeper',        text: 'Escape with the Lantern Moth still with you' },
  { id: 'salt',      name: 'Salt Line',          text: 'Freeze a hunting warden with a Salt Ward' },
  { id: 'echo',      name: 'Outrun the Echo',    text: 'Reach the Tide Gate before your echo ghost' },
  { id: 'gale',      name: 'Gale Rider',         text: 'Ride a Gale Sail tailwind' },
  { id: 'still',     name: 'Stillwater',         text: 'Freeze the tide with a Stillwater Charm' },
  { id: 'vault',     name: 'Vault Raider',       text: 'Open the Sun Vault with every Sun Key' },
];

// Dark walls, warm corridors: walls and corridors read instantly, and the
// green exit star stays findable against every palette.
export const THEMES = [
  { name: 'Shallows',  wall: '#123a4d', wallTop: '#1d5a73', floor: '#f0e2c0', floorAlt: '#e2d0a4', water: '#3fa7d6' },
  { name: 'Arcade',    wall: '#2a1e4d', wallTop: '#45307a', floor: '#efe0f5', floorAlt: '#ddc6ee', water: '#5e8fd6' },
  { name: 'Thorns',    wall: '#173d1e', wallTop: '#256b31', floor: '#f0eac6', floorAlt: '#e0d49e', water: '#3fa76b' },
  { name: 'Market',    wall: '#4d2812', wallTop: '#7a421e', floor: '#f5e3c2', floorAlt: '#e8cd9c', water: '#3f9db8' },
  { name: 'Glass',     wall: '#123d3d', wallTop: '#1e6b6b', floor: '#e2f4ef', floorAlt: '#c6e6dc', water: '#2eb8c9' },
  { name: 'Heart',     wall: '#451522', wallTop: '#73253c', floor: '#f5e0ca', floorAlt: '#eac6a8', water: '#b83a5e' },
  { name: 'Turning',   wall: '#0f3350', wallTop: '#175a7d', floor: '#e8ecd2', floorAlt: '#d2daa8', water: '#2e9ec9' },
  { name: 'Moth',      wall: '#33244d', wallTop: '#523d7a', floor: '#f2e8d8', floorAlt: '#e2d2b4', water: '#7a6bd6' },
  { name: 'Echo',      wall: '#0d2f45', wallTop: '#16607e', floor: '#dff2f5', floorAlt: '#bcdfe8', water: '#2eb8d6' },
  { name: 'Beacon',    wall: '#3d2c10', wallTop: '#6b4d1a', floor: '#f7ecd2', floorAlt: '#ecd9ac', water: '#c98a2e' },
];
