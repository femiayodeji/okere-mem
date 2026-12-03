import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';
import type { StreakView } from '@/engine';
import { colors, fonts } from './theme';
import { Text } from './Text';
import { useReduceMotion } from './motion';

/** Streak flame with a clear grace indicator (two grace pips). */
export function StreakFlame({ view }: { view: StreakView }) {
  const reduce = useReduceMotion();
  const flicker = useSharedValue(0);
  const lit = view.count > 0;
  useEffect(() => {
    if (reduce || !lit) {
      flicker.value = 0;
      return;
    }
    flicker.value = withRepeat(withTiming(1, { duration: 700, easing: Easing.inOut(Easing.quad) }), -1, true);
  }, [reduce, lit, flicker]);
  const flameStyle = useAnimatedStyle(() => ({
    transform: [{ scaleY: 1 + flicker.value * 0.08 }, { scaleX: 1 - flicker.value * 0.04 }, { rotate: '45deg' }],
  }));

  const outer = lit ? (view.graceDaysUsed > 0 ? colors.gold : colors.orange) : colors.line;
  const label = lit
    ? `${view.count}-day streak${view.graceDaysUsed > 0 ? `, ${view.graceDaysUsed} grace day${view.graceDaysUsed > 1 ? 's' : ''} in use` : ''}`
    : 'No streak yet';

  return (
    <View style={styles.wrap} accessible accessibilityLabel={label}>
      <View style={styles.flameBox}>
        <Animated.View style={[styles.flame, { backgroundColor: outer }, flameStyle]} />
        <View style={[styles.core, { backgroundColor: lit ? colors.gold : colors.white }]} />
      </View>
      <View>
        <Text variant="heading">{view.count}</Text>
        <View style={styles.pips}>
          {[0, 1].map((i) => (
            <View
              key={i}
              style={[styles.pip, i < view.graceDaysUsed ? { backgroundColor: colors.lightBlue } : { borderWidth: 2, borderColor: colors.lightBlue }]}
            />
          ))}
          <Text variant="small" style={{ fontFamily: fonts.semibold, fontSize: 12 }}>
            {view.graceDaysUsed === 0 ? 'grace' : view.lastGraceDay ? 'last grace day' : 'grace in use'}
          </Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  flameBox: { width: 40, height: 46, alignItems: 'center', justifyContent: 'flex-end' },
  flame: { position: 'absolute', bottom: 8, width: 28, height: 28, borderTopLeftRadius: 14, borderBottomRightRadius: 14, borderBottomLeftRadius: 14 },
  core: { width: 12, height: 12, borderRadius: 6, marginBottom: 10 },
  pips: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  pip: { width: 9, height: 9, borderRadius: 5 },
});
