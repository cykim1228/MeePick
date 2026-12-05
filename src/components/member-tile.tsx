import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Radius, Spacing } from '@/constants/theme';
import { useBreakpoint } from '@/hooks/use-breakpoint';
import { useTheme } from '@/hooks/use-theme';
import { useType } from '@/hooks/use-type';

/**
 * 사람 한 명을 고르는 알약 — 이름 앞에 첫 글자 동그라미가 붙는다.
 *
 * 필터 칩과 같은 모양이면 "조건"과 "사람"이 한 화면에서 구분되지 않는다.
 * 사람은 얼굴 자리가 있어야 사람으로 읽히고, 고른 사람은 그 자리가 체크로 바뀌어
 * 색을 못 보는 사람도 선택 여부를 안다.
 */
export function MemberTile({
  name,
  selected,
  onPress,
  /** 관리 모드 — 고르는 대신 고치는 중임을 연필로 알린다 */
  editing = false,
}: {
  name: string;
  selected: boolean;
  onPress: () => void;
  editing?: boolean;
}) {
  const c = useTheme();
  const t = useType();
  const phone = useBreakpoint() === 'compact';
  const face = phone ? 30 : 36;

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={name}
      accessibilityState={{ selected }}
      style={({ pressed }) => [
        styles.tile,
        {
          minHeight: face + 12,
          backgroundColor: selected ? c.accent : c.backgroundElement,
          borderColor: selected ? c.accent : c.border,
          opacity: pressed ? 0.8 : 1,
        },
      ]}>
      <View
        style={[
          styles.face,
          {
            width: face,
            height: face,
            backgroundColor: selected ? c.onAccent : `${c.accent}1F`,
          },
        ]}>
        <Text style={[styles.faceText, { color: c.accent, fontSize: face * 0.44 }]}>
          {selected ? '✓' : editing ? '✎' : name.slice(0, 1)}
        </Text>
      </View>
      <Text
        style={[t.body, styles.name, { color: selected ? c.onAccent : c.text }]}
        numberOfLines={1}>
        {name}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  tile: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    paddingLeft: 6,
    paddingRight: Spacing.three,
    borderRadius: Radius.full,
    borderWidth: 1,
    maxWidth: '100%',
  },
  face: { alignItems: 'center', justifyContent: 'center', borderRadius: Radius.full },
  faceText: { fontWeight: '800' },
  name: { fontWeight: '600', flexShrink: 1 },
});
