// A temporary screen used while we build the real screens step by step.
// It shows a label, a title and some buttons to move between screens.

import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { colors, fonts, radius, spacing, touchTarget } from '../theme';

export default function Placeholder({ label, title, links = [] }) {
  return (
    <SafeAreaView style={styles.screen}>
      <Text style={styles.label}>{label}</Text>
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.note}>Coming soon. This screen is a placeholder.</Text>

      <View style={styles.buttons}>
        {links.map((link) => (
          <Pressable
            key={link.href}
            onPress={() => router.push(link.href)}
            style={({ pressed }) => [styles.button, pressed && { opacity: 0.8 }]}
          >
            <Text style={styles.buttonText}>{link.text}</Text>
          </Pressable>
        ))}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
    padding: spacing.xl,
  },
  label: {
    color: colors.accent,
    fontFamily: fonts.bodyBold,
    fontSize: 13,
    letterSpacing: 1.5,
    marginTop: spacing.lg,
  },
  title: {
    color: colors.text,
    fontFamily: fonts.heading,
    fontSize: 32,
    marginTop: spacing.xs,
  },
  note: {
    color: colors.muted,
    fontFamily: fonts.body,
    fontSize: 15,
    marginTop: spacing.md,
  },
  buttons: {
    marginTop: 'auto',
    gap: spacing.md,
  },
  button: {
    minHeight: touchTarget + 12,
    borderRadius: radius.md,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonText: {
    color: colors.onAccent,
    fontFamily: fonts.heading,
    fontSize: 18,
  },
});
