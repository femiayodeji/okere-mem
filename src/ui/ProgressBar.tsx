import { useEffect } from 'react';
import { View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { colors, motion, radius } from './theme';
import { useReduceMotion } from './motion';

export function ProgressBar({ value, color = colors.green }: { value: number; color?: string }) {
  const reduce = useReduceMotion();
  const v = useSharedValue(value);
  useEffect(() => {
    v.value = reduce ? value : withTiming(value, { duration: motion.micro * 1.5 });
  }, [value, reduce, v]);
  const fill = useAnimatedStyle(() => ({ width: `${Math.max(0, Math.min(1, v.value)) * 100}%` }));
  return (
    <View
      accessibilityRole="progressbar"
      accessibilityValue={{ min: 0, max: 100, now: Math.round(value * 100) }}
      style={{ height: 12, borderRadius: radius.pill, backgroundColor: colors.line, overflow: 'hidden' }}
    >
      <Animated.View style={[{ height: '100%', backgroundColor: color, borderRadius: radius.pill }, fill]} />
    </View>
  );
}
