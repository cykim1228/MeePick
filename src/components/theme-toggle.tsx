import { Pressable, StyleSheet, useColorScheme as useSystemColorScheme } from 'react-native';

import { Icon } from '@/components/icon';
import { Radius, TouchTarget } from '@/constants/theme';
import { setThemeChoice } from '@/hooks/theme-preference';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useTheme } from '@/hooks/use-theme';

/**
 * 테마 바꾸기 버튼. 지금 테마의 반대쪽 그림(밝을 때 달, 어두울 때 해)을 보여준다.
 * 기기 설정과 같은 쪽을 고르면 저장을 지워, 다시 기기 설정을 따라가게 한다.
 */
export function ThemeToggle() {
  const c = useTheme();
  const isDark = useColorScheme() === 'dark';
  const system = useSystemColorScheme() === 'dark' ? 'dark' : 'light';
  const next = isDark ? 'light' : 'dark';
  const label = isDark ? '밝은 테마로 바꾸기' : '어두운 테마로 바꾸기';

  return (
    <Pressable
      onPress={() => setThemeChoice(next === system ? null : next)}
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={(TouchTarget.min - SIZE) / 2}
      style={({ pressed }) => [styles.button, { borderColor: c.border }, pressed && styles.pressed]}>
      <Icon name={isDark ? 'sun' : 'moon'} size={16} color={c.textSecondary} />
    </Pressable>
  );
}

const SIZE = 32;
const styles = StyleSheet.create({
  button: {
    width: SIZE,
    height: SIZE,
    flexShrink: 0,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: Radius.full,
  },
  pressed: { opacity: 0.6 },
});
