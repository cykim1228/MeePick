import { usePathname } from 'expo-router';
import Head from 'expo-router/head';
import { Tabs, TabList, TabTrigger, TabSlot, TabTriggerSlotProps, TabListProps } from 'expo-router/ui';
import { useEffect } from 'react';
import { Image, Pressable, View, StyleSheet, Text } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Avatar } from '@/components/avatar';
import { Icon, type IconName } from '@/components/icon';
import { ThemeToggle } from '@/components/theme-toggle';
import { openZzanService } from '@/components/zzan-services';
import { Radius, Spacing, TouchTarget, Typography } from '@/constants/theme';
import { refreshActivity, useUnread } from '@/features/community/activity';
import { useMyProfile } from '@/features/community/hooks';
import { refreshInboxIfOld, useInbox } from '@/features/community/notifications';
import { useBreakpoint } from '@/hooks/use-breakpoint';
import { useTheme } from '@/hooks/use-theme';

/**
 * 웹 내비게이션.
 *
 * 데스크탑은 상단 바, 폰·태블릿은 **하단 바**다. 손에 들고 쓰는 화면에서 상단 탭은
 * 엄지가 닿지 않는다 — 모바일 앱들이 하단을 쓰는 이유이며, 태블릿 가로 거치에서도
 * 아래쪽이 훨씬 가깝다. 마우스를 쓰는 데스크탑에서는 거리가 무의미하므로 상단이 낫다.
 *
 * 네이티브에서는 app-tabs.tsx의 NativeTabs가 쓰이므로 이 파일은 웹에만 영향을 준다.
 */
type TabDef = {
  name: string;
  href: string;
  label: string;
  icon: IconName;
  /**
   * 폰 하단 바에 누구에게 보이는지. 하단 바는 다섯 칸을 넘기지 않는다 —
   * 칸이 많으면 아이콘이 작아지고 글자가 붙어 오탭이 잦다.
   * 'member'는 회원에게만, 'visitor'는 로그인 전에만, 'both'는 모두에게, 'none'은 넓은 화면에서만.
   */
  phone: 'both' | 'member' | 'visitor' | 'none';
  /** 회원만 열 수 있는 화면(모임 글·사진). 로그인 전에는 어느 바에서도 감춘다 — 들어가 봐야 잠긴 문뿐이다. */
  membersOnly?: boolean;
  /** 바에는 절대 안 보이지만 이동은 되는 화면(관리 등). 트리거를 빼면 그 경로가 죽는다. */
  offBar?: boolean;
};

/**
 * 탭 구성.
 *
 * '게임'이 맨 앞이다 — 이 앱이 존재하는 이유이고, 로그인 없이도 바로 쓸 수 있다.
 * 로그인 전 폰: 게임 · 위시 · 기록 · 전당 · 로그인 (잠긴 피드·일정은 아예 보이지 않는다)
 * 회원 폰:     게임 · 일정 · 피드 · 기록 · 프로필 (위시·전당은 프로필과 기록 화면에서 들어간다)
 * 넓은 화면은 가로가 남으므로 열 수 있는 것을 전부 보여준다.
 */
const TABS: TabDef[] = [
  { name: 'home', href: '/', label: '게임', icon: 'dice', phone: 'both' },
  { name: 'meetups', href: '/meetups', label: '일정', icon: 'calendar', phone: 'member', membersOnly: true },
  { name: 'feed', href: '/feed', label: '피드', icon: 'home', phone: 'member', membersOnly: true },
  { name: 'wishlist', href: '/wishlist', label: '위시', icon: 'star', phone: 'visitor' },
  { name: 'history', href: '/history', label: '기록', icon: 'list', phone: 'both' },
  { name: 'hall-of-fame', href: '/hall-of-fame', label: '전당', icon: 'trophy', phone: 'visitor' },
  // 프로필도 그냥 탭이다 — 팝업으로 띄우면 하단 바가 덮여 다른 탭으로 바로 못 간다.
  // 로그인 전에는 '로그인' 탭이 된다.
  { name: 'profile', href: '/profile', label: '프로필', icon: 'user', phone: 'both' },
  // 예전 '목록' 화면. 게임 화면과 같은 일을 해서 합쳤다. 옛 주소로 들어오면 게임 화면으로 보낸다.
  { name: 'explore', href: '/explore', label: '목록', icon: 'grid', phone: 'none', offBar: true },
  // 관리 화면은 프로필의 메뉴로만 들어간다 — 모임장 한 명 때문에 모두의 바를 늘릴 이유가 없다.
  { name: 'admin-users', href: '/admin-users', label: '사용자 관리', icon: 'user', phone: 'none', offBar: true },
  { name: 'admin-posts', href: '/admin-posts', label: '피드 관리', icon: 'list', phone: 'none', offBar: true },
  // 초대 링크가 도착하는 곳. 바에는 없지만 등록은 해야 그 주소로 들어올 수 있다.
  { name: 'join', href: '/join', label: '초대', icon: 'user', phone: 'none', offBar: true },
  // 다른 회원 프로필. 사람을 누르면 들어온다.
  { name: 'member', href: '/member', label: '회원', icon: 'user', phone: 'none', offBar: true },
  // 글 하나. 프로필 격자에서 글을 누르면 들어온다.
  { name: 'post', href: '/post', label: '글', icon: 'message', phone: 'none', offBar: true },
  // 모임 하나. 일정 카드·달력·알림에서 들어온다.
  { name: 'meetup', href: '/meetup', label: '모임', icon: 'calendar', phone: 'none', offBar: true },
  // 알림함. 피드 위의 종에서 들어온다.
  { name: 'notifications', href: '/notifications', label: '알림', icon: 'bell', phone: 'none', offBar: true },
];

/**
 * 탭 제목. 비워 두면 브라우저 탭과 검색 결과에 주소가 그대로 뜬다.
 * 경로는 `/explore`처럼 앞 한 칸만 본다 — `/member?id=…` 같은 화면도 같은 이름을 쓴다.
 */
const PAGE_TITLES: Record<string, string> = {
  '': '오늘 뭐 할까',
  explore: '오늘 뭐 할까',
  wishlist: '위시리스트',
  history: '플레이 기록',
  'hall-of-fame': '명예의 전당',
  feed: '모임 피드',
  meetups: '모임 일정',
  meetup: '모임',
  profile: '프로필',
  member: '회원',
  post: '글',
  notifications: '알림',
  join: '초대',
};

export default function AppTabs() {
  const atBottom = useBreakpoint() !== 'expanded';
  const { isMember } = useMyProfile();
  const unread = useUnread(isMember);
  // 새 알림이 있으면 피드 탭에도 점을 붙인다 — 종은 피드 화면 안에 있어서, 다른 탭에 있으면 안 보인다.
  const inbox = useInbox(isMember);
  // 화면을 옮길 때마다 다시 확인한다. 주기적으로 폴링하면 배터리만 먹는다 —
  // 어차피 점을 보는 순간은 사람이 앱을 만지고 있을 때다.
  const pathname = usePathname();
  useEffect(() => {
    if (!isMember) return;
    void refreshActivity();
    // '모임 하루 전'처럼 시간이 흘러야 생기는 알림은 활동 시각으로 못 잡는다.
    refreshInboxIfOld();
  }, [pathname, isMember]);

  // 감추는 탭도 TabList에는 남긴다 — 트리거를 빼면 그 경로로 이동할 수 없다.
  // 프로필의 '모든 메뉴'가 그 경로들을 열어야 하므로 등록은 유지하고 표시만 끈다.
  const triggers = TABS.map((t) => (
    // href는 생성된 라우트 타입이라 문자열 배열에서 오면 좁혀지지 않는다.
    <TabTrigger key={t.name} name={t.name} href={t.href as '/feed'} asChild>
      <TabButton
        icon={t.icon}
        hidden={
          t.offBar ||
          (t.membersOnly && !isMember) ||
          (atBottom && !(t.phone === 'both' || t.phone === (isMember ? 'member' : 'visitor')))
        }
        unread={
          t.name === 'feed'
            ? unread.feed || inbox.hasUnread
            : t.name === 'meetups'
              ? unread.meetups
              : false
        }>
        {t.name === 'profile' && !isMember ? '로그인' : t.label}
      </TabButton>
    </TabTrigger>
  ));

  // TabList와 TabSlot의 **순서**가 바의 위치를 정한다. 순서만 바꾸면 같은 트리거를 재사용할 수 있다.
  // 뒤로는 '왔던 탭'으로 간다. 기본값(firstRoute)이면 일정에서 회원 프로필을 열고 뒤로를 눌러도 피드로 떨어진다.
  const pageTitle = PAGE_TITLES[pathname.split('/')[1] ?? ''];

  return (
    <Tabs style={styles.tabs} options={{ backBehavior: 'history' }}>
      <Head>
        <title>{pageTitle ? `${pageTitle} — 미픽` : '미픽'}</title>
      </Head>
      {atBottom ? (
        <>
          <MobileHeader />
          <TabSlot style={styles.slot} />
          <TabList asChild>
            <BottomBar>{triggers}</BottomBar>
          </TabList>
        </>
      ) : (
        <>
          <TabList asChild>
            <TopBar>{triggers}</TopBar>
          </TabList>
          <TabSlot style={styles.slot} />
        </>
      )}
    </Tabs>
  );
}

export function TabButton({
  children,
  isFocused,
  icon,
  hidden,
  unread,
  ...props
}: TabTriggerSlotProps & { icon?: IconName; hidden?: boolean; unread?: boolean }) {
  const c = useTheme();
  const atBottom = useBreakpoint() !== 'expanded';
  const { profile } = useMyProfile();

  if (hidden) return <Pressable {...props} style={styles.hidden} />;

  // 프로필 탭은 아이콘 대신 내 사진을 쓴다 — SNS의 표준이고, 로그인 상태가 한눈에 보인다.
  const isProfile = icon === 'user';

  if (atBottom) {
    // 하단 바는 아이콘 위·글자 아래. 고른 탭은 아이콘 뒤에 옅은 알약을 깔고 글자를 강조색으로 칠한다.
    // 예전에는 '게임'만 늘 색 동그라미였는데, 맨 앞으로 옮기면서 모든 탭을 같은 모양으로 맞췄다.
    const tint = isFocused ? c.accent : c.textSecondary;
    return (
      <Pressable {...props} style={({ pressed }) => [styles.bottomItem, pressed && styles.pressed]}>
        <View style={[styles.mainTab, isFocused && { backgroundColor: `${c.accent}26` }]}>
          {isProfile && profile ? (
            <Avatar profile={profile} size={22} />
          ) : (
            icon && <Icon name={icon} size={22} color={tint} />
          )}
          {/* 안 읽은 것이 있다는 점. 숫자를 세지 않는다 — 몇 개인지가 아니라
              "뭔가 있다"만 알면 들어와 보게 된다. */}
          {unread && <View style={[styles.dot, { backgroundColor: c.accent, borderColor: c.background }]} />}
        </View>
        <Text style={[styles.bottomLabel, { color: tint, fontWeight: isFocused ? '700' : '600' }]} numberOfLines={1}>
          {children}
        </Text>
      </Pressable>
    );
  }

  return (
    <Pressable {...props} style={({ pressed }) => [pressed && styles.pressed]}>
      <View style={[styles.tabButton, { backgroundColor: isFocused ? c.accent : 'transparent' }]}>
        <View>
          {isProfile && profile ? (
            <Avatar profile={profile} size={20} />
          ) : (
            icon && <Icon name={icon} size={18} color={isFocused ? c.onAccent : c.textSecondary} />
          )}
          {unread && (
            <View
              style={[
                styles.dot,
                { backgroundColor: isFocused ? c.onAccent : c.accent, borderColor: isFocused ? c.accent : c.background },
              ]}
            />
          )}
        </View>
        <Text style={[styles.tabLabel, { color: isFocused ? c.onAccent : c.textSecondary }]}>
          {children}
        </Text>
      </View>
    </Pressable>
  );
}

function MobileHeader() {
  const c = useTheme();
  return (
    <View style={[styles.mobileHeader, { backgroundColor: c.background, borderBottomColor: c.border }]}>
      <Image source={require('../../assets/images/favicon.png')} style={styles.mobileLogo} />
      <Text style={[styles.mobileName, { color: c.text }]}>미픽</Text>
      <ThemeToggle />
      <Pressable
        onPress={() => openZzanService()}
        accessibilityRole="link"
        style={({ pressed }) => [
          styles.hubLink,
          { height: 36, backgroundColor: c.backgroundElement, borderColor: c.border },
          pressed && styles.pressed,
        ]}>
        <Text style={[styles.hubLinkLabel, { color: c.text }]} numberOfLines={1}>
          짠짠의 다른 서비스 →
        </Text>
      </Pressable>
    </View>
  );
}

export function TopBar(props: TabListProps) {
  const c = useTheme();
  return (
    <View
      {...props}
      style={[styles.bar, { backgroundColor: c.background, borderBottomColor: c.border }]}>
      <Text style={[styles.brand, { color: c.accent }]} numberOfLines={1}>
        MeePick
      </Text>
      {/* 짠허브(짠짠 서비스 모음)로 가는 링크 — 모여락·짠내항공 상단에 있는 것과 같다. */}
      <Pressable
        onPress={() => openZzanService()}
        accessibilityRole="link"
        style={({ pressed }) => [styles.hubLink, { borderColor: c.border }, pressed && styles.pressed]}>
        <Text style={[styles.hubLinkLabel, { color: c.textSecondary }]} numberOfLines={1}>
          짠짠의 다른 서비스 →
        </Text>
      </Pressable>
      <ThemeToggle />
      <View style={styles.tabGroup}>{props.children}</View>
    </View>
  );
}

export function BottomBar(props: TabListProps) {
  const c = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <View
      {...props}
      style={[
        styles.bottomBar,
        {
          backgroundColor: c.background,
          borderTopColor: c.border,
          // 홈 인디케이터·제스처 영역만큼 띄운다. 안 띄우면 마지막 탭이 눌리지 않는다.
          paddingBottom: insets.bottom,
        },
      ]}>
      {props.children}
    </View>
  );
}

const styles = StyleSheet.create({
  tabs: { flex: 1 },
  slot: { flex: 1 },
  mobileHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  mobileLogo: { width: 32, height: 32, flexShrink: 0 },
  mobileName: { fontSize: 16, fontWeight: '700', marginRight: 'auto' },

  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    height: 64,
    paddingHorizontal: Spacing.four,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  // 탭이 많아 폭이 모자라면 이름이 아니라 옆의 허브 링크가 줄어든다.
  brand: { ...Typography.subtitle, letterSpacing: 0.3, flexShrink: 0 },
  // 로고 바로 오른쪽에 붙고, 남는 폭은 이 뒤로 밀어 탭을 오른쪽 끝에 둔다.
  hubLink: {
    flexShrink: 1,
    minWidth: 0,
    justifyContent: 'center',
    height: 32,
    paddingHorizontal: Spacing.three,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: Radius.full,
  },
  hubLinkLabel: { ...Typography.caption, fontWeight: '600' },
  tabGroup: { flexDirection: 'row', gap: Spacing.one, marginLeft: 'auto' },
  tabButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.one,
    minHeight: TouchTarget.min,
    paddingHorizontal: Spacing.three,
    borderRadius: Radius.full,
  },
  tabLabel: { ...Typography.body, fontWeight: '600' },

  bottomBar: {
    flexDirection: 'row',
    alignItems: 'stretch',
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  bottomItem: {
    flex: 1,
    minHeight: 52,
    paddingVertical: Spacing.one,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
  },
  mainTab: {
    width: 48,
    height: 30,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: Radius.full,
  },
  bottomLabel: { fontSize: 11, lineHeight: 14, fontWeight: '600' },
  dot: {
    position: 'absolute',
    top: 1,
    right: 10,
    width: 9,
    height: 9,
    borderRadius: 5,
    borderWidth: 1.5,
  },
  hidden: { display: 'none' },
  pressed: { opacity: 0.6 },
});
