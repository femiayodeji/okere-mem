import { Pressable, StyleSheet, View, type ViewStyle, type StyleProp } from 'react-native';
import { colors, fonts, radius } from './theme';
import { Text } from './Text';
import { useFeedback } from './feedback';

type Props = {
  label: string;
  onPress: () => void;
  kind?: 'primary' | 'secondary' | 'ghost';
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
  accessibilityHint?: string;
};

/** Large tap target. One primary per screen. */
export function Button({ label, onPress, kind = 'primary', disabled, style, accessibilityHint }: Props) {
  const fb = useFeedback();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !!disabled }}
      accessibilityHint={accessibilityHint}
      disabled={disabled}
      onPress={() => {
        fb.tap();
        onPress();
      }}
      style={({ pressed }) => [
        styles.base,
        styles[kind],
        disabled && styles.disabled,
        pressed && !disabled && { transform: [{ scale: 0.97 }] },
        style,
      ]}
    >
      <View>
        <Text
          style={[
            styles.label,
            kind === 'primary' ? { color: colors.white } : { color: colors.navy },
            disabled && kind === 'primary' && { color: colors.white },
          ]}
        >
          {label}
        </Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    minHeight: 58,
    borderRadius: radius.lg,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  primary: {
    backgroundColor: colors.orange,
    shadowColor: colors.orangeDark,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 6,
    elevation: 3,
  },
  secondary: { backgroundColor: colors.white, borderWidth: 2, borderColor: colors.line },
  ghost: { backgroundColor: 'transparent', minHeight: 48 },
  disabled: { opacity: 0.45 },
  label: { fontFamily: fonts.extrabold, fontSize: 18 },
});
