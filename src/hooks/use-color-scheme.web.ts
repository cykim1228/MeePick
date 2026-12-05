import { useSyncExternalStore } from 'react';
import { useColorScheme as useRNColorScheme } from 'react-native';

import { useThemeChoice } from '@/hooks/theme-preference';

const noop = () => () => {};

/**
 * 화면에 쓸 테마. 사용자가 고른 값이 있으면 그것을, 없으면 기기 설정을 따른다.
 * 서버가 미리 그린 화면은 기기 설정을 모르므로 밝은 테마로 그리고, 브라우저에서 이어받은 뒤에 다시 정한다.
 */
export function useColorScheme() {
  const hasHydrated = useSyncExternalStore(
    noop,
    () => true,
    () => false,
  );
  const system = useRNColorScheme();
  const choice = useThemeChoice();
  return hasHydrated ? (choice ?? system) : 'light';
}
