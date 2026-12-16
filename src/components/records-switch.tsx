import { useRouter } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { Segmented } from '@/components/segmented';
import { Spacing } from '@/constants/theme';

type Page = 'history' | 'hall-of-fame';

const OPTIONS: { key: Page; label: string }[] = [
  { key: 'history', label: '판 기록' },
  { key: 'hall-of-fame', label: '명예의 전당' },
];

/**
 * 기록과 전당을 오가는 스위치.
 *
 * 둘은 같은 판들을 다르게 보는 화면이다 — 날짜순으로 보느냐, 사람별로 모아 보느냐.
 * 회원의 폰 하단 바에는 '기록'만 있어서, 전당으로 가는 길을 기록 화면 맨 위에 둔다.
 */
export function RecordsSwitch({ current }: { current: Page }) {
  const router = useRouter();
  return (
    <View style={styles.wrap}>
      <Segmented
        accessibilityLabel="기록 보기 방식"
        options={OPTIONS}
        value={current}
        onChange={(next) => {
          if (next !== current) router.replace(next === 'history' ? '/history' : '/hall-of-fame');
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { paddingBottom: Spacing.three },
});
