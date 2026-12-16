import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import { Icon } from '@/components/icon';
import { MemberTile } from '@/components/member-tile';
import { Radius, Spacing, TouchTarget, Typography } from '@/constants/theme';
import { useSession } from '@/features/plays/hooks';
import { useTheme } from '@/hooks/use-theme';
import { useType } from '@/hooks/use-type';

type Props = {
  /** 이미 선택돼 있던 멤버 (변경 모드) */
  initialIds: string[];
  confirmLabel?: string;
  onConfirm: (ids: string[]) => void;
  /** 게이트 모드에서만: 멤버 없이 그냥 둘러보기 */
  onSkip?: () => void;
  /** 변경 모드에서만: 닫기 */
  onClose?: () => void;
  /**
   * 변경 모드에서만: 모임 마무리.
   *
   * 오늘의 멤버를 정하는 곳이 곧 오늘의 모임을 접는 곳이기도 하다.
   * 화면 위쪽 바를 없애면서 갈 곳이 없어진 동작이라 여기로 들였다.
   */
  onEndSession?: { label: string; danger: boolean; onPress: () => void };
};

/**
 * 오늘 함께하는 사람 고르기. 게임 화면의 '함께하는 사람' 버튼과, 게임 상세에서 판을 시작할 때 뜬다.
 * 여기서 확정된 인원수가 추천 화면의 인원 필터 기본값이 된다.
 */
export function SessionSetup({
  initialIds,
  confirmLabel = '시작하기',
  onConfirm,
  onSkip,
  onClose,
  onEndSession,
}: Props) {
  const c = useTheme();
  const t = useType();
  const { members, addMember, removeMember, renameMember, pending, actionError } = useSession();

  const [selected, setSelected] = useState<string[]>(initialIds);
  const [newName, setNewName] = useState('');
  const [managing, setManaging] = useState(false);
  /** 관리 모드에서 편집 중인 멤버. name은 입력 초안이다. */
  const [editing, setEditing] = useState<{ id: string; name: string } | null>(null);

  /**
   * 가입한 사람은 목록에 저절로 올라온다(가입 시 멤버 행이 함께 생긴다).
   * 손님은 로그인 없이 한 판 낀 사람이라 여기서 이름만 적어 추가한다.
   */
  const { joined, guests } = useMemo(
    () => ({
      joined: members.filter((m) => m.profileId !== null),
      guests: members.filter((m) => m.profileId === null),
    }),
    [members]
  );

  const toggle = (id: string) =>
    setSelected((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));

  const submitName = async () => {
    const name = newName.trim();
    if (!name) return;
    const member = await addMember(name);
    if (member) {
      setNewName('');
      // 방금 등록한 사람은 오늘 함께할 사람일 가능성이 높다.
      setSelected((prev) => [...prev, member.id]);
    }
  };

  const submitRename = async () => {
    if (!editing || !editing.name.trim()) return;
    const updated = await renameMember(editing.id, editing.name);
    if (updated) setEditing(null);
  };

  const submitDelete = async () => {
    if (!editing) return;
    const ok = await removeMember(editing.id);
    if (ok) {
      setSelected((prev) => prev.filter((x) => x !== editing.id));
      setEditing(null);
    }
  };

  // 누구를 골랐는지 이름으로 되읽어 준다 — 숫자만 보이면 한 명을 빠뜨려도 모른다.
  const selectedNames = members.filter((m) => selected.includes(m.id)).map((m) => m.name);
  const card = { backgroundColor: c.backgroundElement, borderColor: c.border };

  return (
    <View style={styles.root}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.headerRow}>
          <View style={styles.headText}>
            <Text style={[styles.eyebrow, { color: c.accent }]}>오늘의 모임</Text>
            <Text style={[t.display, { color: c.text }]}>누구랑 함께하나요?</Text>
            <Text style={[t.body, { color: c.textSecondary }]}>
              고른 사람들로 판을 기록하고, 인원수와 각자의 하트에 맞춰 게임 순서를 바꿔 드려요.
            </Text>
          </View>
          {onClose && (
            <Pressable
              onPress={onClose}
              accessibilityRole="button"
              accessibilityLabel="닫기"
              style={[styles.close, { backgroundColor: c.backgroundSelected }]}>
              <Icon name="close" size={18} color={c.text} />
            </Pressable>
          )}
        </View>

        {joined.length > 0 && (
          <View style={[styles.card, card]}>
            <View style={styles.cardHead}>
              <Text style={[t.subtitle, { color: c.text }]}>회원</Text>
              <Text style={[t.caption, { color: c.textSecondary }]}>{joined.length}명</Text>
            </View>
            <View style={styles.tiles}>
              {joined.map((m) => (
                <MemberTile
                  key={m.id}
                  name={m.name}
                  selected={selected.includes(m.id)}
                  // 회원 이름은 프로필의 닉네임을 따라간다. 여기서 고치면 두 곳이 갈라진다.
                  onPress={() => toggle(m.id)}
                />
              ))}
            </View>
          </View>
        )}

        <View style={[styles.card, card]}>
          <View style={styles.cardHead}>
            <Text style={[t.subtitle, { color: c.text }]}>손님</Text>
            <Text style={[t.caption, { color: c.textSecondary, flex: 1 }]} numberOfLines={1}>
              가입 안 한 사람은 이름만 적어요
            </Text>
            {guests.length > 0 && (
              <Pressable
                onPress={() => {
                  setManaging((v) => !v);
                  setEditing(null);
                }}
                accessibilityRole="button"
                hitSlop={14}>
                <Text style={[t.caption, { color: c.accent, fontWeight: '700' }]}>
                  {managing ? '완료' : '편집'}
                </Text>
              </Pressable>
            )}
          </View>

          {guests.length > 0 && (
            <View style={styles.tiles}>
              {guests.map((m) => (
                <MemberTile
                  key={m.id}
                  name={m.name}
                  editing={managing}
                  selected={managing ? editing?.id === m.id : selected.includes(m.id)}
                  onPress={() => {
                    if (managing) {
                      setEditing({ id: m.id, name: m.name });
                    } else {
                      toggle(m.id);
                    }
                  }}
                />
              ))}
            </View>
          )}

          {managing && editing ? (
            // key로 멤버 전환 시 입력을 리마운트해 초안·포커스가 이전 멤버 것을 물려받지 않게 한다.
            <View key={editing.id} style={styles.editBox}>
              <View style={styles.addRow}>
                <TextInput
                  value={editing.name}
                  onChangeText={(name) => setEditing((e) => (e ? { ...e, name } : e))}
                  onSubmitEditing={() => void submitRename()}
                  autoFocus
                  placeholder="새 이름"
                  placeholderTextColor={c.textSecondary}
                  style={[
                    styles.input,
                    { color: c.text, backgroundColor: c.background, borderColor: c.border },
                  ]}
                />
                <Pressable
                  onPress={() => void submitRename()}
                  disabled={pending || !editing.name.trim()}
                  accessibilityRole="button"
                  style={[
                    styles.addButton,
                    { backgroundColor: c.accent, opacity: pending || !editing.name.trim() ? 0.4 : 1 },
                  ]}>
                  <Text style={[styles.addButtonText, { color: c.onAccent }]}>저장</Text>
                </Pressable>
              </View>
              <View style={styles.editActions}>
                <Pressable
                  onPress={() => void submitDelete()}
                  disabled={pending}
                  accessibilityRole="button"
                  style={styles.editAction}>
                  <Text style={[styles.hint, { color: c.danger }]}>이 멤버 삭제하기</Text>
                </Pressable>
                <Pressable onPress={() => setEditing(null)} accessibilityRole="button" style={styles.editAction}>
                  <Text style={[styles.hint, { color: c.textSecondary }]}>취소</Text>
                </Pressable>
              </View>
            </View>
          ) : (
            <View style={styles.addRow}>
              <TextInput
                value={newName}
                onChangeText={setNewName}
                onSubmitEditing={() => void submitName()}
                placeholder="손님 이름"
                placeholderTextColor={c.textSecondary}
                style={[
                  styles.input,
                  { color: c.text, backgroundColor: c.background, borderColor: c.border },
                ]}
              />
              <Pressable
                onPress={() => void submitName()}
                disabled={pending || !newName.trim()}
                accessibilityRole="button"
                style={[
                  styles.addButton,
                  { backgroundColor: c.backgroundSelected, opacity: pending || !newName.trim() ? 0.5 : 1 },
                ]}>
                <Text style={[styles.addButtonText, { color: c.text }]}>＋ 추가</Text>
              </Pressable>
            </View>
          )}
        </View>

        {members.length === 0 && (
          <Text style={[styles.hint, { color: c.textSecondary }]}>
            아직 멤버가 없어요. 가입하면 자동으로 올라오고, 손님은 위에서 이름을 적어 추가하세요.
          </Text>
        )}

        {actionError && <Text style={[styles.hint, { color: c.danger }]}>{actionError}</Text>}
      </ScrollView>

      {/* 확정 버튼은 스크롤 밖에 둔다 — 멤버가 많아져도 늘 같은 자리에서 누른다. */}
      <View style={[styles.footer, { borderTopColor: c.border, backgroundColor: c.background }]}>
        <View style={styles.footerInner}>
          <Text style={[t.caption, { color: c.textSecondary }]} numberOfLines={1}>
            {selectedNames.length > 0 ? selectedNames.join(' · ') : '함께할 사람을 눌러 골라 주세요'}
          </Text>
          <Pressable
            onPress={() => onConfirm(selected)}
            disabled={selected.length === 0}
            accessibilityRole="button"
            style={({ pressed }) => [
              styles.confirm,
              // 못 누를 때는 흐린 보라 위 흰 글씨 대신 회색 판 — 글자가 읽혀야 왜 안 눌리는지 안다.
              selected.length === 0
                ? { backgroundColor: c.backgroundSelected }
                : { backgroundColor: c.accent, opacity: pressed ? 0.85 : 1 },
            ]}>
            <Text
              style={[styles.confirmText, { color: selected.length === 0 ? c.textSecondary : c.onAccent }]}>
              {selected.length > 0 ? `${selected.length}명으로 ${confirmLabel}` : confirmLabel}
            </Text>
          </Pressable>
          {(onSkip || onEndSession) && (
            <View style={styles.footerLinks}>
              {onSkip && (
                <Pressable onPress={onSkip} accessibilityRole="button" style={styles.skip}>
                  <Text style={[styles.hint, { color: c.textSecondary }]}>멤버 없이 둘러볼게요</Text>
                </Pressable>
              )}
              {onEndSession && (
                <Pressable onPress={onEndSession.onPress} accessibilityRole="button" style={styles.skip}>
                  <Text
                    style={[styles.hint, { color: onEndSession.danger ? c.danger : c.textSecondary }]}>
                    {onEndSession.label}
                  </Text>
                </Pressable>
              )}
            </View>
          )}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { padding: Spacing.four, gap: Spacing.three, maxWidth: 720, width: '100%', alignSelf: 'center' },
  headerRow: { flexDirection: 'row', alignItems: 'flex-start', gap: Spacing.three, paddingVertical: Spacing.two },
  headText: { flex: 1, gap: Spacing.one },
  eyebrow: { ...Typography.caption, fontWeight: '700', letterSpacing: 0.4 },
  close: {
    width: TouchTarget.min,
    height: TouchTarget.min,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: Radius.full,
  },
  card: {
    gap: Spacing.three,
    padding: Spacing.four,
    borderRadius: Radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
  },
  cardHead: { flexDirection: 'row', alignItems: 'baseline', gap: Spacing.two },
  tiles: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  addRow: { flexDirection: 'row', gap: Spacing.two },
  input: {
    flex: 1,
    minWidth: 0,
    minHeight: TouchTarget.min,
    borderRadius: Radius.full,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: Spacing.three,
    ...Typography.body,
  },
  addButton: {
    minHeight: TouchTarget.min,
    justifyContent: 'center',
    paddingHorizontal: Spacing.three,
    borderRadius: Radius.full,
  },
  addButtonText: { ...Typography.body, fontWeight: '600' },
  editBox: { gap: Spacing.one },
  editActions: { flexDirection: 'row', gap: Spacing.four },
  editAction: { minHeight: TouchTarget.min, justifyContent: 'center' },
  hint: { ...Typography.caption },
  footer: { borderTopWidth: StyleSheet.hairlineWidth },
  footerInner: {
    padding: Spacing.four,
    paddingTop: Spacing.three,
    gap: Spacing.two,
    maxWidth: 720,
    width: '100%',
    alignSelf: 'center',
  },
  confirm: {
    minHeight: TouchTarget.primary,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: Radius.full,
  },
  confirmText: { ...Typography.body, fontWeight: '700' },
  footerLinks: { flexDirection: 'row', justifyContent: 'center', gap: Spacing.four },
  skip: { alignItems: 'center', minHeight: TouchTarget.min, justifyContent: 'center' },
});
