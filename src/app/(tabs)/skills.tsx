import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { router } from 'expo-router';
import { isLevelMastered, passedGateCount, rankFor, type TrackId } from '@/engine';
import { LEVELS } from '@/content';
import { gateFor, useApp } from '@/features/store';
import { gateTrack } from '@/features/session/plan';
import { Button, Card, GateBadges, ProgressBar, Screen, Text, colors, fonts, radius, space } from '@/ui';

const TECHNIQUES = [
  { id: 'foundations', title: 'Foundations', blurb: 'Visualization, association, chunking' },
  { id: 'link', title: 'Link method', blurb: 'Chain items with vivid, absurd images' },
] as const;

export default function Skills() {
  const progress = useApp((s) => s.progress);
  const baseline = useApp((s) => s.baseline);
  const attempts = useApp((s) => s.attempts);
  const [track, setTrack] = useState<TrackId>('practical');

  const passed = passedGateCount(progress);
  const rank = rankFor(passed);
  const recentLink = attempts.filter((a) => a.levelId.startsWith('link') && a.kind !== 'baseline').slice(0, 10);
  const recentAvg = recentLink.length ? recentLink.reduce((s, a) => s + a.accuracy, 0) / recentLink.length : null;

  return (
    <Screen scroll>
      <Text variant="title">Skills</Text>
      <Card>
        <Text variant="small">Rank</Text>
        <Text variant="heading">{rank.title}</Text>
        {rank.next !== null && (
          <>
            <ProgressBar value={passed / rank.next} color={colors.gold} />
            <Text variant="small">{passed} of {rank.next} gates to the next rank</Text>
          </>
        )}
      </Card>

      <Card>
        <Text variant="bodyBold">Lift vs baseline</Text>
        {baseline ? (
          <Text variant="small">
            Baseline (no technique): {Math.round(baseline.accuracy * 100)}%
            {recentAvg !== null ? `  ·  Recent link drills: ${Math.round(recentAvg * 100)}%` : '  ·  Link drills: none yet'}
          </Text>
        ) : (
          <Text variant="small">No baseline yet. It takes a minute.</Text>
        )}
        <Text variant="small">Drill sizes grow as you level up, so this compares different-sized lists.</Text>
        <Button kind="secondary" label={baseline ? 'Retake baseline' : 'Take baseline'} onPress={() => router.push('/baseline')} />
      </Card>

      <View style={{ flexDirection: 'row', gap: space.sm }}>
        {(['practical', 'sport'] as TrackId[]).map((t) => (
          <Pressable
            key={t}
            onPress={() => setTrack(t)}
            accessibilityRole="tab"
            accessibilityState={{ selected: track === t }}
            style={{ flex: 1, paddingVertical: 12, borderRadius: radius.pill, alignItems: 'center', backgroundColor: track === t ? colors.navy : colors.white, borderWidth: 1, borderColor: colors.line }}
          >
            <Text style={{ fontFamily: fonts.bold, color: track === t ? colors.white : colors.navy }}>
              {t === 'practical' ? 'Practical' : 'Sport'}
            </Text>
          </Pressable>
        ))}
      </View>

      {TECHNIQUES.map((tech) => {
        const levels = LEVELS.filter((l) => l.technique === tech.id);
        const done = levels.filter((l) => isLevelMastered(gateFor(progress, l.id, gateTrack(l, track)), l)).length;
        return (
          <Card key={tech.id} style={{ gap: space.md }}>
            <View>
              <Text variant="heading">{tech.title}</Text>
              <Text variant="small">{tech.blurb} · {done}/{levels.length} mastered</Text>
            </View>
            {levels.map((l) => {
              const gp = gateFor(progress, l.id, gateTrack(l, track));
              return (
                <View key={l.id} style={{ gap: 6 }}>
                  <Text variant="bodyBold" style={gp.acquired === 'locked' ? { color: colors.muted } : undefined}>
                    {l.id.replace(/^(found|link)-/, '')} · {l.title}
                  </Text>
                  <GateBadges gp={gp} gates={l.gates} />
                </View>
              );
            })}
          </Card>
        );
      })}
    </Screen>
  );
}
