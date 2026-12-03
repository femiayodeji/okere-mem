import { Alert, Switch, View } from 'react-native';
import { router } from 'expo-router';
import type { Settings } from '@/engine';
import { useApp } from '@/features/store';
import { requestReminderPermission, scheduleReminders } from '@/features/reminders';
import { ReminderRow } from '@/features/settings/ReminderRow';
import { Button, Card, Screen, Stepper, Text, colors, space } from '@/ui';

export default function SettingsScreen() {
  const settings = useApp((s) => s.settings);
  const update = useApp((s) => s.updateSettings);

  const setReminders = async (r: Settings['reminders']) => {
    update({ reminders: r });
    if (r.morning || r.evening) await requestReminderPermission();
    const { settings: s, streak } = useApp.getState();
    scheduleReminders(s, streak);
  };

  const toggle = (key: 'sound' | 'haptics' | 'reduceMotion', label: string) => (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 44 }}>
      <Text variant="bodyBold">{label}</Text>
      <Switch
        value={settings[key]}
        onValueChange={(v) => update({ [key]: v })}
        trackColor={{ true: colors.green, false: colors.line }}
        thumbColor={colors.white}
        accessibilityLabel={label}
      />
    </View>
  );

  return (
    <Screen scroll>
      <Text variant="title">Settings</Text>
      <Card style={{ alignItems: 'center' }}>
        <Text variant="bodyBold" style={{ alignSelf: 'flex-start' }}>Success target</Text>
        <Text variant="small" style={{ alignSelf: 'flex-start' }}>Gate pass mark, and how often practice drills aim for you to succeed.</Text>
        <Stepper
          label="Success target"
          value={Math.round(settings.successTarget * 100)}
          min={70}
          max={100}
          step={5}
          format={(v) => `${v}%`}
          onChange={(v) => update({ successTarget: v / 100 })}
        />
      </Card>
      <Card style={{ gap: space.md }}>
        <Text variant="bodyBold">Reminders</Text>
        <ReminderRow label="Morning" value={settings.reminders.morning} fallback="08:00" range={['05:00', '12:00']} onChange={(v) => setReminders({ ...settings.reminders, morning: v })} />
        <ReminderRow label="Evening" value={settings.reminders.evening} fallback="20:00" range={['15:00', '23:45']} onChange={(v) => setReminders({ ...settings.reminders, evening: v })} />
      </Card>
      <Card>
        {toggle('sound', 'Sound')}
        {toggle('haptics', 'Haptics')}
        {toggle('reduceMotion', 'Reduce motion')}
      </Card>
      <Button
        kind="secondary"
        label="Reset progress"
        onPress={() =>
          Alert.alert('Reset all progress?', 'Streak, stashes, gates, acorns and baseline will be wiped. Settings stay. This cannot be undone.', [
            { text: 'Cancel', style: 'cancel' },
            {
              text: 'Reset',
              style: 'destructive',
              onPress: () => {
                useApp.getState().resetProgress();
                const { settings: s, streak } = useApp.getState();
                scheduleReminders(s, streak);
                router.replace('/');
              },
            },
          ])
        }
      />
      <Text variant="small" style={{ textAlign: 'center' }}>Okere keeps everything on this device.</Text>
    </Screen>
  );
}
