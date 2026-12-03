import { StyleSheet, View } from 'react-native';
import Animated from 'react-native-reanimated';
import type { GateId, LevelDef } from '@/engine';
import { Acorn, Button, Card, Celebration, GateBadge, Okere, Pop, Screen, Text, colors, space, useUnlockStyle } from '@/ui';
import type { Outcome } from './plan';

export function ResultsView({ level, outcome, isReview, onNext, nextLabel }: { level: LevelDef; outcome: Outcome; isReview: boolean; onNext: () => void; nextLabel: string }) {
  const { result, acorns, after, newlyPassed, mastered, reaction, line } = outcome;
  const pct = Math.round(result.accuracy * 100);
  const correct = result.items.filter((i) => i.correct).length;
  const celebrate = newlyPassed.length > 0;
  const nextDate = outcome.nextReview ? new Date(outcome.nextReview).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' }) : null;
  return (
    <Screen footer={<Button label={nextLabel} onPress={onNext} />}>
      <View style={styles.center}>
        <View>
          <Okere state={reaction} size={150} />
          <Celebration active={celebrate} />
        </View>
        <Text style={{ textAlign: 'center' }}>{line}</Text>
        <Pop trigger={pct}>
          <Text variant="big" style={{ color: outcome.passedMark ? colors.green : colors.navy }}>{pct}%</Text>
        </Pop>
        <Text variant="small">
          {correct} of {result.items.length} · {level.title}
          {isReview ? ' · review' : ''}
        </Text>
      </View>
      <Card>
        <Text variant="bodyBold">{mastered ? 'Level mastered!' : celebrate ? 'Gate unlocked!' : 'Gates'}</Text>
        <View style={styles.badges}>
          {level.gates.map((g) => (
            <Badge key={g} id={g} status={after[g]} fresh={newlyPassed.includes(g)} />
          ))}
        </View>
        {!outcome.passedMark && (
          <Text variant="small">
            Pass mark is your success target. You'll get another go{isReview ? ' at the next review' : ' next session'}, focused on what slipped.
          </Text>
        )}
        {nextDate && <Text variant="small">Next review: {nextDate}</Text>}
      </Card>
      <View style={styles.acorns}>
        <Acorn style={{ width: 18, height: 22 }} />
        <Text variant="bodyBold">+{acorns} acorns</Text>
        {result.items.length > 0 && <Text variant="small"> {result.avgSecPerItem.toFixed(1)}s per item</Text>}
      </View>
    </Screen>
  );
}

function Badge({ id, status, fresh }: { id: GateId; status: 'locked' | 'pending' | 'passed'; fresh: boolean }) {
  const st = useUnlockStyle(fresh);
  return (
    <Animated.View style={st}>
      <GateBadge id={id} status={status} />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: space.sm },
  badges: { flexDirection: 'row', gap: space.sm, flexWrap: 'wrap' },
  acorns: { flexDirection: 'row', alignItems: 'center', gap: space.sm, justifyContent: 'center' },
});
