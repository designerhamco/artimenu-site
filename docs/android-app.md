# 아티메뉴 안드로이드 앱 (매장 기기용) — 현행

> 담당 기능: 매장 태블릿·휴대폰·결제 단말기에서 아티메뉴 매장 운영을 띄우고, 영수증 프린터로 인쇄 창 없이 인쇄해요. 0.2.0부터 같은 기기의 결제사(VAN) 앱으로 카드 결제를 부를 수 있어요(앱투앱, 결제사 시험 전).
> 상태 (2026-12-17): 1.0.0 출시 빌드 설정과 Play 스토어 등록 자료까지 준비했어요([출시 준비](android-play-release.md)). 업로드 키, Play 등록, 실제 안드로이드 기기·실제 프린터 시험은 아직이에요.

## 무엇을 하나

- `android/`의 앱은 아티메뉴 사이트(`https://artimenu-site.vercel.app/mypage/operations`)를 전체 화면 WebView로 열어요. 로그인은 앱 안에 남고, 화면은 꺼지지 않으며, 주문 알림 소리는 누르지 않아도 나요.
- 앱은 사이트에 `window.ArtiMenuNative`를 줘요. 사이트 쪽은 `lib/native-app.ts`예요.
  - `printerInfo()` → `{ configured, name, connection: usb | bluetooth | network }`
  - `print(jobId, documents)` → 끝나면 `artimenu-native-print` 이벤트 `{ jobId, ok, message }`
  - `openPrinterSettings()` → 앱의 프린터 설정 화면
  - 앱으로 돌아오면 `artimenu-native-printer-changed` 이벤트
  - 앱은 사이트 주소(`APP_HOST`)를 보고 있을 때만 답해요. 로그인 등으로 다른 사이트에 가 있으면 인쇄·프린터 정보를 주지 않아요.
- 인쇄할 내용은 사이트가 정해요. `lib/receipt-document.ts`의 `buildReceiptDocument`가 주방 주문서·청구서를 글줄·좌우 줄·선·상자 목록으로 만들고, 앱(`ReceiptRenderer.kt`)이 그 목록을 그림으로 그려 ESC/POS 래스터(`GS v 0`)로 보내요. 한글은 기기 글꼴로 그려서 프린터 코드 페이지와 상관없어요. 영수증마다 부분 절단을 보내요(칼이 없는 프린터는 무시해요). 화면 영수증(`OrderReceipt`)을 바꾸면 이 목록도 같이 바꿔요.
- 용지 폭은 사이트 설정 › 인쇄(이 브라우저)를 따라요: 80mm = 576점, 58mm = 384점, 양옆 16점씩 비워요.
- 인쇄하는 곳(자동 인쇄, 시험 인쇄, 주방·카운터의 청구서 인쇄)은 모두 `useReceiptPrint`를 거쳐요. 앱 안에서 프린터를 골라 두면 앱으로, 아니면 지금처럼 브라우저 인쇄 창으로 가요. 앱 인쇄가 실패하면 사유를 알림으로 보여 줘요.
- 설정 › 인쇄는 앱 안에서 "프린터 (아티메뉴 앱)" 줄과 프린터 설정 버튼을 보여 주고, 윈도우용 주방 바로가기는 숨겨요.

## 카드 결제 연결 (앱투앱, 0.2.0 · 2026-12-16)

- 앱 안 **카드 결제 연결** 화면(사이트 설정 › 주문 설정 › 후결제 설정의 '카드 결제 연결 (아티메뉴 앱)' → 결제 연결 설정)에서 결제 앱, 단말기 번호(CAT ID), 시험 서버를 정해요. 앱 안에서만 보이고, 일반 브라우저와 예전 앱에서는 아무것도 바뀌지 않아요.
- 카운터 결제 창(`OrderPointOperationDialog`, 한 건 · 여러 건 결제)에서 '카드'를 고르면 버튼이 '카드 단말기로 결제'가 돼요. 누르면 앱이 결제 앱을 열고(`payByCard`), 승인(응답 코드 0000 + 승인번호, 금액 일치)일 때만 기존 `manual-payment` 기록을 보내요(`manual_card`). 거절·손님 취소면 기록하지 않아요. 승인 뒤 기록만 실패하면 승인번호를 보여 주고 결제 수단을 카드로 고정해, 다시 눌러도 결제 앱을 또 열지 않고 기록만 해요.
- 다리: `cardTerminalInfo()`, `payByCard(jobId, {amount})` → `artimenu-native-card` 이벤트 `{ jobId, ok, code, message, approvalNo, approvalDate, cardName, amount, installment }`, `openCardTerminalSettings()`. 웹 쪽은 `lib/native-app.ts`(`payWithNativeCardTerminal`, 5분 기다림)와 `useNativeCardTerminal`.
- **KIS**: 공개 개발 문서(kisdevice.gitbook.io, Android Agent IntentURL 예제 · 신용 거래 규격)대로 `intent://start?{요청}#Intent;scheme=kisagent;action=kr.co.kisvan.andagent.inapp;package=kr.co.kisvan.andagent;end`를 `startActivityForResult`로 열어요. 요청: `inTestMode`, `inFullScreenMode=N`, `inTranCode=D1`, `inResultType=0`, `inCatId`, `inTotAmt`, `inVatAmt`(금액 − 금액÷1.1 반올림), `inSvcAmt=0`, `inInstallment=00`. 응답 이름은 `outReplyCode`, `outReplyMsg1/2`, `outAuthNo`, `outAuthDate`, `outIssuerName`, `outTotAmt` 등이에요. **문서에 응답을 돌려주는 방법(extra 이름)이 없어서**, 앱은 `out*` extra, 또는 한 extra에 담긴 JSON·`key=value&…`를 모두 읽어요(`CardResult.fromIntent`). KIS 전체 개발 가이드와 시험 가맹 정보를 받으면 이 부분부터 맞춰 봐야 해요.
- **시험용 가짜 결제 앱** `android/fakevan`(`com.artimenu.fakevan`, 배포하지 않음): KIS와 같은 이름으로 승인 · 거절(한도 초과) · 닫기(손님 취소)를 돌려줘요. 디버그 빌드의 카드 결제 연결에서만 고를 수 있어요. `./gradlew :fakevan:assembleDebug`.
- 2026-12-16 에뮬레이터 시험: `/__qa/ops-counter`에서 키오스크 1(29,700원) 결제 → 가짜 결제 앱에 금액 29,700원·부가세 2,700원·단말기 번호가 넘어감, 거절 → 사유 표시·기록 안 함, 닫기 → '결제를 취소했어요', 승인 → 승인번호 표시 후 기록 요청(시험 화면이라 저장은 안 됨, 다시 눌러도 결제 앱이 안 열리고 `method=manual_card`만 보냄).
- 결합 결제 (2026-12-17): '결합 결제하기' 창도 카드를 고르면 '카드 단말기로 결제'로 바뀌어 결합 합계로 결제 앱을 열고, 승인된 뒤에만 결합 결제를 기록해요. 승인번호는 결합된 주문 모두에 저장돼요. 기록이 실패하면 같은 요청 번호와 승인으로 '결제했어요'를 다시 눌러 기록만 해요(결제 앱을 다시 열지 않아요).
- 직접 주문 받기 '지금 받음 · 카드' (2026-12-17): 버튼이 '{테이블}에 주문 넣고 카드 결제'로 바뀌어요. 주문을 먼저 넣고(미결제), 결제 앱으로 합계를 결제한 뒤, 승인되면 그 주문에 카드 결제와 승인번호를 기록해요. 그래서 메뉴가 바뀌어 주문이 거절되면 카드는 결제되지 않아요. 결제 앱에서 거절·취소되면 주문은 미결제로 남고 '카드 단말기로 다시 결제'를 누를 수 있어요. 승인 뒤 기록이 실패하면 '결제 기록 다시 하기'로 기록만 해요. 그 상태에서 창을 닫으면 '카드는 승인됐어요(승인번호 …). 다시 결제하지 말고 결제 기록만 남겨 주세요'라고 알려 줘요. 시험 화면 `/__qa/ops-counter?pay=1`(결합 주문이 모두 서빙 완료, 직접 주문이 들어간 것처럼 답함)에서 에뮬레이터와 가짜 결제 앱으로 확인했어요.
- 할부 (0.3.1, 2026-12-17): 카운터 결제 · 결합 결제 · 직접 주문 받기에서 카드를 결제 앱으로 결제할 때, 금액이 5만 원 이상이면 '할부' 칸(일시불, 2~12개월)이 나와요. 고른 개월 수는 `payByCard` 요청의 `installment`로 넘어가고, 앱이 KIS `inInstallment`(두 자리, 03 등)에 넣어요. 앱은 5만 원 미만 할부나 1·13개월 이상을 거절해요(`CardRequest.isValidInstallment`). 앱이 할부를 지원하는지는 `cardTerminalInfo()`의 `installment: true`로 알아요. 0.3.0 이하 앱에서는 칸이 나오지 않고 늘 일시불이에요. 가짜 결제 앱은 받은 할부를 화면에 보여 주고 `outInstallment`로 돌려줘요(에뮬레이터로 확인).
- 할부 결제의 승인 취소는 지금도 `inInstallment=00`으로 보내요. KIS가 취소 때 원래 할부 개월을 요구하는지는 공개 문서에 없어서, 실제 KIS 시험 때 확인해야 해요.
- 아직 없는 것: 실제 KIS 결제 앱과 시험 가맹 정보로 한 시험.

## 카드 취소 (환불 후 취소, 0.3.0 · 2026-12-17)

- 카운터의 '환불 후 취소'(`OrderPointOperationDialog`, kind `refund`)에서 매장이 카드로 결제했다고 기록한 주문(`manual_paid` · `manual_card`)이고, 앱에 결제 앱이 연결돼 있고, 앱이 취소를 할 수 있으면(0.3.0+, `cancelCardPayment`) '○○으로 카드 승인도 취소해요' 체크(기본 켜짐)와 승인번호 · 승인일 칸이 나와요. 버튼은 '카드 취소하고 환불'.
- 누르면 앱이 결제 앱을 취소 요청으로 열어요: KIS 신용 규격대로 `inTranCode=D2`, `inOrgAuthNo`(원 승인번호), `inOrgAuthDate`(원 승인일 YYMMDD), 금액 · 부가세는 승인 때와 같은 방식(`CardRequest.cancelQuery`). 결제 앱이 0000으로 답할 때만 기존 `refund` 기록을 보내요. 거절 · 닫기면 '카드 취소가 되지 않아 환불은 기록하지 않았어요 · {사유}'. 취소는 됐는데 기록만 실패하면 경고를 보여 주고, 다시 눌러도 결제 앱을 또 열지 않고 기록만 해요(환불 사유도 그대로 남아요).
- 승인번호 서버 저장 (2026-12-17, migration `20261217084309_add_order_card_approvals.sql` · 운영 DB 적용 2026-12-17): 앱으로 카드 결제가 승인되면 결제 기록과 함께 `cardApprovalNo` · `cardApprovalDate` · `cardApprovalAmount`를 보내고, 서버가 결제를 기록한 뒤 주문의 `card_approval_no` · `card_approval_date` · `card_approval_amount`에 남겨요(`lib/order-card-approval.ts`로 검사: 영문·숫자 20자 이내, 날짜는 YYYYMMDD · YYMMDD, 금액은 0보다 커야 해요). 여러 주문을 한 번에 결제했으면 같은 승인이 주문마다 남고 금액은 승인 전체예요. 저장은 결제 기록 뒤 따로 해서, 칸이 없거나 실패해도 결제 기록은 그대로예요. 환불 창은 열릴 때 서버에서 읽고(`loadOrderCardApprovalAction`, `payment.manual` 필요), 있으면 이 기기 기록보다 먼저 채워요(이미 손으로 고친 칸은 그대로). 읽지 못하면 아래 기기 기록이나 영수증으로 넣어요. 손으로 넣은 승인번호는 저장하지 않아요.
- 승인번호 · 승인일은 그 기기에서 카드로 결제했으면 자동으로 채워져요: 결제 기록이 성공하면 브라우저 저장소 `artimenu:card-approvals`에 주문별로 90일 · 최대 300건 남겨요(`rememberCardApproval`). 다른 기기에서 결제했거나 지워졌으면 카드 영수증을 보고 넣어요. 승인일 기본값은 결제 기록 시각(없으면 주문 시각)의 날짜예요. 여러 주문을 한 번에 카드로 결제했으면 이 주문 금액만 부분 취소한다고 알려요(부분 취소가 되는지는 결제 앱에 달려 있어요).
- 체크를 끄면 예전처럼 기록만 하고 '카드 취소는 결제 앱이나 단말기에서 직접 해 주세요'라고 알려요. 0.3.0 전 앱, 일반 브라우저, 현금 주문, 토스 선결제 주문은 바뀌지 않아요.
- 주방 · 주문 이력 (2026-12-17): 주방 ⋯ 의 '환불 후 취소'(조리 전 주문)와 주문 이력 상세의 '환불 후 주문 취소'도 같은 부품(`components/mypage/CardRefundCancel.tsx`: `useCardRefundCancel`, `CardRefundCancelFields`, `CardRefundCancelNotices`)으로 카드 승인을 먼저 취소해요. 조건 · 승인번호 채우기 · 거절 시 기록 안 함 · 다시 눌러도 또 취소하지 않음은 카운터와 같아요. 주방 시험 화면 `/__qa/ops-kitchen`의 #1063이 카드 결제 기록된 주문이에요(에뮬레이터로 확인). 주문 이력 상세는 시험 화면에 카드 결제 주문이 없어 화면으로는 확인하지 않았어요.
- 가짜 결제 앱도 D2를 알아들어요(원 승인번호 · 승인일 표시, '취소 승인' · '거절 (원거래 없음)' · 닫기).
- 2026-12-17 에뮬레이터 시험: `/__qa/ops-counter`의 T6(#1058, 카드 결제 기록된 14,800원) → 환불 후 취소 → 승인번호 48213377 · 승인일 2026-12-17 → 가짜 결제 앱에 D2 · 원 승인번호 · 원 승인일 261217 · 14,800원이 넘어감. 거절 → 사유 표시 · 기록 안 함. 취소 승인 → 기록 요청(시험 화면이라 저장은 실패) → '카드 승인을 취소했어요 … 다시 눌러 기록해 주세요', 버튼이 '환불하고 취소'로 바뀌고 사유가 남아 있음.
- KIS 문서에 없는 것: 취소 때 꼭 필요한 다른 칸, 승인번호 길이, 부분 취소 지원 여부. 실제 KIS 결제 앱과 시험 가맹 정보로 다시 맞춰 봐야 해요.

## 프린터 연결

| 방식 | 앱이 하는 일 | 매장이 할 일 |
|---|---|---|
| USB | OTG로 꽂힌 기기 중 출력(bulk out) 끝점이 있는 것을 보여 주고, 고르면 USB 사용 허용을 받아요 | OTG 케이블로 프린터 연결 |
| 블루투스 | 휴대폰에 이미 페어링된 기기를 보여 줘요(SPP). 안드로이드 12부터 '근처 기기' 권한을 받아요 | 휴대폰 설정에서 프린터 페어링 |
| 네트워크 | IP:포트(기본 9100)로 바로 보내요 | 같은 와이파이·랜, 프린터 IP 확인 |

## 빌드와 시험

- 도구: JDK 17, Android SDK 36 (`brew install openjdk@17`, `brew install --cask android-commandlinetools`, `sdkmanager "platforms;android-36" "build-tools;36.0.0" "platform-tools"`). 출시 빌드는 [출시 준비](android-play-release.md#1-준비된-것-코드)를 봐요. `android/local.properties`에 `sdk.dir`을 적어요(커밋하지 않아요).
- `cd android && ./gradlew testDebugUnitTest assembleDebug` → `app/build/outputs/apk/debug/app-debug.apk`.
- 2026-12-16 로컬 시험: 에뮬레이터 + `adb reverse tcp:3417 tcp:3417` + 개발 서버의 `/__qa/native-print`(개발 전용, 로그인 없이 주방 주문서·청구서를 앱으로 인쇄). 개발 서버는 `localhost`가 아닌 주소(10.0.2.2)에서 온 요청을 막아 화면이 살아나지 않으니 `adb reverse`로 `localhost`를 써요. 디버그 빌드는 `adb shell am start -n com.artimenu.app/.MainActivity -e url <주소>`로 시작 주소를 바꿀 수 있어요. 9100번 포트로 받은 래스터를 PNG로 풀어 보는 가상 네트워크 프린터로, 두 장이 따로 잘리고 한글이 잘 나오는 것, 프린터가 꺼졌을 때 사유 문구가 돌아오는 것, 프린터 설정 화면의 시험 인쇄를 확인했어요.
- 확인하지 못한 것: 실제 USB·블루투스 프린터(빅솔론 SRP-B300II 등), 실제 기기에서 로그인(Turnstile·카카오 로그인), 앱을 뒤로 보냈을 때 자동 인쇄가 계속되는지.

## 남은 일

1. 실제 안드로이드 기기와 영수증 프린터로 시험.
2. 업로드 키 만들기와 Play 등록·심사: 순서와 등록 문안은 [Play 스토어 출시 준비](android-play-release.md)에 있어요.
3. VAN(KIS · NICE정보통신) 제휴 문의 → 규격·시험 가맹 정보를 받아 카드 결제 · 취소를 실제 결제 앱으로 시험.

## 앱 아이콘 (2026-12-17)

사용자가 시안 캔버스의 B안을 골랐어요. 검정 바탕에 사이트 로고 글꼴(Tenor Sans)의 흰 A, 오른쪽 아래 주황 점(#FF4600)이에요.
글자 모양은 Tenor Sans(SIL OFL 1.1) 글꼴에서 그대로 뽑은 벡터예요.

- `android/app/src/main/res/drawable-anydpi-v26/ic_launcher.xml`: 안드로이드 8 이상의 적응형 아이콘이에요. 바탕은 `ic_launcher_background`(검정), 앞면은 `ic_launcher_foreground`(A와 점)예요. 안드로이드 13 이상에서 테마 색으로 칠하는 아이콘은 `ic_launcher_monochrome`을 써요. A와 점은 66dp 안전 원 안에 있어서 기기가 동그라미·둥근 사각형 어느 모양으로 잘라도 잘리지 않아요.
- `android/app/src/main/res/drawable/ic_launcher.xml`: 안드로이드 7용 통 그림이에요.
- 아티메뉴 로고가 생기면 위 앞면 파일 세 개(`ic_launcher_foreground`, `ic_launcher_monochrome`, `drawable/ic_launcher.xml`의 글자 부분)만 바꾸면 돼요. 플레이스토어용 512px 아이콘은 `android/store/icon-512.png`예요(같은 그림, `android/store/make-store-assets.mjs`로 다시 만들어요).
