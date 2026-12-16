// Brain Child's own popup, styled to match the app (instead of the plain
// Android one). Any screen can show it with:
//
//   const showDialog = useDialog();
//   showDialog({
//     icon: 'alert-circle',             // optional, a Feather icon name
//     title: 'Leave game?',
//     message: 'This game will be lost.',
//     buttons: [
//       { text: 'Keep playing', style: 'cancel' },               // dark button, just closes
//       { text: 'Leave', style: 'destructive', onPress: leave }, // coral button
//     ],
//   });
//
// Button styles: 'cancel' (dark), 'default' (yellow, the main action), 'destructive' (coral).
// The phone's back button closes the popup like a 'cancel' button.

import { createContext, useCallback, useContext, useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { colors, fonts, radius, spacing } from '../theme';

const DialogContext = createContext(() => {});

export function DialogProvider({ children }) {
  const [dialog, setDialog] = useState(null); // the popup being shown, or null

  const showDialog = useCallback((options) => setDialog(options), []);

  function close() {
    setDialog(null);
  }

  // Close the popup first, then run the button's action
  function handlePress(button) {
    close();
    if (button.onPress) button.onPress();
  }

  const buttons =
    dialog?.buttons && dialog.buttons.length > 0 ? dialog.buttons : [{ text: 'OK', style: 'default' }];

  return (
    <DialogContext.Provider value={showDialog}>
      {children}
      <Modal
        visible={dialog !== null}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={close} // the phone's back button
      >
        <View style={styles.backdrop}>
          <View style={styles.card} accessibilityRole="alert">
            {dialog?.icon && (
              <View style={styles.iconCircle}>
                <Feather name={dialog.icon} size={26} color={colors.accent} />
              </View>
            )}
            <Text style={styles.title}>{dialog?.title}</Text>
            {dialog?.message ? <Text style={styles.message}>{dialog.message}</Text> : null}

            <View style={[styles.buttons, buttons.length > 2 && { flexDirection: 'column' }]}>
              {buttons.map((button) => {
                const style = button.style || 'default';
                return (
                  <Pressable
                    key={button.text}
                    onPress={() => handlePress(button)}
                    accessibilityRole="button"
                    style={({ pressed }) => [
                      styles.button,
                      buttonColors[style],
                      pressed && { opacity: 0.85, transform: [{ scale: 0.98 }] },
                    ]}
                  >
                    <Text
                      style={[styles.buttonText, { color: style === 'cancel' ? colors.text : colors.onAccent }]}
                    >
                      {button.text}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
        </View>
      </Modal>
    </DialogContext.Provider>
  );
}

// Use this in any screen to get the showDialog function
export function useDialog() {
  return useContext(DialogContext);
}

const buttonColors = {
  cancel: { backgroundColor: colors.border },
  default: { backgroundColor: colors.accent },
  destructive: { backgroundColor: colors.timesUp },
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(8, 10, 22, 0.78)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xl,
  },
  card: {
    width: '100%',
    maxWidth: 400,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.card,
    padding: spacing.xl,
  },
  iconCircle: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.lg,
  },
  title: {
    color: colors.text,
    fontFamily: fonts.heading,
    fontSize: 24,
  },
  message: {
    color: colors.muted,
    fontFamily: fonts.body,
    fontSize: 16,
    lineHeight: 23,
    marginTop: spacing.sm,
  },
  buttons: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.xl,
  },
  button: {
    flex: 1,
    minHeight: 52,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.sm,
  },
  buttonText: {
    fontFamily: fonts.heading,
    fontSize: 16,
    textAlign: 'center',
  },
});
