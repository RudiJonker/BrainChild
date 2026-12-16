// Leaderboard: the winner (or a tie), every player's score, and what to do next.

import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Redirect, router } from 'expo-router';
import { MaterialCommunityIcons } from '@expo/vector-icons';

import { colors, fonts, playerColor, radius, spacing } from '../src/theme';
import { useGame } from '../src/store/GameContext';
import Button from '../src/components/Button';
import { useDialog } from '../src/components/Dialog';

// "Cam", "Cam & Josh", "Cam, Josh & Ninx"
function joinNames(names) {
  if (names.length <= 1) return names.join('');
  return `${names.slice(0, -1).join(', ')} & ${names[names.length - 1]}`;
}

function plural(count, word) {
  return `${count} ${word}${count === 1 ? '' : 's'}`;
}

export default function LeaderboardScreen() {
  const { game, startGame } = useGame();
  const showDialog = useDialog();

  // No finished game (for example after the app reloaded): go home
  if (!game) return <Redirect href="/" />;

  // Sort players from highest to lowest score. Each keeps their own colour.
  const ranked = game.players
    .map((p, i) => ({ ...p, color: playerColor(i), score: game.scores[p.id] || 0 }))
    .sort((a, b) => b.score - a.score);

  // Players with the same score share a rank (1, 1, 3, …)
  ranked.forEach((p, i) => {
    p.rank = i > 0 && p.score === ranked[i - 1].score ? ranked[i - 1].rank : i + 1;
  });

  const topScore = ranked.length > 0 ? ranked[0].score : 0;
  const winners = ranked.filter((p) => p.score === topScore);
  const asked = game.askedIds.length;
  const isTie = winners.length > 1;

  // The heading at the top
  let label = 'QUIZ CHAMPION';
  let title = winners[0]?.name ?? '';
  let subtitle = `${plural(topScore, 'point')} from ${plural(asked, 'question')}`;
  if (topScore === 0) {
    label = 'GAME OVER';
    title = 'No winner';
    subtitle = `Nobody scored in ${plural(asked, 'question')}`;
  } else if (isTie) {
    label = 'QUIZ CHAMPIONS';
    title = 'It’s a tie!';
    subtitle = `${joinNames(winners.map((w) => w.name))}, with ${plural(topScore, 'point')} each`;
  }

  function handleRematch() {
    if (!startGame()) {
      showDialog({
        icon: 'help-circle',
        title: 'No questions',
        message: 'There are no questions left for these choices.',
        buttons: [{ text: 'OK' }],
      });
      return;
    }
    router.replace('/game');
  }

  function handleNewGame() {
    if (router.canGoBack()) router.back();
    else router.replace('/');
  }

  return (
    <SafeAreaView style={styles.screen} edges={['top', 'bottom']}>
      <ScrollView contentContainerStyle={styles.content}>
        {/* Winner */}
        <View style={styles.hero}>
          <MaterialCommunityIcons name="crown-outline" size={56} color={colors.accent} />
          <Text style={styles.label}>{label}</Text>
          <Text style={styles.title} numberOfLines={2} adjustsFontSizeToFit>
            {title}
          </Text>
          <Text style={styles.subtitle}>{subtitle}</Text>
        </View>

        {/* Everyone's scores */}
        <View style={styles.list}>
          {ranked.map((p) => (
            <View key={p.id} style={styles.row}>
              <View style={styles.rowTop}>
                <Text style={styles.rank}>{p.rank}</Text>
                <Text style={styles.name} numberOfLines={1}>
                  {p.name}
                </Text>
                <Text style={styles.score}>{p.score}</Text>
              </View>
              <View style={styles.barTrack}>
                <View
                  style={[
                    styles.barFill,
                    {
                      backgroundColor: p.color,
                      width: topScore > 0 ? `${(p.score / topScore) * 100}%` : '0%',
                    },
                  ]}
                />
              </View>
            </View>
          ))}
        </View>
      </ScrollView>

      <View style={styles.footer}>
        <Button title="Rematch, same players" onPress={handleRematch} />
        <Button title="New game" variant="secondary" onPress={handleNewGame} />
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
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.lg,
  },
  hero: {
    alignItems: 'center',
    marginTop: spacing.xxl,
    marginBottom: spacing.xl,
  },
  label: {
    color: colors.accent,
    fontFamily: fonts.bodyBold,
    fontSize: 13,
    letterSpacing: 1.5,
    marginTop: spacing.md,
  },
  title: {
    color: colors.text,
    fontFamily: fonts.heading,
    fontSize: 44,
    textAlign: 'center',
    marginTop: spacing.xs,
  },
  subtitle: {
    color: colors.muted,
    fontFamily: fonts.body,
    fontSize: 15,
    textAlign: 'center',
    marginTop: spacing.xs,
  },
  list: {
    gap: spacing.sm,
  },
  row: {
    borderRadius: radius.md,
    backgroundColor: colors.card,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: spacing.md,
  },
  rowTop: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  rank: {
    width: 28,
    color: colors.muted,
    fontFamily: fonts.heading,
    fontSize: 17,
  },
  name: {
    flex: 1,
    color: colors.text,
    fontFamily: fonts.bodyBold,
    fontSize: 16,
  },
  score: {
    color: colors.text,
    fontFamily: fonts.heading,
    fontSize: 22,
  },
  barTrack: {
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.border,
    marginTop: spacing.sm,
    overflow: 'hidden',
  },
  barFill: {
    height: '100%',
    borderRadius: 3,
  },
  footer: {
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    paddingBottom: spacing.lg,
  },
});
