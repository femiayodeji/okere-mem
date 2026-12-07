import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import type { LevelDef } from '@/engine';
import { Button, Card, Enter, Okere, ProgressBar, Screen, Text, colors, space } from '@/ui';
import type { EncodeCard } from './model';

const HINT = 'Make it huge, make it move, add a sound or a smell. The sillier the better.';

/** Encode: one card at a time; "Pictured it" unlocks after the minimum viewing time. */
export function EncodeView({
  cards,
  minViewMs,
  scaffolding,
  plain,
  onDone,
}: {
  cards: EncodeCard[];
  minViewMs: number;
  scaffolding: LevelDef['scaffolding'];
  plain?: boolean; // baseline: no technique instruction
  onDone: () => void;
}) {
  const [i, setI] = useState(0);
  const [ready, setReady] = useState(false);
  const [hint, setHint] = useState(false);
  const card = cards[i];

  useEffect(() => {
    setReady(false);
    setHint(false);
    const t = setTimeout(() => setReady(true), minViewMs);
    return () => clearTimeout(t);
  }, [i, minViewMs]);

  if (!card) return null;
  const next = () => (i + 1 >= cards.length ? onDone() : setI(i + 1));
  const showExample = scaffolding === 'examples' && !!card.example;
  const instruction = plain
    ? 'Remember this word.'
    : card.pair
      ? 'Link these two with an absurd, vivid image.'
      : card.from
        ? 'Link it to the one before. Make it ridiculous.'
        : 'Picture it. Big, bright, moving.';

  return (
    <Screen
      footer={
        <>
          {scaffolding === 'hints-on-request' && !plain && !hint && (
            <Button kind="ghost" label="Hint, please" onPress={() => setHint(true)} />
          )}
          <Button label={plain ? 'Got it' : 'Pictured it'} onPress={next} disabled={!ready} accessibilityHint="Unlocks after a short viewing time" />
        </>
      }
    >
      <ProgressBar value={(i + 1) / cards.length} color={colors.lightBlue} />
      <Text variant="small" style={styles.kicker}>
        MEMORISE · {i + 1} of {cards.length}
      </Text>
      <View style={styles.center}>
        <Text style={styles.instr}>{instruction}</Text>
        <Enter key={i} style={styles.center}>
          {card.from && (
            <>
              <Text variant="title" style={styles.from}>{card.from}</Text>
              <Text variant="heading" style={{ color: colors.muted }}>{card.pair ? '+' : '↓'}</Text>
            </>
          )}
          <Text variant="hero" style={styles.word}>{card.text}</Text>
        </Enter>
        {showExample && (
          <Card style={styles.example}>
            <Text variant="small">For example</Text>
            <Text>{card.example}</Text>
          </Card>
        )}
        {hint && (
          <Card style={styles.example}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
              <Okere state="thinking" size={56} />
              <Text style={{ flex: 1 }}>{card.example ?? HINT}</Text>
            </View>
          </Card>
        )}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: space.sm },
  instr: { textAlign: 'center', color: colors.navy },
  kicker: { letterSpacing: 1.5, color: colors.orange },
  from: { color: colors.navySoft },
  word: { textAlign: 'center', color: colors.orange },
  example: { alignSelf: 'stretch', backgroundColor: colors.lightBlueSoft, borderColor: colors.lightBlueSoft },
});
