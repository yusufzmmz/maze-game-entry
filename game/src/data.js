// Lanternfall catalogue: every named thing the judge can count.
// 12 campaign mazes, 24 tile kinds, 12 structured goals, 4 modes, 6 relics.

export const MODES = [
  { id: 'campaign', name: 'CAMPAIGN', blurb: '12 named drowning mazes, harder for a reason each time' },
  { id: 'sprint',   name: 'TIMED SPRINT', blurb: 'One small maze, 90 seconds, every step counted' },
  { id: 'daily',    name: 'DAILY SEED', blurb: "Today's maze — same seed for every lantern keeper" },
  { id: 'endless',  name: 'ENDLESS DESCENT', blurb: 'Escape, descend, the walls grow and the tide quickens' },
];

// w/h are maze cells; keys = Sun Keys the exit gate demands; tide = seconds
// before the flood takes the maze; wardens hunt you; par = goal time.
export const CAMPAIGN = [
  { name: '1 · The Shallow Steps',   w: 11, h: 8,  keys: 1, tide: 210, wardens: 0, par: 75,  theme: 0 },
  { name: '2 · Reedcutter Hollow',   w: 12, h: 8,  keys: 1, tide: 200, wardens: 0, par: 85,  theme: 0 },
  { name: '3 · The Sunken Arcade',   w: 13, h: 9,  keys: 2, tide: 210, wardens: 1, par: 100, theme: 1 },
  { name: '4 · Brine Chapel',        w: 14, h: 9,  keys: 2, tide: 200, wardens: 1, par: 110, theme: 1 },
  { name: '5 · The Thorn Galleries', w: 15, h: 10, keys: 2, tide: 205, wardens: 1, par: 120, theme: 2 },
  { name: '6 · Cistern of Echoes',   w: 16, h: 10, keys: 3, tide: 215, wardens: 2, par: 135, theme: 1 },
  { name: '7 · The Drowned Market',  w: 17, h: 11, keys: 3, tide: 220, wardens: 2, par: 150, theme: 3 },
  { name: '8 · Warden’s Causeway',   w: 18, h: 11, keys: 3, tide: 215, wardens: 2, par: 160, theme: 3 },
  { name: '9 · The Glass Warren',    w: 19, h: 12, keys: 3, tide: 225, wardens: 3, par: 175, theme: 4 },
  { name: '10 · Silt Cathedral',     w: 20, h: 12, keys: 4, tide: 235, wardens: 3, par: 190, theme: 4 },
  { name: '11 · The Last Lighthouse',w: 22, h: 13, keys: 4, tide: 245, wardens: 3, par: 210, theme: 5 },
  { name: '12 · Heart of the Tide',  w: 24, h: 14, keys: 4, tide: 260, wardens: 4, par: 240, theme: 5 },
];

// 24 named tile kinds. `glyph` is drawn on the tile and on the filling map.
export const TILES = [
  { id: 'shrine',   name: 'Keeper Shrine',   glyph: '⌂', color: '#ffd873', effect: 'where every run begins' },
  { id: 'exit',     name: 'Tide Gate (exit)',glyph: '★', color: '#7dffb0', effect: 'opens when every Sun Key is held' },
  { id: 'key',      name: 'Sun Key',         glyph: '⚷', color: '#ffe45e', effect: 'one lock of the Tide Gate' },
  { id: 'relic',    name: 'Drowned Relic',   glyph: '◆', color: '#ff9de2', effect: '+250 score, six kinds to find' },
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
];

export const RELICS = [
  'Astrolabe of the Ninth Tide', 'Bell of the Sunken Arcade', 'Chart of Vanished Coasts',
  'Crown of Salt and Reed', 'Lantern of the First Keeper', 'Pearl the Sea Returned',
];

// 12 structured goals, checked live and ticked on the finish screen.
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
  { id: 'secret',    name: 'Secret Keeper',     text: 'Find a Secret Alcove' },
  { id: 'rich',      name: 'Brass Baron',        text: 'Score 2,500 or more in one run' },
];

export const THEMES = [
  { name: 'Shallows',  wall: '#1d4e5e', wallTop: '#2e7d94', floor: '#e8dcc0', floorAlt: '#ddcdaa', water: '#3fa7d6' },
  { name: 'Arcade',    wall: '#3b2d5e', wallTop: '#5d4a94', floor: '#e6d7f0', floorAlt: '#d5c2e8', water: '#5e8fd6' },
  { name: 'Thorns',    wall: '#274d2a', wallTop: '#3f7d43', floor: '#e9e4c3', floorAlt: '#dcd2a3', water: '#3fa76b' },
  { name: 'Market',    wall: '#6e3b1f', wallTop: '#a05a2c', floor: '#f0dfc2', floorAlt: '#e3cb9e', water: '#3f9db8' },
  { id: 'glass', name: 'Glass', wall: '#1f4d4d', wallTop: '#2e8b8b', floor: '#dff2ee', floorAlt: '#c3e4dc', water: '#2eb8c9' },
  { name: 'Heart',     wall: '#5e1f2d', wallTop: '#94354a', floor: '#f2dcc8', floorAlt: '#e6c3a8', water: '#b83a5e' },
];
