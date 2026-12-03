import { useRef, useState } from 'react';
import { ScrollView, StyleSheet, View, useWindowDimensions, type ScrollViewInstance } from 'react-native';
import type { LessonCard, LevelDef } from '@/engine';
import { LESSONS } from '@/content';
import { Button, Card, Okere, Screen, Text, colors, space } from '@/ui';
import type { LessonKey } from './plan';

const SCAFFOLD: Record<LevelDef['scaffolding'], string> = {
  examples: "I'll show example links to get you started.",
  'hints-on-request': 'No examples now. Tap "Hint" if you get stuck.',
  none: "No hints this time. Your own pictures do the work.",
};

/** Brief cards for a new link level that has no full lesson. */
function levelBrief(level: LevelDef): LessonCard[] {
  const size = Array.isArray(level.chainLength) ? `${level.chainLength[0]}–${level.chainLength[1]}` : `${level.chainLength}`;
  const recall =
    level.recall === 'forward-backward'
      ? "You'll recall it forwards, then backwards."
      : level.recall === 'cued'
        ? "I'll give you one half, you give me the other."
        : "You'll recall it in order.";
  const extra = level.distractors ? ' Watch out: some words look or sound alike.' : '';
  const speed = level.speedTargetSecPerItem ? ` Aim for ${level.speedTargetSecPerItem}s per item.` : '';
  return [
    { title: level.title, body: `A ${size}-item chain. ${recall}${extra}${speed}`, okere: 'curious' },
    { title: 'How this level works', body: SCAFFOLD[level.scaffolding], okere: 'encourage' },
  ];
}

/** Swipeable lesson cards. */
export function LessonCards({ level, lessonKey, onDone }: { level: LevelDef; lessonKey: LessonKey | null; onDone: () => void }) {
  const cards: LessonCard[] = lessonKey ? LESSONS[lessonKey] : levelBrief(level);
  const { width } = useWindowDimensions();
  const [i, setI] = useState(0);
  const ref = useRef<ScrollViewInstance>(null);
  const last = i >= cards.length - 1;
  const go = (n: number) => {
    ref.current?.scrollTo({ x: n * width, animated: true });
    setI(n);
  };
  return (
    <Screen
      style={{ paddingHorizontal: 0 }}
      footer={<Button label={last ? "Let's try it" : 'Next'} onPress={() => (last ? onDone() : go(i + 1))} />}
    >
      <ScrollView
        ref={ref}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onMomentumScrollEnd={(e) => setI(Math.round(e.nativeEvent.contentOffset.x / width))}
      >
        {cards.map((c, k) => (
          <View key={k} style={{ width, paddingHorizontal: space.lg, justifyContent: 'center' }}>
            <Card style={styles.card}>
              <Okere state={c.okere ?? 'idle'} size={130} />
              <Text variant="title" style={{ textAlign: 'center' }}>{c.title}</Text>
              <Text style={{ textAlign: 'center' }}>{c.body}</Text>
            </Card>
          </View>
        ))}
      </ScrollView>
      <View style={styles.dots}>
        {cards.map((_, k) => (
          <View key={k} style={[styles.dot, k === i && { backgroundColor: colors.orange, width: 20 }]} />
        ))}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: { alignItems: 'center', paddingVertical: space.xl, gap: space.md },
  dots: { flexDirection: 'row', justifyContent: 'center', gap: 6 },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.line },
});
