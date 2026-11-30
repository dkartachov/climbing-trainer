import { Colors, type Theme } from '@/constants/theme';
import { useColorScheme } from '@/lib/theme-preference';

export function useTheme(): Theme {
  return Colors[useColorScheme()];
}
