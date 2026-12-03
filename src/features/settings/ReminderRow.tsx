import { Switch, View } from 'react-native';
import { Stepper, Text, colors } from '@/ui';

const toMin = (t: string) => {
  const [h, m] = t.split(':').map(Number);
  return h * 60 + m;
};
const toTime = (min: number) => `${String(Math.floor(min / 60)).padStart(2, '0')}:${String(min % 60).padStart(2, '0')}`;

/** A reminder slot: on/off, then a 15-minute stepper for the time. */
export function ReminderRow({
  label,
  value,
  fallback,
  range,
  onChange,
}: {
  label: string;
  value: string | null;
  fallback: string;
  range: [string, string];
  onChange: (v: string | null) => void;
}) {
  return (
    <View style={{ gap: 8 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Text variant="bodyBold">{label}</Text>
        <Switch
          value={value !== null}
          onValueChange={(on) => onChange(on ? fallback : null)}
          trackColor={{ true: colors.green, false: colors.line }}
          thumbColor={colors.white}
          accessibilityLabel={`${label} reminder`}
        />
      </View>
      {value !== null && (
        <Stepper
          label={`${label} time`}
          value={toMin(value)}
          min={toMin(range[0])}
          max={toMin(range[1])}
          step={15}
          format={toTime}
          onChange={(m) => onChange(toTime(m))}
        />
      )}
    </View>
  );
}
