import { Redirect } from 'expo-router';

/**
 * 예전 '게임 목록' 화면.
 *
 * '오늘 뭐 할까'(게임) 화면과 같은 목록·정렬·필터를 따로 갖고 있어서, 두 곳을 오가며 같은 것을
 * 두 번 찾게 했다. 게임 화면 하나로 합치고, 옛 주소(즐겨찾기·공유한 링크)로 들어오면 그리로 보낸다.
 */
export default function ExploreRedirect() {
  return <Redirect href="/" />;
}
