import { useEffect, useState } from 'react';
import { AppState } from 'react-native';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import {
  useFonts,
  Nunito_400Regular,
  Nunito_600SemiBold,
  Nunito_700Bold,
  Nunito_800ExtraBold,
  Nunito_900Black,
} from '@expo-google-fonts/nunito';
import { useApp } from '@/features/store';
import { configureNotificationHandler, scheduleReminders } from '@/features/reminders';
import { colors } from '@/ui/theme';

configureNotificationHandler();

export default function RootLayout() {
  const [fontsLoaded] = useFonts({ Nunito_400Regular, Nunito_600SemiBold, Nunito_700Bold, Nunito_800ExtraBold, Nunito_900Black });
  const hydrated = useApp((s) => s.hydrated);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    try {
      useApp.getState().hydrate();
      const { settings, streak } = useApp.getState();
      if (settings.onboarded) scheduleReminders(settings, streak);
    } catch (e) {
      setError(e as Error);
    }
    // Refresh reminder copy when the app comes back to the foreground.
    const sub = AppState.addEventListener('change', (s) => {
      if (s !== 'active') return;
      const { settings, streak } = useApp.getState();
      if (settings.onboarded) scheduleReminders(settings, streak);
    });
    return () => sub.remove();
  }, []);

  if (error) throw error;
  if (!fontsLoaded || !hydrated) return null;

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <StatusBar style="dark" />
        <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.bg } }}>
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="onboarding" options={{ gestureEnabled: false }} />
          <Stack.Screen name="session" options={{ gestureEnabled: false, animation: 'slide_from_bottom' }} />
          <Stack.Screen name="baseline" options={{ gestureEnabled: false }} />
        </Stack>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
