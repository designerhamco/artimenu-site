export type GuidePlan = "basic" | "dining" | "display";
export type GuideDevice = "windows" | "mac" | "ipad" | "android";
export type GuideBrowser = "chrome" | "edge" | "safari" | "samsung";
export type GuideSectionId = "connection" | "fullscreen" | "zoom" | "card" | "order-option" | "time-sale" | "price-column" | "cover" | "page" | "course" | "publish" | "table" | "order-on" | "counter" | "kitchen" | "calls" | "design" | "featured" | "language" | "staff" | "staff-permission" | "billing" | "subscription-cancel" | "ai-credit" | "password" | "two-factor" | "print" | "pickup" | "widget" | "ad";
export type GuideVideo = { src: string; captionsSrc: string; poster?: string };
export type GuideControl = "more" | "fullscreen" | "menu-fullscreen" | "menu-fullscreen-wide" | "zoom-in" | "zoom-out";
export type GuideStep = string | readonly (string | { control: GuideControl })[];
export type GuideScreen = "tv" | "monitor";
export type GuideShortcut = {
  device: string;
  commands: readonly { label: string; keys: readonly string[] }[];
};
/**
 * 목록과 한 편 보기의 짧은 글은 `CARDS`에 있다 (2027-01-02). 여기의 단계는 화면에 보이지 않고
 * 화면 낭독기에만 들린다. 드문 문제는 자주 묻는 질문(FAQ.tsx)에 둔다.
 */
export type GuideSection = {
  id: GuideSectionId;
  title: string;
  body: string;
  steps: readonly GuideStep[];
  /** The menu's own 전체 화면 button (2026-12-08): shown first; `steps` and `shortcuts` become the fallback. */
  button?: readonly GuideStep[];
  shortcuts?: readonly GuideShortcut[];
  toolbar?: readonly { device: string; steps: readonly string[] }[];
  /** Steps per screen type (display connection); the guide shows a 화면 종류 switch, the first entry is the default. */
  screens?: readonly { id: GuideScreen; label: string; steps: readonly GuideStep[] }[];
  note?: string;
  sources?: readonly { label: string; href: string }[];
};

// TV 여러 대 (2026-12-07): one browser device per TV; each TV keeps its own page through ?page=n.
const DISPLAY_MULTI_TV_STEP: GuideStep =
  "TV가 여러 대라면 TV마다 이 순서를 반복하고, 각 TV에서 보여줄 페이지로 넘겨 둬요. 주소 끝에 ‘?page=2’처럼 페이지 번호를 붙여 열면 처음부터 그 페이지가 열려요.";

const DISPLAY_TV_STEPS: readonly GuideStep[] = [
  "TV를 켜고 홈 화면에서 ‘인터넷’(웹 브라우저) 앱을 열어요.",
  "리모컨으로 주소창을 선택하고 공개 메뉴판 주소를 입력해요.",
  "TV 설정에서 화면 보호기와 절전(자동 꺼짐)을 꺼요.",
  DISPLAY_MULTI_TV_STEP,
];

/** 편집 방법 가이드 (2027-01-01): 단계는 AmOrderOptionScene의 자막과 같은 순서다. */
export const ORDER_OPTION_GUIDE: GuideSection = {
  id: "order-option",
  title: "주문 옵션 넣기",
  body: "토핑이나 맵기처럼 손님이 메뉴를 담을 때 고르는 항목이에요.",
  steps: [
    "메뉴판 구성에서 메뉴를 눌러요.",
    "‘옵션 묶음 추가’를 눌러요.",
    "옵션 이름을 적어요.",
    "선택지와 추가 금액을 적어요.",
    "몇 개까지 고를지 정해요.",
    "‘저장’을 눌러요.",
  ],
  note: "매장 운영의 ‘주문 받기’가 켜져 있어야 손님에게 나와요.",
};

/** 단계는 AmTimeSaleScene의 자막과 같은 순서다. */
export const TIME_SALE_GUIDE: GuideSection = {
  id: "time-sale",
  title: "기간할인 넣기",
  body: "정한 시간 동안만 할인가와 남은 시간, 배지를 메뉴판에 보여줘요.",
  steps: [
    "메뉴판 구성에서 할인할 메뉴를 눌러요.",
    "‘타임 세일’을 켜요.",
    "시작과 종료 일시를 정해요.",
    "할인가를 적어요.",
    "표시 방식에서 남은 시간이나 원하는 문구를 골라요.",
    "배지 문구를 적어요.",
    "‘저장’을 눌러요.",
  ],
  note: "할인 시간이 끝나면 원래 가격으로 돌아가요.",
};

/** 단계는 AmPriceColumnScene의 자막과 같은 순서다. */
export const PRICE_COLUMN_GUIDE: GuideSection = {
  id: "price-column",
  title: "옵션 컬럼 넣기",
  body: "HOT과 ICE, 사이즈처럼 여러 가격을 나란히 보여줘요.",
  steps: [
    "메뉴판 구성에서 카테고리를 눌러요.",
    "가격 옵션 컬럼에 HOT을 적고 ‘추가’를 눌러요.",
    "ICE도 똑같이 추가해요.",
    "메뉴마다 눌러 옵션별 가격을 적어요.",
    "‘저장’을 눌러요.",
  ],
  note: "비워 둔 가격은 ‘-’로 보이고 주문할 수 없어요.",
};

/** 단계는 AmCoverPageScene의 자막과 같은 순서다. */
export const DINING_COVER_GUIDE: GuideSection = {
  id: "cover",
  title: "커버 페이지 만들기",
  body: "손님이 메뉴판을 열면 맨 처음 보이는 화면이에요.",
  steps: [
    "편집 화면에서 ‘커버 페이지’를 눌러요.",
    "커버 페이지를 켜요.",
    "커버 제목과 설명을 적어요.",
    "커버 이미지를 골라요.",
    "‘저장’을 눌러요.",
  ],
  note: "커버의 색과 글꼴은 ‘디자인’에서 바꿔요.",
};

/** 단계는 AmDiningPageScene의 자막과 같은 순서다. */
export const DINING_PAGE_GUIDE: GuideSection = {
  id: "page",
  title: "페이지와 메뉴 넣기",
  body: "코스, 단품, 와인처럼 페이지를 나눠 메뉴를 넣어요.",
  steps: [
    "메뉴판 구성에서 ‘+ 페이지’를 눌러요.",
    "페이지 이름을 적어요.",
    "PC·태블릿 배치에서 1열이나 2열을 골라요.",
    "‘+ 카테고리’를 누르고 이름을 적어요.",
    "‘+ 메뉴’를 누르고 메뉴명과 가격을 적어요.",
    "나머지 카테고리와 메뉴도 똑같이 더해요.",
    "‘저장’을 눌러요.",
  ],
  note: "휴대폰에서는 항상 1열로 보여요.",
};

/** 단계는 AmCourseScene의 자막과 같은 순서다. */
export const DINING_COURSE_GUIDE: GuideSection = {
  id: "course",
  title: "코스 넣기",
  body: "여러 요리를 묶어 코스 가격 하나로 보여줘요.",
  steps: [
    "메뉴판 구성에서 ‘+ 카테고리’를 눌러요.",
    "종류에서 ‘코스’를 골라요.",
    "코스 이름을 적어요.",
    "코스 가격을 적어요.",
    "‘+ 메뉴’를 눌러 요리를 차례로 넣어요.",
    "‘저장’을 눌러요.",
  ],
  note: "요리마다 적은 가격은 손님에게 보이지 않고, 주문도 코스 하나로 받아요.",
};

/** 단계는 AmDisplayPageScene의 자막과 같은 순서다. */
export const DISPLAY_PAGE_GUIDE: GuideSection = {
  id: "page",
  title: "페이지 만들기",
  body: "TV에 보여줄 화면을 하나씩 만들어요.",
  steps: [
    "메뉴판 구성에서 ‘+ 페이지’를 눌러요.",
    "페이지 이름을 적어요.",
    "화면 구성에서 전체 메뉴형이나 이미지 + 메뉴 분할형을 골라요.",
    "분할형이면 이미지를 골라요.",
    "‘+ 카테고리’를 누르고 이름을 적어요.",
    "‘+ 메뉴’를 누르고 메뉴명과 가격을 적어요.",
    "‘저장’을 눌러요.",
  ],
  note: "포스터나 영상만 보여주려면 화면 종류에서 ‘프로모션 페이지’를 골라요.",
};

/** 단계는 AmPublishScene의 자막과 같은 순서다. */
const publishGuide = (note: string): GuideSection => ({
  id: "publish",
  title: "만들고 공개하기",
  body: "메뉴를 넣고 ‘공개’로 바꾸면 손님이 볼 수 있어요.",
  steps: [
    "‘메뉴판 구성’에서 메뉴를 넣어요.",
    "‘저장’을 눌러요.",
    "‘공개 설정’을 눌러요.",
    "‘공개’를 골라요.",
    "한 번 더 ‘저장’을 눌러요.",
  ],
  note,
});

/** 단계는 AmDesignScene의 자막과 같은 순서다. */
export const DESIGN_GUIDE: GuideSection = {
  id: "design",
  title: "디자인 바꾸기",
  body: "색과 글꼴을 메뉴판을 보면서 바꿔요.",
  steps: [
    "‘디자인’을 눌러요.",
    "‘디자인 편집 열기’를 눌러요.",
    "바꿀 색을 눌러요.",
    "색을 고르고 ‘적용’을 눌러요.",
    "‘저장’을 눌러요.",
  ],
  note: "다른 템플릿으로 바꾸려면 ‘디자인’ 아래쪽의 템플릿 목록에서 골라요.",
};

/** 단계는 AmFeaturedScene의 자막과 같은 순서다. */
export const FEATURED_GUIDE: GuideSection = {
  id: "featured",
  title: "대표 이미지 넣기",
  body: "메뉴판 맨 위에 매장 사진이나 추천 메뉴 사진을 보여줘요.",
  steps: [
    "‘대표 영역’을 눌러요.",
    "‘추가’를 눌러요.",
    "‘파일 선택’에서 사진을 골라요.",
    "아래의 ‘추가’를 눌러요.",
    "‘저장’을 눌러요.",
  ],
  note: "‘이미지 + 대표 상품’을 고르면 사진 위에 메뉴 이름과 가격도 보여요.",
};

/** 단계는 AmWidgetScene의 자막과 같은 순서다. */
export const WIDGET_GUIDE: GuideSection = {
  id: "widget",
  title: "위젯 넣기",
  body: "메뉴 사이에 할인이나 매장 소식을 사진과 글로 넣어요.",
  steps: [
    "‘메뉴판 구성’에서 ‘위젯’을 눌러요.",
    "‘이미지 + 텍스트’를 골라요.",
    "‘파일 선택’에서 사진을 골라요.",
    "제목과 내용을 적어요.",
    "‘저장’을 눌러요.",
  ],
  note: "사진만 넣거나 글만 넣을 수도 있어요.",
};

/** 단계는 AmAdScene의 자막과 같은 순서다. */
export const AD_GUIDE: GuideSection = {
  id: "ad",
  title: "광고 띄우기",
  body: "손님이 메뉴판을 열 때 새 메뉴나 이벤트를 먼저 보여줘요.",
  steps: [
    "‘광고’를 눌러요.",
    "‘이미지 추가’에서 그림을 골라요.",
    "스위치를 켜요.",
    "‘저장’을 눌러요.",
  ],
  note: "그림은 세로 4:5, 1080×1350px로 만들면 잘리지 않아요.",
};

/** 단계는 AmLanguageScene의 자막과 같은 순서다. */
export const LANGUAGE_GUIDE: GuideSection = {
  id: "language",
  title: "외국어 메뉴판",
  body: "영어, 중국어, 일본어 메뉴판을 함께 만들어요. 손님이 메뉴판에서 언어를 골라요.",
  steps: [
    "‘다국어’를 눌러요.",
    "보여줄 언어를 골라요.",
    "‘저장’을 눌러요.",
    "‘AI 번역’을 눌러요.",
    "번역을 보고 한 번 더 저장해요.",
    "손님이 메뉴판의 언어 버튼에서 언어를 골라요.",
  ],
  note: "AI 번역은 언어 하나에 1크레딧을 써요. 직접 적어 넣으면 크레딧을 쓰지 않아요.",
};

const TABLE_QR_NOTE = "테이블에 붙일 QR은 매장 운영에서 받아요.";

/** 단계는 AmTableQrScene의 자막과 같은 순서다. */
export const TABLE_QR_GUIDE: GuideSection = {
  id: "table",
  title: "테이블 등록하고 QR 받기",
  body: "테이블마다 QR을 만들어 붙이면, 어느 테이블의 주문인지 알 수 있어요.",
  steps: [
    "매장 운영의 ‘테이블 배치’에서 룸을 추가해요.",
    "빈칸의 ‘추가’를 눌러요.",
    "테이블 이름을 적고 ‘추가’를 눌러요.",
    "‘배치도 저장’을 눌러요.",
    "‘QR 모두 받기’를 눌러 QR을 받아요.",
    "인쇄해서 테이블에 붙여요.",
  ],
  note: "‘주문 받기’가 켜져 있으면 배치를 바꿀 수 없어요. 잠시 끄고 바꿔 주세요.",
};

/** 단계는 AmOrderOnScene의 자막과 같은 순서다. */
export const ORDER_ON_GUIDE: GuideSection = {
  id: "order-on",
  title: "주문 받기 켜기",
  body: "스위치를 켜면 손님이 메뉴판에서 바로 주문할 수 있어요.",
  steps: [
    "‘매장 운영’을 열어요.",
    "위쪽의 ‘주문 받기’를 켜요.",
    "손님 메뉴판에 장바구니와 ‘주문하기’가 생겼는지 확인해요.",
  ],
  note: "스위치가 눌리지 않으면 메뉴판 공개와 테이블 등록을 먼저 해 주세요.",
};

export const COUNTER_GUIDE: GuideSection = {
  id: "counter",
  title: "카운터에서 주문 처리하기",
  body: "새 주문을 접수하고, 음식을 낸 뒤 결제까지 해요.",
  steps: [
    "새 주문이 오면 테이블에 주황색 줄이 생겨요.",
    "테이블을 눌러 주문을 열어요.",
    "‘접수하기’를 누르면 주방으로 넘어가요.",
    "음식을 내준 뒤 ‘픽업·서빙 완료’를 눌러요.",
    "‘결제하기’를 누르고 결제를 기록해요.",
  ],
  note: "‘접수하기’가 안 보이면 자동 접수가 켜져 있어요. 설정 › 주문에서 바꿔요.",
};

export const KITCHEN_GUIDE: GuideSection = {
  id: "kitchen",
  title: "주방 화면 쓰기",
  body: "들어온 주문을 보고, 만들기 시작할 때와 다 만들었을 때 눌러요.",
  steps: [
    "접수한 주문이 ‘조리 전’에 보여요.",
    "‘조리 시작’을 눌러요.",
    "다 만든 메뉴는 깃발을 눌러요.",
    "‘조리 완료’를 눌러요.",
    "카운터에 ‘서빙 대기’로 보여요.",
  ],
  note: "15분이 넘은 주문은 빨간색 ‘늦음’으로 보여요.",
};

export const CALLS_GUIDE: GuideSection = {
  id: "calls",
  title: "호출 처리하기",
  body: "손님이 메뉴판에서 직원을 부르면 바로 떠요.",
  steps: [
    "손님이 메뉴판에서 ‘직원 호출하기’를 눌러요.",
    "‘호출 처리’에 호출이 바로 떠요.",
    "‘확인하러’를 누르고 테이블로 가요.",
    "다녀와서 ‘처리 완료’를 눌러요.",
  ],
  note: "호출이 오지 않으면 위쪽의 ‘호출 받기’가 켜져 있는지 봐요.",
};

export const PICKUP_GUIDE: GuideSection = {
  id: "pickup",
  title: "픽업 요청 쓰기",
  body: "음식이 다 되면 번호로 손님을 불러요.",
  steps: [
    "‘설정’의 음식 전달 방식에서 ‘손님이 가지러 와요’를 고르고 저장해요.",
    "주방에서 조리 완료를 누르면 ‘픽업 요청’의 ‘준비됐어요’로 번호가 와요.",
    "‘대기판에 띄우기’를 눌러요.",
    "‘고객 대기판 열기’로 연 화면을 TV나 모니터에 띄워 두면 손님이 번호를 보고 와요.",
    "음식을 주고 ‘픽업 완료’를 눌러요.",
  ],
  note: "포스나 전화로 받은 주문은 ‘번호 직접 등록’으로 올려요. 디스플레이 메뉴판도 이 방법으로 써요.",
};

export const PRINT_GUIDE: GuideSection = {
  id: "print",
  title: "영수증 인쇄하기",
  body: "영수증 프린터로 주방 주문서와 손님 영수증을 뽑아요.",
  steps: [
    "‘설정’에서 ‘이 기기’를 눌러요.",
    "프린터에 넣은 용지 폭을 고르고 ‘시험 인쇄’를 눌러요.",
    "인쇄 창에서 영수증 프린터를 고르고 ‘인쇄’를 눌러요.",
    "‘주문이 접수되면 자동 인쇄’를 켜요.",
    "손님 영수증은 카운터에서 테이블을 누르고 ‘청구서’를 눌러요.",
  ],
  note: "프린터가 연결된 기기에서 설정해요. 자동 인쇄는 그 기기에 매장 운영 화면이 켜져 있어야 나와요.",
};

export const STAFF_GUIDE: GuideSection = {
  id: "staff",
  title: "직원 초대하기",
  body: "메뉴 편집이나 주문 받기를 직원과 나눠 맡아요.",
  steps: [
    "마이페이지의 ‘직원 관리’에서 ‘직원 초대’를 눌러요.",
    "본인 확인 창이 나오면 메일로 온 코드 6자리를 넣어요.",
    "직원 이메일을 적고 역할과 초대할 메뉴판을 골라요.",
    "‘초대 이메일 보내기’를 눌러요.",
    "직원이 메일에서 ‘초대 확인하기’를 눌러요.",
    "직원이 그 이메일로 로그인하거나 가입하고 ‘직원 초대 수락하기’를 눌러요.",
  ],
  note: "초대는 7일 동안 쓸 수 있어요. 직원은 초대받은 이메일로 로그인해야 해요.",
};

export const STAFF_PERMISSION_GUIDE: GuideSection = {
  id: "staff-permission",
  title: "직원 권한 정하기",
  body: "직원마다 볼 수 있는 것과 할 수 있는 일을 정해요.",
  steps: [
    "마이페이지의 ‘직원 관리’에서 직원 옆의 ‘권한 설정’을 눌러요. 본인 확인 창이 나오면 코드를 넣어요.",
    "하는 일에 맞는 역할을 골라요. 매니저, 홀 직원, 주방 직원, 메뉴 편집자가 있어요.",
    "더 맡기거나 빼고 싶은 일이 있으면 ‘세부 조정’을 펼쳐요.",
    "‘매출 보기’처럼 맡길 일을 켜거나 꺼요.",
    "‘권한 저장’을 눌러요.",
  ],
  note: "역할을 바꾸면 세부 조정도 새 역할의 기본값으로 돌아가요.",
};

export const BILLING_GUIDE: GuideSection = {
  id: "billing",
  title: "결제 내역 보기",
  body: "언제 얼마를 결제했는지 보고 영수증도 열어요.",
  steps: [
    "마이페이지의 ‘구독/결제 내역’을 열어요.",
    "볼 결제의 ‘상세’를 눌러요.",
    "결제일과 금액을 확인해요.",
    "‘영수증 보기’를 누르면 영수증이 새 창으로 열려요.",
  ],
  note: "구독과 결제 내역은 사장님 계정에서만 보여요.",
};

export const SUBSCRIPTION_CANCEL_GUIDE: GuideSection = {
  id: "subscription-cancel",
  title: "구독 해지하기",
  body: "다음 결제일부터 결제를 멈춰요. 그 전까지는 그대로 써요.",
  steps: [
    "마이페이지의 ‘구독/결제 내역’에서 ‘구독 관리’를 눌러요.",
    "‘구독 해지 예약’을 눌러요.",
    "안내를 읽고 ‘다음 결제일부터 해지하기’를 눌러요.",
    "상태가 ‘해지예약중’으로 바뀌었는지 봐요.",
  ],
  note: "무료 체험 중에 해지하면 첫 결제도 없어요. 이용이 끝나고 90일이 지나면 메뉴판과 사진이 지워질 수 있어요.",
};

export const AI_CREDIT_GUIDE: GuideSection = {
  id: "ai-credit",
  title: "AI 크레딧 충전하기",
  body: "AI 번역이나 메뉴 정리에 쓰는 크레딧을 채워요.",
  steps: [
    "마이페이지의 ‘구독/결제 내역’에서 ‘AI 크레딧’을 누르고 ‘AI 크레딧 충전하기’를 눌러요.",
    "충전할 개수를 골라요.",
    "취소와 환불 안내를 읽고 동의해요.",
    "‘결제하기’를 누르고 카드로 결제해요.",
  ],
  note: "충전한 크레딧은 내 모든 메뉴판에서 함께 써요. 충전한 뒤에는 마음이 바뀌어도 환불되지 않아요.",
};

export const PASSWORD_GUIDE: GuideSection = {
  id: "password",
  title: "비밀번호 바꾸기",
  body: "메일로 받은 링크에서 새 비밀번호를 정해요.",
  steps: [
    "마이페이지의 ‘계정 정보’에서 ‘비밀번호 재설정’을 눌러요.",
    "로그인 이메일을 적고 ‘재설정 메일 보내기’를 눌러요.",
    "메일에서 ‘비밀번호 재설정하기’를 눌러요.",
    "‘비밀번호 재설정 계속하기’를 눌러요.",
    "새 비밀번호를 두 번 적고 ‘비밀번호 변경하기’를 눌러요.",
  ],
  note: "바꾸면 모든 기기에서 로그아웃돼요. 비밀번호를 잊었을 때는 로그인 화면에서 같은 방법으로 바꿔요.",
};

export const TWO_FACTOR_GUIDE: GuideSection = {
  id: "two-factor",
  title: "2단계 인증 켜기",
  body: "비밀번호가 새어 나가도 다른 사람이 들어오지 못하게 해요.",
  steps: [
    "마이페이지의 ‘계정 정보’에서 2단계 인증의 ‘켜기’를 눌러요. 본인 확인 창이 나오면 코드를 넣어요.",
    "휴대폰에 인증 앱을 설치하고 화면의 QR을 찍어요.",
    "앱에 나온 6자리를 확인해요.",
    "6자리를 화면에 그대로 넣어요.",
  ],
  note: "인증 앱은 Google Authenticator나 Microsoft Authenticator를 쓰면 돼요. 휴대폰을 바꾸기 전에는 2단계 인증을 먼저 꺼요.",
};

/** 단말기를 연결하지 않는 방법만 안내한다 (2027-01-02). 자동 연결 종류는 열릴 때 추가하고, 그 전에는 설정 › 결제가 안내한다. */
export const CARD_TERMINAL_GUIDE: GuideSection = {
  id: "card",
  title: "카드 단말기로 결제하기",
  body: "쓰던 카드 단말기를 그대로 써요. 연결하지 않아도 돼요.",
  steps: [
    "카운터에서 테이블을 누르고 ‘결제하기’를 눌러요.",
    "카드 단말기에 결제할 금액을 입력해요.",
    "손님 카드를 받아요.",
    "승인되면 ‘결제했어요’를 눌러요.",
  ],
  note: "환불할 때는 단말기에서 먼저 취소한 뒤 아티메뉴에서 ‘환불 후 취소’를 눌러요.",
};

/** 가이드의 주소이자 이름: `#basic-order-option`. */
export type GuideId = `${GuidePlan}-${GuideSectionId}`;
/** `plans`: 메뉴판 종류를 고르지 않는 갈래에서 묶음 제목 옆에 붙이는 텍스트칩. */
export type GuideGroup = { label: string; plans?: readonly GuidePlan[]; guides: readonly GuideId[] };
export type GuideTrackId = "edit" | "screen" | "shop" | "account";

/**
 * 이용가이드의 갈래 (2027-01-02, 사용자 확정). 늘어날 수 있다. 베이직 · 다이닝 · 디스플레이는 메뉴판 편집에서만 나눈다.
 * 나머지는 어느 메뉴판이나 같은 목록이다. 만든 가이드만 적고, 빈 묶음은 두지 않는다.
 */
export const GUIDE_TRACKS: readonly { id: GuideTrackId; label: string; note?: string }[] = [
  { id: "edit", label: "메뉴판 편집" },
  { id: "screen", label: "화면에 띄우기" },
  { id: "shop", label: "매장 운영", note: "디스플레이 메뉴판은 매장 운영에서 ‘픽업 요청’만 쓸 수 있어요." },
  { id: "account", label: "마이페이지" },
];
const EDIT_GROUPS: Readonly<Record<GuidePlan, readonly GuideGroup[]>> = {
  basic: [
    { label: "시작하기", guides: ["basic-publish"] },
    { label: "메뉴와 가격", guides: ["basic-order-option", "basic-time-sale", "basic-price-column"] },
    { label: "디자인과 알리기", guides: ["basic-design", "basic-featured", "basic-widget", "basic-ad", "basic-language"] },
  ],
  dining: [
    { label: "시작하기", guides: ["dining-publish", "dining-cover", "dining-page"] },
    { label: "메뉴와 가격", guides: ["dining-course", "dining-order-option", "dining-time-sale", "dining-price-column"] },
    { label: "디자인과 알리기", guides: ["dining-design", "dining-widget", "dining-ad", "dining-language"] },
  ],
  display: [
    { label: "시작하기", guides: ["display-publish", "display-page"] },
    { label: "디자인과 알리기", guides: ["display-design", "display-language"] },
  ],
};
const SCREEN_GROUPS: readonly GuideGroup[] = [
  { label: "태블릿 · PC", plans: ["basic", "dining"], guides: ["basic-fullscreen", "basic-zoom"] },
  { label: "TV", plans: ["display"], guides: ["display-connection", "display-fullscreen"] },
];
const SHOP_GROUPS: readonly GuideGroup[] = [
  { label: "처음 준비", guides: ["basic-table", "basic-order-on"] },
  { label: "주문과 주방", guides: ["basic-counter", "basic-kitchen", "basic-calls", "basic-pickup"] },
  { label: "결제와 기기", guides: ["basic-card", "basic-print"] },
];
const ACCOUNT_GROUPS: readonly GuideGroup[] = [{ label: "직원", guides: ["basic-staff", "basic-staff-permission"] }, { label: "구독과 결제", guides: ["basic-billing", "basic-subscription-cancel", "basic-ai-credit"] }, { label: "계정과 보안", guides: ["basic-password", "basic-two-factor"] }];
export const getGuideGroups = (track: GuideTrackId, plan: GuidePlan): readonly GuideGroup[] =>
  track === "edit" ? EDIT_GROUPS[plan] : track === "screen" ? SCREEN_GROUPS : track === "shop" ? SHOP_GROUPS : ACCOUNT_GROUPS;

/** 주소로 가이드를 찾는다. 예전 주소(`#basic-cover`, `#dining-fullscreen`)도 같은 가이드로 연다. */
export function findGuide(hash: string): { id: GuideId; track: GuideTrackId; plan: GuidePlan; group: string } | null {
  const asked = hash.replace(/^#/, "");
  for (const id of [asked, asked.replace(/^basic-/, "dining-"), asked.replace(/^dining-/, "basic-")])
    for (const track of GUIDE_TRACKS)
      for (const plan of GUIDE_PLANS)
        for (const group of getGuideGroups(track.id, plan.id)) {
          const found = group.guides.find(guide => guide === id);
          if (found) return { id: found, track: track.id, plan: plan.id, group: group.label };
        }
  return null;
}

/** 가이드 하나의 내용과 그 가이드가 속한 메뉴판 종류. */
export function getGuide(id: GuideId): { plan: GuidePlan; section: GuideSection } {
  const plan = id.slice(0, id.indexOf("-")) as GuidePlan;
  const section = getGuideSections(plan, "windows", "chrome").find(item => `${plan}-${item.id}` === id);
  if (!section) throw new Error(`Unknown guide: ${id}`);
  return { plan, section };
}

/**
 * 가이드마다 목록에 보이는 것: 한 줄 소개(`line`), 영상 길이, 한 편 보기의 설명(`text`)과 ‘알아 두세요’(`tip`, 이어서 볼 가이드 `link`).
 * `text` · `tip`이 없으면 가이드의 body · note를 쓴다. 대표 그림은 public/guides/posters/{plan}-{id}.jpg이고,
 * 그림과 길이는 scripts/capture-guide-posters.mjs가 만든다.
 */
export type GuideCard = { line: string; time: string; text?: string; tip?: string; link?: { guide: GuideId; label: string } };
const ORDER_ON_LINK = { guide: "basic-order-on", label: "주문 받기 켜는 방법" } as const;
const FULLSCREEN_CARD: GuideCard = {
  time: "0:17", line: "주소창을 숨기고 메뉴판만 화면에 꽉 채워요", text: "주소창과 브라우저 메뉴를 숨기고 메뉴판만 화면에 꽉 채워요.",
  tip: "버튼이 안 보이면 F11(맥은 Command + Ctrl + F)을 눌러요.",
};
const PUBLISH_CARD: GuideCard = { time: "0:24", line: "손님이 메뉴판을 볼 수 있게 열어요" };
const DESIGN_CARD: GuideCard = { time: "0:23", line: "색과 글꼴을 메뉴판을 보면서 바꿔요" };
const LANGUAGE_CARD: GuideCard = { time: "0:24", line: "영어, 중국어, 일본어로도 보여줘요" };
const AD_CARD: GuideCard = { time: "0:20", line: "메뉴판을 열 때 새 소식을 먼저 보여줘요" };
const CARDS: Readonly<Record<string, GuideCard>> = {
  "basic-publish": { ...PUBLISH_CARD, link: { guide: "basic-table", label: "테이블 QR 받는 방법" } },
  "dining-publish": { ...PUBLISH_CARD, link: { guide: "basic-table", label: "테이블 QR 받는 방법" } },
  "display-publish": { ...PUBLISH_CARD, link: { guide: "display-connection", label: "TV에 연결하는 방법" } },
  ...Object.fromEntries(["basic", "dining", "display"].flatMap(plan => [[`${plan}-design`, DESIGN_CARD], [`${plan}-language`, LANGUAGE_CARD]])),
  "basic-featured": { time: "0:19", line: "메뉴판 맨 위에 사진을 보여줘요" },
  "basic-widget": { time: "0:23", line: "메뉴 사이에 할인이나 소식을 넣어요" },
  "basic-ad": AD_CARD,
  "dining-ad": AD_CARD,
  "basic-table": { time: "0:23", line: "테이블마다 QR을 만들어 붙여요" },
  "basic-order-on": { time: "0:15", line: "스위치를 켜면 손님 주문이 들어와요", link: { guide: "basic-table", label: "테이블 등록하는 방법" } },
  "basic-counter": { time: "0:20", line: "새 주문을 접수하고 결제까지 해요", link: { guide: "basic-card", label: "카드 단말기로 결제하는 방법" } },
  "basic-kitchen": { time: "0:15", line: "만들 주문을 보고 다 되면 알려요" },
  "basic-calls": { time: "0:15", line: "손님이 부르면 확인하고 다녀와요" },
  "basic-pickup": { time: "0:21", line: "다 된 번호를 대기판에 띄워 불러요" },
  "basic-print": { time: "0:19", line: "주방 주문서와 손님 영수증을 뽑아요" },
  "basic-staff-permission": { time: "0:17", line: "역할을 고르고 매출 보기를 켜요" },
  "basic-billing": { time: "0:14", line: "결제일과 금액, 영수증을 봐요" },
  "basic-subscription-cancel": { time: "0:14", line: "다음 결제일부터 결제를 멈춰요" },
  "basic-ai-credit": { time: "0:16", line: "모자라면 필요한 만큼 더 채워요" },
  "basic-password": { time: "0:18", line: "메일로 받은 링크에서 바꿔요" },
  "basic-two-factor": { time: "0:15", line: "로그인할 때 코드를 한 번 더 넣어요" },
  "basic-staff": { time: "0:21", line: "메뉴 편집이나 주문을 나눠 맡아요" },
  "basic-order-option": { time: "0:29", line: "손님이 메뉴를 담을 때 토핑이나 맵기를 골라요", text: "토핑이나 맵기처럼 손님이 메뉴를 담을 때 고르는 항목이에요. 추가 금액도 정할 수 있어요.", link: ORDER_ON_LINK },
  "basic-time-sale": { time: "0:30", line: "정한 시간 동안만 할인가를 보여줘요", text: "정한 시간 동안만 할인가를 보여줘요. 남은 시간과 배지도 함께 넣을 수 있어요." },
  "basic-price-column": { time: "0:25", line: "HOT과 ICE 가격을 나란히 보여줘요" },
  "dining-cover": { time: "0:23", line: "메뉴판을 열면 맨 처음 보이는 화면이에요", text: "손님이 메뉴판을 열면 맨 처음 보이는 화면이에요. 매장 이름과 분위기를 먼저 보여줘요." },
  "dining-page": { time: "0:29", line: "코스, 단품, 와인처럼 페이지를 나눠요" },
  "dining-course": { time: "0:28", line: "여러 요리를 코스 가격 하나로 보여줘요" },
  "basic-fullscreen": { ...FULLSCREEN_CARD, time: "0:09" },
  "basic-zoom": { time: "0:14", line: "글씨가 작거나 크게 보일 때 맞춰요", text: "글씨가 작거나 크게 보일 때 브라우저 배율로 맞춰요.", tip: "Ctrl + 0(맥은 Command + 0)을 누르면 원래 크기로 돌아가요." },
  "basic-card": { time: "0:15", line: "쓰던 카드 단말기를 그대로 써요", text: "쓰던 카드 단말기를 그대로 써요. 따로 연결하지 않아도 돼요." },
  "display-page": { time: "0:30", line: "TV에 보여줄 화면을 하나씩 만들어요", text: "TV에 보여줄 화면을 하나씩 만들어요. 이미지와 메뉴를 나란히 놓을 수도 있어요." },
  "display-connection": { time: "0:26", line: "스마트 TV나 일반 모니터에 메뉴판을 띄워요", text: "스마트 TV는 인터넷 앱으로, 일반 모니터는 TV 스틱을 꽂아 메뉴판을 열어요.", tip: "TV가 여러 대면 주소 끝에 ?page=2처럼 붙여 TV마다 다른 화면을 띄워요." },
  "display-fullscreen": { ...FULLSCREEN_CARD, line: "전체 화면으로 바꾸고 페이지를 넘겨요", text: "메뉴판만 화면에 꽉 채우고, 보여줄 페이지로 넘겨요.", tip: "마우스를 화면 아래로 옮기면 페이지를 넘기는 버튼이 나와요." },
};

/** 베이직과 다이닝에 똑같은 가이드. 다이닝 탭은 베이직의 소개와 대표 그림을 함께 쓴다 (2027-01-02, 탭 분리). */
const SHARED_GUIDES: readonly GuideSectionId[] = ["order-option", "time-sale", "price-column", "widget", "fullscreen", "zoom", "card", "table", "order-on", "counter", "kitchen", "calls", "print", "pickup", "staff", "staff-permission", "billing", "subscription-cancel", "ai-credit", "password", "two-factor"];
const sharedId = (plan: GuidePlan, id: GuideSectionId) => `${plan === "dining" && SHARED_GUIDES.includes(id) ? "basic" : plan}-${id}`;
export const getGuideCard = (plan: GuidePlan, id: GuideSectionId): GuideCard => CARDS[sharedId(plan, id)];
export const getGuidePoster = (plan: GuidePlan, id: GuideSectionId) => `/guides/posters/${sharedId(plan, id)}.jpg`;

export const GUIDE_PLANS = [
  {
    id: "basic",
    label: "베이직",
  },
  {
    id: "dining",
    label: "다이닝",
  },
  {
    id: "display",
    label: "디스플레이",
  },
] as const;
export const GUIDE_DEVICES = [
  { id: "windows", label: "Windows PC", browsers: ["chrome", "edge"] },
  { id: "mac", label: "Mac", browsers: ["safari", "chrome", "edge"] },
  { id: "ipad", label: "iPad", browsers: ["safari"] },
  { id: "android", label: "Android 태블릿", browsers: ["chrome", "samsung"] },
] as const satisfies readonly {
  id: GuideDevice;
  label: string;
  browsers: readonly GuideBrowser[];
}[];
export const GUIDE_BROWSER_LABELS: Record<GuideBrowser, string> = {
  chrome: "Chrome",
  edge: "Edge",
  safari: "Safari",
  samsung: "삼성 인터넷",
};

// Add a captioned video for a specific plan/device/browser/section when footage arrives.
// Example key: basic:mac:safari:fullscreen. Missing footage renders a clear placeholder.
export const GUIDE_VIDEOS: Readonly<Partial<Record<string, GuideVideo>>> = {};

export function normalizeGuidePlan(value: string | undefined): GuidePlan {
  return value === "display" || value === "dining" ? value : "basic";
}
export function getGuideDevice(
  plan: GuidePlan,
  device: GuideDevice,
): GuideDevice {
  return plan === "display" && (device === "ipad" || device === "android")
    ? "windows"
    : device;
}
export function getGuideBrowsers(device: GuideDevice): readonly GuideBrowser[] {
  return GUIDE_DEVICES.find((entry) => entry.id === device)!.browsers;
}
export function getGuideBrowser(
  device: GuideDevice,
  browser: GuideBrowser,
): GuideBrowser {
  const browsers = getGuideBrowsers(device);
  return browsers.includes(browser) ? browser : browsers[0];
}
export function guideVideoKey(
  plan: GuidePlan,
  device: GuideDevice,
  browser: GuideBrowser,
  section: GuideSectionId,
) {
  return `${plan}:${device}:${browser}:${section}`;
}
const chromeSource = {
  label: "Chrome 공식 도움말",
  href: "https://support.google.com/chrome/answer/96810?hl=ko",
};
const edgeSource = {
  label: "Edge 공식 도움말",
  href: "https://support.microsoft.com/ko-kr/edge/keyboard-shortcuts-in-microsoft-edge",
};
const safariWindowSource = {
  label: "Safari 공식 도움말",
  href: "https://support.apple.com/ko-kr/guide/safari/ibrw1012/mac",
};
const safariZoomSource = {
  label: "Safari 단축키 안내",
  href: "https://support.apple.com/ko-kr/guide/safari/cpsh003/mac",
};
const ipadSource = {
  label: "iPad Safari 공식 도움말",
  href: "https://support.apple.com/ko-kr/guide/ipad/ipad54f3cde6/ipados",
};
const versionNote =
  "메뉴 이름과 위치는 운영체제·브라우저 버전에 따라 다를 수 있습니다.";

/** Chrome is recommended, not required (2026-12-07, user request). */
export const OTHER_BROWSERS_NOTE = "웨일·엣지·사파리 같은 다른 브라우저에서도 메뉴판은 똑같이 보이며, 메뉴 위치와 전체 화면 방법만 조금 달라요.";

function chromeDesktopSections(): GuideSection[] {
  return [
    {
      id: "fullscreen",
      title: "전체 화면으로 보기",
      body: "메뉴판의 전체 화면 버튼을 눌러 메뉴판을 화면 가득 표시하세요.",
      button: [
        "컴퓨터의 Chrome에서 공개 메뉴판 주소를 열어요.",
        ["메뉴판 맨 위 가운데의 ", { control: "menu-fullscreen-wide" }, " 버튼을 클릭해요."],
        "전체 화면이 되면 버튼은 사라져요. 전체 화면을 끝내려면 Esc 키를 눌러요.",
      ],
      steps: [
        "컴퓨터의 Chrome에서 공개 메뉴판 주소를 열어요.",
        ["오른쪽 위의 ", { control: "more" }, "를 클릭해요."],
        ["‘확대/축소’ 옆의 ", { control: "fullscreen" }, "을 클릭해요."],
      ],
      toolbar: [
        {
          device: "Windows·Linux",
          steps: [
            "전체 화면을 켠 뒤 마우스를 화면 상단에서 아래로 옮겨요.",
            "주소창과 탭 표시줄이 숨겨졌는지 확인해요. 별도 툴바 설정은 필요 없어요.",
          ],
        },
        {
          device: "Mac",
          steps: [
            "전체 화면에서 마우스를 화면 맨 위로 올려 Mac의 메뉴 막대를 표시해요.",
            "보기(View) → ‘전체화면에서 툴바 항상 표시’에 체크가 있다면 클릭해 해제해요.",
            "마우스를 화면 아래로 옮겨 주소창과 탭 표시줄이 숨겨졌는지 확인해요. 이미 체크가 없다면 그대로 두세요.",
          ],
        },
      ],
      shortcuts: [
        { device: "Windows·Linux", commands: [{ label: "전체 화면", keys: ["F11"] }] },
        { device: "Mac", commands: [{ label: "전체 화면", keys: ["⌘", "Ctrl", "F"] }] },
      ],
      note: `버튼이 보이지 않거나 눌러도 화면이 바뀌지 않으면 브라우저 메뉴나 단축키로 켜세요. 단축키로 켠 전체 화면은 같은 단축키를 다시 눌러 끝내요. ${OTHER_BROWSERS_NOTE}`,
      sources: [chromeSource],
    },
    {
      id: "zoom",
      title: "글씨 크기 맞추기",
      body: "브라우저 배율을 바꿔 메뉴판의 글자와 이미지를 함께 확대하거나 축소하세요.",
      steps: [
        "컴퓨터의 Chrome에서 공개 메뉴판 주소를 열어요.",
        ["오른쪽 위의 ", { control: "more" }, "를 클릭하고 ‘확대/축소’를 찾아요."],
        [{ control: "zoom-in" }, " 또는 ", { control: "zoom-out" }, "를 눌러 원하는 크기로 맞춰요. 기본 크기는 100%예요."],
      ],
      shortcuts: [
        { device: "Windows·Linux", commands: [
          { label: "확대", keys: ["Ctrl", "+"] },
          { label: "축소", keys: ["Ctrl", "−"] },
          { label: "기본 크기", keys: ["Ctrl", "0"] },
        ] },
        { device: "Mac", commands: [
          { label: "확대", keys: ["⌘", "+"] },
          { label: "축소", keys: ["⌘", "−"] },
          { label: "기본 크기", keys: ["⌘", "0"] },
        ] },
      ],
      note: "브라우저 배율은 지금 보는 기기의 표시 크기예요. 저장된 메뉴 디자인은 바뀌지 않아요.",
      sources: [chromeSource, {
        label: "Chrome 단축키 안내",
        href: "https://support.google.com/chrome/answer/157179?hl=ko",
      }],
    },
  ];
}

function browserSections(
  device: GuideDevice,
  browser: GuideBrowser,
): GuideSection[] {
  if ((device === "windows" || device === "mac") && browser === "chrome")
    return chromeDesktopSections();
  if (device === "ipad")
    return [
      {
        id: "fullscreen",
        title: "주소창을 접고 메뉴에 집중하기",
        body: "iPad의 Safari에서는 도구 막대를 잠시 숨기거나 홈 화면에 추가해 메뉴판을 열 수 있습니다.",
        steps: [
          "Safari에서 공개 메뉴판 주소를 엽니다.",
          "주소창의 페이지 메뉴에서 ‘도구 막대 가리기’를 선택합니다. 다시 보려면 화면 상단을 탭합니다.",
          "매장에서 반복해서 사용할 때는 공유 → 홈 화면에 추가를 선택합니다. ‘웹 앱으로 열기’가 보이면 켠 뒤 추가하고, 홈 화면의 아이콘으로 실행합니다.",
        ],
        note: "PC의 F11 전체 화면과는 다른 방식입니다. QR로 연 일반 브라우저나 앱 안의 브라우저에서 주소창을 항상 숨길 수 있는 것은 아닙니다.",
        sources: [
          ipadSource,
          {
            label: "홈 화면에서 앱처럼 열기",
            href: "https://support.apple.com/ko-kr/guide/ipad/ipad8f1f7a29/ipados",
          },
        ],
      },
      {
        id: "zoom",
        title: "읽기 편한 메뉴판 크기",
        body: "페이지 확대·축소로 화면의 글자와 이미지를 함께 조정하세요.",
        steps: [
          "Safari에서 메뉴판을 연 뒤 주소창의 페이지 메뉴를 엽니다.",
          "‘페이지 확대/축소’에서 확대 또는 축소를 선택합니다. 버전에 따라 큰 A·작은 A로 표시됩니다.",
          "기본 크기로 돌아가려면 실제 크기 또는 100%를 선택합니다.",
        ],
        note: "홈 화면으로 실행했을 때는 Safari의 확대 메뉴가 보이지 않을 수 있습니다. Safari에서 먼저 표시 상태를 확인하세요.",
        sources: [ipadSource],
      },
    ];
  if (device === "android")
    return [
      {
        id: "fullscreen",
        title: "태블릿에서 메뉴판 넓게 보기",
        body: "Android 태블릿은 PC와 전체 화면 방식이 다릅니다. 사용하는 브라우저의 화면 표시를 먼저 확인하세요.",
        steps: [
          `${GUIDE_BROWSER_LABELS[browser]}에서 공개 메뉴판 주소를 엽니다.`,
          "페이지를 스크롤해 주소창과 도구 막대가 접히는지 확인합니다. 기기와 버전에 따라 동작이 다를 수 있습니다.",
          "주소창을 계속 숨겨야 하는 매장용 화면이라면 PC의 Chrome·Edge 전체 화면 연결 방식을 이용하세요.",
        ],
        note: "홈 화면에 만든 일반 바로가기는 브라우저 주소창을 없애는 기능이 아닙니다. QR 접속이나 앱 내부 브라우저에서도 전체 화면을 보장하지 않습니다.",
      },
      browser === "samsung"
        ? {
            id: "zoom",
            title: "삼성 인터넷에서 읽기 크기 조정",
            body: "글자 크기와 화면 확대는 서로 다른 설정입니다. 필요한 방식으로 조정한 뒤 실제 메뉴 배치를 확인하세요.",
            steps: [
              "삼성 인터넷에서 메뉴판을 연 뒤 메뉴를 엽니다.",
              "‘글자 크기’가 제공되면 슬라이더로 조절합니다. 글자 크기는 글자 중심의 설정이며 PC의 전체 페이지 배율과 같지 않습니다.",
              "화면 전체를 일시적으로 확대하려면 지원되는 페이지에서 두 손가락을 벌리거나 오므립니다.",
            ],
            note: `${versionNote} 삼성 공식 안내는 Android 9~12 기준이며 최신 버전에서는 항목이 다를 수 있습니다.`,
            sources: [
              {
                label: "삼성전자서비스 공식 안내",
                href: "https://www.samsungsvc.co.kr/solution/36557",
              },
            ],
          }
        : {
            id: "zoom",
            title: "Chrome에서 메뉴판 크기 조정",
            body: "특정 메뉴판의 확대 배율을 조정해 글자와 이미지를 함께 크게 보세요.",
            steps: [
              "Chrome에서 메뉴판을 열고 더보기(⋮) → 확대/축소를 선택합니다.",
              "슬라이더를 움직여 편한 크기로 맞추고, 기본 크기는 100%로 되돌립니다.",
              "확대/축소 메뉴가 보이지 않으면 설정 → 접근성에서 ‘기본 메뉴에 확대/축소 옵션 표시’를 켭니다.",
            ],
            note: "특정 사이트의 배율 조정을 먼저 이용하세요. 접근성의 기본 확대/축소를 바꾸면 다른 사이트에도 영향을 줄 수 있습니다.",
            sources: [
              {
                ...chromeSource,
                href: "https://support.google.com/chrome/answer/96810?co=GENIE.Platform%3DAndroid&hl=ko",
              },
            ],
          },
    ];
  const mac = device === "mac";
  const safari = browser === "safari";
  const modifier = mac ? "⌘" : "Ctrl";
  const label = GUIDE_BROWSER_LABELS[browser];
  const source = browser === "edge" ? edgeSource : chromeSource;
  return [
    {
      id: "fullscreen",
      title: "주소창 없이 메뉴판에 집중하기",
      body: "전체 화면을 켜면 브라우저의 주소창과 도구 영역을 줄이고 메뉴판을 더 넓게 보여줄 수 있습니다.",
      steps: safari
        ? [
            "Safari에서 공개 메뉴판 주소를 엽니다.",
            "윈도우 왼쪽 위 초록색 버튼에서 전체 화면을 선택합니다.",
            "전체 화면에서 상단 보기 → ‘전체 화면에서 항상 도구 막대 보기’의 체크를 끕니다. 화면 위로 포인터를 가져가면 도구 막대가 다시 나타납니다.",
          ]
        : [
            `${label}에서 공개 메뉴판 주소를 엽니다.`,
            mac
              ? "윈도우 왼쪽 위 초록색 버튼으로 전체 화면을 시작합니다."
              : "오른쪽 위 더보기 메뉴의 확대/축소 옆 전체 화면 아이콘을 누르거나 F11을 누릅니다.",
            mac
              ? "상단 보기 메뉴에서 전체 화면의 도구 막대 표시 항목을 확인합니다. 표시되어 있다면 끄고, 포인터를 화면 아래로 옮겨 확인합니다."
              : "원래 창으로 돌아가려면 F11을 다시 누릅니다. 키보드 설정에 따라 Fn + F11이 필요할 수 있습니다.",
          ],
      note:
        safari || mac
          ? `${versionNote} 전체 화면 진입과 도구 막대 항상 표시는 서로 다른 설정입니다.`
          : "삼성·LG 등 PC 브랜드가 달라도 Windows의 Chrome·Edge는 같은 방식으로 설정합니다.",
      sources: safari ? [safariWindowSource] : [source],
    },
    {
      id: "zoom",
      title: "메뉴판 크기를 편하게 맞추기",
      body: "화면의 글자와 이미지가 작거나 크게 보이면 브라우저 배율을 한 단계씩 바꿔보세요.",
      steps: [
        safari
          ? "Safari의 보기 메뉴에서 확대 또는 축소를 선택합니다."
          : `${label}의 오른쪽 위 더보기 메뉴에서 확대/축소의 + 또는 −를 누릅니다.`,
        `단축키는 확대 ${modifier} + +, 축소 ${modifier} + −입니다. 메뉴판의 제목·가격·버튼이 잘 보이는지 확인합니다.`,
        safari
          ? "기본 배율은 보기 메뉴의 ‘실제 크기’로 되돌립니다."
          : `기본 배율은 100%로 맞추거나 ${modifier} + 0으로 되돌립니다.`,
      ],
      note: "브라우저 배율은 지금 보는 기기의 표시 크기입니다. 저장된 메뉴 디자인은 바뀌지 않으며, 글자만 바꾸려면 메뉴 관리의 디자인 설정을 이용하세요.",
      sources: safari ? [safariZoomSource] : [source],
    },
  ];
}
export function getGuideSections(
  plan: GuidePlan,
  device: GuideDevice,
  browser: GuideBrowser,
): GuideSection[] {
  const actualDevice = getGuideDevice(plan, device);
  const sections = browserSections(
    actualDevice,
    getGuideBrowser(actualDevice, browser),
  );
  if (plan === "dining")
    sections[0] = {
      ...sections[0],
      body: "다이닝 메뉴에서 표시할 페이지를 선택한 뒤 전체 화면을 켜세요.",
    };
  // 카드 단말기 연결 (2026-12-17): Basic · Dining only; Display menus take no orders or payments.
  const common = [ORDER_OPTION_GUIDE, TIME_SALE_GUIDE, PRICE_COLUMN_GUIDE];
  if (plan === "basic") return [publishGuide(TABLE_QR_NOTE), ...common, DESIGN_GUIDE, FEATURED_GUIDE, WIDGET_GUIDE, AD_GUIDE, LANGUAGE_GUIDE, ...sections, TABLE_QR_GUIDE, ORDER_ON_GUIDE, COUNTER_GUIDE, KITCHEN_GUIDE, CALLS_GUIDE, PICKUP_GUIDE, CARD_TERMINAL_GUIDE, PRINT_GUIDE, STAFF_GUIDE, STAFF_PERMISSION_GUIDE, BILLING_GUIDE, SUBSCRIPTION_CANCEL_GUIDE, AI_CREDIT_GUIDE, PASSWORD_GUIDE, TWO_FACTOR_GUIDE];
  if (plan === "dining") return [publishGuide(TABLE_QR_NOTE), DINING_COVER_GUIDE, DINING_PAGE_GUIDE, DINING_COURSE_GUIDE, ...common, DESIGN_GUIDE, WIDGET_GUIDE, AD_GUIDE, LANGUAGE_GUIDE, ...sections, TABLE_QR_GUIDE, ORDER_ON_GUIDE, COUNTER_GUIDE, KITCHEN_GUIDE, CALLS_GUIDE, PICKUP_GUIDE, CARD_TERMINAL_GUIDE, PRINT_GUIDE, STAFF_GUIDE, STAFF_PERMISSION_GUIDE, BILLING_GUIDE, SUBSCRIPTION_CANCEL_GUIDE, AI_CREDIT_GUIDE, PASSWORD_GUIDE, TWO_FACTOR_GUIDE];
  // Display: fullscreen first, then pick the page to show with the menu's own 이전 / 다음 (shown while the mouse moves).
  const fullscreen = sections.findIndex(section => section.id === "fullscreen");
  if (fullscreen >= 0)
    sections[fullscreen] = {
      ...sections[fullscreen],
      title: "TV 화면 꽉 채우기",
      body: "메뉴판의 전체 화면 버튼을 먼저 누른 뒤, 메뉴판 아래의 이전 · 다음 버튼으로 보여줄 페이지를 고르세요.",
      button: [
        "컴퓨터의 Chrome에서 공개 메뉴판 주소를 열어요.",
        ["마우스를 화면 아래쪽으로 옮기면 버튼이 나와요. 오른쪽 아래의 ", { control: "menu-fullscreen" }, " 버튼을 클릭해요."],
        "아래 가운데의 ‘이전 · 1 / 4 · 다음’에서 다음을 눌러 보여줄 페이지로 넘겨요.",
        "마우스를 가만히 두면 버튼이 사라지고 메뉴판만 보여요.",
      ],
      note: `버튼이 보이지 않거나 눌러도 화면이 바뀌지 않으면 브라우저 메뉴나 단축키로 켜세요. 단축키로 켠 전체 화면은 같은 단축키를 다시 눌러 끝내요. ${OTHER_BROWSERS_NOTE} 디스플레이 메뉴판은 화면 크기에 맞춰 자동으로 맞춰지므로 브라우저 배율을 바꿀 필요가 없어요.`,
    };
  // Display re-fits every page to the screen, so browser zoom changes nothing visible: no 크기 조정 guide (2026-12-07).
  const shown = sections.filter(section => section.id !== "zoom");
  return [
    publishGuide("TV에서는 공개 주소를 열면 돼요."),
    DISPLAY_PAGE_GUIDE,
    DESIGN_GUIDE,
    LANGUAGE_GUIDE,
    {
      id: "connection",
      title: "매장 TV에 연결하기",
      body: "스마트 TV는 TV에 들어 있는 ‘인터넷’ 앱으로, 일반 모니터는 HDMI에 TV 스틱을 꽂아 메뉴판 주소를 열어요. TV 한 대마다 인터넷 앱이나 TV 스틱이 하나씩 필요하고, TV마다 다른 페이지를 띄울 수 있어요.",
      steps: DISPLAY_TV_STEPS,
      screens: [
        { id: "tv", label: "스마트 TV", steps: DISPLAY_TV_STEPS },
        {
          id: "monitor",
          label: "일반 모니터",
          steps: [
            "모니터 뒤 HDMI 단자에 TV 스틱을 꽂고 USB 전원을 연결한 뒤, 모니터 입력을 그 HDMI로 맞춰요.",
            "TV 스틱 홈 화면에서 앱 스토어를 열고 웹 브라우저 앱을 찾아 설치해요.",
            "설치한 브라우저 앱을 열고 리모컨으로 공개 메뉴판 주소를 입력해요.",
            "TV 스틱 설정에서 화면 보호기와 절전(자동 꺼짐)을 꺼요.",
            DISPLAY_MULTI_TV_STEP,
          ],
        },
      ],
      note: "TV에서는 컴퓨터용 크롬 대신 TV에 맞게 만든 브라우저 앱을 써요. 메뉴판 가장자리가 잘려 보이면 TV 화면 크기 설정을 ‘원본’이나 ‘화면 맞춤’으로 바꾸세요. 미니 PC나 노트북을 HDMI로 연결해도 돼요. HDMI 분배기로 TV 스틱 하나를 여러 TV에 나누면 모든 TV에 같은 화면이 나와요. 디스플레이 구독 하나로 TV 여러 대를 쓸 수 있어요.",
    },
    ...shown,
  ];
}
