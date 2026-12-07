import { useEffect, useId } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';
import Svg, { Defs, Ellipse, LinearGradient, Path, Stop } from 'react-native-svg';
import type { StreakView } from '@/engine';
import { colors, fonts } from './theme';
import { Text } from './Text';
import { useReduceMotion } from './motion';

// Self-drawn flame in the brand-sheet style: rounded, soft-shaded, Okere orange with an
// acorn-gold core and the logo's little spark lines.
const OUTER = 'M20 3 C22 11 33 15 34.5 27 C36 39 29 46 20 46 C11 46 4.5 39.5 5.5 29 C6 23 10 19.5 12.5 15 C13.5 20 15.5 22.5 18 22.5 C16.5 15.5 17 9 20 3 Z';
const INNER = 'M20 22 C23 28 28.5 31 28.5 37 C28.5 42 24.5 45 20 45 C15.5 45 11.5 42 11.5 37 C11.5 32 17 29 20 22 Z';
const GLOSS = 'M10 30 C9.5 25 12 21.5 13.5 19';

const PALETTE = {
  lit: { top: colors.gold, bottom: colors.orange, coreTop: '#FFE7A3', coreBottom: colors.gold },
  grace: { top: '#FFE7A3', bottom: colors.gold, coreTop: colors.white, coreBottom: '#FFE7A3' },
  out: { top: colors.line, bottom: '#C9D2DC', coreTop: colors.white, coreBottom: colors.line },
};

/** Streak flame with a clear grace indicator (two grace pips). */
export function StreakFlame({ view }: { view: StreakView }) {
  const reduce = useReduceMotion();
  const flicker = useSharedValue(0);
  const lit = view.count > 0;
  const id = useId().replace(/:/g, '');
  useEffect(() => {
    if (reduce || !lit) {
      flicker.value = 0;
      return;
    }
    flicker.value = withRepeat(withTiming(1, { duration: 700, easing: Easing.inOut(Easing.quad) }), -1, true);
  }, [reduce, lit, flicker]);
  const flameStyle = useAnimatedStyle(() => ({
    transform: [{ scaleY: 1 + flicker.value * 0.07 }, { scaleX: 1 - flicker.value * 0.04 }, { skewX: `${(flicker.value - 0.5) * 4}deg` }],
  }));

  const p = !lit ? PALETTE.out : view.graceDaysUsed > 0 ? PALETTE.grace : PALETTE.lit;
  const label = lit
    ? `${view.count}-day streak${view.graceDaysUsed > 0 ? `, ${view.graceDaysUsed} grace day${view.graceDaysUsed > 1 ? 's' : ''} in use` : ''}`
    : 'No streak yet';

  return (
    <View style={styles.wrap} accessible accessibilityLabel={label}>
      <View style={styles.flameBox}>
        <Animated.View style={[styles.flame, flameStyle]}>
          <Svg width={40} height={48} viewBox="0 0 40 48">
            <Defs>
              <LinearGradient id={`o${id}`} x1="0" y1="0" x2="0" y2="1">
                <Stop offset="0" stopColor={p.top} />
                <Stop offset="0.55" stopColor={p.bottom} />
              </LinearGradient>
              <LinearGradient id={`i${id}`} x1="0" y1="0" x2="0" y2="1">
                <Stop offset="0" stopColor={p.coreTop} />
                <Stop offset="1" stopColor={p.coreBottom} />
              </LinearGradient>
            </Defs>
            <Path d={OUTER} fill={`url(#o${id})`} />
            <Path d={GLOSS} stroke={colors.white} strokeOpacity={0.45} strokeWidth={2.2} strokeLinecap="round" fill="none" />
            <Path d={INNER} fill={`url(#i${id})`} />
            <Ellipse cx={17} cy={36} rx={2} ry={3.2} fill={colors.white} opacity={0.7} />
          </Svg>
        </Animated.View>
        {lit && (
          <Svg width={16} height={16} viewBox="0 0 16 16" style={styles.sparks}>
            {/* three lines fanning out, like the logo's sparks */}
            <Path d="M1 10 L2.3 3.2 M4.2 11.8 L9.2 6.8 M5.9 14.8 L12.7 13.3" stroke={colors.gold} strokeWidth={2.2} strokeLinecap="round" />
          </Svg>
        )}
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
  flameBox: { width: 44, height: 50, alignItems: 'center', justifyContent: 'flex-end' },
  flame: { transformOrigin: 'bottom' },
  sparks: { position: 'absolute', top: -4, right: -6 },
  pips: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  pip: { width: 9, height: 9, borderRadius: 5 },
});
