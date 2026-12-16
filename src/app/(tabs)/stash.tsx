import { useCallback, useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import Animated, { FadeIn, useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { daysBetween, freshness, toLocalDate, type Freshness, type Stash } from '@/engine';
import { getLevel } from '@/content';
import { gateFor, useApp } from '@/features/store';
import { clock } from '@/features/runtime';
import { Button, Card, Okere, Screen, Text, colors, fonts, motion, radius, space, useFeedback, useReduceMotion } from '@/ui';

const LABEL: Record<Freshness, string> = { fresh: 'Fresh', due: 'Due', dusty: 'Dusty' };

export default function StashScreen() {
  const stashes = useApp((s) => s.stashes);
  const progress = useApp((s) => s.progress);
  const [, setTick] = useState(0);
  useFocusEffect(useCallback(() => setTick((t) => t + 1), []));

  const now = clock.now();
  const byDue = [...stashes].sort((a, b) => Date.parse(a.dueAt) - Date.parse(b.dueAt));
  const ready = byDue.filter((s) => freshness(s, now) !== 'fresh');
  const fresh = byDue.filter((s) => freshness(s, now) === 'fresh');
  // The first review is the Retained gate ("recall with no re-study"), so those stay sealed.
  const sealed = (s: Stash) => gateFor(progress, s.levelId, s.track).retained !== 'passed';

  return (
    <Screen scroll>
      <Text variant="title">Your stash</Text>
      <View style={styles.header}>
        <Jar fill={stashes.length ? fresh.length / stashes.length : 0} count={stashes.length} />
        <View style={{ flex: 1, gap: 4 }}>
          <Text variant="bodyBold">
            {stashes.length} stash{stashes.length === 1 ? '' : 'es'} · {fresh.length} fresh
          </Text>
          <Text variant="small">Tap a stash to see what's inside. Dusty ones just need a review. Nothing is ever lost.</Text>
        </View>
      </View>

      {stashes.length === 0 && (
        <Card style={{ alignItems: 'center' }}>
          <Okere state="curious" size={100} />
          <Text style={{ textAlign: 'center' }}>Empty for now. Pass your first gate and it lands here.</Text>
        </Card>
      )}

      {ready.length > 0 && (
        <Card style={styles.cta}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
            <Okere state="dusty" size={64} />
            <View style={{ flex: 1, gap: 2 }}>
              <Text variant="bodyBold">
                {ready.length} ready to review
              </Text>
              <Text variant="small">
                {ready.length === 1 ? 'Recall it from memory to polish it up. About a minute.' : 'Recall them from memory to polish them up. About a minute each.'}
              </Text>
            </View>
          </View>
          <Button label="Review now" onPress={() => router.push({ pathname: '/session', params: { review: '1' } })} />
        </Card>
      )}

      {ready.length > 0 && <Section title="Ready to review" />}
      {ready.map((s) => (
        <StashCard key={s.id} stash={s} f={freshness(s, now)} sealed={sealed(s)} now={now} />
      ))}

      {fresh.length > 0 && <Section title="Fresh" />}
      {fresh.map((s) => (
        <StashCard key={s.id} stash={s} f="fresh" sealed={sealed(s)} now={now} />
      ))}
    </Screen>
  );
}

function Section({ title }: { title: string }) {
  return (
    <Text variant="small" style={styles.section} accessibilityRole="header">
      {title.toUpperCase()}
    </Text>
  );
}

function whenText(stash: Stash, f: Freshness, now: Date): string {
  const days = daysBetween(toLocalDate(now), toLocalDate(new Date(stash.dueAt)));
  if (f !== 'fresh') {
    if (days >= 0) return 'Due today';
    return `Due ${-days} day${days === -1 ? '' : 's'} ago`;
  }
  const date = new Date(stash.dueAt).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' });
  if (days <= 0) return 'Next review later today';
  if (days === 1) return `Next review tomorrow`;
  return `Next review ${date} (in ${days} days)`;
}

function StashCard({ stash, f, sealed, now }: { stash: Stash; f: Freshness; sealed: boolean; now: Date }) {
  const [open, setOpen] = useState(false);
  const reduce = useReduceMotion();
  const fb = useFeedback();
  let title = stash.levelId;
  try {
    title = getLevel(stash.levelId).title;
  } catch {}
  const dusty = f === 'dusty';
  const facts = [
    stash.track === 'sport' ? 'Sport' : 'Practical',
    `${stash.items.length} items`,
    stash.lastQuality !== null ? `last recall ${Math.round(stash.lastQuality * 100)}%` : null,
  ]
    .filter(Boolean)
    .join(' · ');

  return (
    <Pressable
      onPress={() => {
        fb.tap();
        setOpen((o) => !o);
      }}
      accessibilityRole="button"
      accessibilityState={{ expanded: open }}
      accessibilityLabel={`${title}, ${LABEL[f]}, ${whenText(stash, f, now)}`}
      accessibilityHint={open ? 'Hides the items' : 'Shows the items'}
      style={({ pressed }) => pressed && { transform: [{ scale: 0.99 }] }}
    >
      <Card style={[dusty && styles.dusty, f === 'due' && { borderColor: colors.gold }]}>
        {dusty && <Specks />}
        <View style={styles.row}>
          <Text variant="bodyBold" style={[{ flex: 1 }, dusty && { color: colors.muted }]}>
            {title}
          </Text>
          <View style={[styles.pill, { backgroundColor: f === 'fresh' ? colors.greenSoft : f === 'due' ? colors.goldSoft : colors.line }]}>
            <Text variant="small" style={{ color: dusty ? colors.muted : colors.navy }}>{LABEL[f]}</Text>
          </View>
        </View>
        <Text variant="small">{facts}</Text>
        <Text variant="small" style={{ color: f === 'fresh' ? colors.navySoft : colors.orange, fontFamily: fonts.bold }}>
          {whenText(stash, f, now)}
        </Text>

        {open &&
          (sealed ? (
            <Animated.View entering={reduce ? undefined : FadeIn.duration(motion.micro)} style={styles.sealed}>
              <Text variant="small" style={{ color: colors.navy }}>
                Sealed until its first review. That review is the Retained gate, so it has to come straight from memory. No peeking!
              </Text>
            </Animated.View>
          ) : (
            <Animated.View entering={reduce ? undefined : FadeIn.duration(motion.micro)} style={{ gap: space.sm }}>
              {f !== 'fresh' && (
                <Text variant="small">Tip: try to recall the chain before you read it. That's what makes it stick.</Text>
              )}
              <View style={styles.chips}>
                {stash.items.map((item, i) => (
                  <View key={item.id ?? i} style={styles.chip}>
                    <Text style={styles.chipNum}>{i + 1}</Text>
                    <Text style={styles.chipText}>{item.text}</Text>
                  </View>
                ))}
              </View>
            </Animated.View>
          ))}

        <Text variant="small" style={styles.toggle}>
          {open ? 'Hide ▴' : sealed ? 'Why is it sealed? ▾' : `Show ${stash.items.length} items ▾`}
        </Text>
      </Card>
    </Pressable>
  );
}

function Specks() {
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      {[[12, 10], [70, 30], [40, 75], [88, 64], [25, 45], [60, 12]].map(([l, t], i) => (
        <View key={i} style={{ position: 'absolute', left: `${l}%`, top: `${t}%`, width: 4, height: 4, borderRadius: 2, backgroundColor: colors.dust, opacity: 0.7 }} />
      ))}
    </View>
  );
}

/** Stash jar that fills (spring) with the share of fresh stashes. */
function Jar({ fill, count }: { fill: number; count: number }) {
  const reduce = useReduceMotion();
  const v = useSharedValue(0);
  useEffect(() => {
    v.value = reduce ? fill : withSpring(fill, motion.spring);
  }, [fill, reduce, v]);
  const st = useAnimatedStyle(() => ({ height: `${Math.max(0, Math.min(1, v.value)) * 100}%` }));
  return (
    <View style={styles.jar} accessible accessibilityLabel={`${Math.round(fill * 100)} percent of ${count} stashes fresh`}>
      <Animated.View style={[styles.jarFill, st]} />
    </View>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  jar: { width: 64, height: 80, borderRadius: radius.md, borderWidth: 3, borderColor: colors.navy, overflow: 'hidden', justifyContent: 'flex-end', backgroundColor: colors.white },
  jarFill: { backgroundColor: colors.gold, width: '100%' },
  cta: { backgroundColor: colors.goldSoft, borderColor: colors.gold, gap: space.md },
  section: { fontFamily: fonts.extrabold, letterSpacing: 1, marginTop: space.sm, color: colors.muted },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  pill: { borderRadius: radius.pill, paddingHorizontal: 10, paddingVertical: 2 },
  dusty: { backgroundColor: '#F3F1EE', borderColor: colors.dust },
  sealed: { backgroundColor: colors.lightBlueSoft, borderRadius: radius.sm, padding: space.sm },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.bg,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: radius.pill,
    paddingVertical: 6,
    paddingLeft: 6,
    paddingRight: 12,
    maxWidth: '100%',
  },
  chipNum: {
    fontFamily: fonts.extrabold,
    fontSize: 12,
    color: colors.white,
    backgroundColor: colors.navySoft,
    borderRadius: radius.pill,
    minWidth: 22,
    height: 22,
    lineHeight: 22,
    textAlign: 'center',
    overflow: 'hidden',
  },
  chipText: { fontFamily: fonts.bold, fontSize: 16, color: colors.navy, flexShrink: 1 },
  toggle: { color: colors.orange, fontFamily: fonts.bold, alignSelf: 'flex-start' },
});
