import { useState } from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';
import { useApp } from '@/features/store';
import { requestReminderPermission, scheduleReminders } from '@/features/reminders';
import { ReminderRow } from '@/features/settings/ReminderRow';
import { Button, Card, Enter, Logo, Okere, Screen, Stepper, Text, space } from '@/ui';

type Step = 'hello' | 'target' | 'reminders' | 'baseline';

export default function Onboarding() {
  const settings = useApp((s) => s.settings);
  const update = useApp((s) => s.updateSettings);
  const [step, setStep] = useState<Step>('hello');

  const finish = async (takeBaseline: boolean) => {
    update({ onboarded: true });
    const { settings: s, streak } = useApp.getState();
    scheduleReminders(s, streak);
    if (takeBaseline) router.replace('/baseline');
    else router.replace('/');
  };

  if (step === 'hello')
    return (
      <Screen footer={<Button label="Nice to meet you" onPress={() => setStep('target')} />}>
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: space.md }}>
          <Logo width={240} />
          <Enter><Okere state="idle" size={190} /></Enter>
          <Text variant="title">Hi, I'm Okere.</Text>
          <Text style={{ textAlign: 'center' }}>
            I stash thousands of nuts and find every one. I'll teach you the tricks memory champions use, one small daily session at a time.
          </Text>
          <Text variant="small" style={{ textAlign: 'center' }}>
            You'll get faster at the techniques you train. Ten minutes a day.
          </Text>
        </View>
      </Screen>
    );

  if (step === 'target')
    return (
      <Screen footer={<Button label="Sounds right" onPress={() => setStep('reminders')} />}>
        <Okere state="curious" size={110} />
        <Text variant="title">Pick your success target</Text>
        <Text>
          This is the one difficulty setting. Drills adapt so you hit it about this often, and it's the pass mark for each gate. 80% is a good start.
        </Text>
        <Card style={{ alignItems: 'center' }}>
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
        <Text variant="small">You can change it any time in Settings.</Text>
      </Screen>
    );

  if (step === 'reminders')
    return (
      <Screen
        scroll
        footer={
          <Button
            label="Continue"
            onPress={async () => {
              const { reminders } = useApp.getState().settings;
              if (reminders.morning || reminders.evening) await requestReminderPermission();
              setStep('baseline');
            }}
          />
        }
      >
        <Okere state="sleepy" size={110} />
        <Text variant="title">When should I nudge you?</Text>
        <Text>At most two reminders a day. No guilt trips, promise.</Text>
        <Card style={{ gap: space.md }}>
          <ReminderRow label="Morning" value={settings.reminders.morning} fallback="08:00" range={['05:00', '12:00']} onChange={(v) => update({ reminders: { ...settings.reminders, morning: v } })} />
          <ReminderRow label="Evening" value={settings.reminders.evening} fallback="20:00" range={['15:00', '23:45']} onChange={(v) => update({ reminders: { ...settings.reminders, evening: v } })} />
        </Card>
      </Screen>
    );

  return (
    <Screen
      footer={
        <>
          <Button label="Take the baseline (1 min)" onPress={() => finish(true)} />
          <Button kind="ghost" label="Later" onPress={() => finish(false)} />
        </>
      }
    >
      <View style={{ flex: 1, justifyContent: 'center', gap: space.md }}>
        <Okere state="thinking" size={130} />
        <Text variant="title">A quick baseline?</Text>
        <Text>
          Five words, no tricks. It shows where you start, so later you can see what the techniques add. Do well enough and you can skip the Foundations lessons.
        </Text>
      </View>
    </Screen>
  );
}
