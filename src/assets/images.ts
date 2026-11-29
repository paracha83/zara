export type LookId = 'short_bob' | 'wavy_hair' | 'straight_hair';

export const HOLOGRAM_LOOKS: Array<{
  id: LookId;
  name: string;
  description: string;
  url: string;
}> = [
  {
    id: 'short_bob',
    name: 'Short bob',
    description: 'Sleek, sharp silhouette',
    url: '/src/assets/images/holo_short_bob_1795962693566.jpg',
  },
  {
    id: 'wavy_hair',
    name: 'Wavy hair',
    description: 'Long, flowing waves',
    url: '/src/assets/images/holo_wavy_hair_1795962693404.jpg',
  },
  {
    id: 'straight_hair',
    name: 'Straight hair',
    description: 'Clean, composed elegance',
    url: '/src/assets/images/holo_straight_hair_1795962694250.jpg',
  },
];

export const VOXA_IMAGES = {
  wavy_hair: HOLOGRAM_LOOKS[1].url,
  short_bob: HOLOGRAM_LOOKS[0].url,
  straight_hair: HOLOGRAM_LOOKS[2].url,
  sufi_baba: '/src/assets/images/holo_sufi_baba_1795962694842.jpg',
  meera: HOLOGRAM_LOOKS[0].url,
  particle_sphere: '/src/assets/images/holo_particle_sphere_1795962694620.jpg',
} as const;

export function getCharacterImage(lookId?: string | null, name?: string): string {
  if (name && name.toLowerCase().includes('sufi')) {
    return VOXA_IMAGES.sufi_baba;
  }
  if (name && name.toLowerCase().includes('meera')) {
    return VOXA_IMAGES.meera;
  }
  if (lookId === 'short_bob') return VOXA_IMAGES.short_bob;
  if (lookId === 'straight_hair') return VOXA_IMAGES.straight_hair;
  return VOXA_IMAGES.wavy_hair;
}
