import { DarkTheme, DefaultTheme, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect } from 'react';
import { Platform } from 'react-native';

import { AnimatedSplashOverlay } from '@/components/animated-icon';
import AppTabs from '@/components/app-tabs';
import { Onboarding } from '@/components/onboarding';
import { useColorScheme } from '@/hooks/use-color-scheme';

SplashScreen.preventAutoHideAsync();

export default function TabLayout() {
  const colorScheme = useColorScheme();
  // 웹: 문서 바탕(+html.tsx)과 브라우저 기본 요소(입력 칸 등)도 같은 테마를 쓰게 한다.
  useEffect(() => {
    if (Platform.OS === 'web') document.documentElement.dataset.theme = colorScheme === 'dark' ? 'dark' : 'light';
  }, [colorScheme]);
  return (
    <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
      <AnimatedSplashOverlay />
      <AppTabs />
      {/* 첫 안내는 어느 탭에 있든 떠야 한다 — 가입 직후 어느 화면에 떨어질지는 그때그때 다르다. */}
      <Onboarding />
    </ThemeProvider>
  );
}
