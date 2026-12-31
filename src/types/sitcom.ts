export type SceneId =
  | 'hub'
  | 'office'
  | 'friends'
  | 'newgirl'
  | 'b99'
  | 'tbbt'
  | 'himym'
  | 'himym_bar'
  | 'himym_ted'
  | 'himym_barney'
  | 'psych';

export type SpawnLocationId =
  | 'hub'
  | 'office'
  | 'friends'
  | 'newgirl'
  | 'b99'
  | 'b99_jail'
  | 'b99_mezzanine'
  | 'tbbt'
  | 'himym'
  | 'himym_bar'
  | 'himym_ted'
  | 'himym_barney'
  | 'psych';

export type LightingMood = 'day' | 'golden' | 'night';
export type QualityLevel = 'ultra' | 'high' | 'performance';

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export interface SpawnPoint {
  id: SpawnLocationId;
  sceneId: SceneId;
  label: string;
  subtitle: string;
  showTitle: string;
  accent: string;
  position: Vec3;
  yaw: number;
  pitch?: number;
  badge: string;
}

export interface ColliderBox {
  id?: string;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  minY: number;
  maxY: number;
  disabled?: boolean;
}

export interface FloorPlatform {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  y: number;
}

export interface StairZone {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  axis: 'x' | 'z';
  startCoord: number;
  endCoord: number;
  startY: number;
  endY: number;
}

export interface ZoneBounds {
  name: string;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  minY?: number;
  maxY?: number;
}

export interface MapWallSeg {
  x1: number;
  z1: number;
  x2: number;
  z2: number;
  color?: string;
  floor?: number;
}

export interface MapBounds {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export interface SetColorGrade {
  exposure: number;
  saturation: number;
  contrast: number;
  tint: [number, number, number];
  vignette: number;
  bloomStrength: number;
  bloomThreshold: number;
}

export interface InspectCardData {
  id: string;
  showTitle: string;
  title: string;
  quote?: string;
  description: string;
  accent: string;
}

export interface InteractableContext {
  sceneId: SceneId;
  playSfx: (name: SfxName) => void;
  showToast: (title: string, body: string, duration?: number) => void;
  openInspect: (card: InspectCardData) => void;
  collectEasterEgg: (eggId: string, label: string, showTitle: string) => void;
  portalTo: (target: SpawnLocationId) => void;
  incrementMiniScore: (key: string, amount?: number) => number;
  getMiniScore: (key: string) => number;
}

export type SfxName =
  | 'door'
  | 'metal_door'
  | 'click'
  | 'chime'
  | 'knock'
  | 'pour'
  | 'dart'
  | 'swish'
  | 'coin'
  | 'spark'
  | 'clink'
  | 'vinyl'
  | 'step';

export interface InteractableProp {
  id: string;
  label: string;
  actionHint?: string;
  object: import('three').Object3D;
  maxDistance?: number;
  onInteract: (ctx: InteractableContext) => void;
}

export interface DoorController {
  id: string;
  object: import('three').Object3D;
  isOpen: boolean;
  toggle: () => boolean;
  update: (dt: number) => void;
}

export interface TourKeyframe {
  position: Vec3;
  lookAt: Vec3;
  duration: number;
  label: string;
}

export interface BuiltSet {
  id: SceneId;
  title: string;
  showBadge: string;
  accent: string;
  group: import('three').Group;
  colliders: ColliderBox[];
  platforms: FloorPlatform[];
  stairs: StairZone[];
  zones: ZoneBounds[];
  interactables: InteractableProp[];
  doors: DoorController[];
  tourKeyframes: TourKeyframe[];
  mapBounds: MapBounds;
  mapWalls: MapWallSeg[];
  colorGrade: SetColorGrade;
  fogColor: Record<LightingMood, number>;
  fogDensity: number;
  backgroundColor: Record<LightingMood, number>;
  envIntensity: Record<LightingMood, number>;
  applyMood: (mood: LightingMood) => void;
  update: (dt: number, elapsed: number, mood: LightingMood) => void;
  dispose?: () => void;
  pointLights?: import('three').PointLight[];
}

export interface ToastData {
  id: number;
  title: string;
  body: string;
}

export type SitcomTrackId = 'office' | 'friends' | 'newgirl' | 'b99' | 'tbbt' | 'himym' | 'psych';

export const SITCOM_TRACKS: Array<{ id: SitcomTrackId; show: string; title: string; accent: string }> = [
  { id: 'office', show: 'The Office', title: 'Main Theme — The Scrantones', accent: '#3b82f6' },
  { id: 'friends', show: 'Friends', title: "I'll Be There for You — The Rembrandts", accent: '#a855f7' },
  { id: 'newgirl', show: 'New Girl', title: 'Hey Girl — Zooey Deschanel', accent: '#10b981' },
  { id: 'b99', show: 'Brooklyn 99', title: 'Brooklyn Nine-Nine TV Theme', accent: '#38bdf8' },
  { id: 'tbbt', show: 'Big Bang Theory', title: 'History of Everything — Barenaked Ladies', accent: '#f59e0b' },
  { id: 'himym', show: 'HIMYM', title: 'Hey Beautiful — The Solids', accent: '#eab308' },
  { id: 'psych', show: 'Psych', title: 'I Know You Know — Friendly Indians', accent: '#22c55e' },
];

export interface HudSnapshot {
  ready: boolean;
  started: boolean;
  loadProgress: number;
  loadStage: string;
  activeScene: SceneId;
  setTitle: string;
  showBadge: string;
  accent: string;
  zoneName: string;
  floorLabel: string;
  mood: LightingMood;
  quality: QualityLevel;
  pointerLocked: boolean;
  tourActive: boolean;
  tourLabel: string;
  photoMode: boolean;
  muted: boolean;
  drawerOpen: boolean;
  fps: number;
  playerPos: Vec3;
  playerYaw: number;
  mapBounds: MapBounds;
  mapWalls: MapWallSeg[];
  activePrompt: { label: string; actionHint: string } | null;
  inspectCard: InspectCardData | null;
  eggsFound: number;
  eggsTotal: number;
  eggIdsFound: string[];
  transitioning: boolean;
  transitionScene: SceneId;
  transitionTitle: string;
  transitionTag: string;
  toast: ToastData | null;
  miniScoreBanner: { label: string; value: number } | null;
  musicTrack: SitcomTrackId | null;
  musicAutoCorner: boolean;
  onMemorabiliaFloor: boolean;
  thirdPerson: boolean;
}

export const TOTAL_EASTER_EGGS = 35;

export const SPAWN_LOCATIONS: Record<SpawnLocationId, SpawnPoint> = {
  hub: {
    id: 'hub',
    sceneId: 'hub',
    label: 'Stage 99 Lobby',
    subtitle: 'Central Soundstage Concourse · 7 Walk-In Cabins',
    showTitle: 'STAGE 99',
    accent: '#f6b73c',
    position: { x: 0, y: 0, z: 8.6 },
    yaw: 0,
    pitch: -0.02,
    badge: 'HUB',
  },
  office: {
    id: 'office',
    sceneId: 'office',
    label: 'Dunder Mifflin',
    subtitle: 'Scranton Suite 200 · Left Entry, Michael’s Office & Bullpen',
    showTitle: 'The Office',
    accent: '#3b82f6',
    position: { x: -9.4, y: 0, z: 4.2 },
    yaw: -Math.PI / 2,
    pitch: -0.03,
    badge: 'STAGE 1',
  },
  friends: {
    id: 'friends',
    sceneId: 'friends',
    label: 'Apartment #20',
    subtitle: 'Greenwich Village · Living Room, Kitchen & Balcony',
    showTitle: 'Friends',
    accent: '#a855f7',
    position: { x: -1.8, y: 0, z: 5.6 },
    yaw: -0.25,
    pitch: -0.03,
    badge: 'STAGE 2',
  },
  newgirl: {
    id: 'newgirl',
    sceneId: 'newgirl',
    label: 'Loft 4D',
    subtitle: '837 Traction Ave · Exact Stage 14 Floorplan & 5 Rooms',
    showTitle: 'New Girl',
    accent: '#10b981',
    position: { x: 2.1, y: 0, z: 1.75 },
    yaw: -0.18,
    pitch: -0.02,
    badge: 'STAGE 3',
  },
  b99: {
    id: 'b99',
    sceneId: 'b99',
    label: '99th Precinct',
    subtitle: 'Detective Bullpen, Holt’s Office & Interrogation',
    showTitle: 'Brooklyn Nine-Nine',
    accent: '#38bdf8',
    position: { x: 0, y: 0, z: 8.6 },
    yaw: 0,
    pitch: -0.02,
    badge: 'STAGE 4 · F1',
  },
  b99_jail: {
    id: 'b99_jail',
    sceneId: 'b99',
    label: '99th Holding Jail',
    subtitle: 'Booking Desk & Enterable Barred Holding Cells',
    showTitle: 'Brooklyn Nine-Nine',
    accent: '#64748b',
    position: { x: 7.45, y: 0, z: 5.2 },
    yaw: -0.25,
    pitch: -0.02,
    badge: 'STAGE 4 · JAIL',
  },
  b99_mezzanine: {
    id: 'b99_mezzanine',
    sceneId: 'b99',
    label: '99th 2nd Floor',
    subtitle: 'Mezzanine Catwalk, Evidence Lockup & Upper Offices',
    showTitle: 'Brooklyn Nine-Nine',
    accent: '#0ea5e9',
    position: { x: -5.2, y: 3.6, z: -6.2 },
    yaw: 2.35,
    pitch: -0.14,
    badge: 'STAGE 4 · F2',
  },
  tbbt: {
    id: 'tbbt',
    sceneId: 'tbbt',
    label: 'Apt 4A, 4B & Hallway',
    subtitle: 'Broken Elevator Landing, Penny’s 4B & Sheldon/Leonard’s 4A',
    showTitle: 'The Big Bang Theory',
    accent: '#f59e0b',
    position: { x: 0, y: 0, z: 3.6 },
    yaw: 0,
    pitch: -0.02,
    badge: 'STAGE 5',
  },
  himym: {
    id: 'himym',
    sceneId: 'himym',
    label: 'HIMYM 3-Door Hall',
    subtitle: 'Choose MacLaren’s Pub, Ted’s Apt 4C, or Barney’s Fortress',
    showTitle: 'How I Met Your Mother',
    accent: '#eab308',
    position: { x: 0, y: 0, z: 4.8 },
    yaw: 0,
    pitch: -0.02,
    badge: 'STAGE 6 · FOYER',
  },
  himym_bar: {
    id: 'himym_bar',
    sceneId: 'himym_bar',
    label: 'MacLaren’s Pub',
    subtitle: 'Half-Flight Down · Red Booth, Bar, Jukebox & Darts',
    showTitle: 'How I Met Your Mother',
    accent: '#ef4444',
    position: { x: 0, y: 0, z: 5.8 },
    yaw: 0,
    pitch: -0.02,
    badge: 'STAGE 6 · PUB',
  },
  himym_ted: {
    id: 'himym_ted',
    sceneId: 'himym_ted',
    label: 'Ted’s Apt 4C',
    subtitle: 'Crossed Swords, Blue French Horn, Umbrella & Bedrooms',
    showTitle: 'How I Met Your Mother',
    accent: '#eab308',
    position: { x: 0, y: 0, z: 5.4 },
    yaw: 0,
    pitch: -0.02,
    badge: 'STAGE 6 · APT 4C',
  },
  himym_barney: {
    id: 'himym_barney',
    sceneId: 'himym_barney',
    label: 'Barney’s Fortress',
    subtitle: '300" TV, Trooper Statue, Laser Grid & Interactive Bedroom',
    showTitle: 'How I Met Your Mother',
    accent: '#6366f1',
    position: { x: 0, y: 0, z: 6.2 },
    yaw: 0,
    pitch: -0.01,
    badge: 'STAGE 6 · PENTHOUSE',
  },
  psych: {
    id: 'psych',
    sceneId: 'psych',
    label: 'Psych Office',
    subtitle: 'Santa Barbara Boardwalk · Neon Sign, Pineapple & Clubhouse',
    showTitle: 'Psych',
    accent: '#22c55e',
    position: { x: 0, y: 0, z: 5.4 },
    yaw: 0,
    pitch: -0.02,
    badge: 'STAGE 7 · SANTA BARBARA',
  },
};

export const SCENE_META: Record<SceneId, { title: string; badge: string; accent: string; subtitle: string; defaultSpawn: SpawnLocationId }> = {
  hub: {
    title: 'Stage 99 Lobby',
    badge: 'SOUNDSTAGE HUB',
    accent: '#f6b73c',
    subtitle: 'Choose any door to step into the sitcom multiverse',
    defaultSpawn: 'hub',
  },
  office: {
    title: 'Dunder Mifflin Scranton',
    badge: 'THE OFFICE · SUITE 200',
    accent: '#3b82f6',
    subtitle: 'Reception, Bullpen, Michael’s Office, Conference Room & Annex',
    defaultSpawn: 'office',
  },
  friends: {
    title: 'Monica & Rachel’s Apt #20',
    badge: 'FRIENDS · GREENWICH VILLAGE',
    accent: '#a855f7',
    subtitle: 'Purple Living Room, Turquoise Kitchen, Balcony & Bedrooms',
    defaultSpawn: 'friends',
  },
  newgirl: {
    title: 'Loft 4D — LA Arts District',
    badge: 'NEW GIRL · WAREHOUSE LOFT',
    accent: '#10b981',
    subtitle: 'Exposed Brick, Factory Windows, Douchebag Jar & 4 Bedrooms',
    defaultSpawn: 'newgirl',
  },
  b99: {
    title: '99th Precinct & Holding Jail',
    badge: 'BROOKLYN NINE-NINE · 2 FLOORS',
    accent: '#38bdf8',
    subtitle: 'Bullpen, Holt’s Office, Interrogation, Jail Cells & Mezzanine',
    defaultSpawn: 'b99',
  },
  tbbt: {
    title: 'Apartment 4A & Elevator Hall',
    badge: 'THE BIG BANG THEORY · PASADENA',
    accent: '#f59e0b',
    subtitle: 'Out-of-Order Elevator, Penny’s 4B, Whiteboards & Sheldon’s Spot',
    defaultSpawn: 'tbbt',
  },
  himym: {
    title: 'HIMYM NYC Foyer',
    badge: 'HOW I MET YOUR MOTHER · 3 DOORS',
    accent: '#eab308',
    subtitle: 'Step into MacLaren’s Pub, Ted’s Apt 4C, or Barney’s Fortress',
    defaultSpawn: 'himym',
  },
  himym_bar: {
    title: 'MacLaren’s Pub',
    badge: 'HIMYM · PUB SET',
    accent: '#ef4444',
    subtitle: 'Red Corner Booth, Mahogany Bar, Tiffany Lamps & Jukebox',
    defaultSpawn: 'himym_bar',
  },
  himym_ted: {
    title: 'Ted & Marshall’s Apt 4C',
    badge: 'HIMYM · UPPER WEST SIDE',
    accent: '#eab308',
    subtitle: 'Crossed Swords, Blue French Horn, Yellow Umbrella & Bedrooms',
    defaultSpawn: 'himym_ted',
  },
  himym_barney: {
    title: 'Barney’s Fortress of Barnitude',
    badge: 'HIMYM · PENTHOUSE',
    accent: '#6366f1',
    subtitle: '300" TV, Trooper Statue, Suit Closet & Interactive Bedroom',
    defaultSpawn: 'himym_barney',
  },
  psych: {
    title: 'Psych Detective Agency',
    badge: 'PSYCH · SANTA BARBARA',
    accent: '#22c55e',
    subtitle: 'Boardwalk Storefront, Shawn & Gus’s Desks, Pineapple & Hangout',
    defaultSpawn: 'psych',
  },
};
