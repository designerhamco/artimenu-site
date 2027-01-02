# 아티메뉴 카페 hero 모션

**2027-01-02 일반 영상처럼 재생 (현행, [메인 페이지](home-page.md)):** 첫 화면은 100svh 한 화면이고 스크롤과 떨어져 있다. 네 장면이 한 번 이어서 재생되고 마지막 장면에서 멈춘다. 아래에 단추 하나(일시정지 · 재생 · 다 보면 처음부터)와 재생 위치 막대 하나를 둔다. 화면의 절반이 지나가면 스스로 멈추고, 돌아오면 그 자리부터 이어진다. 사람이 누른 일시정지는 돌아와도 그대로다. 뒤 장면의 그림은 첫 화면이 보이는 동안에만 받는다. 모션 감소면 멈춘 채로 시작하고 재생을 누르면 움직인다. 버튼은 주황 "템플릿 둘러보기" 하나다(같은 곳으로 가던 "30일 무료로 시작"은 뺐다).

**2026-12-29 스크롤 한 칸이 한 장면 (과거 기록, [메인 페이지](home-page.md)):** 아래 2026-12-18 구성에 진행 막대 네 개를 되살리고, 구역 높이를 280svh로 늘려 화면을 고정한 채 스크롤로도 장면을 넘긴다. 혼자 재생은 그대로이며 장면이 끝나면 페이지가 다음 칸으로 옮겨 간다(사람이 스크롤 중이면 기다림). 마지막 장면에서 머물고 되풀이하지 않는다. 문구는 62.5rem 본문 줄에, 기기 가운데는 그 폭의 80.5%에 둔다. 모션 감소면 한 화면이고 막대로만 넘긴다.

**2026-12-18 한 문구·왼쪽 정렬 (캔버스 HeroLeft · HeroLeftWide · HeroLeftMobile, 사용자 "이대로 만들기"):** 장면별 제목·설명·진행 막대·Skip을 없애고 h1 하나 "메뉴판 하나로 {천장 TV|카운터|테이블|손님 휴대폰}까지"(단어만 장면에 맞춰 아래에서 올라오며 바뀜, 화면 읽기용은 바뀌지 않는 한 문장)와 버튼 두 개(30일 무료로 시작 #FF4600 · 템플릿 둘러보기 흰 바탕, 둘 다 `/templates`; 56px, 휴대폰 52px 반씩)를 둔다. 제목은 예약된 홈 hero 역할(`type-display`, 32/44/56px)을 쓴다. 가로 화면은 문구를 사이트 본문 폭 왼쪽 끝 세로 가운데에, 기기 화면 가운데(`HERO_DEVICE_CENTERS`)를 본문 폭 66%·높이 52%에 두고(`heroDeviceCamera`, 배율 1.06×min(높이/1024, 너비/1638)) 왼쪽→오른쪽 그림자를 깐다. 휴대폰(767px 이하)과 세로 화면은 기기를 위쪽 37%에, 문구를 아래(바닥에서 72px)에 두고 아래→위 그림자를 깐다. 각 장면은 재생되는 동안 1.07배까지 천천히 커지고(모션 감소면 멈춤), 장면 전환은 1초 페이드, 앞 장면은 끝난 모습 그대로 사라진다. "아래로 내려 보기" 글자는 2026-12-30에 없앴다. 장면 시간은 4/7/7/10초 그대로다.

**2026-12-17 혼자 재생·한 화면:** hero는 스크롤과 묶이지 않고 한 화면(100svh) 안에서 혼자 재생·반복한다. 장면별 실제 시간은 4/7/7/10초(합 28초; 처음 5/9/7/10초에서 같은 날 사용자 확인 후 앞 두 장면을 줄임, `HERO_CHAPTER_PLAYBACK_MS`, `heroPlaybackAt`)이고, 아래의 svh 길이와 "스크롤 서사 좌표"는 과거 기록이다. 각 장면의 서사 초(`HERO_CHAPTER_DURATION_MS`)는 재생 위치×길이로 그대로 쓴다. 재생은 첫 사진이 준비되고 화면에 보이며 탭이 보이고 모션 감소가 아닐 때만 돌며(requestAnimationFrame, 프레임당 최대 100ms), 모션 감소면 첫 장면에 멈춘다. 진행 막대는 해당 장면의 처음으로 이동하고 로고는 처음부터 다시 시작한다. PC·태블릿도 실제 메뉴 미리보기 iframe(HeroLiveMenu, 삭제)을 띄우지 않고 휴대폰과 같은 캡처 이미지(`HeroMobileMenu`)를 쓴다. 휴대폰만 납작한 배경·마스크를 쓰고 PC·태블릿은 기존 SVG 합성 사진·마스크를 유지한다. 다음 장면 사진은 현재 장면 35%부터 미리 받는다. 같은 날 후속(사용자: "둘 다 진행"): 메뉴판 캡처를 2배 픽셀(CSS 크기는 그대로)로 다시 찍었다(`scripts/capture-hero-stills.mjs` → `scripts/build-hero-mobile-stills.mjs`, manifest `scale:2`; 그사이 스타터가 바뀌어 카운터 메뉴 길이 885, 휴대폰 전체 3349, 담기 창 405–900으로 갱신). PC·태블릿 배경은 SVG를 브라우저 그대로 납작하게 만든 WebP(`scripts/build-hero-composition-webp.mjs`, 장면당 약 0.2–0.4MB, SVG 1.2–1.6MB)를 쓰며 SVG는 원본으로 남긴다. 천장 TV 3대·매장 태블릿 화면(`hero-cafe-v1/screen-*.webp`)은 아직 1배다.

2026-11-18 사용자 요청으로 홈 첫 hero를 사진 기반 웹 시퀀스로 교체했다. 2026-11-19 후속 요청의 메인·서비스 소개 통합은 [페이지 레이아웃 계약](design-rules.md)을 따른다. 이 문서는 카페 hero의 시연·모션을 설명한다.

## 과거 기록: 스크롤 전용 4개 장면 (2026-11-19)

자동 재생·대기 후 재개·자동 페이지 이동·점의 일시정지 기능은 제거했다. 오직 실제 스크롤 위치가 장면과 내부 UI 단계를 정한다. 입력을 멈추면 진행값도 그대로 유지되며 장면 이동은 제목 아래의4개 진행 막대로 제공한다. 위로 스크롤하면 같은 위치의 이전 상태로 복원한다.

2026-11-19 사용자 요청으로 네 진행 막대 오른쪽에 `Skip` 링크를 둔다. 어느 장면에서든 선택하면 긴 hero를 즉시 건너뛰고 다음 `#device-platform` 소개의 처음으로 이동하며, 키보드 초점도 해당 제목으로 옮긴다. 헤더 여백은 다음 섹션의 기존 scroll-margin을 사용한다. 링크는 사진 위 흰 문구를 상속하며 hover/키보드 초점에는 밑줄을 표시한다. 좁은 화면은 공통 compact 막대 너비로 링크와 고객지원 버튼의 공간을 확보한다. 카메라·시연 타임라인·기존 막대 선택과 역스크롤은 유지한다.

홈 홍보 장면의 디바이스 화면은 직접 조작하는 메뉴판이 아니다. 변형된 iframe 바깥, 부모 문서의 스테이지에 투명한 입력 면을 두어 목업 위에서 시작한 세로 스와이프도 홈 페이지를 스크롤한다(`touch-action:pan-y pinch-zoom`). 클릭 가능한4개 진행 막대와 공통 헤더는 이 면보다 위에 유지한다. 이벤트 취소나 수동 터치→스크롤 변환을 추가하지 않으며 시연 스크립트는 기존 스크롤 진행값으로 내부 화면을 계속 조작한다. 실제 메뉴판·카탈로그 미리보기의 입력/스크롤 규칙은 변경하지 않는다.

- 매장:160svh. 세 가지 템플릿을 각각 한 번씩 보여주며 반복 순환하지 않는다(전환 두 번).
- 태블릿:506svh. 서사 좌표는46까지이며 초기 준비·메뉴 탐색(5–21)·할인 위치 복귀(21–27)의 기존 스크롤 속도와242svh를 유지한다. 확대28–36 뒤36–46은 확대 상태로110svh를 보여준다(이전44svh). 숫자는 재생 시간이 아닌 스크롤 서사 좌표다. 카운트 강조는 메뉴판 내부 화살표를 제거하고 외부 흰색 둥근 사각형 파장으로 바꾼다. 확대 완료 뒤36.5–45.5에서 세 번 퍼지며 사라지고 같은 스크롤 진행값으로 정/역방향을 따른다. `HeroSaleHighlight`는 사진·canvas·투영 메뉴 바깥의 stage에 놓고 실제 숫자 영역을 화면 좌표로 변환해 감싼다. 수평 사각형과2px 흰 선·12px 모서리·최대14px 퍼짐은 화면 기준이며 메뉴판의 원근·확대를 상속하지 않는다. 숫자 안쪽은 투명하고 흰 바탕에서 보이도록 옅은 어두운 그림자만 더한다. 실제 카메라 확대가 완료되기 전·로딩·다른 장면·모션 감소 상태에는 표시하지 않는다. 내부 viewport1280×800과 메뉴3열, 다이닝820×512는 유지한다. 추가 확대는 PC80%(1024px 이상), 기존 모바일/좁은 태블릿180%로 분리한다.
- 다이닝:280svh. 페이지 넘기기·와인 문의 선택·전송을 스크롤 단계에 맞춰 보여준다.
- QR 주문: 기존 네 번째/다섯 번째를 한 장면으로 합쳤다.660svh에 QR 강조(.4–5.8 위치) → 메뉴 탐색(9–20) → 상품 선택(28) → 장바구니 담기(35) → 장바구니 보기(42) → 예시 번호를 한 자리씩 입력(44–51) → 미리보기 주문(60) → 완료 화면(66)을 배치한다. 숫자는 재생 시간이 아닌 스크롤 위치의 서사 좌표다. 광고와 하단 위젯은 popupPreview=off/widgetsPreview=off로 제외하며 호출도 시연하지 않는다.

현재 hero는 스테이지를 포함1706svh다. **2026-11-19 후속 모바일 안정화:** PC·태블릿은 기존 native 시연·타이밍·카메라를 유지한다. 모바일(`max-width:767px`, 또는 coarse pointer의 높이600px 이하 가로 화면)은 실제 메뉴 앱/iframe을 생성하지 않고 현재 스타터 메뉴판을 캡처한 이미지로 같은 순서를 표현한다. 기기 판별 전 SSR/초기 hydration도 native 시연을 생성하지 않는다. 모바일은 현재 사진 면만 유지하며, 승인된 사진과 외곽 효과를2304×768 WebP로 미리 합친다. 마스크는 native4344×1448 → 논리4608×1536 좌표 변환 후 중앙1536×1024를768×512로 축소한다. 고객 메뉴판 renderer/데이터는 변경하지 않는다.

모바일 태블릿은 대표1·2·3 이미지가 스크롤에 따라 바뀌고 대표 열은 고정한다. 나머지3열 메뉴 캡처만 위아래로 이동하며 그 구간에 스크롤바를 표시한다. 할인 숫자는 캡처에 고정되고 기존 외부 파장/확대 위치를 해당 캡처 좌표에 맞춘다. 다이닝은 커버·메뉴2장과 호출 기본·와인 문의·전송 완료 캡처를 사용한다. QR은 긴 메뉴를900px 높이 타일로 나눠 화면에 닿는 부분만 배치하고, 상품 담기 모달·토스트·장바구니·주문내역을 분리한다. 모달은 별도 이미지와 어두운 배경을 스크롤로 올린다. 장바구니에는 예시 번호01000000000이 입력된 캡처를 표시한다. 광고·위젯·호출은 QR 장면에서 제외한다. 페이지/모달/토스트/클릭 파장에는 독립 시계나 실제 클릭이 없으며 `mobileCounterAt/mobileDiningAt/mobilePhoneAt`의 순수 스크롤 계산으로 정/역방향 상태가 동일하다.

PC·태블릿에서는 첫 매장 장면65% 이후에만 다음 태블릿 앱 한 개를 준비한다. 다른 장면·hero 밖·숨긴 탭·모션 감소에서는 메뉴 앱을 올리지 않는다. 역방향 UI 복원 중만 최대2개이며 기존 네이티브 카운트다운/번호 입력을 유지한다. 이는 웹 콘텐츠 부하를 줄이는 변경이며 실제 아이폰 프로세스 종료 원인을 로그로 확정한 것은 아니다.

PC·태블릿 첫 진입은 매장 사진만 요청한다. 각 장면의 스크롤 진행률이 35%에 이르면 다음 사진을 준비하고, 진행 막대로 이동하면 선택한 사진을 바로 요청한다. 이미 준비한 사진은 페이드와 역방향 이동에 재사용한다. 메뉴 시연은 위의 별도 로딩 조건을 따른다.

캡처는 현재 REAL MATCHA 및 AUBE TABLE의 공개 `heroDemo=1`/`previewOnly` 화면에서 만들었으며 실제 주문·호출은 전송되지 않았다. 사용자 승인 예시는 바닐라 휘낭시에·와인 문의·01000000000이다. 파일/좌표는 `public/assets/hero-mobile-v1/capture-manifest.json`에 기록한다. 원본 캡처 준비 후 `node scripts/build-hero-mobile-stills.mjs <capture-directory>`로 화면 자산을 만들고, `node scripts/build-hero-mobile-backgrounds.mjs`로 배경/마스크를 생성한다. 휴대폰 전체 캡처의 고정 주문 버튼이 내용을 덮은 y824–900 영역은 scrollY675의 겹치는 실제 캡처로 복원했다. 화면 파일 교체 시 같은 viewport와 crop 좌표를 유지하거나 manifest/시연 좌표를 함께 갱신한다.

드래그는28px 원 안의18px 양방향 화살표만 사용한다. QR 주문의 클릭 전에는 최소6초 좌표의 구간에서 원형 파동을3회 보여준 뒤 실행한다. QR 강조·파동·입력 커서도 스크롤 진행값에 묶여 멈추거나 역스크롤할 때 같은 위치를 유지/복원한다. 전화번호는 합성 예시01000000000을 실제 input에 한 자리씩 채우고 입력 문구의 측정 폭 끝에 커서를 표시한다. 뒤로가기/주문내역 탭의 자동 focus-visible 테두리만 해당 시연 iframe 안에서 숨기며 실제 주문 UI의 키보드 포커스는 보존한다. 참고는 https://cuberto.com/blog/cuberto-mouse-follower/ 와 공식 https://github.com/Cuberto/mouse-follower 이며 라이브러리 설치/코드 복사는 하지 않았다.

## 장면별 진행 표시와 문구 — 2026-11-19

오른쪽 세로 점과 한 개의 긴 진행 바를 제거하고 제목·본문 아래에 공통 media ProgressBar4개를 나란히 둔다. 이전 장면은100%, 현재 장면은 실제 스크롤 진행값, 이후 장면은0%이며 역스크롤도 같은 기준으로 되감는다. 각 막대의 공통 아이콘 버튼 클릭 영역으로 장면 시작에 이동하며 좌우/상하 방향키와 Home/End를 지원한다. 막대는 제목 교체 모션 바깥에 두어 장면 전환 때 함께 사라지지 않는다. 타이포·여백·색과 진행 바 높이는 기존 공통 역할과 토큰을 사용한다.

사용자 후속 수정에 따라 소제목은 천장형 디스플레이·카운터 태블릿·테이블 태블릿·QR 모바일 메뉴판으로 구분한다. 제목과 본문은 기능 목록 대신 각 장면에서 메뉴판을 어디에 두고 손님에게 어떻게 보여주는지 설명한다. 천장 화면에 띄우기, 카운터/테이블에 거치하기, 앉은 손님에게 태블릿 건네기, QR을 찍어 손님 휴대폰으로 열기의 네 방식이다. 기존 카메라와 시연 순서·스크롤 길이는 유지한다.

## 현행: 노트북 기준 구도·와이드 노출 제한 (2026-11-19 후속 승인)

사용자 최종 지시는 확장 사진의 **가장자리만** 자연스럽게 블러·페이드하는 것이다. 네 사진 모두 같은 외곽 효과를 사용하며, 특정 인물/신체 좌표를 가리거나 중앙을 비우던 v3 마스크는 제거한다. 좌우는 넓고 부드럽게, 위아래는 얼굴 노출을 막는 얕은 보험으로 처리한다. 와이드의 좌우 흐린 영역은 넓어져도 되며 사진을 가로로 늘리지 않는다.

원본 사진 경계에 항상 걸리던6%/3% 페이드는 제거한다. 손·목업·메뉴는 선명하게 보존하고, 완성 사진의 실제 끝에만 효과를 둔다. 일반 노트북 화면 전체는 완전 선명층 안에 있어야 한다. 위치 프레임의 내부 가림/클리핑은 없다. 현행 v8은 사용자가 전달한 Firefly2x JPG 네 장(4344×1448, v7 소스)을 축소 없이 각각 한 장씩 사용하며, 예전 원본 사각형이나 손가락 사진을 다시 합성하지 않는다. 확정 사진에서 화면 모서리를 측정하고 빈 화면 마스크는 HTML 메뉴에만 적용한다. 높이 기준16:10 카메라, 모바일 마지막 QR 장면의 승인된 하향 이동, 시연·입력·메모리 제한은 유지한다. 네 장면은 같은 화면 조건의 외곽 프로필을 공유한다. 일반 화면은 이전 효과를 유지하고, 와이드·초와이드는 picture의 실제 너비·비율 조건으로 더 강한 좌우 효과를 선택한다. 이번 최종 시각 검수는 AI가 와이드, 사용자가 노트북·모바일을 담당한다. 상세 기준은 [히어로 사진과 외곽 처리](hero-background-extension.md)를 따른다.

## 이전 구현 기록: 자동 재생·5개 장면 (2026-11-18, 폐기)

1. 매장: 참고 사진의 우드·스테인리스·아이보리 타일·자연광을 살린 카페. 3대 TV와 카운터 태블릿의 실제 템플릿 캡처가 2.2초 간격으로 함께 바뀐다.
2. 카운터: 실제 베이직 태블릿 렌더러를 합성한다. 메뉴 스크롤 후 실제 기간 할인 카운트다운을 표시하고 스크롤 후반에 해당 영역으로 확대한다.
3. 다이닝: 손님이 든 태블릿에서 실제 커버와 메뉴 페이지를 넘긴다. 호출 버튼·와인 문의 선택·요청 전송을 각각 충분히 보여준다.
4. QR: QR 포인트 → 광고 두 번 넘기기 → 광고 닫기 → 메뉴 끝까지 탐색 → 상품 담기 → 장바구니 → 예시 번호 입력 → 후불 미리보기 주문으로 이어진다. 휴대폰 호출 시연은 제거한다.
5. 모바일: 같은 휴대폰 iframe의 주문 완료 화면을 가까이 보여주며 마무리한다. 메뉴/광고/장바구니를 새로 불러오지 않는다.

각 장면은 독립된 0–100% 타임라인을 사용한다. 제목 아래 공통 진행 바·카메라·실제 메뉴 시연이 이 진행값을 함께 사용한다. 자동 재생 중에는 현재 장면의 시간에 맞춰 페이지 스크롤도 이동하며 100%에 도달하면 다음 장면의 0%부터 시작한다. 직접 스크롤하면 해당 장면 안의 위치를 재생 시간으로 변환하고, 위로 되돌리면 진행 바와 화면도 함께 되돌린다. 각 장면은 실제 메뉴 미리보기가 준비된 후8/26/36/50/6초 동안 재생한다. 첫 장면의 기존80svh를 유지하고 나머지는220/280/480/80svh를 배정한다. heroProgressAt/heroSceneAt이 자동 진행·점 선택·수동 스크롤을 같은 가중 구간으로 변환한다. 스테이지를 포함한 전체 높이는1240svh다. 마지막 장면은 완료 상태로 머물며 일반 본문으로 자동 이동하지 않는다.

HeroLiveMenu는 고정된 세 카탈로그 iframe을 처음부터 준비한다. 실제 폰트·렌더러와 보이는 이미지의 로딩을 확인하고 대표 슬라이드/광고를 첫 장으로 맞춘다. 일반 재생에서는 정지 캡처 fallback을 사용하지 않으며 모션 감소에서만 원본 캡처를 쓴다. 화면 밖 lazy 이미지는 준비 조건에서 제외하고 load 이벤트를 놓쳐도 문서를 관찰해 준비한다. 두 태블릿 시연은 실제820×512 viewport를 사용한다. 원본 렌더러/고객 데이터는 변경하지 않는다.

드래그/스와이프는 손+양방향 화살표 이동 모션을 쓰고 클릭에만 원형 파동을 쓴다. 각 native 실행 전에 최소900ms 제스처를 보여주고 실행 뒤 최소1100ms 머물러 빠른 스크롤에서도 연속 클릭이 한 프레임에 몰리지 않게 한다. 태블릿의 메뉴 탐색은4–13초, 할인 확대는14–22초이며 마지막4초 읽는 시간을 둔다. 다이닝 호출은15–21초, 와인 문의22–27초, 전송28–36초에 머문다. QR은 광고 넘기기6–14초·닫기15–19초·메뉴 탐색19–29초·담기/장바구니31–42초·주문44–50초로 이어진다.

기존 하단 장면 버튼·별도 일시정지·소개 건너뛰기는 제거한다. 다른 점을 누르면 해당 장면으로 바로 이동하고, 현재 점을 누르면 일시정지/재생한다. 마지막 점은 완료 후 다시 재생할 수 있다. 점에 마우스를 올리거나 키보드 포커스를 두면 자동 진행을 잠시 멈춘다. 방향키 위/아래와 Home/End로 장면을 선택할 수 있다. 직접 휠·터치·스크롤 키 입력은 자동 스크롤을 즉시 취소하고 마지막 입력 2.2초 후 이동한 재생 위치에서 자동 재생을 이어간다. 일시정지는 현재 진행값을 유지하며, 정지 상태에서도 직접 스크롤로 탐색할 수 있다. 숨긴 탭/화면 밖/열린 모달에서는 자동 스크롤하지 않는다. OS reduced-motion에서는 자동 시연·자동 스크롤·물결·부드러운 카메라 이동 없이 원본 캡처와 직접 장면 선택으로 볼 수 있다.

모바일·좁은 태블릿 구도는 공통 gutter 안에 기기 전체가 들어오는 별도 카메라 배율과 실제 820×512 태블릿 미리보기를 사용한다. 모든 장면의 제목과 설명은 PC·태블릿·모바일 모두 왼쪽 하단에 둔다. 문구의 실제 높이를 관찰해 휴대폰 카메라의 상단 공간과 배율을 맞추고 하단 문구 공간을 확보한다. 모바일 문구 폭은 공통 고객지원 버튼의 자리도 피한다. 사용자 요청(2026-11-18 추가 수정)에 따라 첫 제목도 모든 장면과 같은 `type-section-title` 역할을 사용한다. 첫 장면은 의미상 h1, 나머지는 h2이며 기존 홈페이지용 큰 hero 역할 자체는 공통 스타일 시스템에 보존한다. 마지막 메뉴판 고르기 CTA는 제거한다.

## 오브테이블 초기 커버 표시 — 2026-11-19

오브테이블·메종 마레의 기존 스타일 값을 `DiningAubeTableA.css` 정적 스타일시트로 옮겨 첫 서버 화면부터 적용한다. CSS-in-JS가 초기화되기 전에 원본 커버 사진만 크게 노출되는 구간을 제거하며 커버 데이터·색·불투명도·레이아웃은 유지한다. 홈의 다이닝 대기 이미지는 현재 커버의 820×512 실제 캡처인 `screen-dining-v2.webp`를 사용한다. 사진만 담긴 이전 캡처는 더 이상 대기 화면에 쓰지 않는다.

## 화면 원본과 분리 경계

- `public/assets/hero-cafe-v1/screen-*.webp`는 기존 공개 카탈로그의 실제 렌더러를 CUA 브라우저로 캡처한 화면이다. 새 서비스 UI를 그리지 않는다.
- 실제 시연은 `/templates/{templateKey}/preview?view=actual&embedded=1&heroDemo=1`에만 연결한다. 베이직/다이닝/모바일 렌더러 소스와 고객 데이터는 변경하지 않는다.
- heroDemo는 이 카탈로그 미리보기의 주문 설정을 `previewOnly=true`로 고정하고 매 로드에 일회성 `hero-demo-UUID` 장바구니 범위를 부여한다. 일반 카탈로그 시험 장바구니와 고객 장바구니를 건드리지 않는다. 주문/호출은 기존 previewOnly 분기에서만 모의 처리한다. 예시 전화번호는 01000000000이다. DB·결제·실제 접수 API 쓰기는 없다.
- CSS projective matrix는 원본 1536×1024 사진의 네 화면 모서리에 실제 렌더러를 맞춘다. 화면 내용과 기기/손 사진의 이동은 함께 적용된다. 사람과 손 자체를 영상처럼 움직였다고 표현하지 않는다.
- 첫 장면 카운터의 작은 태블릿은 실제 화면 안쪽 네 모서리까지 합성 영역을 넓혔다. 휴대폰은 투영 사각형과 별개로 원본 사진의 둥근 화면 외곽선을 1536×1024 좌표의 곡선 마스크로 클리핑한다. QR 강조는 0.4초 대기 후 0.75초씩 두 번만 재생하고 사라진다.
- 카운터 사진의 손가락은 동일한 원본 사진에서 곡선 CSS 마스크로 앞쪽에 다시 합성한다. 화면을 가리는 배경 조각이 포함되지 않도록 손끝과 손톱 경계를 따른다. 별도 손 사진은 사용하지 않는다.
- 자동 내부 시연과 데이터 카운트다운은 분리한다. 일시정지는 제스처/자동 조작/템플릿 전환을 멈춘다. 실제 메뉴 렌더러 자체의 남은 시간은 시계 데이터로 계속 표시될 수 있다.

## 생성 자산과 최종 프롬프트 세트

도구: 기본 내장 `image_gen` 사용. 참고 사진은 분위기용이며 원본 사진을 그대로 게시하거나 워터마크를 지우지 않았다. 생성 원본 PNG는 Codex generated_images에 보존하고 프로젝트용 WebP 4개를 아래 경로에 저장했다. 최종 프롬프트 구성은 다음과 같다.

공통: `Use case: ads-marketing. ONE photorealistic landscape 3:2 commercial cafe photo, 1536x1024. Reddish-brown burl wood, terracotta shelving, brushed stainless counters, ivory narrow grid tile floors, chrome tubular furniture, cream upholstery, soft natural daylight. Warm neutral grading without yellow filter. No text, logos, watermarks or generated menu UI. Every device screen is blank pale gray with crisp unobstructed corners, to receive real HTML product UI later.`

- `venue.webp`: 참고 7번·8번 사진을 재료와 조명에만 사용. 새 매장, 사람 없음. 왼쪽 1/3은 문구를 얹을 조용한 실제 실내 공간. 오른쪽 카운터 위에 얇은 검정 16:9 TV 정확히 3대, 짧은 천장 폴과 벽 사이 여유. 앞쪽 은색 스탠드 위 가로 태블릿. 벽 매립 패널이나 비디오월 금지. 절제된 브런치 식기와 가구, 선명한 건축 사진 질감.
- `counter.webp`: 생성 venue를 같은 공간 참고로 사용. 카운터 태블릿을 크게 잡은 근접 사진. 오른쪽 중앙의 가로 검정 태블릿과 은색 스탠드, 거의 정면의 비어 있는 화면. 오른쪽 아래로 남색 소매의 여성 오른손, 검지는 오른쪽 아래 베젤 가까이에 두고 화면을 가리지 않음. 배경은 같은 선반·TV의 자연스러운 흐림, 얼굴 없음.
- `dining.webp`: 생성 venue를 공간 참고로 사용. 남성 손님의 왼쪽 뒤에서 테이블을 내려다봄. 쇄골 아래만, 얼굴·턱·반사상 없음. 차콜 니트, 손님 왼손이 가로 태블릿의 바깥 베젤을 잡고 하단을 우드 테이블에 가볍게 지지. 오른손은 옆에 쉬고 화면을 가리지 않음. 검정 셔츠/앞치마 직원의 물러나는 손은 오른쪽 위 끝에만 표시. 같은 카페와 브런치 소품, 빈 화면 네 모서리 보존.
- `phone.webp`: 생성 venue/dining을 공간 참고로 사용. 남색 긴소매 여성의 어깨 뒤에서 내려다보되 쇄골 아래만. 왼손이 검정 세로 휴대폰을 들고 전면 화면이 손님과 카메라 쪽을 향함. 후면 렌즈는 보이지 않음. 화면 모서리와 기기 전체를 보존하고 손가락은 바깥에만. 테이블 위 폰 너머 왼쪽 위에 글자 없는 QR 스티커. 오른손은 옆에 쉬며 휴대폰을 뒤집거나 셀카 자세로 만들지 않음.

## 검증 기록

- `lib/hero-cafe-motion.test.ts`: 스크롤 경계/역방향, 모든 기기의 projective 모서리 일치, 퇴화 기하 거부, 실제 카탈로그·일회성 previewOnly 범위, 첫 장면의3종 비순환 전환, 클릭 전 대기·반복 파동, 전화번호 한 자리씩 정/역입력 확인.
- 공통 사이트 UI 검사와 TypeScript/변경 파일 ESLint, 실제 브라우저의 PC·태블릿·모바일 시연을 검증한다. 검수 결과와 검토 배포는 PR에 기록한다.

## 2026-11-18 테이블 가장자리 교정

내장 `image_gen` 편집으로 QR 뒤쪽으로 둥글게 부풀었던 테이블의 먼 가장자리만 직선 원근으로 교정했다. 최종 프로젝트 자산은 `public/assets/hero-cafe-v1/phone-v2.webp`이며 기존 `phone.webp`와 생성 원본 PNG를 보존한다. 휴대폰·손·카메라 구도를 유지한 편집본에 맞춰 화면 투영과 곡선 마스크를 다시 맞췄다.

최종 프롬프트(내장 도구, 편집 대상은 기존 `phone.webp`):

```text
Use case: precise-object-edit. Edit target: the attached cafe phone photograph. Make ONE extremely local correction only: the far/back edge of the reddish burl-wood rectangular tabletop currently has an unnatural rounded bulge behind the QR sticker (near x=620..840,y=235..300 in the 1536x1024 input). Straighten this far tabletop edge into a single physically straight perspective line, running from the visible far-left edge near the coffee cup (approximately x=275,y=260), behind the phone, toward the far-right visible edge near x=1536,y=400. Remove only the bulging wedge of tabletop above that straight line, reconstructing the cafe chair/background in that narrow region naturally. Keep the QR sticker in its exact current position on the table, flat and fully on the tabletop. Absolutely preserve camera position, image composition, crop and 1536x1024 aspect/resolution. Preserve the phone and its blank pale-gray screen pixel geometry, every bezel edge, rounded screen corner and device location; preserve both hands and fingers, the QR sticker and QR pattern, cup, food, all remaining wood grain, colors and lighting. Do not add any screen UI or text, new objects, symbols, logos, watermarks. Keep this same photograph, not a new scene. Return the full edited photograph with only that tabletop edge repaired.
```

## 2026-11-18 진행 표시·투명 헤더·사진 추가 보정

- 오른쪽은 6px 흰색 점과 선택 명도만 표시한다. 공통 compact 32px 클릭 영역을 사용하고 점 중심 간격은 32px이다. 공통 버튼의 클릭/키보드/정지·재생 기능은 보존한다. 제목 설명 아래 공통 `ProgressBar appearance="media"`는 현재 장면의 재생 진행률을 표시한다.
- 홈에서만 사진이 헤더 뒤를 채우며 5개 장면 전체의 실제 아래 경계에서 투명 헤더가 기존 흰색으로 바뀐다. 본문·다른 경로·다이닝의 기존 헤더는 독립적이다.
- 모바일 첫 장면에도 사진 상단 14% 구간의 페이드를 적용해 흐린 배경과 선명한 사진 사이 수평 절단선을 없앤다.
- 모바일 QR 장면은 스티커와 휴대폰이 함께 보이는 overview 배율을 사용하고 다음 모바일 장면에서 다시 가까워진다.
- QR 스티커를 테이블 안쪽으로 옮기고 먼 가장자리를 다시 직선으로 교정했다. 새 최종 자산은 `public/assets/hero-cafe-v1/phone-v3.webp`, 도구는 내장 `image_gen` 편집이다. 앞선 원본과 v2는 보존한다.

최종 추가 편집 프롬프트:

```text
Use case: precise-object-edit. EDIT the supplied 1536x1024 cafe photograph; keep this exact image, camera/crop, lighting, people, phone and environment. Make only two targeted edits. (1) Move the same QR sticker slightly inward onto the tabletop, approximately 25 pixels LEFT and 60 pixels DOWN toward the viewer: its current center is about (715,345), the new center should be about (690,405). Keep its size and natural flat perspective; do not duplicate it. Reconstruct the small old sticker location with matching continuous burl wood. Leave a comfortable visible tabletop margin between the sticker and the far edge; keep it clear of the fingers. (2) The FAR/BACK edge of the rectangular tabletop must be an absolutely ruler-straight perspective line. It is still subtly bowed in the input. Precisely align every visible segment to one mathematical line from (300,270) to (1535,407). Continue the same collinear edge behind the phone/foreground occlusions. No convex bulge, sag, concave dip, local wobble, rounded corner near QR, lens distortion or curved seam. The room stays above that line and burl tabletop below; naturally reconstruct only the narrow strip needed. Preserve cup/plate/food/vase and all hands even where they occlude that edge. Do not add a drawn guide line or contrasting stroke. CRITICAL invariants: keep the phone silhouette, rounded pale-gray BLANK screen, all four screen boundaries, both hands and exact device position pixel-aligned to the input because HTML will be projected on it. Keep everything outside these two small edit regions unchanged. Do not invent UI, text, logos, watermarks, extra stickers or objects. Full image, same 1536x1024 framing.
```

## 2026-11-18 장면별 재생 진행과 작은 점 보정

사용자 정정에 따라 전체 hero를 합친 게이지는 사용하지 않는다. 각 장면의 0–100% 재생값을 0.1% 단위로 표시한다. `heroSceneAt`은 전체 스크롤 위치를 현재 장면·진행률·해당 장면의 재생 밀리초로 변환한다. 자동 재생, 바, 카메라와 실제 미리보기 시연은 같은 장면 시계를 따른다. 점 선택은 선택한 장면의 0%에서 시작하고 마지막 장면은 100%에서 머문다. 자동 재생 중의 스크롤 이벤트를 수동 탐색으로 다시 해석하지 않는다.

수동 스크롤은 장면 안의 재생 위치를 바꾸고, 마지막 입력 2.2초 후 그 위치부터 이어간다. 역방향 탐색은 제스처가 멈춘 뒤 일회성 미리보기를 다시 준비하여 해당 시점까지의 페이지·팝업·장바구니 상태를 순서대로 복원한다. 메뉴 시연의 독립 타이머는 제거하며 실제 UI 반영을 위해 한 tick에 한 동작만 적용한다. 실제 할인 카운트다운의 시계 데이터는 이 시연 타임라인과 별도다.

점은 8px에서 6px로 줄이고 공통 compact 클릭 영역을 적용해 중심 간격을 44px에서 32px로 좁혔다. 검토 배포 툴바를 피하려고 두었던 추가 오른쪽 16px 여백을 제거했다. Vercel Toolbar는 사이트 UI가 아니며 운영 사이트 일반 방문자 화면을 별도로 확인한다.

## 휴대폰 · 세로 화면 사진 (2026-12-31)

- 휴대폰과 세로 화면은 `public/assets/hero-stacked-v1/`을 쓴다. 원본 사진을 가장자리 흐림 없이 잘라 위 · 옆에 검은 공간이 없다. 첫 장면만 사진의 위아래 가장자리 색을 부드럽게 이어 늘린다. `node scripts/build-hero-stacked.mjs`로 다시 만들고, 자르는 자리는 `HERO_STACKED_PHOTOS`다.
- 사진에는 그 장면의 첫 메뉴 화면이 들어 있다. 메뉴 캡처를 바꾸면 이 사진도 다시 만든다.
- 뒤 장면의 메뉴 그림은 첫 사진이 뜨면 차례로 미리 받는다. 자동으로 넘어갈 때 다음 장면이 아직이면 지금 장면에서 최대 8초 기다린다.
- 맨 위로 버튼은 첫 화면을 지난 뒤에 나온다.

## 휴대폰 메모리 (2027-01-01)

아이폰이 빠르게 내릴 때 페이지를 닫던 문제. 맥의 사파리 엔진(WKWebView, 390×760)으로 재면 첫 화면이 지나간 뒤에도 약 600MB를 붙잡고 있었다.

- 휴대폰 · 세로 화면은 장면을 두 개까지만 둔다: 넘어가는 동안은 지금 장면과 떠나온 장면, 1.1초 뒤에는 지금 장면과 다음 장면. 첫 화면에서 멀어지면(화면 높이의 60%) 모두 내린다.
- 휴대폰은 장면을 절반 크기로 놓고 카메라가 두 배로 키운다(`shrink`). 메뉴 화면도 TV 1/3, 카운터 · 테이블 1/2, 휴대폰 1/1.5 크기로 만들어 붙인다. 원래 크기로 되돌리면 층 하나가 아이폰에서 120MB가 된다.
- 가림 그림(마스크)은 화면 자리에만 씌운다(`maskBox`). 사진 아래쪽 어두워짐은 사진에 들어 있다.
- 미리 받는 그림은 받기만 하고 풀어 두지 않는다(`decode()` 금지).
- 아래 섹션의 반복 움직임은 화면 근처에서만 돈다(`HomeNear`).
