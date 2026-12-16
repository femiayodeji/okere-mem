import { useMemo, useState } from 'react';
import { Alert, Pressable, StyleSheet, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { toLocalDate, viewStreak } from '@/engine';
import { useApp } from '@/features/store';
import { clock } from '@/features/runtime';
import { scheduleReminders } from '@/features/reminders';
import { buildSession } from '@/features/session/plan';
import { LessonCards } from '@/features/session/LessonCards';
import { DrillStep } from '@/features/session/DrillStep';
import { Button, Celebration, InFlow, Okere, ProgressBar, Screen, StreakFlame, Text, colors, fonts, space } from '@/ui';

/** Review then Practice, as one linear flow with a progress bar. */
export default function Session() {
  const { extra, review } = useLocalSearchParams<{ extra?: string; review?: string }>();
  const reviewOnly = review === '1';
  const steps = useMemo(() => buildSession(extra === '1', reviewOnly), [extra, reviewOnly]);
  const [i, setI] = useState(0);
  const [done, setDone] = useState(false);

  const next = () => {
    if (i + 1 < steps.length) return setI(i + 1);
    if (reviewOnly) return setDone(true);
    const app = useApp.getState();
    app.completeToday();
    const { settings, streak } = useApp.getState();
    scheduleReminders(settings, streak);
    setDone(true);
  };

  const leave = () =>
    Alert.alert('Leave the session?', reviewOnly ? 'Finished reviews are saved.' : 'Finished drills are saved. The day counts once Practice is done.', [
      { text: 'Stay', style: 'cancel' },
      { text: 'Leave', style: 'destructive', onPress: () => router.back() },
    ]);

  if (reviewOnly && (done || steps.length === 0)) return <ReviewsDone />;
  if (done) return <DayComplete />;
  const step = steps[i];
  const reviewCount = steps.filter((s) => s.kind === 'review').length;
  const section = step.kind === 'review' ? `Review ${i + 1} of ${reviewCount}` : 'Practice';
  const nextLabel = i + 1 < steps.length ? (steps[i + 1].kind === 'review' ? 'Next review' : 'On to practice') : 'Finish';

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <SafeAreaView edges={['top']} style={styles.bar}>
        <Pressable onPress={leave} hitSlop={12} accessibilityRole="button" accessibilityLabel="Leave session" style={styles.close}>
          <Text style={styles.closeX}>×</Text>
        </Pressable>
        <View style={{ flex: 1, gap: 2 }}>
          <Text variant="small">{section}</Text>
          <ProgressBar value={i / steps.length} color={colors.orange} />
        </View>
      </SafeAreaView>
      <InFlow.Provider value>
        <View key={i} style={{ flex: 1 }}>
          {step.kind === 'lesson' ? (
            <LessonCards
              level={step.level}
              lessonKey={step.key}
              onDone={() => {
                useApp.getState().setMeta(`intro:${step.level.id}`, '1');
                next();
              }}
            />
          ) : (
            <DrillStep step={step} onNext={next} nextLabel={nextLabel} />
          )}
        </View>
      </InFlow.Provider>
    </View>
  );
}

function DayComplete() {
  const streak = useApp((s) => s.streak);
  const view = viewStreak(streak, toLocalDate(clock.now()));
  return (
    <Screen footer={<Button label="Back home" onPress={() => router.back()} />}>
      <View style={styles.center}>
        <View>
          <Okere state="proud" size={170} />
          <Celebration active />
        </View>
        <Text variant="title">Day complete!</Text>
        <StreakFlame view={view} ignite />
        <Text style={{ textAlign: 'center' }}>Stash topped up. Come back tomorrow and we'll see what stuck.</Text>
      </View>
    </Screen>
  );
}

function ReviewsDone() {
  const done = useApp((s) => s.streak.lastCompletedDate === toLocalDate(clock.now()));
  return (
    <Screen
      footer={
        done ? (
          <Button label="Back to your stash" onPress={() => router.back()} />
        ) : (
          <View style={{ gap: space.sm }}>
            <Button label="On to practice" onPress={() => router.replace('/session')} />
            <Button kind="ghost" label="Later" onPress={() => router.back()} />
          </View>
        )
      }
    >
      <View style={styles.center}>
        <Okere state="happy" size={170} />
        <Text variant="title">Stash polished!</Text>
        <Text style={{ textAlign: 'center' }}>
          {done ? 'All caught up. Every nut accounted for.' : 'Reviews done. One practice drill and today counts toward your streak.'}
        </Text>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', alignItems: 'center', gap: space.md, paddingHorizontal: space.lg, paddingBottom: space.sm, backgroundColor: colors.bg },
  close: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  closeX: { fontFamily: fonts.bold, fontSize: 32, color: colors.muted, lineHeight: 36 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: space.md },
});
