import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSyncExternalStore } from 'react';

/**
 * 사용자가 고른 테마. 고른 값이 없으면(null) 기기 설정을 따른다.
 *
 * 저장 칸 이름은 짠짠의 다른 서비스(짠허브·모여락·짠내항공·짠딜)와 같다. 웹에서는 모두 같은 주소 아래라
 * 한 곳에서 바꾸면 나머지도 같은 테마로 열린다.
 */
export type ThemeChoice = 'light' | 'dark';
const THEME_KEY = 'zzan.theme';

let choice: ThemeChoice | null = null;
const listeners = new Set<() => void>();

function set(next: ThemeChoice | null) {
  if (next === choice) return;
  choice = next;
  listeners.forEach((listener) => listener());
}

const parse = (value: string | null): ThemeChoice | null =>
  value === 'light' || value === 'dark' ? value : null;

// 서버에서 미리 그릴 때는 저장소가 없어 읽기가 실패한다 — 그때는 기기 설정대로 둔다.
AsyncStorage.getItem(THEME_KEY)
  .then((value) => set(parse(value)))
  .catch(() => {});

// 웹: 다른 탭이나 다른 짠짠 서비스에서 바꾸면 따라간다.
if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
  window.addEventListener('storage', (event) => {
    if (event.key === THEME_KEY) set(parse(event.newValue));
  });
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useThemeChoice() {
  return useSyncExternalStore(
    subscribe,
    () => choice,
    () => null,
  );
}

/** null을 넘기면 저장을 지우고 다시 기기 설정을 따른다. */
export function setThemeChoice(next: ThemeChoice | null) {
  set(next);
  const saving = next ? AsyncStorage.setItem(THEME_KEY, next) : AsyncStorage.removeItem(THEME_KEY);
  // 저장이 막힌 환경에서는 이번 실행에서만 바뀐다.
  saving.catch(() => {});
}
