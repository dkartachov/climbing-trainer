/**
 * Everything a gym can have, grouped as in the gym editor. Keys are stored in the database
 * (`gym_equipment.equipment_key`), so never rename one: add a new key and migrate instead.
 *
 * Some equipment has details (which edges a hangboard has, which board it is). Details are stored
 * as a list of option keys next to the equipment and only refine the routine (e.g. the edge size in a
 * prescription); exercises require the equipment itself, not a detail, unless noted.
 */

export const EQUIPMENT_CATEGORIES = [
  { key: 'walls', label: 'Walls' },
  { key: 'boards', label: 'Training boards' },
  { key: 'strength', label: 'Strength' },
  { key: 'recovery', label: 'Mobility & recovery' },
] as const;

export type EquipmentCategory = (typeof EQUIPMENT_CATEGORIES)[number]['key'];

export type EquipmentDetail = {
  label: string;
  /** Whether several options can be on at once (edge sizes) or just one (which board). */
  multiple: boolean;
  options: readonly { key: string; label: string }[];
};

export type Equipment = {
  key: string;
  label: string;
  category: EquipmentCategory;
  detail?: EquipmentDetail;
};

export const EQUIPMENT = [
  // Walls
  { key: 'bouldering_wall', label: 'Bouldering wall', category: 'walls' },
  { key: 'spray_wall', label: 'Spray / system wall', category: 'walls' },
  { key: 'top_rope', label: 'Top rope', category: 'walls' },
  { key: 'auto_belay', label: 'Auto-belay', category: 'walls' },
  { key: 'lead_wall', label: 'Lead wall', category: 'walls' },
  { key: 'treadwall', label: 'Treadwall', category: 'walls' },

  // Training boards
  {
    key: 'hangboard',
    label: 'Hangboard',
    category: 'boards',
    detail: {
      label: 'Edges',
      multiple: true,
      options: [
        { key: '10mm', label: '10 mm' },
        { key: '15mm', label: '15 mm' },
        { key: '20mm', label: '20 mm' },
        { key: '25mm', label: '25 mm+' },
        { key: 'slopers', label: 'Slopers' },
        { key: 'pockets', label: 'Pockets' },
      ],
    },
  },
  {
    key: 'standard_board',
    label: 'Standardised board',
    category: 'boards',
    detail: {
      label: 'Board',
      multiple: true,
      options: [
        { key: 'kilter', label: 'Kilter' },
        { key: 'moon', label: 'Moon' },
        { key: 'tension', label: 'Tension' },
        { key: 'grasshopper', label: 'Grasshopper' },
        { key: 'decoy', label: 'Decoy' },
        { key: 'other', label: 'Other' },
      ],
    },
  },
  { key: 'campus_board', label: 'Campus board', category: 'boards' },
  { key: 'lifting_edge', label: 'Lifting edge / block', category: 'boards' },
  { key: 'pinch_block', label: 'Pinch blocks', category: 'boards' },
  { key: 'wrist_roller', label: 'Wrist roller', category: 'boards' },

  // Strength
  { key: 'pullup_bar', label: 'Pull-up bar', category: 'strength' },
  { key: 'rings', label: 'Rings / TRX', category: 'strength' },
  { key: 'dumbbells', label: 'Dumbbells', category: 'strength' },
  { key: 'kettlebells', label: 'Kettlebells', category: 'strength' },
  { key: 'barbell', label: 'Barbell & plates', category: 'strength' },
  { key: 'weight_belt', label: 'Weight belt / vest', category: 'strength' },
  { key: 'bands', label: 'Resistance bands', category: 'strength' },
  { key: 'dip_bars', label: 'Dip bars / parallettes', category: 'strength' },
  { key: 'bench', label: 'Bench', category: 'strength' },
  { key: 'box', label: 'Plyo box', category: 'strength' },
  { key: 'pulley', label: 'Pulley / cable machine', category: 'strength' },

  // Mobility & recovery
  { key: 'mat', label: 'Mat / floor space', category: 'recovery' },
  { key: 'foam_roller', label: 'Foam roller', category: 'recovery' },
] as const satisfies readonly Equipment[];

export type EquipmentKey = (typeof EQUIPMENT)[number]['key'];

const BY_KEY = new Map<string, Equipment>(EQUIPMENT.map((e) => [e.key, e]));

export function getEquipment(key: string): Equipment | undefined {
  return BY_KEY.get(key);
}

export function isEquipmentKey(key: string): key is EquipmentKey {
  return BY_KEY.has(key);
}

/** What a gym has: each piece of equipment and its chosen detail options (empty when it has none). */
export type GymEquipment = Partial<Record<EquipmentKey, string[]>>;

/** Starting points in the gym editor; picking one replaces the current selection. */
export const GYM_PRESETS: readonly { key: string; label: string; equipment: GymEquipment }[] = [
  {
    key: 'home',
    label: 'Home setup',
    equipment: { hangboard: ['15mm', '20mm'], pullup_bar: [], bands: [], mat: [] },
  },
  {
    key: 'bouldering_gym',
    label: 'Bouldering gym',
    equipment: {
      bouldering_wall: [],
      spray_wall: [],
      hangboard: ['15mm', '20mm'],
      campus_board: [],
      pullup_bar: [],
      dumbbells: [],
      kettlebells: [],
      bands: [],
      mat: [],
      foam_roller: [],
    },
  },
  {
    key: 'full_gym',
    label: 'Full climbing gym',
    equipment: {
      bouldering_wall: [],
      spray_wall: [],
      top_rope: [],
      auto_belay: [],
      lead_wall: [],
      hangboard: ['10mm', '15mm', '20mm'],
      standard_board: ['kilter'],
      campus_board: [],
      lifting_edge: [],
      pullup_bar: [],
      rings: [],
      dumbbells: [],
      kettlebells: [],
      barbell: [],
      weight_belt: [],
      bands: [],
      dip_bars: [],
      bench: [],
      box: [],
      mat: [],
      foam_roller: [],
    },
  },
];

/** Short summary for lists, e.g. "Bouldering wall · Kilter · Hangboard · +9". */
export function summarizeEquipment(equipment: GymEquipment, max = 3): string {
  const keys = EQUIPMENT.map((e) => e.key).filter((k) => equipment[k] !== undefined);
  if (keys.length === 0) return 'No equipment yet';
  const labels = keys.slice(0, max).map((key) => {
    const item = BY_KEY.get(key)!;
    // A board is better known by its name than "Standardised board".
    if (key === 'standard_board') {
      const boards = equipment[key] ?? [];
      const first = item.detail?.options.find((o) => o.key === boards[0]);
      if (first && first.key !== 'other') return first.label;
    }
    return item.label;
  });
  const rest = keys.length - max;
  return rest > 0 ? `${labels.join(' · ')} · +${rest}` : labels.join(' · ');
}
