/** Official site only; rem values resolve from the normal 16px site base. */
export const SITE_MOBILE_SPACING = [
  { token: "--site-space-detail", rem: .25, label: "밀접한 세부 정보", usage: "카드 분류와 제목, 구조와 해시태그 등 같은 정보 묶음 내부. 일반 본문·필드 간격과 구분" },
  { token: "--site-space-copy", rem: .5, label: "관련 문구", usage: "분류·보조 설명, 연결된 짧은 문구" },
  { token: "--site-space-title-copy", rem: .75, label: "제목과 설명", usage: "페이지·섹션 제목과 바로 아래 설명" },
  { token: "--site-space-block", rem: 1, label: "작은 블록", usage: "썸네일과 카드 정보, 약관과 저작권" },
  { token: "--site-space-group", rem: 1.5, label: "콘텐츠 묶음", usage: "탭 안내의 위아래, 도구와 목록, 카드 내부" },
  { token: "--site-space-content", rem: 2, label: "주요 콘텐츠", usage: "제목 그룹과 첫 콘텐츠, 필터와 결과, 페이지네이션" },
  { token: "--site-space-card", rem: 3, label: "독립 카드 사이", usage: "독립 카드. 모바일 템플릿 목록은 가로12px·세로32px" },
  { token: "--site-space-section", rem: 4, label: "새 섹션", usage: "콘텐츠와 별도 상담 영역, 마케팅 섹션" },
  { token: "--site-surface-inset", rem: 1.25, label: "표면 안쪽", usage: "실제로 필요한 관리 패널·안내 표면의 내부 여백. 열린 목록/상세에는 추가하지 않음" },
] as const;
export const SITE_MOBILE_MAX_WIDTH = 767;

/** Base px values are documentation data; CSS resolves rem and owns the layout. */
export const SITE_CONTENT_COMPOSITION = [
  { role: "작업 박스 안쪽", mobile: 20, wide: 24, owner: "ContentPanel", usage: "관리 문맥에서 필요한 독립 작업·정보 패널" },
  { role: "조밀한 안내 안쪽", mobile: 16, wide: 16, owner: 'ContentPanel density="compact"', usage: "짧은 안내와 상태 피드백" },
  { role: "박스 안의 콘텐츠 묶음", mobile: 24, wide: 24, owner: "ContentPanel / site-stack-group", usage: "제목 그룹 → 폼 → 별도 행동 묶음" },
  { role: "브레드크럼과 현재 제목", mobile: 12, wide: null, owner: "SitePageHeader / SiteBreadcrumb", usage: "모바일에서 제목 바로 위에 같은 시작 정렬선으로 표시" },
  { role: "제목과 설명", mobile: 12, wide: 12, owner: "site-stack-title", usage: "페이지 내부 섹션·박스 제목과 설명" },
  { role: "필드·작은 블록 사이", mobile: 16, wide: 16, owner: "site-form-row / site-stack-block", usage: "연결된 입력 필드·폼과 도움말 · 컨트롤만 나란히 놓으면 data-alignment=center" },
  { role: "라벨과 입력·관련 문구", mobile: 8, wide: 8, owner: "site-field-stack / site-stack-copy", usage: "라벨 → 입력, 이름 → 날짜, 연결된 짧은 문구" },
  { role: "정보 필드 사이", mobile: 24, wide: 24, owner: "DetailGrid / DetailField", usage: "정보 값은 본문16px, 라벨14px. 개별 정보 필드에 박스를 중첩하지 않음" },
  { role: "선택 항목 사이", mobile: 8, wide: 8, owner: "CheckboxFieldGroup / CheckboxField", usage: "네이티브 체크박스·14px 라벨·13px 메타, 기본 컨트롤 높이 이상" },
  { role: "버튼 사이", mobile: 8, wide: 8, owner: "site-action-row", usage: "문구 너비, 시작 정렬, 좁으면 순서대로 줄바꿈" },
] as const;

/** PC role hierarchy; mobile/tablet retain their registered control sizes. */
export const SITE_COMPONENT_HIERARCHY = [
  { role: "화면 탐색", desktop: "18px / 최소44px", icon: "20px", api: 'Tabs·NavigationTabs purpose="page" / md·lg', rule: "아래 주요 화면 전체를 전환. 관리 화면도 동일하며 작은 보조 버튼보다 우선" },
  { role: "콘텐츠 영역·목록 분류", desktop: "16px / 최소44px", icon: "20px", api: 'purpose="section|category" / md·lg', rule: "영역 안의 콘텐츠 전환·분류. 문서형도 같은 글자 크기, lg 영역·문서형은48px" },
  { role: "목록 상태", desktop: "16px / 레일44·48px", icon: "20px", api: 'purpose="state" / md·lg', rule: "이용 중·복구 가능처럼 결과 목록을 분류. lg 항목40px·레일48px" },
  { role: "주요 실행·완료", desktop: "16px / 44·48px", icon: "20px", api: 'Button 기본 primary / size="lg" / data-purpose="primary-action"', rule: "저장·등록 등 현재 작업의 주요 실행44px, 가입·결제 같은 큰 완료48px" },
  { role: "보조 실행", desktop: "14px / 44px", icon: "16px", api: 'Button variant="outline|secondary"', rule: "복사·취소 등 보조 실행. 주요 실행과 나란할 때 같은 기본 높이 유지" },
  { role: "헤더 하위 탐색", desktop: "14px / 행40·44px", icon: "16px", api: "--type-menu-nav-size", rule: "주메뉴16px보다 작은 고객센터·계정 레이어14px·500. 계정 이름은 type-menu-title16px·600" },
  { role: "밀집 도구", desktop: "14px / 32px", icon: "16px", api: 'Button size="compact" / TabsList size="sm"', rule: "표·카드 내부 짧은 조작. 상위 탐색을 작게 만들기 위한 용도로 쓰지 않음" },
] as const;

/** Compact control internals; never reuse content-panel gaps for menu rows. */
export const SITE_CONTROL_DENSITY = [
  { role: "헤더 만들기·프로필", value: "버튼36px / 프로필32px", token: "--ui-header-action-height / --ui-control-height-compact", rule: "계정 아이콘 클릭 영역40px 유지. 본문 실행·입력44px와 별도 역할" },
  { role: "PC 헤더 계정 도구 간격", value: "12px", token: "--ui-header-action-gap", rule: "1280px 이상 알림·프로필·만들기를 한 묶음으로 적용. 앞쪽 계정 링크와 구분선·모바일 간격은 유지" },
  { role: "계정 레이어", value: "너비320px / 항목40px / 항목 간 gap0", token: "--ui-control-height-md / --site-panel-inset-compact / --site-space-title-copy", rule: "안쪽16px, 그룹 경계 양쪽12px, 계정 소개 프로필44px. 행 바깥에 폼용16px 간격을 추가하지 않음" },
  { role: "푸터 메뉴 글자", value: "PC·태블릿 제목16px / 메뉴·연락처14px", token: "--type-body-size / --type-body-sm-size / --type-label-size", rule: "모바일 서비스·이용 안내 제목과 메뉴·연락처는14px. 기존 조작 높이 유지" },
  { role: "모바일 푸터 목록·링크", value: "44px / 펼친 메뉴1열", token: "--ui-control-height-header", rule: "서비스·이용 안내·사업자 정보3개 기본 접힘. 별도 고객지원 묶음 없이 문의는 이용 안내, 연락처는 사업자 정보에 보존. 모바일 이용 안내의 마이 메뉴 제외" },
  { role: "모바일 푸터 묶음 간격", value: "안쪽·소개→메뉴24px / 메뉴 위4·아래12px", token: "--site-space-group / --site-space-detail / --site-space-title-copy", rule: "링크 사이 세로 gap0. 요약·링크44px 복구. 사업자 정보 행8px·연락처 앞8px, 하단 정책 앞16px" },
  { role: "입력·검색·셀렉트 모서리", value: "12px · 1px 공통 경계", token: "--ui-radius-field / --ui-border", rule: "일반 도구 검색과 FAQ의 대표 검색이 같은 모양을 공유. 카탈로그 검색은 기존 규격" },
  { role: "텍스트 버튼과 칩", value: "버튼 8px / 칩 캡슐형", token: "--ui-radius-control-rounded / --ui-radius-control", rule: "실행·박스형 이동은 문구 기준 폭. 상태·유형 칩은 둥근 모양" },
  { role: "선택 라벨·개수 / 화살표 최소 여유", value: "PC·태블릿8 / 8px", token: "--ui-multiselect-count-gap / --site-select-trailing-space", rule: "768px 이상에서만 축소. 모바일 기존16 / 12px와 아코디언8px 유지" },
  { role: "대표 검색 글자", value: "모바일16 / 태블릿·PC18px", token: "SearchField fieldSize=search / --site-type-16/18", rule: "FAQ 같은 대표 검색. 일반 도구 입력14px·터치16px와 구분" },
  { role: "검색·필터 도구 너비", value: "PC 검색 최대288px / 선택은 내용 기준", token: "FilterToolbar / --ui-filter-search-width", rule: "동일 그룹은 가장 넓은 컨트롤에 맞춘 같은 너비. 남는 폭을 채우지 않고 공간이 부족하면 줄바꿈" },
  { role: "일반 조작 글자", value: "14px", token: "--type-control-size", rule: "버튼·필드 라벨·드롭다운 내부 전용. 사이트 탐색·제목·본문은 제외하며 공통 와이드 보정 유지" },
  { role: "일반 입력값·셀렉트 선택값", value: "글자 16px / 높이 44px", token: "--ui-field-font-size / --ui-field-height-md", rule: "공개·관리 화면 공통. 모든 기기에서 보통 굵기400" },
  { role: "필터·표 안 입력값", value: "PC 14px / 터치 16px", token: "--ui-compact-field-font-size", rule: "공통 필터·표 또는 data-field-density=compact. 입력창 높이와 무관" },
  { role: "한 줄 필드와 실행 높이", value: "소 32px(터치 40px) / 중 44px / 대 48px", token: "--ui-box-height-sm/md/lg", rule: "같은 행에서 크기와 세로 중심을 일치. FAQ 대표 검색과 인증의 주요 완료는 대" },
  { role: "본문 실행 버튼", value: "일반 높이 44px / 주요 글자 16px", token: "--ui-box-height-md / --type-primary-button-size", rule: "보조 글자14px, 일반 아이콘 도구는 독립 클릭 영역40/32px" },
  { role: "드롭다운 항목", value: "32px / 터치40px", token: "--ui-menu-row-height", rule: "글자가 길면 자연스럽게 늘어나며 항목 간 gap은0" },
  { role: "드롭다운 안쪽", value: "8px", token: "--ui-menu-inset", rule: "옵션 행에 페이지/패널의16·24px 여백을 재사용하지 않음" },
  { role: "목록 구획 사이", value: "4px", token: "--ui-menu-section-gap", rule: "전체 선택·구분선·옵션 목록 사이" },
  { role: "아이콘·문구 / 버튼 사이", value: "8px", token: "--ui-control-gap", rule: "버튼·필드 내부와 관련 행동 간 공통 간격" },
  { role: "입력·버튼 좌우", value: "12px / 큰 행동16px", token: "--ui-control-padding-inline/lg", rule: "일반 컨트롤 내부. 검색의 원형 실행은 높이에서 여백을 계산" },
  { role: "체크박스·라디오", value: "16px", token: "--ui-choice-size", rule: "시각 크기. 클릭은 라벨 행 전체로 확장" },
  { role: "일반 탭 높이", value: "32 / 36 / 40px", token: "--site-tab-height", rule: "모바일·태블릿 기본값. PC는 위계에 따라 화면 탐색18px·영역/분류16px, sm 보조14px. 영역형·문서형·룸 선택은40·44·48px" },
  { role: "마이페이지 상태 탭", value: "PC 탭40px / 레일48px / 글자16px", token: "purpose=state / size=lg", rule: "이용 중·복구 가능을 전환. 모바일·태블릿은 탭36px·레일44px·글자14px 유지" },
  { role: "탭 선택 밑줄", value: "3px", token: "--site-tab-indicator-width", rule: "주요 화면·분류·알림 공통. 높이·여백·선택선 너비와 위치는 유지" },
  { role: "알림 분류 탭", value: "최소48px · 상하8px · 글자14px", token: "--ui-control-height-lg / --site-space-copy", rule: "NotificationPanel 공통 규격. 팝업·알림 이력·컴포넌트 예시에 동일 적용" },
  { role: "룸 선택·추가", value: "40 / 44 / 48px · 글자16px", token: "--site-room-control-height / --site-type-16", rule: "sm·md·lg. 같은 묶음의 추가와 선택이 한 크기 설정을 공유. 너비는 정사각 아이콘/내용 기준 텍스트로 구분" },
] as const;
