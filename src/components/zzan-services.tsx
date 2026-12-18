import { Linking, Platform, Pressable, StyleSheet, Text, View } from 'react-native';

import { ThemeToggle } from '@/components/theme-toggle';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useType } from '@/hooks/use-type';

/** 짠짠이 만든 서비스 모음(짠허브)과 형제 서비스 주소. 미픽도 그 아래 `/meepick`으로 열린다. */
export const ZZAN_HUB_URL = 'https://zzanzzan.vercel.app';
const ZZAN_SERVICES = [
  { name: '짠허브', description: '짠짠 서비스 모음', href: `${ZZAN_HUB_URL}/` },
  { name: '모여락', description: '약속 잡기', href: `${ZZAN_HUB_URL}/moyeorock` },
  { name: '짠내항공', description: '가까운 해외 항공권 최저가', href: `${ZZAN_HUB_URL}/zzannae-air/` },
  { name: '미픽', description: '보드게임 기록', href: `${ZZAN_HUB_URL}/meepick` },
  { name: '짠딜', description: '핫딜 모아 보기', href: `${ZZAN_HUB_URL}/zzandeal/` },
] as const;

export function openZzanService(href = `${ZZAN_HUB_URL}/`) {
  if (Platform.OS === 'web') {
    window.location.assign(href);
  } else {
    void Linking.openURL(href);
  }
}

/**
 * 짠짠 서비스 사이트맵 — 짠허브와 형제 서비스로 가는 길.
 * 모여락·짠내항공의 푸터에 있는 것과 같은 구성이다. 이 앱에는 푸터가 없어 프로필 맨 아래와
 * 로그인 안내 화면에 둔다.
 */
export function ZzanServices() {
  const c = useTheme();
  const t = useType();

  return (
    <View style={styles.root} accessibilityRole="summary" accessibilityLabel="짠짠 서비스">
      <Text style={[t.body, styles.title, { color: c.text }]}>
        미픽은 <Text style={{ color: c.accent }}>짠허브</Text>의 서비스예요
      </Text>
      <Text style={[t.caption, styles.sub, { color: c.textSecondary }]}>
        짠허브의 다른 서비스도 구경해 보세요.
      </Text>
      <View style={styles.links}>
        {ZZAN_SERVICES.map((service) => (
          <Pressable
            key={service.name}
            onPress={() => openZzanService(service.href)}
            accessibilityRole="link"
            accessibilityLabel={`${service.name} — ${service.description}`}
            style={({ pressed }) => [
              styles.link,
              { borderColor: c.border, backgroundColor: c.backgroundElement, opacity: pressed ? 0.6 : 1 },
            ]}>
            <Text style={[t.caption, styles.linkName, { color: c.text }]}>{service.name}</Text>
            <Text style={[t.caption, { color: c.textSecondary }]}>{service.description}</Text>
          </Pressable>
        ))}
        {Platform.OS !== 'web' && <ThemeToggle />}
      </View>
      <Text style={[t.caption, styles.sub, { color: c.textSecondary }]}>
        © 2026 ZZANZZAN. Licensed under{' '}
        <Text
          accessibilityRole="link"
          onPress={() => openZzanService('https://creativecommons.org/licenses/by/4.0/deed.ko')}
          style={{ textDecorationLine: 'underline' }}>
          CC BY 4.0
        </Text>
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { alignItems: 'center', gap: Spacing.one, paddingVertical: Spacing.three },
  title: { fontWeight: '700', textAlign: 'center' },
  sub: { textAlign: 'center' },
  links: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    alignItems: 'center',
    gap: Spacing.two,
    marginTop: Spacing.two,
  },
  link: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.one,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: Radius.full,
  },
  linkName: { fontWeight: '700' },
});
