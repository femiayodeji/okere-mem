// PLACEHOLDER Okere, drawn in code from simple shapes so the animation system
// (blink, bob, expression swaps, state pop) can be built now. This is NOT the
// production character: swap in the owner-approved layered art (CLAUDE.md,
// "Turning the reference art into production art") when it exists.
import { useEffect } from 'react';
import { StyleSheet, View, type ViewStyle } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
  Easing,
} from 'react-native-reanimated';
import type { OkereState } from '@/engine';
import { colors, motion } from './theme';
import { Text } from './Text';
import { useReduceMotion } from './motion';

type Props = { state?: OkereState; size?: number };

type Eyes = 'open' | 'happy' | 'closed' | 'wide' | 'half' | 'up';
type Mouth = 'smile' | 'grin' | 'o' | 'flat' | 'wobble';
const FACE: Record<OkereState, { eyes: Eyes; mouth: Mouth }> = {
  idle: { eyes: 'open', mouth: 'smile' },
  curious: { eyes: 'up', mouth: 'o' },
  happy: { eyes: 'happy', mouth: 'grin' },
  encourage: { eyes: 'open', mouth: 'smile' },
  proud: { eyes: 'happy', mouth: 'smile' },
  sleepy: { eyes: 'closed', mouth: 'o' },
  thinking: { eyes: 'up', mouth: 'flat' },
  oops: { eyes: 'wide', mouth: 'wobble' },
  levelup: { eyes: 'happy', mouth: 'grin' },
  dusty: { eyes: 'half', mouth: 'flat' },
};

export function Okere({ state = 'idle', size = 140 }: Props) {
  const reduce = useReduceMotion();
  const s = size;
  const bob = useSharedValue(0);
  const blink = useSharedValue(1);
  const pop = useSharedValue(1);

  useEffect(() => {
    if (reduce) {
      bob.value = 0;
      blink.value = 1;
      return;
    }
    bob.value = withRepeat(withTiming(1, { duration: 1600, easing: Easing.inOut(Easing.sin) }), -1, true);
    blink.value = withRepeat(
      withSequence(withDelay(3200, withTiming(0.1, { duration: 90 })), withTiming(1, { duration: 120 })),
      -1,
    );
  }, [reduce, bob, blink]);

  useEffect(() => {
    if (reduce) return;
    pop.value = withSequence(withTiming(0.92, { duration: 90 }), withSpring(1, motion.spring));
  }, [state, reduce, pop]);

  const bodyStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: -bob.value * s * 0.02 }, { scale: pop.value }],
  }));
  const eyeStyle = useAnimatedStyle(() => ({ transform: [{ scaleY: blink.value }] }));

  const face = FACE[state];
  const fur = state === 'dusty' ? '#B7785A' : colors.orange;
  const furDark = state === 'dusty' ? '#9A6A52' : colors.orangeDark;
  const armsUp = state === 'levelup' || state === 'proud';

  const abs = (l: number, t: number, w: number, h: number, extra: ViewStyle = {}): ViewStyle => ({
    position: 'absolute',
    left: l * s,
    top: t * s,
    width: w * s,
    height: h * s,
    ...extra,
  });

  return (
    <View
      style={{ width: s, height: s }}
      accessible
      accessibilityRole="image"
      accessibilityLabel={`Okere the squirrel, ${state} (placeholder art)`}
    >
      <Animated.View style={[StyleSheet.absoluteFill, bodyStyle]}>
        {state === 'levelup' && (
          <View style={abs(0.2, 0.42, 0.5, 0.5, { backgroundColor: colors.navy, borderRadius: s * 0.12, transform: [{ rotate: '-6deg' }] })} />
        )}
        {/* tail */}
        <View style={abs(0.52, 0.06, 0.4, 0.78, { backgroundColor: furDark, borderRadius: s * 0.3, transform: [{ rotate: '18deg' }] })} />
        <View style={abs(0.6, 0.12, 0.24, 0.5, { backgroundColor: fur, borderRadius: s * 0.2, transform: [{ rotate: '18deg' }] })} />
        {/* body + belly */}
        <View style={abs(0.22, 0.5, 0.44, 0.44, { backgroundColor: fur, borderRadius: s * 0.22 })} />
        <View style={abs(0.3, 0.58, 0.28, 0.33, { backgroundColor: colors.cream, borderRadius: s * 0.16 })} />
        {/* arms */}
        <View style={abs(armsUp ? 0.1 : 0.2, armsUp ? 0.36 : 0.62, 0.12, 0.2, { backgroundColor: fur, borderRadius: s * 0.06, transform: [{ rotate: armsUp ? '30deg' : '-20deg' }] })} />
        <View style={abs(armsUp ? 0.66 : 0.56, armsUp ? 0.36 : 0.62, 0.12, 0.2, { backgroundColor: fur, borderRadius: s * 0.06, transform: [{ rotate: armsUp ? '-30deg' : '20deg' }] })} />
        {/* ears */}
        <View style={abs(0.22, 0.06, 0.14, 0.14, { backgroundColor: fur, borderRadius: s * 0.03, transform: [{ rotate: '45deg' }] })} />
        <View style={abs(0.52, 0.06, 0.14, 0.14, { backgroundColor: fur, borderRadius: s * 0.03, transform: [{ rotate: '45deg' }] })} />
        {/* head + face */}
        <View style={abs(0.17, 0.1, 0.54, 0.46, { backgroundColor: fur, borderRadius: s * 0.24 })} />
        <View style={abs(0.24, 0.28, 0.4, 0.26, { backgroundColor: colors.cream, borderRadius: s * 0.14 })} />
        {/* eyes */}
        <Animated.View style={[abs(0.26, 0.2, 0.36, 0.16), styles.row, face.eyes === 'open' || face.eyes === 'wide' || face.eyes === 'up' ? eyeStyle : null]}>
          <Eye kind={face.eyes} s={s} />
          <Eye kind={face.eyes} s={s} />
        </Animated.View>
        {/* nose + mouth */}
        <View style={abs(0.415, 0.375, 0.06, 0.04, { backgroundColor: colors.navy, borderRadius: s * 0.03 })} />
        <MouthShape kind={face.mouth} s={s} />
        <Props state={state} s={s} abs={abs} />
      </Animated.View>
    </View>
  );
}

function Eye({ kind, s }: { kind: Eyes; s: number }) {
  const d = (kind === 'wide' ? 0.15 : 0.13) * s;
  if (kind === 'happy' || kind === 'closed') {
    return (
      <View
        style={{
          width: d,
          height: d * 0.6,
          borderTopWidth: kind === 'happy' ? 3 : 0,
          borderBottomWidth: kind === 'closed' ? 3 : 0,
          borderColor: colors.navy,
          borderTopLeftRadius: d,
          borderTopRightRadius: d,
          borderBottomLeftRadius: kind === 'closed' ? d : 0,
          borderBottomRightRadius: kind === 'closed' ? d : 0,
          marginTop: d * 0.3,
        }}
      />
    );
  }
  const pupil = d * 0.6;
  return (
    <View style={{ width: d, height: d, borderRadius: d / 2, backgroundColor: colors.white, overflow: 'hidden', alignItems: 'center', justifyContent: kind === 'up' ? 'flex-start' : 'center' }}>
      <View style={{ width: pupil, height: pupil, borderRadius: pupil / 2, backgroundColor: colors.navy, marginTop: kind === 'up' ? d * 0.04 : 0 }}>
        <View style={{ position: 'absolute', top: pupil * 0.15, left: pupil * 0.2, width: pupil * 0.3, height: pupil * 0.3, borderRadius: pupil, backgroundColor: colors.white }} />
      </View>
      {kind === 'half' && <View style={{ position: 'absolute', top: 0, left: 0, right: 0, height: d * 0.5, backgroundColor: '#B7785A' }} />}
    </View>
  );
}

function MouthShape({ kind, s }: { kind: Mouth; s: number }) {
  const base: ViewStyle = { position: 'absolute', left: 0.38 * s, top: 0.42 * s, width: 0.12 * s };
  switch (kind) {
    case 'grin':
      return <View style={[base, { height: 0.07 * s, backgroundColor: colors.navy, borderBottomLeftRadius: s * 0.06, borderBottomRightRadius: s * 0.06 }]} />;
    case 'o':
      return <View style={[base, { left: 0.415 * s, width: 0.06 * s, height: 0.06 * s, borderRadius: s, backgroundColor: colors.navy }]} />;
    case 'flat':
      return <View style={[base, { top: 0.45 * s, height: 3, backgroundColor: colors.navy, borderRadius: 2 }]} />;
    case 'wobble':
      return <View style={[base, { top: 0.44 * s, height: 0.05 * s, borderTopWidth: 3, borderColor: colors.navy, borderTopLeftRadius: s, borderTopRightRadius: s }]} />;
    default:
      return <View style={[base, { top: 0.4 * s, height: 0.06 * s, borderBottomWidth: 3, borderColor: colors.navy, borderBottomLeftRadius: s, borderBottomRightRadius: s }]} />;
  }
}

function Props({ state, s, abs }: { state: OkereState; s: number; abs: (l: number, t: number, w: number, h: number, e?: ViewStyle) => ViewStyle }) {
  switch (state) {
    case 'idle':
    case 'happy':
      return <Acorn style={abs(0.36, 0.66, 0.16, 0.18)} s={s} />;
    case 'proud':
      return (
        <View style={abs(0.3, 0.0, 0.28, 0.12, { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between' })}>
          {[0, 1, 2].map((i) => (
            <View key={i} style={{ width: s * 0.08, height: s * (i === 1 ? 0.11 : 0.08), backgroundColor: colors.gold, borderTopLeftRadius: s * 0.04, borderTopRightRadius: s * 0.04 }} />
          ))}
        </View>
      );
    case 'encourage':
      return <View style={abs(0.68, 0.5, 0.1, 0.14, { backgroundColor: colors.gold, borderRadius: s * 0.05 })} />;
    case 'sleepy':
      return <Text style={[abs(0.7, 0.02, 0.3, 0.2), { fontSize: s * 0.14, color: colors.lightBlue }]}>z</Text>;
    case 'curious':
    case 'thinking':
      return <Text style={[abs(0.72, 0.0, 0.3, 0.25), { fontSize: s * 0.18, color: colors.lightBlue, fontFamily: 'Nunito_900Black' }]}>?</Text>;
    case 'oops':
      return <View style={abs(0.68, 0.18, 0.06, 0.09, { backgroundColor: colors.lightBlue, borderRadius: s * 0.03, borderTopLeftRadius: 0 })} />;
    case 'levelup':
      return (
        <>
          <Spark style={abs(0.05, 0.05, 0.05, 0.05)} />
          <Spark style={abs(0.82, 0.12, 0.05, 0.05)} />
          <Spark style={abs(0.9, 0.45, 0.04, 0.04)} />
        </>
      );
    case 'dusty':
      return (
        <>
          {[[0.15, 0.3], [0.7, 0.55], [0.3, 0.82], [0.62, 0.2], [0.45, 0.6]].map(([l, t], i) => (
            <View key={i} style={abs(l, t, 0.035, 0.035, { backgroundColor: colors.dust, borderRadius: s })} />
          ))}
        </>
      );
    default:
      return null;
  }
}

function Spark({ style }: { style: ViewStyle }) {
  return <View style={[style, { backgroundColor: colors.gold, borderRadius: 2, transform: [{ rotate: '45deg' }] }]} />;
}

/** Small acorn motif (code-drawn). */
export function Acorn({ style, s = 100 }: { style?: ViewStyle; s?: number }) {
  const w = (style?.width as number) ?? s * 0.16;
  const h = (style?.height as number) ?? s * 0.18;
  return (
    <View style={[{ width: w, height: h, alignItems: 'center' }, style]}>
      <View style={{ width: w, height: h * 0.4, backgroundColor: '#7A4A1E', borderTopLeftRadius: w / 2, borderTopRightRadius: w / 2 }} />
      <View style={{ width: w * 0.8, height: h * 0.6, backgroundColor: colors.gold, borderBottomLeftRadius: w / 2, borderBottomRightRadius: w / 2 }} />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
});
