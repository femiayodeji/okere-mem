import { useMemo, useState } from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';
import { getLevel, LEVELS } from '@/content';
import { buildSpec } from '@/features/drill/model';
import { DrillFlow } from '@/features/drill/DrillFlow';
import { gateFor, useApp } from '@/features/store';
import { rng } from '@/features/runtime';
import { Button, Okere, Screen, Text, space } from '@/ui';

/** Baseline: link-L2-sized ordered recall, no technique instruction. */
export default function Baseline() {
  const spec = useMemo(() => buildSpec({ level: getLevel('link-L2'), track: 'practical', mode: 'baseline', rng }), []);
  const [phase, setPhase] = useState<'intro' | 'drill' | 'done'>('intro');
  const [acc, setAcc] = useState(0);
  const target = useApp((s) => s.settings.successTarget);
  const progress = useApp((s) => s.progress);

  if (phase === 'intro')
    return (
      <Screen footer={<Button label="Start" onPress={() => setPhase('drill')} />}>
        <View style={{ flex: 1, justifyContent: 'center', gap: space.md }}>
          <Okere state="curious" size={130} />
          <Text variant="title">Baseline</Text>
          <Text>You'll see {spec.items.length} words, one at a time. Remember them in order however you like. Then a few sums, then type them back.</Text>
        </View>
      </Screen>
    );

  if (phase === 'drill')
    return (
      <DrillFlow
        spec={spec}
        onComplete={(r) => {
          const app = useApp.getState();
          app.setBaseline(r.accuracy);
          app.recordAttempt('baseline', 'practical', 'baseline', r);
          setAcc(r.accuracy);
          setPhase('done');
        }}
      />
    );

  const foundations = LEVELS.filter((l) => l.technique === 'foundations');
  const foundationsDone = foundations.every((l) => l.gates.every((g) => gateFor(progress, l.id, 'practical')[g] === 'passed'));
  const canSkip = acc + 1e-9 >= target && !foundationsDone;
  const pct = Math.round(acc * 100);

  return (
    <Screen
      footer={
        canSkip ? (
          <>
            <Button label="Skip Foundations, start Link" onPress={() => { useApp.getState().skipFoundations(); router.replace('/'); }} />
            <Button kind="ghost" label="Do Foundations anyway" onPress={() => router.replace('/')} />
          </>
        ) : (
          <Button label="Done" onPress={() => router.replace('/')} />
        )
      }
    >
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: space.md }}>
        <Okere state={canSkip ? 'proud' : 'encourage'} size={150} />
        <Text variant="big">{pct}%</Text>
        <Text style={{ textAlign: 'center' }}>
          That's your starting point, saved. {canSkip ? "You hit your target with no technique at all. Want to jump straight to the Link method?" : "Now let's see what a technique adds."}
        </Text>
      </View>
    </Screen>
  );
}
