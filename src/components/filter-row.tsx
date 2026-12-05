import type { PropsWithChildren } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Spacing, Typography } from '@/constants/theme';
import { useBreakpoint } from '@/hooks/use-breakpoint';
import { useTheme } from '@/hooks/use-theme';

/**
 * 필터 한 축 — 이름표와 칩 줄.
 *
 * 넓은 화면에서는 이름표를 왼쪽에 세운다. 위에 얹으면 축마다 한 줄씩 더 먹어
 * 조건 세 개에 여섯 줄이 되고, 정작 게임 목록이 화면 밖으로 밀린다.
 * 폰은 가로가 모자라므로 이름표를 위에 둔다.
 */
export function FilterRow({ label, children }: PropsWithChildren<{ label: string }>) {
  const c = useTheme();
  const phone = useBreakpoint() === 'compact';

  return (
    <View style={phone ? styles.stack : styles.row}>
      <Text style={[styles.label, !phone && styles.labelSide, { color: c.textSecondary }]}>{label}</Text>
      <View style={styles.body}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  stack: { gap: Spacing.one },
  row: { flexDirection: 'row', alignItems: 'flex-start', gap: Spacing.two },
  label: { ...Typography.label },
  // 칩 한 줄의 세로 가운데에 오도록 내린다(칩 높이 48 기준).
  labelSide: { width: 64, lineHeight: 48 },
  // minWidth: 0 이 없으면 칩 줄이 제 내용 폭 아래로 줄지 않아 카드 밖으로 삐져나간다.
  body: { flex: 1, minWidth: 0 },
});
