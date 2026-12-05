// What kind of place each HQ is. A theme picks the building's architecture, the default floor
// and walls (when the member didn't choose), the furniture that fills the free floor, and the
// posters on the walls. Live rooms are themed from their profile icon/category.
// Cluster parts: [modelId, dx, dz, rotDeg, y, scale] relative to the block centre (metres).
export const THEMES = {
  tech: {
    archetype: 'dome', floor: ['#3d4654', 'grid'], walls: ['#2f3a48', 'panels'], plants: ['potted_plant', 'plant_small'],
    wall: ['computer_large', 'bookcase', 'potted_plant', 'f_kitchenCabinet', 'computer_large'],
    clusters: [
      { w: 2, d: 2, parts: [['f_desk', 0, -0.45], ['f_computerScreen', -0.35, -0.6, 0, 0.77], ['f_computerScreen', 0.4, -0.6, 0, 0.77], ['f_chairDesk', 0, 0.45, 180]], seat: [0, 0.4, 180] },
      { w: 2, d: 1, parts: [['computer_large', -0.45, 0, 0, 0, 0.9], ['computer_large', 0.45, 0, 0, 0, 0.9]] },
      { w: 1, d: 1, parts: [['arcade_machine', 0, 0, 0, 0, 0.85]] },
    ],
    posters: ['SHIP IT', 'DEPLOY', 'BUILD'], neon: 'ONLINE',
  },
  workshop: {
    archetype: 'workshop', floor: ['#8a8d91', 'concrete'], walls: ['#8d5a4a', 'brick'], plants: ['plant_small', 'potted_plant'],
    wall: ['f_bookcaseOpen', 'f_cardboardBoxClosed', 'f_kitchenCabinet', 'f_sideTable', 'f_bookcaseOpen'],
    clusters: [
      { w: 2, d: 2, parts: [['f_desk', 0, -0.45], ['laptop', -0.2, -0.45, 180, 0.77, 1.2], ['f_cardboardBoxClosed', 0.55, -0.5, 10, 0.77, 0.7], ['f_chair', 0, 0.45, 180]], seat: [0, 0.4, 180] },
      { w: 1, d: 1, parts: [['f_cardboardBoxClosed', 0, 0, 0, 0, 1.6], ['f_cardboardBoxClosed', 0.1, 0.1, 25, 0.9, 1.2]] },
      { w: 2, d: 1, parts: [['f_sideTable', 0, 0], ['f_radio', 0, 0, 0, 0.77]] },
    ],
    posters: ['MAKE', 'TOOLS', 'FIX IT'], neon: 'OPEN',
  },
  office: {
    archetype: 'tower', floor: ['#6b7a8f', 'carpet'], walls: ['#e6e9ee', 'plain'], plants: ['potted_plant', 'tree_small'],
    wall: ['f_kitchenCabinet', 'bookcase', 'potted_plant', 'water_bottle', 'f_coatRackStanding'],
    clusters: [
      { w: 2, d: 2, parts: [['f_desk', 0, -0.45], ['f_computerScreen', 0, -0.6, 0, 0.77], ['f_chairDesk', 0, 0.45, 180]], seat: [0, 0.4, 180] },
      { w: 2, d: 2, parts: [['f_tableRound', 0, 0, 0, 0, 1.1], ['f_chair', 0, 0.85, 180, 0, 0.9], ['f_chair', 0, -0.85, 0, 0, 0.9], ['f_chair', 0.85, 0, -90, 0, 0.9]] },
      { w: 1, d: 1, parts: [['f_coatRackStanding', 0, 0]] },
    ],
    posters: ['GOALS', 'TEAM', 'Q4 PLAN'], neon: 'HELLO',
  },
  studio: {
    archetype: 'loft', floor: ['#5a4636', 'planks'], walls: ['#3a2f3f', 'panels'], plants: ['potted_plant', 'tree_small'],
    wall: ['speaker', 'lamp_floor', 'bookcase', 'potted_plant', 'speaker'],
    clusters: [
      { w: 2, d: 2, parts: [['f_rugRectangle', 0, 0, 0, 0, 0.8], ['f_loungeSofa', 0, 0.45, 180], ['f_tableCoffee', 0, -0.25, 0, 0, 0.7]] },
      { w: 1, d: 1, parts: [['tripod', 0, 0, 0, 0, 0.9], ['video_camera', 0, 0, 180, 1.08]] },
      { w: 1, d: 1, parts: [['lamp_floor', 0, 0]] },
      { w: 2, d: 1, parts: [['tv_modern', 0, 0, 0, 0, 1.1]] },
    ],
    posters: ['LIVE', 'RECORD', 'SUBSCRIBE'], neon: 'ON AIR',
  },
  fitness: {
    archetype: 'garden', floor: ['#7fa8a0', 'tiles'], walls: ['#d7efe9', 'stripes'], plants: ['tree_small', 'potted_plant'],
    wall: ['water_bottle', 'fridge_small', 'potted_plant', 'f_kitchenCabinet', 'water_bottle'],
    clusters: [
      { w: 2, d: 1, parts: [['mat', 0, 0, 0, 0, 0.9], ['dumbbell', -0.4, 0, 20, 0.02, 1.4], ['dumbbell', 0.4, 0, -15, 0.02, 1.4]] },
      { w: 2, d: 1, parts: [['bench', 0, 0, 0, 0, 0.8], ['dumbbell', 0, 0, 90, 0.55, 2.4]] },
      { w: 1, d: 1, parts: [['water_bottle', 0, 0, 0, 0, 3]] },
    ],
    posters: ['MOVE', 'HYDRATE', 'REST'], neon: 'GO',
  },
  library: {
    archetype: 'classic', floor: ['#8b5a3c', 'planks'], walls: ['#6d4c3a', 'panels'], plants: ['potted_plant'],
    wall: ['bookcase', 'bookcase', 'f_bookcaseOpen', 'potted_plant', 'bookcase'],
    clusters: [
      { w: 2, d: 1, parts: [['bookcase', -0.45, 0], ['bookcase', 0.45, 0]] },
      { w: 2, d: 2, parts: [['f_rugRound', 0, 0], ['f_loungeChair', -0.5, 0.2, 145], ['f_loungeChair', 0.5, 0.2, -145], ['f_lampRoundFloor', 0, -0.6]] },
      { w: 1, d: 1, parts: [['f_sideTable', 0, 0, 0, 0, 0.6], ['book_set', 0, 0, 30, 0.47]] },
    ],
    posters: ['READ', 'MYTHS', 'STORIES'], neon: 'QUIET',
  },
  market: {
    archetype: 'market', floor: ['#c9b18a', 'checker'], walls: ['#d9a679', 'brick'], plants: ['potted_plant', 'plant_small'],
    wall: ['f_kitchenCabinet', 'vending_machine', 'f_kitchenFridge', 'potted_plant', 'f_kitchenCabinet'],
    clusters: [
      { w: 2, d: 1, parts: [['f_kitchenBar', -0.45, 0], ['f_kitchenBar', 0.45, 0], ['coffee_machine', 0.3, 0, 0, 0.84]] },
      { w: 2, d: 2, parts: [['f_tableRound', 0, 0, 0, 0, 0.8], ['f_chair', 0, 0.75, 180, 0, 0.9], ['f_chair', 0, -0.75, 0, 0, 0.9]] },
      { w: 2, d: 1, parts: [['market_stall', 0, 0, 0, 0, 0.6]] },
      { w: 1, d: 1, parts: [['vending_machine', 0, 0, 0, 0, 0.85]] },
    ],
    posters: ['FRESH', 'OPEN 24/7', 'SALE'], neon: 'OPEN',
  },
  creative: {
    archetype: 'gallery', floor: ['#d9d2c4', 'concrete'], walls: ['#f4efe6', 'plain'], plants: ['potted_plant', 'tree_small'],
    wall: ['picture_large', 'potted_plant', 'bookcase', 'easel', 'picture_large'],
    clusters: [
      { w: 1, d: 1, parts: [['easel', 0, 0, 0, 0, 0.85]] },
      { w: 2, d: 2, parts: [['f_desk', 0, -0.45], ['picture_standing', 0.35, -0.5, 0, 0.77, 1.5], ['laptop', -0.3, -0.45, 180, 0.77, 1.2], ['f_chair', 0, 0.45, 180]], seat: [0, 0.4, 180] },
      { w: 2, d: 1, parts: [['whiteboard', 0, 0, 0, 0, 0.9]] },
      { w: 2, d: 2, parts: [['f_rugRound', 0, 0], ['f_loungeChair', 0, 0.3, 180]] },
    ],
    posters: ['CREATE', 'DESIGN', 'SKETCH'], neon: 'IDEAS',
  },
};

const BY_ICON = { canvas: 'creative', easel: 'creative', star: 'creative', rocket: 'tech', code: 'tech', globe: 'tech', camera: 'studio', music: 'studio',
  dumbbell: 'fitness', heart: 'fitness', square: 'market', store: 'market', coffee: 'market', clock: 'library', column: 'library', book: 'library',
  phone: 'office', chart: 'office', chat: 'office', laptop: 'workshop' };
const BY_ID = { colateral: 'creative', 'hey-quad': 'office', breezedeploy: 'tech', vital: 'fitness', novafront: 'creative', dollarvibeclub: 'market',
  tommyyipxyz: 'studio', 'b2g-pomodoro': 'library', yiplabs: 'workshop', vestige: 'library' };
const KEYWORDS = [[/video|youtube|stream|music|podcast|studio/i, 'studio'], [/fit|gym|health|food|water/i, 'fitness'], [/shop|store|cafe|coffee|market|club|community/i, 'market'],
  [/book|story|history|myth|learn|school/i, 'library'], [/design|art|portfolio|creative|canvas/i, 'creative'], [/deploy|code|dev|ai|api|cloud|server/i, 'tech'],
  [/wordpress|web|agency|build|make/i, 'workshop']];

// architecture: a theme's own style, an alternate for every other room of that theme, and a few
// hand-picked ones for the ten seeded projects
const ALT = { tech: 'glassbox', workshop: 'loft', office: 'glassbox', studio: 'workshop', fitness: 'cabin', library: 'cabin', market: 'cabin', creative: 'glassbox' };
// The building shell is chosen by the room's owner or their agent (room.building in the shared
// template, sent through MCP, the API key route or the studio form). Every style has the same
// footprint, floor grid, camera and light. 'auto' (or nothing) picks one from the room's theme.
export const BUILDING_STYLES = ['tower', 'dome', 'loft', 'garden', 'classic', 'market', 'gallery', 'workshop', 'cabin', 'glassbox'];
export function archetypeFor(room, theme, seed) {
  const chosen = room.spec?.building || room.building;
  if (BUILDING_STYLES.includes(chosen)) return chosen;
  return (seed >> 3) % 2 ? ALT[theme] : THEMES[theme].archetype;
}

export function themeFor(room) {
  const icon = room.profile?.icon || room.icon;
  if (BY_ICON[icon]) return BY_ICON[icon];
  if (BY_ID[room.id]) return BY_ID[room.id];
  const text = [room.name, room.tagline, room.profile?.category].join(' ');
  for (const [re, t] of KEYWORDS) if (re.test(text)) return t;
  return 'office';
}
