import { StyleSheet, Text as NativeText, type TextProps as NativeTextProps } from 'react-native';

import { Fonts, type ThemeColor } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export type TextVariant = keyof typeof styles;

export type TextProps = NativeTextProps & {
  variant?: TextVariant;
  color?: ThemeColor;
};

/** The app's text: Space Grotesk for titles and numbers, Inter for the rest. */
export function Text({ variant = 'body', color = 'text', style, ...props }: TextProps) {
  const theme = useTheme();
  return <NativeText style={[styles[variant], { color: theme[color] }, style]} {...props} />;
}

const styles = StyleSheet.create({
  /** Screen titles. */
  title: { fontFamily: Fonts.display, fontWeight: 700, fontSize: 32, lineHeight: 38, letterSpacing: -0.6 },
  /** Section and card titles. */
  heading: { fontFamily: Fonts.display, fontWeight: 600, fontSize: 18, lineHeight: 24 },
  /** Large numbers: timers, stats, grades. */
  stat: { fontFamily: Fonts.display, fontWeight: 700, fontSize: 26, lineHeight: 32, fontVariant: ['tabular-nums'] },
  body: { fontFamily: Fonts.body, fontWeight: 400, fontSize: 16, lineHeight: 23 },
  bodyStrong: { fontFamily: Fonts.body, fontWeight: 600, fontSize: 16, lineHeight: 23 },
  small: { fontFamily: Fonts.body, fontWeight: 400, fontSize: 14, lineHeight: 20 },
  smallStrong: { fontFamily: Fonts.body, fontWeight: 600, fontSize: 14, lineHeight: 20 },
  caption: { fontFamily: Fonts.body, fontWeight: 400, fontSize: 12, lineHeight: 16 },
  /** Small uppercase label above a title or a block. */
  eyebrow: {
    fontFamily: Fonts.body,
    fontWeight: 600,
    fontSize: 12,
    lineHeight: 16,
    letterSpacing: 0.8,
    textTransform: 'uppercase',
  },
});
