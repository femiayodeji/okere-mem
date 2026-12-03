// Local reminders only (expo-notifications). We schedule one-off notifications for
// the next 7 days so each day's copy can match the streak state (normal, missed,
// last grace day). Rescheduled on app open, settings change and after a session.
// At most 2 per day (morning + evening).
import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import { addDays, daysBetween, toLocalDate, type Settings, type StreakState } from '@/engine';
import { COPY } from '@/content';
import { pick } from './runtime';

const CHANNEL = 'reminders';
const DAYS_AHEAD = 7;

export function configureNotificationHandler() {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: false,
      shouldSetBadge: false,
    }),
  });
}

async function ensureChannel() {
  if (Platform.OS !== 'android') return;
  await Notifications.setNotificationChannelAsync(CHANNEL, {
    name: 'Daily reminders',
    importance: Notifications.AndroidImportance.DEFAULT,
  });
}

/** Ask once, gracefully. Returns whether reminders can be shown. */
export async function requestReminderPermission(): Promise<boolean> {
  try {
    await ensureChannel();
    const current = await Notifications.getPermissionsAsync();
    if (current.granted) return true;
    if (!current.canAskAgain) return false;
    const res = await Notifications.requestPermissionsAsync();
    return res.granted;
  } catch {
    return false;
  }
}

function parseTime(t: string): { h: number; m: number } | null {
  const m = /^(\d{1,2}):(\d{2})$/.exec(t);
  return m ? { h: Number(m[1]), m: Number(m[2]) } : null;
}

type Kind = 'morning' | 'evening' | 'missed' | 'lastGrace';

/** Copy for a reminder on `date`, given the streak as it stands now. */
function kindFor(slot: 'morning' | 'evening', date: string, streak: StreakState): Kind {
  if (streak.count > 0 && streak.lastCompletedDate) {
    const missedBefore = daysBetween(streak.lastCompletedDate, date) - 1;
    if (missedBefore === 2) return 'lastGrace';
    if (missedBefore === 1) return 'missed';
  }
  return slot;
}

const TITLES: Record<Kind, string> = {
  morning: 'Okere is up early',
  evening: 'Stash time',
  missed: 'Okere misses you',
  lastGrace: 'Last grace day!',
};

export async function scheduleReminders(settings: Settings, streak: StreakState, now = new Date()) {
  try {
    await Notifications.cancelAllScheduledNotificationsAsync();
    const slots = (['morning', 'evening'] as const).filter((s) => settings.reminders[s]);
    if (!slots.length) return;
    const perm = await Notifications.getPermissionsAsync();
    if (!perm.granted) return;
    await ensureChannel();
    const today = toLocalDate(now);
    const doneToday = streak.lastCompletedDate === today;
    for (let d = 0; d < DAYS_AHEAD; d++) {
      if (d === 0 && doneToday) continue;
      const date = addDays(today, d);
      for (const slot of slots) {
        const t = parseTime(settings.reminders[slot]!);
        if (!t) continue;
        const [y, mo, da] = date.split('-').map(Number);
        const when = new Date(y, mo - 1, da, t.h, t.m, 0, 0);
        if (when.getTime() <= now.getTime() + 60_000) continue;
        const kind = kindFor(slot, date, streak);
        await Notifications.scheduleNotificationAsync({
          content: { title: TITLES[kind], body: pick(COPY.notifications[kind]) },
          trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: when, channelId: CHANNEL },
        });
      }
    }
  } catch {
    // Reminders are a nicety; never crash the app over them.
  }
}
