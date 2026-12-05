import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Radius, Spacing, Typography } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useBreakpoint } from '@/hooks/use-breakpoint';
import { useType } from '@/hooks/use-type';

type Props = {
  label: string;
  selected?: boolean;
  /** 이 칩을 눌렀을 때 남는 결과 수. 0건이 될 칩을 누르기 전에 알 수 있어야 한다. */
  count?: number;
  disabled?: boolean;
  /** sm은 목록 바로 위의 보조 동작(초기화·룰렛)용 — 필터 칩보다 한 단계 낮다. */
  size?: 'md' | 'sm';
  onPress: () => void;
};

export function Chip({ label, selected = false, count, disabled = false, size = 'md', onPress }: Props) {
  const c = useTheme();
  // 칩은 앱 전체에서 가장 많이 쓰이는 요소라, 여기 크기가 화면 밀도를 좌우한다.
  const t = useType();
  // 폰에서는 알약 자체도 함께 줄인다 — 글자만 줄이면 여백만 커진 이상한 비율이 된다.
  // 태블릿·데스크탑은 여럿이 팔 길이에서 함께 보므로 큰 크기를 유지한다.
  const phone = useBreakpoint() === 'compact';
  const dimmed = disabled || count === 0;

  return (
    <Pressable
      onPress={onPress}
      disabled={dimmed}
      accessibilityRole="button"
      // 라벨과 개수가 별도 Text로 나뉘어 있어 이름이 "파티43"처럼 붙어 읽힌다.
      accessibilityLabel={count === undefined ? label : `${label}, ${count}개`}
      accessibilityState={{ selected, disabled: dimmed }}
      style={({ pressed }) => [
        styles.chip,
        phone && styles.chipCompact,
        size === 'sm' && styles.chipSmall,
        {
          backgroundColor: selected ? c.accent : c.backgroundElement,
          borderColor: selected ? c.accent : c.border,
          opacity: dimmed ? 0.4 : pressed ? 0.75 : 1,
        },
      ]}>
      <Text
        style={[
          styles.label,
          size === 'sm' ? t.caption : t.body,
          { fontWeight: '600', color: selected ? c.onAccent : c.text },
        ]}>
        {label}
      </Text>
      {count !== undefined && (
        <View
          style={[
            styles.count,
            phone && styles.countCompact,
            { backgroundColor: selected ? c.onAccent : c.background },
          ]}>
          <Text style={[styles.countText, t.caption, { color: selected ? c.accent : c.textSecondary }]}>
            {count}
          </Text>
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chipCompact: { minHeight: 38, paddingHorizontal: Spacing.two, gap: Spacing.one },
  chipSmall: { minHeight: 36, paddingHorizontal: Spacing.three, gap: Spacing.one },
  countCompact: { minWidth: 20, paddingHorizontal: 3 },
  chip: {
    // 손가락 최소선(44)보다 살짝 크게. 56이면 조건 세 줄만으로 화면 1/4을 먹는다.
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    paddingHorizontal: Spacing.three,
    borderRadius: Radius.full,
    borderWidth: 1,
  },
  label: { ...Typography.body, fontWeight: '600' },
  count: {
    minWidth: 26,
    paddingHorizontal: Spacing.one,
    paddingVertical: 1,
    borderRadius: Radius.full,
    alignItems: 'center',
  },
  countText: { ...Typography.caption },
});

/** 화면 상단 등에서 쓰는 설명 배지. 누를 수 없다. */
export function Badge({ label, color }: { label: string; color: string }) {
  return (
    <View style={[badgeStyles.badge, { backgroundColor: `${color}1F` }]}>
      <Text style={[badgeStyles.text, { color }]}>{label}</Text>
    </View>
  );
}

const badgeStyles = StyleSheet.create({
  badge: {
    paddingHorizontal: Spacing.two,
    paddingVertical: 2,
    borderRadius: Radius.full,
  },
  text: { ...Typography.caption, fontWeight: '600' },
});
