import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Radius, Shadow, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useType } from '@/hooks/use-type';

/**
 * 여럿 중 **하나만** 고르는 스위치(정렬·보기 방식).
 *
 * 필터 칩과 같은 모양으로 두면 "여러 개 켤 수 있는 것"과 "하나만 켜지는 것"이 구분되지 않는다.
 * 회색 홈 안에서 흰 알약이 옮겨 다니는 모양이면 눌러 보지 않아도 하나만 켜진다는 걸 안다.
 * 칩보다 낮아서(36) 목록 바로 위에 두어도 자리를 덜 먹는다.
 */
export function Segmented<T extends string>({
  options,
  value,
  onChange,
  accessibilityLabel,
}: {
  options: { key: T; label: string }[];
  value: T;
  onChange: (next: T) => void;
  accessibilityLabel?: string;
}) {
  const c = useTheme();
  const t = useType();

  return (
    // 폰에서는 넘치면 옆으로 민다 — 줄을 바꾸면 홈이 두 줄이 되어 스위치로 안 보인다.
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={styles.scroll}
      accessibilityLabel={accessibilityLabel}>
      <View style={[styles.track, { backgroundColor: c.backgroundSelected }]}>
        {options.map((o) => {
          const on = o.key === value;
          return (
            <Pressable
              key={o.key}
              onPress={() => onChange(o.key)}
              accessibilityRole="button"
              accessibilityState={{ selected: on }}
              style={({ pressed }) => [
                styles.item,
                on && [Shadow.card, { backgroundColor: c.backgroundElement }],
                pressed && !on && styles.pressed,
              ]}>
              <Text
                style={[t.caption, { color: on ? c.text : c.textSecondary, fontWeight: on ? '700' : '600' }]}
                numberOfLines={1}>
                {o.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  // 내용만큼만 차지한다. flexGrow를 주면 옆의 개수·버튼을 밀어낸다.
  scroll: { flexGrow: 0, flexShrink: 1 },
  track: { flexDirection: 'row', gap: 2, padding: 3, borderRadius: Radius.full },
  item: {
    minHeight: 36,
    justifyContent: 'center',
    paddingHorizontal: Spacing.three,
    borderRadius: Radius.full,
  },
  pressed: { opacity: 0.6 },
});
