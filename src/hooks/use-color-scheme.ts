import { useColorScheme as useSystemColorScheme } from 'react-native';

import { useThemeChoice } from '@/hooks/theme-preference';

/** 화면에 쓸 테마. 사용자가 고른 값이 있으면 그것을, 없으면 기기 설정을 따른다. */
export function useColorScheme() {
  const system = useSystemColorScheme();
  const choice = useThemeChoice();
  return choice ?? system;
}
