import { useEffect, useRef, useState } from 'react';
import { Keyboard } from 'react-native';
import { Platform, StyleSheet, TextInput, View, type TextInputInstance } from 'react-native';
import { Button, ComboMeter, Okere, Pop, ProgressBar, Screen, Shake, Text, colors, fonts, radius, space, useFeedback } from '@/ui';
import { normalize, type Prompt } from './model';

export type RecallOutput = { given: (string | null)[]; durationMs: number };

/** Recall: one prompt per screen, typed answer, immediate pop/shake (answers are never revealed mid-recall). */
export function RecallView({
  prompts,
  speedTargetSec,
  onDone,
}: {
  prompts: Prompt[];
  speedTargetSec: number | null;
  onDone: (out: RecallOutput) => void;
}) {
  const fb = useFeedback();
  const [i, setI] = useState(0);
  const [value, setValue] = useState('');
  const [given, setGiven] = useState<(string | null)[]>([]);
  const [combo, setCombo] = useState(0);
  const [lastCorrect, setLastCorrect] = useState<boolean | null>(null);
  const [missTick, setMissTick] = useState(0);
  const [itemSec, setItemSec] = useState(0);
  const start = useRef(Date.now());
  const itemStart = useRef(Date.now());
  const input = useRef<TextInputInstance>(null);
  const [kb, setKb] = useState(false);
  useEffect(() => {
    const a = Keyboard.addListener('keyboardDidShow', () => setKb(true));
    const b = Keyboard.addListener('keyboardDidHide', () => setKb(false));
    return () => {
      a.remove();
      b.remove();
    };
  }, []);

  useEffect(() => {
    if (!speedTargetSec) return;
    itemStart.current = Date.now();
    setItemSec(0);
    const t = setInterval(() => setItemSec((Date.now() - itemStart.current) / 1000), 100);
    return () => clearInterval(t);
  }, [i, speedTargetSec]);

  const p = prompts[i];
  if (!p) return null;

  const submit = (answer: string | null) => {
    const a = answer && answer.trim() ? answer.trim() : null;
    const correct = a !== null && normalize(a) === normalize(p.expected);
    if (correct) {
      fb.correct();
      setCombo((c) => c + 1);
    } else {
      fb.miss();
      setCombo(0);
      setMissTick((t) => t + 1);
    }
    setLastCorrect(correct);
    const next = [...given, a];
    setGiven(next);
    setValue('');
    if (i + 1 >= prompts.length) {
      onDone({ given: next, durationMs: Date.now() - start.current });
    } else {
      setI(i + 1);
      input.current?.focus();
    }
  };

  const prevAnswer = i > 0 && !p.cue ? given[i - 1] : null;
  const slow = speedTargetSec !== null && itemSec > speedTargetSec;

  return (
    <Screen
      footer={
        <View style={{ flexDirection: 'row', gap: space.sm }}>
          <Button kind="secondary" label="Don't know" onPress={() => submit(null)} style={{ flex: 1 }} />
          <Button label="Next" onPress={() => submit(value)} disabled={!value.trim()} style={{ flex: 1.4 }} />
        </View>
      }
    >
      <ProgressBar value={i / prompts.length} />
      <View style={styles.top}>
        <Text variant="small">
          {i + 1} of {prompts.length}
        </Text>
        <ComboMeter combo={combo} />
      </View>
      <View style={styles.center}>
        <Pop trigger={combo}>
          <Okere state={lastCorrect === null ? 'thinking' : lastCorrect ? 'happy' : 'oops'} size={kb ? 64 : 110} />
        </Pop>
        <Text variant="heading" style={{ textAlign: 'center' }}>{p.label}</Text>
        {p.cue && <Text variant="hero" style={{ color: colors.orange, textAlign: 'center' }}>{p.cue}</Text>}
        {prevAnswer && <Text variant="small">after “{prevAnswer}”</Text>}
        <Shake trigger={missTick} style={{ alignSelf: 'stretch' }}>
          <TextInput
            ref={input}
            value={value}
            onChangeText={setValue}
            onSubmitEditing={() => value.trim() && submit(value)}
            autoFocus
            autoCorrect={false}
            autoComplete="off"
            spellCheck={false}
            autoCapitalize="none"
            importantForAutofill="no"
            keyboardType={Platform.OS === 'android' ? 'visible-password' : 'default'}
            returnKeyType="next"
            submitBehavior="submit"
            style={styles.input}
            placeholder="type it"
            placeholderTextColor={colors.muted}
            accessibilityLabel="Your answer"
          />
        </Shake>
        {speedTargetSec !== null && (
          <Text variant="small" style={{ color: slow ? colors.danger : colors.green }}>
            {itemSec.toFixed(1)}s · target {speedTargetSec.toFixed(1)}s per item
          </Text>
        )}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'flex-end', gap: space.sm, paddingBottom: space.sm },
  input: {
    alignSelf: 'stretch',
    textAlign: 'center',
    fontFamily: fonts.bold,
    fontSize: 26,
    color: colors.navy,
    backgroundColor: colors.white,
    borderWidth: 2,
    borderColor: colors.line,
    borderRadius: radius.md,
    paddingVertical: 14,
  },
});
