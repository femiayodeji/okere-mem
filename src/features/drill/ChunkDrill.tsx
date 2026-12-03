// F3 Chunking mini-drill: a 12-digit number unchunked, then a new one chunked; shows the lift.
import { useEffect, useMemo, useRef, useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';
import { scoreRecall, type AttemptResult, type Item } from '@/engine';
import { chunkDigits, generateDigits } from '@/content';
import { Button, Card, Okere, Screen, Text, colors, fonts, radius, space } from '@/ui';
import { rng } from '../runtime';
import { DistractionView } from './DistractionView';

type Phase = 'show1' | 'dist1' | 'rec1' | 'show2' | 'dist2' | 'rec2' | 'lift';

export function ChunkDrill({ minViewMs, onComplete }: { minViewMs: number; onComplete: (r: AttemptResult, items: Item[]) => void }) {
  const [plain, chunked] = useMemo(() => [generateDigits(rng, 12), generateDigits(rng, 12)], []);
  const chunks = useMemo(() => chunkDigits(chunked, 3), [chunked]);
  const [phase, setPhase] = useState<Phase>('show1');
  const [r1, setR1] = useState<AttemptResult | null>(null);
  const [r2, setR2] = useState<AttemptResult | null>(null);

  const score = (digits: string, typed: string, ms: number) =>
    scoreRecall(digits.split(''), digits.split('').map((_, i) => typed.replace(/\D/g, '')[i] ?? null), ms);

  switch (phase) {
    case 'show1':
      return <Show key="s1" title="Round 1: just the digits" display={plain} minViewMs={minViewMs} onDone={() => setPhase('dist1')} />;
    case 'dist1':
      return <DistractionView key="d1" seconds={10} onDone={() => setPhase('rec1')} />;
    case 'rec1':
      return <DigitRecall key="r1" onDone={(t, ms) => { setR1(score(plain, t, ms)); setPhase('show2'); }} />;
    case 'show2':
      return <Show key="s2" title="Round 2: now in chunks" display={chunks.join('  ')} minViewMs={minViewMs} hint="Read it as a few small numbers, not twelve digits." onDone={() => setPhase('dist2')} />;
    case 'dist2':
      return <DistractionView key="d2" seconds={10} onDone={() => setPhase('rec2')} />;
    case 'rec2':
      return <DigitRecall key="r2" onDone={(t, ms) => { setR2(score(chunked, t, ms)); setPhase('lift'); }} />;
    case 'lift': {
      const a = Math.round((r1?.accuracy ?? 0) * 100);
      const b = Math.round((r2?.accuracy ?? 0) * 100);
      return (
        <Screen footer={<Button label="Continue" onPress={() => onComplete(r2!, chunks.map((c, i) => ({ id: `chunk-${i}`, text: c })))} />}>
          <View style={styles.center}>
            <Okere state={b > a ? 'proud' : 'encourage'} size={120} />
            <Text variant="title">Your chunking lift</Text>
            <View style={styles.row}>
              <Card style={styles.stat}><Text variant="small">Unchunked</Text><Text variant="big">{a}%</Text></Card>
              <Card style={styles.stat}><Text variant="small">Chunked</Text><Text variant="big" style={{ color: colors.green }}>{b}%</Text></Card>
            </View>
            <Text style={{ textAlign: 'center' }}>
              {b > a
                ? `That's +${b - a} points just from grouping. Same digits, smaller bites.`
                : 'No lift this time. Chunking takes a few goes to click. Try saying each chunk like a price or a year.'}
            </Text>
          </View>
        </Screen>
      );
    }
  }
}

function Show({ title, display, minViewMs, hint, onDone }: { title: string; display: string; minViewMs: number; hint?: string; onDone: () => void }) {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setReady(true), minViewMs);
    return () => clearTimeout(t);
  }, [minViewMs]);
  return (
    <Screen footer={<Button label="Got it" onPress={onDone} disabled={!ready} />}>
      <Text variant="heading">{title}</Text>
      {hint && <Text variant="small">{hint}</Text>}
      <View style={styles.center}>
        <Text style={styles.digits}>{display}</Text>
      </View>
    </Screen>
  );
}

function DigitRecall({ onDone }: { onDone: (typed: string, ms: number) => void }) {
  const [v, setV] = useState('');
  const start = useRef(Date.now());
  return (
    <Screen footer={<Button label="Done" onPress={() => onDone(v, Date.now() - start.current)} disabled={!v.trim()} />}>
      <Text variant="heading">Type the 12 digits</Text>
      <View style={styles.center}>
        <TextInput
          value={v}
          onChangeText={(t) => setV(t.replace(/\D/g, '').slice(0, 12))}
          keyboardType="number-pad"
          autoFocus
          maxLength={12}
          style={styles.input}
          accessibilityLabel="Digits"
        />
        <Text variant="small">{v.length} / 12</Text>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: space.md },
  digits: { fontFamily: fonts.black, fontSize: 34, color: colors.orange, letterSpacing: 2, textAlign: 'center' },
  input: {
    alignSelf: 'stretch',
    textAlign: 'center',
    fontFamily: fonts.extrabold,
    fontSize: 28,
    letterSpacing: 3,
    color: colors.navy,
    backgroundColor: colors.white,
    borderWidth: 2,
    borderColor: colors.line,
    borderRadius: radius.md,
    paddingVertical: 14,
  },
  row: { flexDirection: 'row', gap: space.md },
  stat: { alignItems: 'center', minWidth: 130 },
});
