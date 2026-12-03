import { createContext, useContext, type ReactNode } from 'react';
import { ScrollView, StyleSheet, View, type ViewStyle, type StyleProp } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors, space } from './theme';

type Props = {
  children: ReactNode;
  scroll?: boolean;
  footer?: ReactNode;
  style?: StyleProp<ViewStyle>;
  edges?: ('top' | 'bottom' | 'left' | 'right')[];
};

/** True inside a flow that draws its own top bar (session), so screens skip the top inset. */
export const InFlow = createContext(false);

/** Calm page shell: content area plus an optional pinned footer for the primary action. */
export function Screen({ children, scroll, footer, style, edges }: Props) {
  const inFlow = useContext(InFlow);
  const e = edges ?? (inFlow ? ['bottom'] : ['top', 'bottom']);
  const body = scroll ? (
    <ScrollView contentContainerStyle={[styles.content, style]} keyboardShouldPersistTaps="handled">
      {children}
    </ScrollView>
  ) : (
    <View style={[styles.content, styles.flex, style]}>{children}</View>
  );
  return (
    <SafeAreaView style={styles.root} edges={e}>
      {body}
      {footer ? <View style={styles.footer}>{footer}</View> : null}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  flex: { flex: 1 },
  content: { padding: space.lg, gap: space.md },
  footer: { paddingHorizontal: space.lg, paddingBottom: space.md, paddingTop: space.sm, gap: space.sm },
});
