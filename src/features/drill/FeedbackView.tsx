import { ScrollView, StyleSheet, View } from 'react-native';
import type { AttemptResult, ErrorType } from '@/engine';
import { Button, Card, Okere, Screen, Text, colors, fonts, space } from '@/ui';
import type { Prompt } from './model';

export const ERROR_LABEL: Record<ErrorType, string> = {
  order: 'Right word, wrong spot',
  confusion: 'Mixed up with something else',
  omission: 'Left blank',
};

/** Per-item results with error types; retry on misses is the targeted remediation. */
export function FeedbackView({
  result,
  prompts,
  title = 'How it went',
  onRetry,
  onContinue,
}: {
  result: AttemptResult;
  prompts: Prompt[];
  title?: string;
  onRetry?: () => void;
  onContinue: () => void;
}) {
  const misses = result.items.filter((i) => !i.correct).length;
  return (
    <Screen
      footer={
        onRetry && misses > 0 ? (
          <>
            <Button label={`Retry the ${misses} I missed`} onPress={onRetry} />
            <Button kind="ghost" label="Skip for now" onPress={onContinue} />
          </>
        ) : (
          <Button label="Continue" onPress={onContinue} />
        )
      }
    >
      <View style={styles.head}>
        <Okere state={misses === 0 ? 'happy' : 'encourage'} size={72} />
        <View style={{ flex: 1 }}>
          <Text variant="title">{title}</Text>
          <Text variant="small">
            {result.items.length - misses} of {result.items.length} in the right place
          </Text>
        </View>
      </View>
      <ScrollView contentContainerStyle={{ gap: space.sm, paddingBottom: space.md }}>
        {result.items.map((it, k) => (
          <Card key={k} style={[styles.row, it.correct ? styles.ok : styles.miss]}>
            <Text style={[styles.mark, { color: it.correct ? colors.green : colors.orange }]}>{it.correct ? '✓' : '•'}</Text>
            <View style={{ flex: 1 }}>
              <Text variant="small">{prompts[k]?.cue ? `${prompts[k].cue} →` : `#${k + 1}`}</Text>
              <Text variant="bodyBold">{it.expected}</Text>
              {!it.correct && (
                <Text variant="small">
                  You said: {it.given ?? '—'} · {it.error ? ERROR_LABEL[it.error] : ''}
                </Text>
              )}
            </View>
          </Card>
        ))}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.md, paddingVertical: 10 },
  ok: { borderColor: colors.greenSoft },
  miss: { borderColor: colors.goldSoft, backgroundColor: '#FFFCF5' },
  mark: { fontFamily: fonts.black, fontSize: 22, width: 22, textAlign: 'center' },
});
