// Settings: time's-up sound, ding pitch, answer time, difficulty, read-aloud
// and question history. Changes are kept in a "draft" until you tap Save
// (except "Reset asked questions", which happens straight away after confirming).

import { useEffect, useState } from 'react';
import { BackHandler, Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { Feather } from '@expo/vector-icons';

import { goBack } from '../src/navigation';
import { colors, fonts, radius, spacing, touchTarget } from '../src/theme';
import { useGame, ANSWER_TIMES, DIFFICULTIES, toggleDifficultyIn } from '../src/store/GameContext';
import { PITCHES, SOUND_OPTIONS, playSound } from '../src/audio/sounds';
import { speakQuestion, stopSpeaking } from '../src/audio/speech';
import { totalQuestionCount } from '../src/questions';
import Button from '../src/components/Button';
import Segmented from '../src/components/Segmented';
import { useDialog } from '../src/components/Dialog';

const SPEECH_SPEEDS = [
  { key: 'normal', label: 'Normal' },
  { key: 'slower', label: 'Slower' },
];

export default function SettingsScreen() {
  const { settings, updateSettings, askedIds, resetAskedQuestions } = useGame();
  const showDialog = useDialog();
  const [draft, setDraft] = useState(settings); // the settings being edited
  const changed = JSON.stringify(draft) !== JSON.stringify(settings);

  const total = totalQuestionCount();
  const soundHasPitch = SOUND_OPTIONS.find((s) => s.key === draft.sound)?.hasPitch;

  function change(changes) {
    setDraft((d) => ({ ...d, ...changes }));
  }

  // ---------- Actions ----------

  function pickSound(key) {
    change({ sound: key });
    playSound(key, draft.dingPitch); // let the host hear it
  }

  function pickPitch(key) {
    change({ dingPitch: key });
    playSound(draft.sound, key);
  }

  function pickSpeed(key) {
    change({ speechRate: key });
    speakQuestion('This is how the questions will sound.', { slower: key === 'slower' });
  }

  function confirmResetHistory() {
    showDialog({
      icon: 'refresh-cw',
      title: 'Reset asked questions?',
      message: 'All questions can come up again, including ones you’ve already played.',
      buttons: [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Reset', style: 'destructive', onPress: resetAskedQuestions },
      ],
    });
  }

  function handleSave() {
    stopSpeaking();
    updateSettings(draft);
    goBack();
  }

  function handleBack() {
    if (!changed) {
      stopSpeaking();
      goBack();
      return;
    }
    showDialog({
      icon: 'edit-3',
      title: 'Discard changes?',
      message: 'Your changes have not been saved.',
      buttons: [
        { text: 'Keep editing', style: 'cancel' },
        {
          text: 'Discard',
          style: 'destructive',
          onPress: () => {
            stopSpeaking();
            goBack();
          },
        },
      ],
    });
  }

  // The phone's back button / gesture works like the back arrow
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      handleBack();
      return true;
    });
    return () => sub.remove();
  }, [changed]);

  // Stop any sample reading when leaving the screen
  useEffect(() => () => stopSpeaking(), []);

  // ---------- The screen ----------

  return (
    <SafeAreaView style={styles.screen} edges={['top', 'bottom']}>
      <ScrollView contentContainerStyle={styles.content}>
        {/* Header */}
        <Pressable
          onPress={handleBack}
          accessibilityLabel="Back"
          hitSlop={8}
          style={({ pressed }) => [styles.backButton, pressed && { opacity: 0.6 }]}
        >
          <Feather name="chevron-left" size={26} color={colors.muted} />
        </Pressable>
        <Text style={styles.label}>SETTINGS</Text>
        <Text style={styles.title}>Time’s-up sound</Text>
        <Text style={styles.hint}>Tap a sound to hear it and select it.</Text>

        {/* Sounds */}
        <View style={styles.soundList}>
          {SOUND_OPTIONS.map((sound) => {
            const selected = draft.sound === sound.key;
            return (
              <Pressable
                key={sound.key}
                onPress={() => pickSound(sound.key)}
                accessibilityRole="radio"
                accessibilityState={{ selected }}
                style={({ pressed }) => [
                  styles.soundRow,
                  selected && styles.soundRowSelected,
                  pressed && { opacity: 0.85 },
                ]}
              >
                <View style={styles.playCircle}>
                  <Feather name="play" size={14} color={colors.accent} style={{ marginLeft: 2 }} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.soundName}>{sound.label}</Text>
                  <Text style={styles.soundDescription}>{sound.description}</Text>
                </View>
                {selected && <Text style={styles.selectedTag}>SELECTED</Text>}
              </Pressable>
            );
          })}
        </View>

        {/* Ding pitch */}
        <Text style={styles.sectionLabel}>DING PITCH</Text>
        <Segmented
          options={PITCHES}
          isSelected={(key) => draft.dingPitch === key}
          onPress={pickPitch}
          disabled={!soundHasPitch}
        />
        {!soundHasPitch && <Text style={styles.note}>Only for Ding! and Ding-ding.</Text>}

        {/* Answer time */}
        <Text style={styles.sectionLabel}>ANSWER TIME</Text>
        <Segmented
          options={ANSWER_TIMES.map((s) => ({ key: s, label: `${s} sec` }))}
          isSelected={(key) => draft.answerTime === key}
          onPress={(key) => change({ answerTime: key })}
        />

        {/* Difficulty */}
        <Text style={styles.sectionLabel}>QUESTION DIFFICULTY</Text>
        <Segmented
          options={DIFFICULTIES}
          isSelected={(key) => draft.difficulties.includes(key)}
          onPress={(key) => change({ difficulties: toggleDifficultyIn(draft.difficulties, key) })}
        />
        <Text style={styles.note}>
          Turn off a level to leave those questions out. At least one stays on.
        </Text>

        {/* Read aloud */}
        <Text style={styles.sectionLabel}>READ QUESTIONS ALOUD</Text>
        <View style={styles.switchRow}>
          <Text style={styles.switchText}>Read each question aloud</Text>
          <Switch
            value={draft.readAloud}
            onValueChange={(value) => change({ readAloud: value })}
            trackColor={{ false: colors.border, true: colors.accent }}
            thumbColor={colors.text}
          />
        </View>
        {draft.readAloud && (
          <>
            <Text style={styles.subLabel}>Speech speed</Text>
            <Segmented
              options={SPEECH_SPEEDS}
              isSelected={(key) => draft.speechRate === key}
              onPress={pickSpeed}
            />
          </>
        )}

        {/* Question history */}
        <Text style={styles.sectionLabel}>QUESTION HISTORY</Text>
        <View style={styles.historyBox}>
          <Text style={styles.historyText}>
            <Text style={styles.historyCount}>{Math.min(askedIds.length, total)}</Text> of {total}{' '}
            questions asked so far. They won’t come up again until a category runs out.
          </Text>
          <Pressable
            onPress={confirmResetHistory}
            disabled={askedIds.length === 0}
            style={({ pressed }) => [
              styles.resetButton,
              askedIds.length === 0 && { opacity: 0.4 },
              pressed && { opacity: 0.7 },
            ]}
          >
            <Feather name="refresh-cw" size={16} color={colors.timesUp} />
            <Text style={styles.resetText}>Reset asked questions</Text>
          </Pressable>
        </View>
      </ScrollView>

      {/* Save */}
      <View style={styles.footer}>
        <Button title="Save" onPress={handleSave} />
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
    paddingHorizontal: spacing.xl,
    paddingBottom: spacing.xl,
  },
  backButton: {
    width: touchTarget,
    height: touchTarget,
    justifyContent: 'center',
    marginLeft: -spacing.sm,
    marginTop: spacing.xs,
  },
  label: {
    color: colors.accent,
    fontFamily: fonts.bodyBold,
    fontSize: 13,
    letterSpacing: 1.5,
    marginTop: spacing.xs,
  },
  title: {
    color: colors.text,
    fontFamily: fonts.heading,
    fontSize: 30,
    marginTop: spacing.xs,
  },
  hint: {
    color: colors.muted,
    fontFamily: fonts.body,
    fontSize: 15,
    marginTop: spacing.xs,
  },
  soundList: {
    gap: spacing.sm,
    marginTop: spacing.lg,
  },
  soundRow: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 60,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.sm,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.card,
  },
  soundRowSelected: {
    borderColor: colors.accent,
  },
  playCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  soundName: {
    color: colors.text,
    fontFamily: fonts.bodyBold,
    fontSize: 16,
  },
  soundDescription: {
    color: colors.muted,
    fontFamily: fonts.body,
    fontSize: 13,
    marginTop: 2,
  },
  selectedTag: {
    color: colors.accent,
    fontFamily: fonts.bodyBold,
    fontSize: 12,
    letterSpacing: 1,
    marginLeft: spacing.sm,
  },
  sectionLabel: {
    color: colors.muted,
    fontFamily: fonts.bodyBold,
    fontSize: 13,
    letterSpacing: 1.2,
    marginTop: spacing.xl,
    marginBottom: spacing.md,
  },
  subLabel: {
    color: colors.muted,
    fontFamily: fonts.bodyMedium,
    fontSize: 14,
    marginTop: spacing.lg,
    marginBottom: spacing.sm,
  },
  note: {
    color: colors.muted,
    fontFamily: fonts.body,
    fontSize: 13,
    marginTop: spacing.sm,
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 56,
    paddingHorizontal: spacing.lg,
    borderRadius: radius.sm,
    backgroundColor: colors.card,
  },
  switchText: {
    color: colors.text,
    fontFamily: fonts.bodyMedium,
    fontSize: 15,
  },
  historyBox: {
    borderRadius: radius.sm,
    backgroundColor: colors.card,
    padding: spacing.lg,
  },
  historyText: {
    color: colors.muted,
    fontFamily: fonts.body,
    fontSize: 14,
    lineHeight: 20,
  },
  historyCount: {
    color: colors.text,
    fontFamily: fonts.heading,
    fontSize: 16,
  },
  resetButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    minHeight: 48,
    marginTop: spacing.md,
    borderRadius: radius.sm,
    borderWidth: 1.5,
    borderColor: colors.timesUp,
  },
  resetText: {
    color: colors.timesUp,
    fontFamily: fonts.bodyBold,
    fontSize: 15,
  },
  footer: {
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.sm,
    paddingBottom: spacing.lg,
  },
});
