import { View } from 'react-native';
import type { GateId, GateProgress, GateStatus } from '@/engine';
import { colors, fonts, radius } from './theme';
import { Text } from './Text';

const LABEL: Record<GateId, string> = { acquired: 'Acquired', retained: 'Retained', fluent: 'Fluent' };

export function GateBadges({ gp, gates }: { gp: GateProgress; gates: GateId[] }) {
  return (
    <View style={{ flexDirection: 'row', gap: 6, flexWrap: 'wrap' }}>
      {gates.map((g) => (
        <GateBadge key={g} id={g} status={gp[g]} />
      ))}
    </View>
  );
}

export function GateBadge({ id, status }: { id: GateId; status: GateStatus }) {
  const bg = status === 'passed' ? colors.green : status === 'pending' ? colors.goldSoft : colors.line;
  const fg = status === 'passed' ? colors.white : status === 'pending' ? colors.navy : colors.muted;
  return (
    <View
      accessible
      accessibilityLabel={`${LABEL[id]} gate ${status}`}
      style={{ backgroundColor: bg, borderRadius: radius.pill, paddingHorizontal: 10, paddingVertical: 4 }}
    >
      <Text style={{ fontFamily: fonts.bold, fontSize: 13, color: fg }}>
        {status === 'passed' ? '✓ ' : ''}
        {LABEL[id]}
      </Text>
    </View>
  );
}
