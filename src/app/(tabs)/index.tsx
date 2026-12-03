import { StyleSheet, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { toLocalDate, viewStreak, type OkereState } from '@/engine';
import { COPY } from '@/content';
import { useApp } from '@/features/store';
import { clock, pick } from '@/features/runtime';
import { todayStats } from '@/features/session/plan';
import { Acorn, Button, Card, GoalRing, Okere, Screen, StreakFlame, Text, colors, space } from '@/ui';

export default function Home() {
  const streak = useApp((s) => s.streak);
  const acorns = useApp((s) => s.acorns);
  useApp((s) => s.attempts); // re-render after a session
  const [tick, setTick] = useState(0);
  useFocusEffect(useCallback(() => setTick((t) => t + 1), []));

  const today = toLocalDate(clock.now());
  const view = viewStreak(streak, today);
  const stats = useMemo(() => todayStats(), [tick, streak]); // eslint-disable-line react-hooks/exhaustive-deps

  const state: OkereState = stats.done
    ? 'proud'
    : view.lastGraceDay || view.graceDaysUsed > 0
      ? 'sleepy'
      : stats.due > 0
        ? 'dusty'
        : 'idle';
  const line = useMemo(() => pick(COPY.reactions[state]), [state]);

  return (
    <Screen
      footer={
        stats.done ? (
          <Button kind="secondary" label="Extra practice" onPress={() => router.push({ pathname: '/session', params: { extra: '1' } })} />
        ) : (
          <Button label="Start today's session" onPress={() => router.push('/session')} />
        )
      }
    >
      <View style={styles.top}>
        <StreakFlame view={view} />
        <View style={styles.acorns} accessible accessibilityLabel={`${acorns} acorns`}>
          <Acorn style={{ width: 18, height: 22 }} />
          <Text variant="heading">{acorns}</Text>
        </View>
      </View>

      <View style={styles.center}>
        <Okere state={state} size={180} />
        <Text variant="body" style={styles.line}>{line}</Text>
      </View>

      <Card style={styles.goal}>
        <GoalRing value={stats.goal} label={stats.done ? 'Done!' : 'Today'} />
        <View style={{ flex: 1, gap: 4 }}>
          <Text variant="bodyBold">{stats.done ? 'Day complete' : "Today's goal"}</Text>
          <Text variant="small">
            {stats.done
              ? 'Streak safe. See you tomorrow.'
              : stats.due > 0
                ? `${stats.due} stash${stats.due > 1 ? 'es' : ''} to review, then one practice drill.`
                : 'One practice drill. About 10 minutes.'}
          </Text>
          {view.lastGraceDay && !stats.done && (
            <Text variant="small" style={{ color: colors.orange }}>Last grace day. Play today to keep your streak.</Text>
          )}
        </View>
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  acorns: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: space.md },
  line: { textAlign: 'center', paddingHorizontal: space.md },
  goal: { flexDirection: 'row', alignItems: 'center', gap: space.md },
});
