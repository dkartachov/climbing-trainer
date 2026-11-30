/**
 * Colors, type and spacing. Dark-first "chalk and granite": stone greys, chalk-white text and one
 * hold-orange accent. Each training type also has a color (`Blocks`) used in time-split bars and
 * block labels, so a routine reads the same on every screen.
 */

export const Colors = {
  dark: {
    background: '#111315',
    surface: '#1B1E22',
    surfaceRaised: '#24282D',
    border: '#2E333A',
    text: '#F2EFEA',
    textSecondary: '#A3A7AE',
    /** Placeholder text and disabled controls; not for text that must be read. */
    textFaint: '#6B7078',
    tint: '#FF8A3D',
    /** Text and icons on `tint`. */
    onTint: '#1A0E05',
    /** Selected chips and cards: a dark wash of the tint, with a `tint` outline. */
    tintSoft: '#3A2516',
    onTintSoft: '#F2EFEA',
    info: '#9FD8E6',
    infoSoft: '#26303A',
    danger: '#FF6B6B',
    success: '#7ED9A3',
  },
  light: {
    background: '#F4F2EE',
    surface: '#FFFFFF',
    surfaceRaised: '#ECE9E3',
    border: '#DDD8D0',
    text: '#1B1D20',
    textSecondary: '#5C6168',
    textFaint: '#9A9EA5',
    tint: '#D9621A',
    onTint: '#FFFFFF',
    tintSoft: '#FCE6D6',
    onTintSoft: '#1B1D20',
    info: '#1F6F84',
    infoSoft: '#DCEFF4',
    danger: '#C62828',
    success: '#2E8B57',
  },
} as const;

export type ThemeColor = keyof typeof Colors.dark & keyof typeof Colors.light;
export type Theme = { [K in ThemeColor]: string };

/** Color of each block role, the same in both themes (checked against both backgrounds). */
export const BlockColors = {
  warmup: '#8A9099',
  fingers: '#FF8A3D',
  power: '#FF6B4A',
  climbing: '#F5A86E',
  strength: '#4FC3D9',
  antagonist: '#B9A3FF',
  core: '#7ED9A3',
  mobility: '#E8C468',
  cooldown: '#8A9099',
} as const;

export const Fonts = {
  /** Titles and numbers. */
  display: 'SpaceGrotesk',
  /** Everything else. */
  body: 'Inter',
} as const;

/** Loaded at runtime in the root layout, so font changes ship by OTA update. */
export const FONT_FACES = [
  {
    fontFamily: Fonts.display,
    fontDefinitions: [
      { path: require('@expo-google-fonts/space-grotesk/500Medium/SpaceGrotesk_500Medium.ttf'), weight: 500 },
      { path: require('@expo-google-fonts/space-grotesk/600SemiBold/SpaceGrotesk_600SemiBold.ttf'), weight: 600 },
      { path: require('@expo-google-fonts/space-grotesk/700Bold/SpaceGrotesk_700Bold.ttf'), weight: 700 },
    ],
  },
  {
    fontFamily: Fonts.body,
    fontDefinitions: [
      { path: require('@expo-google-fonts/inter/400Regular/Inter_400Regular.ttf'), weight: 400 },
      { path: require('@expo-google-fonts/inter/500Medium/Inter_500Medium.ttf'), weight: 500 },
      { path: require('@expo-google-fonts/inter/600SemiBold/Inter_600SemiBold.ttf'), weight: 600 },
      { path: require('@expo-google-fonts/inter/700Bold/Inter_700Bold.ttf'), weight: 700 },
    ],
  },
];

export const Spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 28,
  /** Side padding of every screen. */
  screen: 20,
} as const;

export const Radius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  full: 999,
} as const;

/** Native tabs draw over screen content, so scrollable tab screens pad their bottom by this much. */
export const BottomTabInset = 80;
