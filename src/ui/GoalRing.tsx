import { useEffect } from 'react';
import { View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withDelay, withSpring } from 'react-native-reanimated';
import { colors, motion } from './theme';
import { Text } from './Text';
import { useReduceMotion } from './motion';

const DOTS = 16;

/** Daily goal ring, drawn as a ring of dots (no SVG dependency). */
export function GoalRing({ value, size = 88, label }: { value: number; size?: number; label: string }) {
  const filled = Math.round(Math.max(0, Math.min(1, value)) * DOTS);
  const r = size / 2 - 6;
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }} accessible accessibilityLabel={`Daily goal ${Math.round(value * 100)} percent`}>
      {Array.from({ length: DOTS }, (_, i) => {
        const a = (i / DOTS) * Math.PI * 2 - Math.PI / 2;
        return <Dot key={i} x={size / 2 + r * Math.cos(a) - 5} y={size / 2 + r * Math.sin(a) - 5} on={i < filled} i={i} />;
      })}
      <Text variant="small" style={{ textAlign: 'center' }}>{label}</Text>
    </View>
  );
}

function Dot({ x, y, on, i }: { x: number; y: number; on: boolean; i: number }) {
  const reduce = useReduceMotion();
  const s = useSharedValue(on ? 1 : 0);
  useEffect(() => {
    const target = on ? 1 : 0;
    s.value = reduce ? target : withDelay(i * 25, withSpring(target, motion.spring));
  }, [on, reduce, i, s]);
  const st = useAnimatedStyle(() => ({ transform: [{ scale: 0.6 + s.value * 0.4 }], opacity: 0.35 + s.value * 0.65 }));
  return (
    <Animated.View
      style={[{ position: 'absolute', left: x, top: y, width: 10, height: 10, borderRadius: 5, backgroundColor: on ? colors.green : colors.line }, st]}
    />
  );
}
