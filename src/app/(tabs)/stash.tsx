import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { freshness, type Freshness, type Stash } from '@/engine';
import { getLevel } from '@/content';
import { useApp } from '@/features/store';
import { clock } from '@/features/runtime';
import { Card, Okere, Screen, Text, colors, motion, radius, space, useReduceMotion } from '@/ui';

const LABEL: Record<Freshness, string> = { fresh: 'Fresh', due: 'Due', dusty: 'Dusty' };

export default function StashScreen() {
  const stashes = useApp((s) => s.stashes);
  const now = clock.now();
  const sorted = [...stashes].sort((a, b) => Date.parse(a.dueAt) - Date.parse(b.dueAt));
  const fresh = stashes.filter((s) => freshness(s, now) === 'fresh').length;

  return (
    <Screen scroll>
      <Text variant="title">Your stash</Text>
      <View style={styles.header}>
        <Jar fill={stashes.length ? fresh / stashes.length : 0} count={stashes.length} />
        <View style={{ flex: 1, gap: 4 }}>
          <Text variant="bodyBold">{stashes.length} stash{stashes.length === 1 ? '' : 'es'}</Text>
          <Text variant="small">{fresh} fresh. Review the dusty ones to polish them up. Nothing is ever lost.</Text>
        </View>
      </View>
      {sorted.length === 0 && (
        <Card style={{ alignItems: 'center' }}>
          <Okere state="curious" size={100} />
          <Text style={{ textAlign: 'center' }}>Empty for now. Pass your first gate and it lands here.</Text>
        </Card>
      )}
      {sorted.map((s) => (
        <StashRow key={s.id} stash={s} f={freshness(s, now)} />
      ))}
    </Screen>
  );
}

function StashRow({ stash, f }: { stash: Stash; f: Freshness }) {
  let title = stash.levelId;
  try {
    title = getLevel(stash.levelId).title;
  } catch {}
  const dusty = f === 'dusty';
  const due = new Date(stash.dueAt).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' });
  const preview = stash.items.slice(0, 4).map((i) => i.text).join(' · ');
  return (
    <Card style={[dusty && styles.dusty, f === 'due' && { borderColor: colors.gold }]}>
      {dusty && <Specks />}
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <Text variant="bodyBold" style={dusty ? { color: colors.muted } : undefined}>{title}</Text>
        <View style={[styles.pill, { backgroundColor: f === 'fresh' ? colors.greenSoft : f === 'due' ? colors.goldSoft : colors.line }]}>
          <Text variant="small" style={{ color: dusty ? colors.muted : colors.navy }}>{LABEL[f]}</Text>
        </View>
      </View>
      <Text variant="small" numberOfLines={1} style={dusty ? { color: colors.dust } : undefined}>{preview}{stash.items.length > 4 ? ' …' : ''}</Text>
      <Text variant="small">
        {stash.track === 'sport' ? 'Sport' : 'Practical'} · {f === 'fresh' ? `next review ${due}` : 'ready to review'} · {stash.reviews} review{stash.reviews === 1 ? '' : 's'}
      </Text>
    </Card>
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
  pill: { borderRadius: radius.pill, paddingHorizontal: 10, paddingVertical: 2 },
  dusty: { backgroundColor: '#F3F1EE', borderColor: colors.dust },
});
