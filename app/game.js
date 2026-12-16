// Question and scoring screen.
// The question card goes through 5 stages ("phases"):
//   hidden -> reading -> countdown -> timesUp -> answered
// Below it, the host taps a player's tile to give them a point.

import { useEffect, useRef, useState } from 'react';
import {
  Animated,
  BackHandler,
  Easing,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Redirect, router } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { useKeepAwake } from 'expo-keep-awake';
import * as Haptics from 'expo-haptics';

import { goBack } from '../src/navigation';
import { colors, fonts, playerColor, radius, spacing, touchTarget } from '../src/theme';
import { useGame, POINTS_TO_WIN } from '../src/store/GameContext';
import { categoryLabel } from '../src/questions/categories';
import { speakQuestion, stopSpeaking } from '../src/audio/speech';
import { playSound, preloadSound } from '../src/audio/sounds';
import Button from '../src/components/Button';
import { useDialog } from '../src/components/Dialog';

const FIRST_TO_END_DELAY = 1500; // ms to wait before ending a "First to 10" game (time for Undo)

export default function GameScreen() {
  useKeepAwake(); // keep the screen on during the game

  const { game, settings, nextQuestion, markRevealed, givePoint, undoPoint } = useGame();
  const showDialog = useDialog();
  const [phase, setPhase] = useState('hidden');
  const [secondsLeft, setSecondsLeft] = useState(settings.answerTime);
  const [flashId, setFlashId] = useState(null); // the player tile that was just tapped
  const timerBar = useRef(new Animated.Value(1)).current; // 1 = full bar, 0 = empty
  const timerRef = useRef(null);
  const flashRef = useRef(null);

  const firstTo = game?.mode === 'firstTo10';
  const topScore = game ? Math.max(0, ...Object.values(game.scores)) : 0;

  // Stop everything that's running for the current question
  function stopQuestion() {
    stopSpeaking();
    clearInterval(timerRef.current);
    timerBar.stopAnimation();
  }

  function finishGame() {
    stopQuestion();
    router.replace('/leaderboard');
  }

  // Load the time's-up sound in advance so it plays instantly
  useEffect(() => {
    preloadSound(settings.sound, settings.dingPitch);
  }, [settings.sound, settings.dingPitch]);

  // When leaving this screen: stop reading, the timer and the tile highlight
  useEffect(() => {
    return () => {
      stopQuestion();
      clearTimeout(flashRef.current);
    };
  }, []);

  // The phone's back button / back gesture asks before leaving the game
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      confirmLeave();
      return true; // true = we handled it, don't go back yet
    });
    return () => sub.remove();
  }, []);

  // "First to 10": when someone reaches 10, end the game after a short pause.
  // If Undo brings them back below 10 in that pause, the game carries on.
  useEffect(() => {
    if (!firstTo || topScore < POINTS_TO_WIN) return;
    const timer = setTimeout(finishGame, FIRST_TO_END_DELAY);
    return () => clearTimeout(timer);
  }, [firstTo, topScore]);

  // No game in progress (for example after the app reloaded): go home
  if (!game) return <Redirect href="/" />;

  const question = game.questions[game.index];
  const total = game.questions.length;
  const isLast = game.index + 1 >= total;

  // ---------- The stages ----------

  function startCountdown() {
    const seconds = settings.answerTime;
    const endsAt = Date.now() + seconds * 1000;
    setPhase('countdown');
    setSecondsLeft(seconds);

    // Shrink the bar smoothly from full to empty
    timerBar.setValue(1);
    Animated.timing(timerBar, {
      toValue: 0,
      duration: seconds * 1000,
      easing: Easing.linear,
      useNativeDriver: false,
    }).start();

    // Check the clock 10 times a second and update the big number
    clearInterval(timerRef.current);
    timerRef.current = setInterval(() => {
      const left = Math.ceil((endsAt - Date.now()) / 1000);
      if (left > 0) {
        setSecondsLeft(left);
        return;
      }
      clearInterval(timerRef.current);
      setSecondsLeft(0);
      setPhase('timesUp');
      playSound(settings.sound, settings.dingPitch);
    }, 100);
  }

  function readAloud() {
    setPhase('reading');
    speakQuestion(question.question, {
      slower: settings.speechRate === 'slower',
      onDone: startCountdown, // the countdown starts only after the reading
    });
  }

  function handleReveal() {
    markRevealed(question.id);
    if (settings.readAloud) readAloud();
    else startCountdown();
  }

  // Someone answered straight away: stop reading/counting and show the answer
  function skipToAnswer() {
    stopQuestion();
    setPhase('answered');
  }

  // "Next question" / "See results": first check that a point was given
  function handleNext() {
    const pointGiven = game.pointLog.some((p) => p.questionIndex === game.index);
    if (pointGiven) {
      goToNext();
      return;
    }
    // Safety check, in case the host forgot to tap the player who got it right
    showDialog({
      icon: 'alert-circle',
      title: 'No point given',
      message: 'Nobody got a point for this question. Did someone answer correctly?',
      buttons: [
        { text: 'Give a point', style: 'cancel' }, // closes the popup so the host can tap a player
        { text: 'Nobody knew it', onPress: goToNext },
      ],
    });
  }

  function goToNext() {
    stopQuestion();
    if (isLast || !nextQuestion()) {
      finishGame();
      return;
    }
    setPhase('hidden');
  }

  // ---------- Scoring ----------

  function handlePoint(playerId) {
    givePoint(playerId);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    // Briefly highlight the tile that was tapped
    setFlashId(playerId);
    clearTimeout(flashRef.current);
    flashRef.current = setTimeout(() => setFlashId(null), 600);
  }

  function handleUndo() {
    const lastId = game.pointLog[game.pointLog.length - 1]?.playerId;
    if (!lastId) return;
    undoPoint();
    setFlashId(lastId);
    clearTimeout(flashRef.current);
    flashRef.current = setTimeout(() => setFlashId(null), 600);
  }

  // ---------- Confirmations ----------

  function confirmEnd() {
    showDialog({
      icon: 'flag',
      title: 'End game?',
      message: 'Go to the final scores now?',
      buttons: [
        { text: 'Keep playing', style: 'cancel' },
        { text: 'End game', style: 'destructive', onPress: finishGame },
      ],
    });
  }

  function confirmLeave() {
    showDialog({
      icon: 'log-out',
      title: 'Leave game?',
      message: 'This game and its scores will be lost.',
      buttons: [
        { text: 'Keep playing', style: 'cancel' },
        {
          text: 'Leave',
          style: 'destructive',
          onPress: () => {
            stopQuestion();
            goBack();
          },
        },
      ],
    });
  }

  // ---------- What the card shows in each stage ----------

  function renderCard() {
    if (phase === 'hidden') {
      return (
        <Pressable
          onPress={handleReveal}
          accessibilityRole="button"
          style={({ pressed }) => [styles.revealBox, pressed && { opacity: 0.8 }]}
        >
          <Feather name={settings.readAloud ? 'volume-2' : 'eye'} size={36} color={colors.accent} />
          <Text style={styles.revealTitle}>Reveal question</Text>
          <Text style={styles.revealHint}>
            {settings.readAloud ? 'Read aloud, then ' : 'Then '}
            {settings.answerTime} seconds to answer
          </Text>
        </Pressable>
      );
    }

    return (
      <View style={styles.cardInner}>
        <Text style={styles.questionText}>{question.question}</Text>

        {phase === 'reading' && (
          <View style={styles.statusRow}>
            <Feather name="volume-2" size={18} color={colors.muted} />
            <Text style={styles.statusText}>Reading aloud…</Text>
            <SmallButton icon="rotate-ccw" label="Repeat" onPress={readAloud} />
            <SmallButton icon="skip-forward" label="Skip" onPress={skipToAnswer} />
          </View>
        )}

        {phase === 'countdown' && (
          <View style={styles.countdown}>
            <Text style={styles.countdownNumber}>{secondsLeft}</Text>
            <View style={styles.timerTrack}>
              <Animated.View
                style={[
                  styles.timerFill,
                  {
                    width: timerBar.interpolate({
                      inputRange: [0, 1],
                      outputRange: ['0%', '100%'],
                    }),
                  },
                ]}
              />
            </View>
            <View style={{ marginTop: spacing.md }}>
              <SmallButton icon="skip-forward" label="Skip to answer" onPress={skipToAnswer} />
            </View>
          </View>
        )}

        {phase === 'timesUp' && (
          <View style={styles.timesUp}>
            <Text style={styles.timesUpText}>Time’s up!</Text>
            <Button
              title="Show answer"
              variant="secondary"
              onPress={() => setPhase('answered')}
              style={{ alignSelf: 'stretch' }}
            />
          </View>
        )}

        {phase === 'answered' && (
          <View style={styles.answerBox}>
            <Text style={styles.answerLabel}>ANSWER</Text>
            <Text style={styles.answerText}>{question.answer}</Text>
          </View>
        )}
      </View>
    );
  }

  // ---------- The screen ----------

  const canGoNext = phase === 'timesUp' || phase === 'answered';
  // One point per question: who (if anyone) got the point for this question?
  const awardedId = game.pointLog.find((p) => p.questionIndex === game.index)?.playerId;
  const awardedName = game.players.find((p) => p.id === awardedId)?.name;
  // Points only after the question is revealed, and only until one is given
  const canScore = phase !== 'hidden' && !awardedId;
  const progress = firstTo ? Math.min(1, topScore / POINTS_TO_WIN) : (game.index + 1) / total;

  return (
    <SafeAreaView style={styles.screen} edges={['top', 'bottom']}>
      {/* Top bar */}
      <View style={styles.topBar}>
        <Pressable
          onPress={confirmLeave}
          accessibilityLabel="Leave game"
          hitSlop={8}
          style={({ pressed }) => [styles.backButton, pressed && { opacity: 0.6 }]}
        >
          <Feather name="chevron-left" size={26} color={colors.muted} />
        </Pressable>
        <Text style={styles.topTitle}>
          {firstTo
            ? `Leader: ${topScore} of ${POINTS_TO_WIN}`
            : `Question ${game.index + 1} of ${total}`}
        </Text>
        <View style={styles.categoryChip}>
          <Text style={styles.categoryText} numberOfLines={1}>
            {categoryLabel(question.categoryKey, { short: true })}
          </Text>
        </View>
      </View>

      {/* Progress bar: questions done, or the leader's score in "First to 10" */}
      <View style={styles.progressTrack}>
        <View style={[styles.progressFill, { width: `${progress * 100}%` }]} />
      </View>

      {/* Notice when categories had to start over (shown until the first reveal) */}
      {game.notice && game.index === 0 && phase === 'hidden' && (
        <View style={styles.notice}>
          <Feather name="refresh-cw" size={16} color={colors.chip} />
          <Text style={styles.noticeText}>{game.notice}</Text>
        </View>
      )}

      {/* Question card */}
      <View style={styles.card}>{renderCard()}</View>

      {/* Scoring */}
      <View style={styles.scoreHeader}>
        <Text style={[styles.scoreLabel, awardedName && { color: colors.accent }]} numberOfLines={1}>
          {awardedName ? `POINT TO ${awardedName.toUpperCase()}` : 'WHO GOT IT? TAP FOR +1'}
        </Text>
        <Pressable
          onPress={handleUndo}
          disabled={game.pointLog.length === 0}
          hitSlop={12}
          accessibilityLabel="Undo last point"
        >
          <Text style={[styles.undoText, game.pointLog.length === 0 && { opacity: 0.35 }]}>
            Undo
          </Text>
        </Pressable>
      </View>

      <ScrollView style={{ flex: 1 }} contentContainerStyle={styles.grid}>
        {game.players.map((player, index) => {
          const flashing = flashId === player.id;
          const isAwarded = awardedId === player.id; // got this question's point
          return (
            <Pressable
              key={player.id}
              onPress={() => handlePoint(player.id)}
              disabled={!canScore}
              accessibilityLabel={`Give ${player.name} a point`}
              style={({ pressed }) => [
                styles.tile,
                !canScore && !isAwarded && { opacity: 0.5 },
                (pressed || flashing || isAwarded) && styles.tileFlash,
              ]}
            >
              <View style={[styles.dot, { backgroundColor: playerColor(index) }]} />
              <Text style={styles.tileName} numberOfLines={1}>
                {player.name}
              </Text>
              <Text style={[styles.tileScore, (flashing || isAwarded) && { color: colors.accent }]}>
                {game.scores[player.id] || 0}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      {/* Bottom buttons */}
      <View style={styles.bottomRow}>
        <Button
          title={isLast ? 'See results' : 'Next question'}
          disabled={!canGoNext}
          onPress={handleNext}
          style={{ flex: 1.6 }}
        />
        <Button title="End game" variant="secondary" onPress={confirmEnd} style={{ flex: 1 }} />
      </View>
    </SafeAreaView>
  );
}

// A small rounded button with an icon, used for Repeat and Skip
function SmallButton({ icon, label, onPress }) {
  return (
    <Pressable
      onPress={onPress}
      hitSlop={6}
      style={({ pressed }) => [styles.smallButton, pressed && { opacity: 0.7 }]}
    >
      <Feather name={icon} size={14} color={colors.text} />
      <Text style={styles.smallButtonText}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
    paddingHorizontal: spacing.lg,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: spacing.sm,
    minHeight: touchTarget,
  },
  backButton: {
    width: touchTarget,
    height: touchTarget,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: -spacing.sm,
  },
  topTitle: {
    flex: 1,
    textAlign: 'center',
    color: colors.muted,
    fontFamily: fonts.bodyBold,
    fontSize: 15,
  },
  categoryChip: {
    maxWidth: 150,
    backgroundColor: colors.border,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
  },
  categoryText: {
    color: colors.chip,
    fontFamily: fonts.bodyBold,
    fontSize: 13,
  },
  progressTrack: {
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.border,
    marginTop: spacing.md,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 3,
    backgroundColor: colors.accent,
  },
  notice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginTop: spacing.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.sm,
    backgroundColor: colors.card,
  },
  noticeText: {
    flex: 1,
    color: colors.muted,
    fontFamily: fonts.body,
    fontSize: 13,
    lineHeight: 18,
  },
  card: {
    marginTop: spacing.lg,
    minHeight: 280,
    borderRadius: radius.lg,
    backgroundColor: colors.card,
    padding: spacing.lg,
  },
  // Hidden stage
  revealBox: {
    flex: 1,
    minHeight: 248,
    borderRadius: radius.md,
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.lg,
  },
  revealTitle: {
    color: colors.accent,
    fontFamily: fonts.heading,
    fontSize: 24,
    marginTop: spacing.md,
  },
  revealHint: {
    color: colors.muted,
    fontFamily: fonts.body,
    fontSize: 14,
    marginTop: spacing.sm,
    textAlign: 'center',
  },
  // Revealed stages
  cardInner: {
    flex: 1,
    justifyContent: 'space-between',
    padding: spacing.xs,
  },
  questionText: {
    color: colors.text,
    fontFamily: fonts.headingMedium,
    fontSize: 24,
    lineHeight: 32,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginTop: spacing.xl,
  },
  statusText: {
    flex: 1,
    color: colors.muted,
    fontFamily: fonts.body,
    fontSize: 14,
  },
  smallButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    minHeight: 36,
    paddingHorizontal: spacing.md,
    borderRadius: radius.pill,
    backgroundColor: colors.border,
  },
  smallButtonText: {
    color: colors.text,
    fontFamily: fonts.bodyBold,
    fontSize: 13,
  },
  countdown: {
    alignItems: 'center',
    marginTop: spacing.xl,
  },
  countdownNumber: {
    color: colors.accent,
    fontFamily: fonts.heading,
    fontSize: 64,
    lineHeight: 72,
  },
  timerTrack: {
    alignSelf: 'stretch',
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.border,
    overflow: 'hidden',
    marginTop: spacing.sm,
  },
  timerFill: {
    height: '100%',
    borderRadius: 4,
    backgroundColor: colors.accent,
  },
  timesUp: {
    alignItems: 'center',
    gap: spacing.md,
    marginTop: spacing.xl,
  },
  timesUpText: {
    color: colors.timesUp,
    fontFamily: fonts.heading,
    fontSize: 32,
  },
  answerBox: {
    marginTop: spacing.xl,
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderColor: colors.accent,
    backgroundColor: colors.border,
    padding: spacing.lg,
  },
  answerLabel: {
    color: colors.accent,
    fontFamily: fonts.bodyBold,
    fontSize: 12,
    letterSpacing: 1.2,
  },
  answerText: {
    color: colors.text,
    fontFamily: fonts.heading,
    fontSize: 24,
    marginTop: spacing.xs,
  },
  // Scoring
  scoreHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: spacing.xl,
    marginBottom: spacing.md,
  },
  scoreLabel: {
    flexShrink: 1,
    marginRight: spacing.md,
    color: colors.muted,
    fontFamily: fonts.bodyBold,
    fontSize: 13,
    letterSpacing: 1.2,
  },
  undoText: {
    color: colors.muted,
    fontFamily: fonts.bodyMedium,
    fontSize: 15,
    textDecorationLine: 'underline',
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: 10,
    paddingBottom: spacing.sm,
  },
  tile: {
    width: '48.5%',
    minHeight: 56,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    borderRadius: radius.sm,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.card,
  },
  tileFlash: {
    borderColor: colors.accent,
    backgroundColor: colors.border,
  },
  dot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  tileName: {
    flex: 1,
    color: colors.text,
    fontFamily: fonts.bodyMedium,
    fontSize: 16,
    marginLeft: spacing.md,
  },
  tileScore: {
    color: colors.text,
    fontFamily: fonts.heading,
    fontSize: 22,
    marginLeft: spacing.sm,
  },
  bottomRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    paddingTop: spacing.md,
    paddingBottom: spacing.lg,
  },
});
