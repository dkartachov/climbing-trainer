import { StyleSheet, TextInput, View, type TextInputProps } from 'react-native';

import { Fonts, Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

import { Text } from './text';

type TextFieldProps = TextInputProps & { label: string; hint?: string };

export function TextField({ label, hint, style, ...props }: TextFieldProps) {
  const theme = useTheme();
  return (
    <View style={styles.field}>
      <Text variant="small" color="textSecondary">
        {label}
      </Text>
      <TextInput
        accessibilityLabel={label}
        placeholderTextColor={theme.textFaint}
        selectionColor={theme.tint}
        cursorColor={theme.tint}
        style={[
          styles.input,
          { backgroundColor: theme.surface, borderColor: theme.border, color: theme.text },
          props.multiline && styles.multiline,
          style,
        ]}
        {...props}
      />
      {hint && (
        <Text variant="caption" color="textSecondary">
          {hint}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  field: { gap: 6 },
  input: {
    minHeight: 48,
    paddingHorizontal: 14,
    borderRadius: Radius.md,
    borderWidth: 1,
    fontFamily: Fonts.body,
    fontSize: 16,
  },
  multiline: { minHeight: 96, paddingVertical: Spacing.md, textAlignVertical: 'top' },
});
