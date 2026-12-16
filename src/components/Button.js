// A big rounded button used across the app.
// variant "primary" = yellow accent button, "secondary" = dark button.

import { Pressable, StyleSheet, Text } from 'react-native';
import { colors, fonts, radius } from '../theme';

export default function Button({ title, onPress, variant = 'primary', disabled = false, style }) {
  const primary = variant === 'primary';

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      style={({ pressed }) => [
        styles.button,
        primary ? styles.primary : styles.secondary,
        disabled && styles.disabled,
        pressed && !disabled && styles.pressed,
        style,
      ]}
    >
      <Text
        style={[
          styles.text,
          { color: primary ? colors.onAccent : colors.text },
          disabled && { color: colors.muted },
        ]}
      >
        {title}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: 56,
    borderRadius: radius.md,
    paddingHorizontal: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primary: { backgroundColor: colors.accent },
  secondary: { backgroundColor: colors.border },
  disabled: { backgroundColor: colors.border, opacity: 0.7 },
  pressed: { opacity: 0.85, transform: [{ scale: 0.98 }] },
  text: {
    fontFamily: fonts.heading,
    fontSize: 18,
  },
});
