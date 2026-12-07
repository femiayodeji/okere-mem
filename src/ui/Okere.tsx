// Okere sprites are cropped from the owner's brand sheet by tools/brand/extract.py
// (no redrawing). They are flat images, so motion is whole-sprite: bob, breathe,
// tilt, bounce and shake per state. Swap in layered production art later for
// blinks and expression tweens (CLAUDE.md, "Turning the reference art into production art").
import { useEffect, useId } from 'react';
import { View, type ImageSourcePropType, type ViewStyle } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Defs, G, LinearGradient, Path, Stop } from 'react-native-svg';
import type { OkereState } from '@/engine';
import { colors, motion } from './theme';
import { useReduceMotion } from './motion';

const SPRITES: Record<OkereState, ImageSourcePropType> = {
  idle: require('../../assets/okere/idle.png'),
  curious: require('../../assets/okere/curious.png'),
  happy: require('../../assets/okere/happy.png'),
  encourage: require('../../assets/okere/encourage.png'),
  proud: require('../../assets/okere/proud.png'),
  sleepy: require('../../assets/okere/sleepy.png'),
  thinking: require('../../assets/okere/thinking.png'),
  oops: require('../../assets/okere/oops.png'),
  levelup: require('../../assets/okere/levelup.png'),
  dusty: require('../../assets/okere/dusty.png'),
};

const LABEL: Record<OkereState, string> = {
  idle: 'Okere holding an acorn',
  curious: 'Okere looking curious',
  happy: 'Okere cheering',
  encourage: 'Okere giving a thumbs up',
  proud: 'Okere wearing a crown, proud',
  sleepy: 'Okere asleep',
  thinking: 'Okere thinking hard',
  oops: 'Okere surprised',
  levelup: 'Okere in a cape, arms up',
  dusty: 'Okere hugging a dusty acorn',
};

type Props = { state?: OkereState; size?: number };

export function Okere({ state = 'idle', size = 140 }: Props) {
  const reduce = useReduceMotion();
  const loop = useSharedValue(0); // per-state idle motion, 0..1
  const enter = useSharedValue(1); // pop on state change
  const shake = useSharedValue(0);

  useEffect(() => {
    cancelAnimation(loop);
    loop.value = 0;
    if (reduce) return;
    enter.value = withSequence(withTiming(0.9, { duration: 90 }), withSpring(1, motion.spring));
    const sine = Easing.inOut(Easing.sin);
    switch (state) {
      case 'happy':
      case 'levelup':
        // a few springy hops, then settle into a gentle bob
        loop.value = withSequence(
          withRepeat(withSequence(withTiming(1, { duration: 220, easing: Easing.out(Easing.quad) }), withTiming(0, { duration: 220, easing: Easing.in(Easing.quad) })), state === 'levelup' ? 3 : 2),
          withRepeat(withTiming(0.25, { duration: 900, easing: sine }), -1, true),
        );
        break;
      case 'oops':
        shake.value = withSequence(
          withTiming(1, { duration: 60 }),
          withRepeat(withTiming(-1, { duration: 80 }), 4, true),
          withTiming(0, { duration: 60 }),
        );
        loop.value = withRepeat(withTiming(1, { duration: 1400, easing: sine }), -1, true);
        break;
      case 'sleepy':
      case 'dusty':
        loop.value = withRepeat(withTiming(1, { duration: 2400, easing: sine }), -1, true);
        break;
      default:
        loop.value = withRepeat(withTiming(1, { duration: 1600, easing: sine }), -1, true);
    }
  }, [state, reduce, loop, enter, shake]);

  const style = useAnimatedStyle(() => {
    const t = loop.value;
    const base = { scale: enter.value };
    switch (state) {
      case 'happy':
      case 'levelup':
        return {
          transform: [
            { translateY: -t * size * 0.1 },
            { scaleX: base.scale * (1 + (t < 0.15 ? (0.15 - t) * 0.4 : 0)) },
            { scaleY: base.scale * (1 - (t < 0.15 ? (0.15 - t) * 0.4 : 0)) },
          ],
        };
      case 'curious':
      case 'thinking':
        return { transform: [{ rotate: `${(t - 0.5) * 7}deg` }, { scale: base.scale }] };
      case 'encourage':
        return { transform: [{ translateY: -t * size * 0.025 }, { rotate: `${t * 3}deg` }, { scale: base.scale }] };
      case 'proud':
        return { transform: [{ scale: base.scale * (1 + t * 0.04) }] };
      case 'sleepy':
      case 'dusty':
        return { transform: [{ scaleX: base.scale * (1 + t * 0.02) }, { scaleY: base.scale * (1 + t * 0.035) }] };
      case 'oops':
        return { transform: [{ translateX: shake.value * size * 0.04 }, { translateY: -t * size * 0.012 }, { scale: base.scale }] };
      default: // idle: breathe + bob
        return { transform: [{ translateY: -t * size * 0.03 }, { scaleY: base.scale * (1 + t * 0.02) }, { scaleX: base.scale }] };
    }
  });

  return (
    <View style={{ width: size, height: size, alignSelf: 'center' }} accessibilityRole="image" accessibilityLabel={LABEL[state]}>
      <Animated.Image
        source={SPRITES[state]}
        resizeMode="contain"
        style={[{ width: size, height: size, transformOrigin: 'bottom' }, style]}
      />
    </View>
  );
}

/** Acorn motif, drawn to match the golden acorn in the logo: cap and body split by a gap,
 *  faceted shading, a gloss highlight and a navy stem, tilted like the logo. */
export function Acorn({ style, s = 100 }: { style?: ViewStyle; s?: number }) {
  const w = (style?.width as number) ?? s * 0.16;
  const h = (style?.height as number) ?? s * 0.18;
  const id = useId().replace(/:/g, '');
  return (
    <View style={[{ width: w, height: h }, style]} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Svg width={w} height={h} viewBox="0 0 24 28">
        <Defs>
          <LinearGradient id={`b${id}`} x1="0" y1="0" x2="1" y2="0">
            <Stop offset="0.5" stopColor="#FEBC48" />
            <Stop offset="0.5" stopColor="#FBA72A" />
          </LinearGradient>
          <LinearGradient id={`c${id}`} x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor="#FEC562" />
            <Stop offset="1" stopColor="#FCAC2F" />
          </LinearGradient>
        </Defs>
        <G rotation={-8} origin="12, 14">
          <Path d="M12 4 C12 2.6 12.7 1.5 13.8 1" stroke={colors.navy} strokeWidth={2} strokeLinecap="round" fill="none" />
          <Path d="M2.5 11 C2 6 6.5 3.5 12 3.5 C17.5 3.5 22 6 21.5 11 C21.3 12.2 20.5 12.4 19.5 12 C15 10.6 9 10.6 4.5 12 C3.5 12.4 2.7 12.2 2.5 11 Z" fill={`url(#c${id})`} />
          <Path d="M6 7.2 C8 5.8 10 5.3 12.5 5.3" stroke={colors.white} strokeOpacity={0.5} strokeWidth={1.3} strokeLinecap="round" fill="none" />
          <Path d="M4.5 13.6 C9 12.3 15 12.3 19.5 13.6 C20.5 14 20.6 15 20.3 16.2 C19.2 21 15.5 24.8 12.6 26.2 C12.2 26.4 11.8 26.4 11.4 26.2 C8.5 24.8 4.8 21 3.7 16.2 C3.4 15 3.5 14 4.5 13.6 Z" fill={`url(#b${id})`} />
          <Path d="M6.6 16.2 C6.9 18.6 7.9 20.5 9.1 21.9" stroke={colors.white} strokeOpacity={0.55} strokeWidth={1.4} strokeLinecap="round" fill="none" />
        </G>
      </Svg>
    </View>
  );
}

/** The Okere wordmark with tagline, cropped from the brand sheet. */
export function Logo({ width = 260 }: { width?: number }) {
  const enter = useSharedValue(0);
  const reduce = useReduceMotion();
  useEffect(() => {
    enter.value = reduce ? 1 : withDelay(100, withSpring(1, motion.spring));
  }, [reduce, enter]);
  const style = useAnimatedStyle(() => ({ opacity: enter.value, transform: [{ scale: 0.85 + enter.value * 0.15 }] }));
  return (
    <Animated.Image
      source={require('../../assets/okere/logo.png')}
      resizeMode="contain"
      accessibilityLabel="Okere. Train Your Memory. Have Fun."
      style={[{ width, height: width * 0.47, alignSelf: 'center' }, style]}
    />
  );
}
