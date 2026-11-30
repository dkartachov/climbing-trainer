import { SymbolView } from 'expo-symbols';
import type { ComponentProps } from 'react';

import type { ThemeColor } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export type IconName = NonNullable<Extract<ComponentProps<typeof SymbolView>['name'], { android?: unknown }>['android']>;

type IconProps = {
  /** A Material Symbol name. */
  name: IconName;
  size?: number;
  color?: ThemeColor;
  /** A literal color, over `color`. */
  tint?: string;
};

export function Icon({ name, size = 22, color = 'text', tint }: IconProps) {
  const theme = useTheme();
  return <SymbolView name={{ android: name }} size={size} tintColor={tint ?? theme[color]} />;
}
