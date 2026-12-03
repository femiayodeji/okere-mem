import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { colors, motion } from './theme';
import { useReduceMotion } from './motion';
import { useFeedback } from './feedback';

const SPARKS = 10;

/** Gate-unlock / level-up burst: sparks fly out (~800ms) around the child. */
export function Celebration({ active }: { active: boolean }) {
  const reduce = useReduceMotion();
  const fb = useFeedback();
  const t = useSharedValue(0);
  useEffect(() => {
    if (!active) return;
    fb.celebrate();
    if (reduce) return;
    t.value = 0;
    t.value = withTiming(1, { duration: motion.celebrate, easing: Easing.out(Easing.cubic) });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active, reduce]);
  if (!active || reduce) return null;
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      {Array.from({ length: SPARKS }, (_, i) => (
        <Spark key={i} t={t} angle={(i / SPARKS) * Math.PI * 2} color={i % 2 ? colors.gold : colors.orange} />
      ))}
    </View>
  );
}

function Spark({ t, angle, color }: { t: { value: number }; angle: number; color: string }) {
  const st = useAnimatedStyle(() => ({
    opacity: 1 - t.value,
    transform: [
      { translateX: Math.cos(angle) * 110 * t.value },
      { translateY: Math.sin(angle) * 110 * t.value },
      { scale: 1 - t.value * 0.5 },
      { rotate: '45deg' },
    ],
  }));
  return <Animated.View style={[styles.spark, { backgroundColor: color }, st]} />;
}

/** Springy scale-in for a badge being unlocked. */
export function useUnlockStyle(active: boolean) {
  const reduce = useReduceMotion();
  const s = useSharedValue(active && !reduce ? 0.3 : 1);
  useEffect(() => {
    if (active && !reduce) s.value = withSpring(1, { damping: 8, stiffness: 160 });
  }, [active, reduce, s]);
  return useAnimatedStyle(() => ({ transform: [{ scale: s.value }] }));
}

const styles = StyleSheet.create({
  spark: { position: 'absolute', left: '50%', top: '40%', width: 12, height: 12, marginLeft: -6, borderRadius: 2 },
});
