import { StyleSheet, View } from 'react-native';
import { Button, Card, Enter, Okere, Screen, Text, colors, space } from '@/ui';
import type { DrillSpec } from './model';

const RECALL: Record<DrillSpec['recall'], string> = {
  pairs: "I'll show one half of each pair. You type the other half.",
  ordered: "You'll type them back in order.",
  'forward-backward': "You'll type them back in order, then backwards.",
  'chain-cued': 'I\'ll ask "what came after X?" and you fill in the next one.',
};

/** "Get ready" card before each drill, so it's obvious what to memorise and how it's tested. */
export function BriefView({ spec, onStart }: { spec: DrillSpec; onStart: () => void }) {
  const pairs = spec.recall === 'pairs';
  const n = pairs ? spec.items.length / 2 : spec.items.length;
  const what = pairs ? `${n} pairs` : `${n} words`;
  const review = !spec.encode;
  const baseline = spec.mode === 'baseline';

  const steps = review
    ? [`No peeking this time. These are the ${what} you stashed earlier.`, RECALL[spec.recall]]
    : [
        baseline
          ? `Read each word as it appears and remember it however you like.`
          : `Read each word and picture it. ${pairs ? 'Link the two halves' : 'Link it to the one before'} with a silly, vivid image.`,
        spec.distractionSec > 0 ? `Then a few quick sums to clear your head.` : null,
        RECALL[spec.recall],
        spec.speedTargetSec ? `Speed counts: aim for ${spec.speedTargetSec}s per item.` : null,
      ].filter((s): s is string => !!s);

  return (
    <Screen footer={<Button label={review ? 'Start recall' : 'Show me the first word'} onPress={onStart} />}>
      <View style={styles.center}>
        <Enter>
          <Okere state={review ? 'dusty' : 'curious'} size={150} />
        </Enter>
        <Text variant="small" style={styles.kicker}>{review ? 'REVIEW' : 'GET READY'}</Text>
        <Text variant="title" style={styles.title}>
          {review ? `Find your ${what}` : `Stash ${what}`}
        </Text>
        <Card style={styles.card}>
          {steps.map((s, i) => (
            <View key={i} style={styles.row}>
              <View style={styles.num}>
                <Text style={styles.numText}>{i + 1}</Text>
              </View>
              <Text style={{ flex: 1 }}>{s}</Text>
            </View>
          ))}
        </Card>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, justifyContent: 'center', gap: space.md },
  kicker: { textAlign: 'center', letterSpacing: 2, color: colors.orange },
  title: { textAlign: 'center' },
  card: { gap: space.md },
  row: { flexDirection: 'row', gap: space.sm, alignItems: 'flex-start' },
  num: { width: 28, height: 28, borderRadius: 14, backgroundColor: colors.orange, alignItems: 'center', justifyContent: 'center' },
  numText: { color: colors.white, fontWeight: '800' },
});
