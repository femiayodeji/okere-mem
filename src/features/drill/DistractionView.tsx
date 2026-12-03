import { useEffect, useMemo, useRef, useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';
import { generateArithmetic } from '@/content';
import { Pop, ProgressBar, Screen, Text, colors, fonts, radius, space } from '@/ui';
import { rng } from '../runtime';

/** Short arithmetic task (10–20s) to block rehearsal. Not scored. */
export function DistractionView({ seconds, onDone }: { seconds: number; onDone: () => void }) {
  const problems = useMemo(() => generateArithmetic(rng, 30), []);
  const [i, setI] = useState(0);
  const [value, setValue] = useState('');
  const [left, setLeft] = useState(seconds);
  const done = useRef(false);
  const onDoneRef = useRef(onDone);
  onDoneRef.current = onDone;

  useEffect(() => {
    const start = Date.now();
    const t = setInterval(() => {
      const remaining = Math.max(0, seconds - (Date.now() - start) / 1000);
      setLeft(remaining);
      if (remaining <= 0 && !done.current) {
        done.current = true;
        clearInterval(t);
        onDoneRef.current();
      }
    }, 200);
    return () => clearInterval(t);
  }, [seconds]);

  const p = problems[i % problems.length];
  const onChange = (v: string) => {
    setValue(v);
    if (Number(v) === p.answer && v.trim() !== '') {
      setI(i + 1);
      setValue('');
    }
  };

  return (
    <Screen>
      <ProgressBar value={left / seconds} color={colors.gold} />
      <Text variant="small">Quick break for your brain. Solve a few sums.</Text>
      <View style={styles.center}>
        <Pop trigger={i}>
          <Text variant="hero">{p.prompt}</Text>
        </Pop>
        <TextInput
          value={value}
          onChangeText={onChange}
          keyboardType="number-pad"
          autoFocus
          style={styles.input}
          accessibilityLabel="Answer"
          placeholder="?"
          placeholderTextColor={colors.muted}
        />
        <Text variant="small">{Math.ceil(left)}s</Text>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: space.md },
  input: {
    minWidth: 140,
    textAlign: 'center',
    fontFamily: fonts.extrabold,
    fontSize: 32,
    color: colors.navy,
    borderBottomWidth: 3,
    borderColor: colors.gold,
    paddingVertical: 8,
    borderRadius: radius.sm,
  },
});
