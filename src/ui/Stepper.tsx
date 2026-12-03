import { Pressable, View } from 'react-native';
import { colors, radius } from './theme';
import { Text } from './Text';
import { useFeedback } from './feedback';

/** Large-target − value + stepper. */
export function Stepper({
  value,
  onChange,
  min,
  max,
  step,
  format = String,
  label,
}: {
  value: number;
  onChange: (v: number) => void;
  min: number;
  max: number;
  step: number;
  format?: (v: number) => string;
  label: string;
}) {
  const fb = useFeedback();
  const set = (v: number) => {
    const next = Math.min(max, Math.max(min, v));
    if (next !== value) {
      fb.tap();
      onChange(next);
    }
  };
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }} accessible accessibilityLabel={`${label}: ${format(value)}`} accessibilityRole="adjustable"
      accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
      onAccessibilityAction={(e) => set(value + (e.nativeEvent.actionName === 'increment' ? step : -step))}
    >
      <Btn label="−" onPress={() => set(value - step)} disabled={value <= min} />
      <Text variant="heading" style={{ minWidth: 72, textAlign: 'center' }}>{format(value)}</Text>
      <Btn label="+" onPress={() => set(value + step)} disabled={value >= max} />
    </View>
  );
}

function Btn({ label, onPress, disabled }: { label: string; onPress: () => void; disabled: boolean }) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      hitSlop={8}
      style={{ width: 48, height: 48, borderRadius: radius.pill, backgroundColor: disabled ? colors.line : colors.lightBlueSoft, alignItems: 'center', justifyContent: 'center' }}
    >
      <Text variant="title" style={{ color: disabled ? colors.muted : colors.navy, lineHeight: 30 }}>{label}</Text>
    </Pressable>
  );
}
