// Players screen (home): add players, pick categories and game length, start.

import { useRef, useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { Feather } from '@expo/vector-icons';

import { colors, fonts, playerColor, radius, spacing, touchTarget } from '../src/theme';
import { useGame, GAME_LENGTHS, MAX_NAME_LENGTH } from '../src/store/GameContext';
import { CATEGORIES, MIXED } from '../src/questions/categories';
import Button from '../src/components/Button';
import Chip from '../src/components/Chip';
import { useDialog } from '../src/components/Dialog';

const MIN_PLAYERS = 2;

export default function PlayersScreen() {
  const { loaded, setup, addPlayer, removePlayer, toggleCategory, setGameLength, startGame } =
    useGame();
  const showDialog = useDialog();
  const [name, setName] = useState('');
  const [message, setMessage] = useState(''); // small hint shown under the input
  const inputRef = useRef(null);

  // Wait until the saved players have loaded, so the list doesn't "jump"
  if (!loaded) return <View style={styles.screen} />;

  const { players, categories, gameLength } = setup;
  const canStart = players.length >= MIN_PLAYERS;

  function handleAdd() {
    const problem = addPlayer(name);
    if (problem) {
      setMessage(problem);
      return;
    }
    setName('');
    setMessage('');
    inputRef.current?.focus(); // keep the keyboard open to add the next name
  }

  function handleStart() {
    const started = startGame();
    if (!started) {
      showDialog({
        icon: 'help-circle',
        title: 'No questions',
        message:
          'There are no questions for the chosen categories and difficulty levels. Try picking more categories, or turn on more difficulty levels in Settings.',
        buttons: [{ text: 'OK' }],
      });
      return;
    }
    router.push('/game');
  }

  return (
    <SafeAreaView style={styles.screen} edges={['top', 'bottom']}>
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled" // lets you tap "Add" without closing the keyboard first
      >
        {/* Header */}
        <View style={styles.header}>
          <View style={{ flex: 1 }}>
            <Image
              source={require('../assets/brain-child/logo.png')}
              style={styles.logo}
              resizeMode="contain"
              accessibilityLabel="Brain Child"
            />
            <Text style={styles.title}>Who’s playing?</Text>
          </View>
          <Pressable
            onPress={() => router.push('/settings')}
            accessibilityLabel="Settings"
            hitSlop={8}
            style={({ pressed }) => [styles.iconButton, pressed && { opacity: 0.7 }]}
          >
            <Feather name="settings" size={22} color={colors.muted} />
          </Pressable>
        </View>

        {/* Add a player */}
        <View style={styles.inputRow}>
          <TextInput
            ref={inputRef}
            value={name}
            onChangeText={(text) => {
              setName(text);
              if (message) setMessage('');
            }}
            onSubmitEditing={handleAdd}
            submitBehavior="submit" // pressing Enter adds the name but keeps the keyboard open
            placeholder="Add a name"
            placeholderTextColor={colors.muted}
            maxLength={MAX_NAME_LENGTH}
            autoCapitalize="words"
            autoCorrect={false}
            returnKeyType="done"
            style={styles.input}
          />
          <Pressable
            onPress={handleAdd}
            style={({ pressed }) => [styles.addButton, pressed && { opacity: 0.85 }]}
          >
            <Text style={styles.addText}>Add</Text>
          </Pressable>
        </View>
        {message ? <Text style={styles.message}>{message}</Text> : null}

        {/* Player list */}
        <View style={styles.players}>
          {players.length === 0 && (
            <Text style={styles.empty}>No players yet. Add at least {MIN_PLAYERS} names.</Text>
          )}
          {players.map((player, index) => (
            <View key={player.id} style={styles.playerRow}>
              <View style={[styles.avatar, { backgroundColor: playerColor(index) }]}>
                <Text style={styles.avatarText}>{player.name[0].toUpperCase()}</Text>
              </View>
              <Text style={styles.playerName} numberOfLines={1}>
                {player.name}
              </Text>
              <Pressable
                onPress={() => removePlayer(player.id)}
                accessibilityLabel={`Remove ${player.name}`}
                hitSlop={6}
                style={({ pressed }) => [styles.removeButton, pressed && { opacity: 0.6 }]}
              >
                <Feather name="x" size={20} color={colors.muted} />
              </Pressable>
            </View>
          ))}
        </View>

        {/* Categories */}
        <Text style={styles.sectionLabel}>CATEGORIES</Text>
        <View style={styles.chips}>
          <Chip
            label="Mixed"
            selected={categories.includes(MIXED)}
            onPress={() => toggleCategory(MIXED)}
          />
          {CATEGORIES.map((cat) => (
            <Chip
              key={cat.key}
              label={cat.label}
              selected={categories.includes(cat.key)}
              onPress={() => toggleCategory(cat.key)}
            />
          ))}
        </View>

        {/* Game length */}
        <Text style={styles.sectionLabel}>GAME LENGTH</Text>
        <View style={styles.lengthRow}>
          {GAME_LENGTHS.map((option) => {
            const selected = gameLength === option.value;
            return (
              <Pressable
                key={option.value}
                onPress={() => setGameLength(option.value)}
                accessibilityRole="radio"
                accessibilityState={{ selected }}
                style={({ pressed }) => [
                  styles.lengthOption,
                  selected && styles.lengthSelected,
                  pressed && { opacity: 0.85 },
                ]}
              >
                <Text style={[styles.lengthText, selected && styles.lengthTextSelected]}>
                  {option.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </ScrollView>

      {/* Start button, always visible at the bottom */}
      <View style={styles.footer}>
        <Button title="Start game" disabled={!canStart} onPress={handleStart} />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    padding: spacing.xl,
    paddingBottom: spacing.lg,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginTop: spacing.sm,
  },
  logo: {
    width: 155,
    height: 34,
  },
  title: {
    color: colors.text,
    fontFamily: fonts.heading,
    fontSize: 32,
    marginTop: spacing.xs,
  },
  iconButton: {
    width: touchTarget,
    height: touchTarget,
    borderRadius: touchTarget / 2,
    backgroundColor: colors.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  inputRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.xl,
  },
  input: {
    flex: 1,
    height: 52,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.card,
    paddingHorizontal: spacing.lg,
    color: colors.text,
    fontFamily: fonts.body,
    fontSize: 16,
  },
  addButton: {
    height: 52,
    paddingHorizontal: 22,
    borderRadius: radius.sm,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addText: {
    color: colors.onAccent,
    fontFamily: fonts.heading,
    fontSize: 16,
  },
  message: {
    color: colors.timesUp,
    fontFamily: fonts.body,
    fontSize: 14,
    marginTop: spacing.sm,
  },
  players: {
    gap: spacing.sm,
    marginTop: spacing.lg,
  },
  empty: {
    color: colors.muted,
    fontFamily: fonts.body,
    fontSize: 15,
    paddingVertical: spacing.sm,
  },
  playerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 52,
    borderRadius: radius.sm,
    backgroundColor: colors.card,
    paddingLeft: spacing.md,
    paddingRight: spacing.xs,
  },
  avatar: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    color: colors.onAccent,
    fontFamily: fonts.bodyBold,
    fontSize: 13,
  },
  playerName: {
    flex: 1,
    color: colors.text,
    fontFamily: fonts.bodyMedium,
    fontSize: 16,
    marginLeft: spacing.md,
  },
  removeButton: {
    width: touchTarget,
    height: touchTarget,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sectionLabel: {
    color: colors.muted,
    fontFamily: fonts.bodyBold,
    fontSize: 13,
    letterSpacing: 1.2,
    marginTop: spacing.xl,
    marginBottom: spacing.md,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  lengthRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  lengthOption: {
    flex: 1,
    minHeight: 48,
    borderRadius: radius.sm,
    borderWidth: 1.5,
    borderColor: colors.card,
    backgroundColor: colors.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  lengthSelected: {
    borderColor: colors.accent,
    backgroundColor: colors.border,
  },
  lengthText: {
    color: colors.text,
    fontFamily: fonts.bodyMedium,
    fontSize: 15,
  },
  lengthTextSelected: {
    fontFamily: fonts.bodyBold,
  },
  footer: {
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.sm,
    paddingBottom: spacing.lg,
  },
});
