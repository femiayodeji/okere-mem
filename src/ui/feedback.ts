// Haptics and sound, gated by settings. Sound is wired but ships with no assets
// in v1, so play() no-ops until entries are added to SOUNDS (CC0/CC-BY/self-made only,
// recorded in assets/manifest.json).
import * as Haptics from 'expo-haptics';
import { createAudioPlayer, type AudioSource } from 'expo-audio';
import { useApp } from '@/features/store';

export type SoundName = 'correct' | 'miss' | 'celebrate' | 'tap';
const SOUNDS: Partial<Record<SoundName, AudioSource>> = {};

function playSound(name: SoundName) {
  const src = SOUNDS[name];
  if (!src) return;
  try {
    const p = createAudioPlayer(src);
    p.play();
    setTimeout(() => p.remove(), 3000);
  } catch {
    // never let a sound failure break a drill
  }
}

export function useFeedback() {
  const { haptics, sound } = useApp((s) => s.settings);
  return {
    correct() {
      if (haptics) Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      if (sound) playSound('correct');
    },
    miss() {
      if (haptics) Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(() => {});
      if (sound) playSound('miss');
    },
    celebrate() {
      if (haptics) Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      if (sound) playSound('celebrate');
    },
    tap() {
      if (haptics) Haptics.selectionAsync().catch(() => {});
    },
  };
}
