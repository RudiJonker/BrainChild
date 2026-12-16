// A row of equal-width buttons where the selected one is filled in yellow,
// e.g.  [ Low ][ Medium ][ High ].  Works for "pick one" and "pick several".

import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, fonts, radius, spacing } from '../theme';

// options:    [{ key, label }]
// isSelected: (key) => true/false
// onPress:    (key) => void
// disabled:   greys out the whole row
export default function Segmented({ options, isSelected, onPress, disabled = false }) {
  return (
    <View style={[styles.row, disabled && { opacity: 0.4 }]}>
      {options.map((option) => {
        const selected = isSelected(option.key);
        return (
          <Pressable
            key={option.key}
            onPress={() => onPress(option.key)}
            disabled={disabled}
            accessibilityRole="button"
            accessibilityState={{ selected, disabled }}
            style={({ pressed }) => [
              styles.option,
              selected && styles.selected,
              pressed && { opacity: 0.85 },
            ]}
          >
            <Text style={[styles.text, selected && styles.selectedText]}>{option.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  option: {
    flex: 1,
    minHeight: 48,
    borderRadius: radius.sm,
    backgroundColor: colors.card,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.xs,
  },
  selected: {
    backgroundColor: colors.accent,
  },
  text: {
    color: colors.text,
    fontFamily: fonts.bodyBold,
    fontSize: 15,
  },
  selectedText: {
    color: colors.onAccent,
  },
});
