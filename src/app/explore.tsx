import { useMemo, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { CenterModal } from '@/components/center-modal';
import { Chip } from '@/components/chip';
import { ChipRow } from '@/components/chip-row';
import { FilterRow } from '@/components/filter-row';
import { GameCard } from '@/components/game-card';
import { GameDetail } from '@/components/game-detail';
import { GameForm } from '@/components/game-form';
import { Icon } from '@/components/icon';
import { SearchBar } from '@/components/search-bar';
import { Segmented } from '@/components/segmented';
import { ScreenTitle } from '@/components/screen-title';
import { EmptyView, ErrorView, LoadingView } from '@/components/state-views';
import { Radius, Spacing, TouchTarget, Typography } from '@/constants/theme';
import { useMyProfile } from '@/features/community/hooks';
import { useGames } from '@/features/games/hooks';
import { useGameLikes } from '@/features/games/likes';
import { countBy, optionCounts } from '@/features/games/recommend';
import { EMPTY_FILTER, type Game, type GameFilter, type SortKey } from '@/features/games/types';
import { useBreakpoint } from '@/hooks/use-breakpoint';
import { useGridColumns } from '@/hooks/use-grid-columns';
import { gridKey, useGridRows } from '@/hooks/use-grid-rows';
import { useTheme } from '@/hooks/use-theme';

const SORTS: { key: SortKey; label: string }[] = [
  { key: 'recommended', label: '추천순' },
  { key: 'mostLiked', label: '하트순' },
  { key: 'mostPlayed', label: '많이 한 순' },
  { key: 'longestUnplayed', label: '오랜만인 순' },
  { key: 'shortest', label: '짧은 순' },
  { key: 'easiest', label: '쉬운 순' },
];

export default function ExploreScreen() {
  const c = useTheme();
  // 게임 목록은 모임의 공용 자산이라 모임장만 고친다.
  const me = useMyProfile();
  const canEditGames = me.profile?.isAdmin ?? false;
  // 하트는 회원만 누른다. 비회원에게 버튼을 보여 주면 눌러 놓고 RLS에서 막힌다.
  const isMember = me.isMember;
  const likes = useGameLikes();
  const insets = useSafeAreaInsets();

  const [filter, setFilter] = useState<GameFilter>(EMPTY_FILTER);
  const [filterOpen, setFilterOpen] = useState(false);
  // 폰은 격자로 두면 한 화면에 네 개뿐이라, 이름으로 훑는 목록을 기본으로 한다.
  const bp = useBreakpoint();
  const phone = bp === 'compact';
  const [viewChoice, setView] = useState<'grid' | 'list' | null>(null);
  const view = viewChoice ?? (phone ? 'list' : 'grid');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  /** null = 닫힘, { game: null } = 추가, { game } = 수정 */
  const [editing, setEditing] = useState<{ game: Game | null } | null>(null);

  // 훑어보는 화면이라 추천 화면보다 카드를 조금 작게 잡아 한 눈에 더 많이 들어오게 한다.
  const grid = useGridColumns(200);
  // 목록 보기는 넓은 화면에서 두 줄로 나눈다 — 한 줄이 화면 끝까지 늘어지면 눈이 멀리 오간다.
  const columns = view === 'grid' ? grid.columns : bp === 'expanded' ? 2 : 1;
  const onLayout = grid.onLayout;

  const { all, games, loading, error, reload } = useGames(filter);
  // 마지막 줄을 빈 칸으로 메워, 남은 카드가 줄 전체로 늘어나지 않게 한다.
  const cells = useGridRows(games, columns);
  const selected = useMemo(() => all.find((g) => g.id === selectedId) ?? null, [all, selectedId]);

  const categories = useMemo(() => countBy(all, 'categories').map(([v]) => v), [all]);
  const themesAll = useMemo(() => countBy(all, 'themes').map(([v]) => v), [all]);
  const mechanicsAll = useMemo(() => countBy(all, 'mechanics').map(([v]) => v), [all]);

  const categoryCounts = useMemo(
    () => optionCounts(all, filter, 'categories', categories),
    [all, filter, categories]
  );
  const themeCounts = useMemo(
    () => optionCounts(all, filter, 'themes', themesAll),
    [all, filter, themesAll]
  );
  const mechanicCounts = useMemo(
    () => optionCounts(all, filter, 'mechanics', mechanicsAll),
    [all, filter, mechanicsAll]
  );

  const toggle = (key: 'categories' | 'themes' | 'mechanics', value: string) =>
    setFilter((f) => ({
      ...f,
      [key]: f[key].includes(value) ? f[key].filter((v) => v !== value) : [...f[key], value],
    }));

  const hasFilters =
    filter.categories.length > 0 ||
    filter.themes.length > 0 ||
    filter.mechanics.length > 0 ||
    filter.query.trim() !== '';

  const tagCount = filter.categories.length + filter.themes.length + filter.mechanics.length;
  const activeTags = [
    ...filter.categories.map((v) => ({ key: 'categories' as const, value: v })),
    ...filter.themes.map((v) => ({ key: 'themes' as const, value: v })),
    ...filter.mechanics.map((v) => ({ key: 'mechanics' as const, value: v })),
  ];

  const header = (
    <View style={styles.controls}>
      <ScreenTitle
        title="게임 목록"
        subtitle={
          loading
            ? '불러오는 중'
            : games.length === all.length
              ? `모임에 있는 게임 ${all.length}개`
              : `${all.length}개 중 ${games.length}개`
        }
      />

      {/* 찾기 한 줄 — 검색, 필터 열기, 보기 방식. 세 가지가 한 줄에 있어야 목록이 위로 올라온다. */}
      <View style={styles.toolbar}>
        <View style={styles.toolbarSearch}>
          <SearchBar
            value={filter.query}
            onChange={(query) => setFilter((f) => ({ ...f, query }))}
            placeholder="게임 이름 검색"
          />
        </View>
        <Pressable
          onPress={() => setFilterOpen((v) => !v)}
          accessibilityRole="button"
          accessibilityState={{ expanded: filterOpen }}
          accessibilityLabel={tagCount ? `필터, ${tagCount}개 선택됨` : '필터'}
          style={({ pressed }) => [
            styles.toolButton,
            {
              backgroundColor: filterOpen || tagCount ? c.accent : c.backgroundElement,
              borderColor: filterOpen || tagCount ? c.accent : c.border,
              opacity: pressed ? 0.8 : 1,
            },
          ]}>
          <Text
            style={[styles.toolLabel, { color: filterOpen || tagCount ? c.onAccent : c.text }]}>
            필터{tagCount ? ` ${tagCount}` : ''}
          </Text>
        </Pressable>
        <View style={[styles.viewToggle, { backgroundColor: c.backgroundSelected }]}>
          {(['grid', 'list'] as const).map((v) => (
            <Pressable
              key={v}
              onPress={() => setView(v)}
              accessibilityRole="button"
              accessibilityLabel={v === 'grid' ? '격자로 보기' : '목록으로 보기'}
              accessibilityState={{ selected: view === v }}
              style={[styles.viewButton, view === v && { backgroundColor: c.backgroundElement }]}>
              <Icon name={v} size={18} color={view === v ? c.text : c.textSecondary} />
            </Pressable>
          ))}
        </View>
      </View>

      {filterOpen ? (
        <View style={[styles.panel, { backgroundColor: c.backgroundElement, borderColor: c.border }]}>
          <FilterRow label="장르">
            <ChipRow
              items={categories.map((v) => ({
                key: v,
                label: v,
                count: categoryCounts[v],
                selected: filter.categories.includes(v),
                onPress: () => toggle('categories', v),
              }))}
            />
          </FilterRow>
          <FilterRow label="테마">
            <ChipRow
              items={themesAll.map((v) => ({
                key: v,
                label: v,
                count: themeCounts[v],
                selected: filter.themes.includes(v),
                onPress: () => toggle('themes', v),
              }))}
            />
          </FilterRow>
          <FilterRow label="메커니즘">
            <ChipRow
              items={mechanicsAll.map((v) => ({
                key: v,
                label: v,
                count: mechanicCounts[v],
                selected: filter.mechanics.includes(v),
                onPress: () => toggle('mechanics', v),
              }))}
            />
          </FilterRow>
        </View>
      ) : (
        // 접혀 있어도 무엇을 걸었는지는 보이고, 눌러서 바로 뺀다.
        activeTags.length > 0 && (
          <View style={styles.chipRow}>
            {activeTags.map((t) => (
              <Chip
                key={`${t.key}-${t.value}`}
                size="sm"
                selected
                label={`${t.value} ✕`}
                onPress={() => toggle(t.key, t.value)}
              />
            ))}
          </View>
        )
      )}

      <View style={styles.resultBar}>
        <View style={styles.sortWrap}>
          <Segmented
            accessibilityLabel="정렬"
            options={SORTS}
            value={filter.sort}
            onChange={(sort) => setFilter((f) => ({ ...f, sort }))}
          />
        </View>
        {hasFilters && (
          <Chip
            size="sm"
            label="초기화"
            onPress={() => setFilter((f) => ({ ...EMPTY_FILTER, sort: f.sort }))}
          />
        )}
        {canEditGames && <Chip size="sm" label="＋ 게임 추가" onPress={() => setEditing({ game: null })} />}
      </View>
    </View>
  );

  if (error) {
    return (
      <View style={[styles.screen, { backgroundColor: c.background, paddingTop: insets.top }]}>
        <ErrorView message={error} onRetry={reload} />
      </View>
    );
  }

  const list = (
    <FlatList
      key={`${view}-${columns}`}
      numColumns={columns}
      data={cells}
      keyExtractor={gridKey}
      ListHeaderComponent={header}
      columnWrapperStyle={columns > 1 ? styles.column : undefined}
      contentContainerStyle={[styles.listContent, { paddingBottom: insets.bottom + Spacing.six }]}
      renderItem={({ item }) => (
        <View style={styles.cell}>
          {item && (
            <GameCard
              game={item}
              playerCount={filter.playerCount}
              layout={view === 'list' ? 'row' : 'grid'}
              selected={item.id === selectedId}
              liked={likes.mine(item.id)}
              likeCount={likes.count(item.id)}
              onPress={() => setSelectedId(item.id)}
              onToggleLike={isMember ? () => void likes.toggle(item.id) : undefined}
            />
          )}
        </View>
      )}
      ListEmptyComponent={
        loading ? (
          <LoadingView />
        ) : (
          <EmptyView title="해당하는 게임이 없어요" hint="필터를 하나 빼보세요" />
        )
      }
    />
  );

  const form = editing && (
    // game이 바뀌면 폼 내부 상태를 초기화해야 하므로 key로 리마운트시킨다.
    <GameForm
      key={editing.game?.id ?? 'new'}
      visible
      game={editing.game}
      categoryOptions={categories}
      themeOptions={themesAll}
      mechanicOptions={mechanicsAll}
      onClose={() => setEditing(null)}
      onSaved={(g) => setSelectedId(g.id)}
      onDeleted={() => setSelectedId(null)}
    />
  );

  return (
    <View
      style={[styles.screen, { backgroundColor: c.background, paddingTop: insets.top }]}
      onLayout={onLayout}>
      {list}
      <CenterModal visible={!!selected} onClose={() => setSelectedId(null)}>
        {selected && (
          <GameDetail
            game={selected}
            playerCount={filter.playerCount}
            onClose={() => setSelectedId(null)}
            onEdit={canEditGames ? () => setEditing({ game: selected }) : undefined}
          />
        )}
      </CenterModal>
      {form}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  listContent: { padding: Spacing.four, gap: Spacing.three },
  column: { gap: Spacing.three },
  // 칸을 flex로 두면 줄이 언제나 정확히 채워진다 — 폭을 몇 픽셀 잘못 재도 여백이 남지 않는다.
  cell: { flex: 1 },
  controls: { gap: Spacing.three, paddingBottom: Spacing.two },
  toolbar: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  toolbarSearch: { flex: 1, minWidth: 0 },
  toolButton: {
    minHeight: TouchTarget.min,
    justifyContent: 'center',
    paddingHorizontal: Spacing.three,
    borderRadius: Radius.full,
    borderWidth: StyleSheet.hairlineWidth,
  },
  toolLabel: { ...Typography.caption, fontWeight: '700' },
  viewToggle: { flexDirection: 'row', gap: 2, padding: 3, borderRadius: Radius.full },
  viewButton: {
    width: 38,
    height: 38,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: Radius.full,
  },
  panel: {
    gap: Spacing.two,
    padding: Spacing.three,
    borderRadius: Radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
  },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  resultBar: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: Spacing.two },
  // 정렬이 남는 폭을 먼저 쓰고, 버튼들은 오른쪽 끝에 붙는다.
  sortWrap: { flexGrow: 1, flexShrink: 1, minWidth: 0, flexDirection: 'row' },
});
