import type { SceneId } from './sitcom';

export type AvatarGender = 'male' | 'female';

export type HairStyleId =
  | 'classic'
  | 'long_waves'
  | 'ponytail'
  | 'bob'
  | 'curly'
  | 'quiff';

export type AccessoryId =
  | 'none'
  | 'glasses'
  | 'shades'
  | 'beanie'
  | 'crown'
  | 'headphones';

export type HandPropId =
  | 'none'
  | 'mug'
  | 'pineapple'
  | 'umbrella'
  | 'dundie';

export type EmoteId = 'none' | 'wave' | 'dance' | 'cheer';

export interface AvatarConfig {
  displayName: string;
  gender: AvatarGender;
  skinColor: string;
  hairStyle: HairStyleId;
  hairColor: string;
  eyeColor: string;
  shirtColor: string;
  jacketColor: string;
  pantsColor: string;
  shoeColor: string;
  accessory: AccessoryId;
  handProp: HandPropId;
}

export interface RemotePlayerData {
  uid: string;
  name: string;
  sceneId: SceneId;
  x: number;
  y: number;
  z: number;
  yaw: number;
  speed: number;
  emote: EmoteId;
  emoteSeq: number;
  chat?: string;
  chatSeq?: number;
  avatar: AvatarConfig;
  updatedAt: number;
}

export type OnlineModeState = 'solo' | 'connecting' | 'online' | 'unconfigured' | 'error';

export const DEFAULT_AVATAR_MALE: AvatarConfig = {
  displayName: 'Guest',
  gender: 'male',
  skinColor: '#e2b490',
  hairStyle: 'classic',
  hairColor: '#2e1d14',
  eyeColor: '#366ea8',
  shirtColor: '#f1f5f9',
  jacketColor: '#253c5d',
  pantsColor: '#1f2937',
  shoeColor: '#334155',
  accessory: 'none',
  handProp: 'mug',
};

export const DEFAULT_AVATAR_FEMALE: AvatarConfig = {
  displayName: 'Guest',
  gender: 'female',
  skinColor: '#e8bc99',
  hairStyle: 'long_waves',
  hairColor: '#3b2416',
  eyeColor: '#4c7a52',
  shirtColor: '#f8f5ee',
  jacketColor: '#8d364d',
  pantsColor: '#24344d',
  shoeColor: '#27272a',
  accessory: 'none',
  handProp: 'mug',
};

export const SKIN_SWATCHES = ['#f5d5be', '#e8bc99', '#d8a074', '#be8154', '#9a613a', '#6e4228', '#4d2d1a'];
export const HAIR_SWATCHES = ['#1b1615', '#322016', '#5a351e', '#8b5a2b', '#c69952', '#a83c24', '#6b7280', '#2b4c7e'];
export const EYE_SWATCHES = ['#366ea8', '#4c7a52', '#5b3b24', '#282321', '#6e8c9e', '#7c538b'];
export const CLOTHING_SWATCHES = [
  '#f8fafc',
  '#1f2937',
  '#253c5d',
  '#3b82f6',
  '#0f766e',
  '#15803d',
  '#8d364d',
  '#b91c1c',
  '#d97706',
  '#eab308',
  '#7c3aed',
  '#5c4033',
];

export const HAIR_OPTIONS: Array<{ id: HairStyleId; label: string }> = [
  { id: 'classic', label: 'Classic Sweep' },
  { id: 'quiff', label: 'Modern Quiff' },
  { id: 'curly', label: 'Voluminous Curls' },
  { id: 'long_waves', label: 'Long Waves' },
  { id: 'ponytail', label: 'High Ponytail' },
  { id: 'bob', label: 'Layered Bob' },
];

export const ACCESSORY_OPTIONS: Array<{ id: AccessoryId; label: string }> = [
  { id: 'none', label: 'None' },
  { id: 'glasses', label: 'Glasses' },
  { id: 'shades', label: 'Sunglasses' },
  { id: 'beanie', label: 'Knit Beanie' },
  { id: 'crown', label: 'Heist Crown' },
  { id: 'headphones', label: 'Headphones' },
];

export const PROP_OPTIONS: Array<{ id: HandPropId; label: string }> = [
  { id: 'none', label: 'None' },
  { id: 'mug', label: 'Coffee Mug' },
  { id: 'pineapple', label: 'Golden Pineapple' },
  { id: 'umbrella', label: 'Yellow Umbrella' },
  { id: 'dundie', label: 'Dundie Trophy' },
];

export const AVATAR_PRESETS: Array<{ label: string; tag: string; config: Partial<AvatarConfig> }> = [
  {
    label: 'Scranton Sales',
    tag: 'Office · M',
    config: {
      gender: 'male',
      hairStyle: 'classic',
      hairColor: '#322016',
      shirtColor: '#f8fafc',
      jacketColor: '#253c5d',
      pantsColor: '#1f2937',
      shoeColor: '#5c4033',
      accessory: 'none',
      handProp: 'dundie',
    },
  },
  {
    label: 'Central Perk',
    tag: 'Friends · F',
    config: {
      gender: 'female',
      hairStyle: 'long_waves',
      hairColor: '#8b5a2b',
      shirtColor: '#f8fafc',
      jacketColor: '#8d364d',
      pantsColor: '#24344d',
      shoeColor: '#5c4033',
      accessory: 'none',
      handProp: 'mug',
    },
  },
  {
    label: 'Loft 4D',
    tag: 'New Girl · F',
    config: {
      gender: 'female',
      hairStyle: 'bob',
      hairColor: '#322016',
      shirtColor: '#f8fafc',
      jacketColor: '#0f766e',
      pantsColor: '#1f2937',
      shoeColor: '#b91c1c',
      accessory: 'glasses',
      handProp: 'mug',
    },
  },
  {
    label: '99th Detective',
    tag: 'B99 · M',
    config: {
      gender: 'male',
      hairStyle: 'quiff',
      hairColor: '#1b1615',
      shirtColor: '#3b82f6',
      jacketColor: '#1f2937',
      pantsColor: '#24344d',
      shoeColor: '#1f2937',
      accessory: 'crown',
      handProp: 'none',
    },
  },
  {
    label: 'MacLaren’s Regular',
    tag: 'HIMYM · M',
    config: {
      gender: 'male',
      hairStyle: 'classic',
      hairColor: '#1b1615',
      shirtColor: '#f8fafc',
      jacketColor: '#1f2937',
      pantsColor: '#1f2937',
      shoeColor: '#1f2937',
      accessory: 'shades',
      handProp: 'umbrella',
    },
  },
  {
    label: 'Psych Sleuth',
    tag: 'Psych · F',
    config: {
      gender: 'female',
      hairStyle: 'ponytail',
      hairColor: '#5a351e',
      shirtColor: '#eab308',
      jacketColor: '#15803d',
      pantsColor: '#1f2937',
      shoeColor: '#f8fafc',
      accessory: 'headphones',
      handProp: 'pineapple',
    },
  },
];

const STORAGE_KEY = 'stage99_avatar_v1';

export function loadSavedAvatar(): AvatarConfig {
  if (typeof window === 'undefined') return { ...DEFAULT_AVATAR_MALE };
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_AVATAR_MALE };
    const parsed = JSON.parse(raw) as Partial<AvatarConfig>;
    const base = parsed.gender === 'female' ? DEFAULT_AVATAR_FEMALE : DEFAULT_AVATAR_MALE;
    return {
      ...base,
      ...parsed,
      displayName: (parsed.displayName || 'Guest').toString().trim().slice(0, 24) || 'Guest',
      gender: parsed.gender === 'female' ? 'female' : 'male',
    };
  } catch {
    return { ...DEFAULT_AVATAR_MALE };
  }
}

export function saveLocalAvatar(config: AvatarConfig): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(config));
  } catch {
    // Ignore storage quota errors
  }
}

export function avatarFingerprint(a: AvatarConfig): string {
  return [
    a.gender,
    a.skinColor,
    a.hairStyle,
    a.hairColor,
    a.eyeColor,
    a.shirtColor,
    a.jacketColor,
    a.pantsColor,
    a.shoeColor,
    a.accessory,
    a.handProp,
  ].join('|');
}
