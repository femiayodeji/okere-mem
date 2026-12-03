import { View } from 'react-native';
import { colors } from './theme';
import { Text } from './Text';
import { Pop } from './Pop';

/** Consecutive-correct combo; pops on every increase. */
export function ComboMeter({ combo }: { combo: number }) {
  const pips = Math.min(combo, 5);
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }} accessible accessibilityLabel={`Combo ${combo}`}>
      {Array.from({ length: 5 }, (_, i) => (
        <View key={i} style={{ width: 14, height: 14, borderRadius: 7, backgroundColor: i < pips ? colors.gold : colors.line }} />
      ))}
      {combo >= 2 && (
        <Pop trigger={combo}>
          <Text variant="bodyBold" style={{ color: colors.orange }}>x{combo}</Text>
        </Pop>
      )}
    </View>
  );
}
