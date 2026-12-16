# 아티메뉴 안드로이드 앱 (매장 기기용) — 현행

> 담당 기능: 매장 태블릿·휴대폰·결제 단말기에서 아티메뉴 매장 운영을 띄우고, 영수증 프린터로 인쇄 창 없이 인쇄해요. 카드 결제(VAN 앱투앱)는 아직 없어요.
> 상태 (2026-12-16): 첫 버전 코드와 디버그 빌드만 있어요. 실제 안드로이드 기기·실제 프린터 시험, 서명한 릴리스 빌드, 플레이스토어 등록은 하지 않았어요.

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

## 프린터 연결

| 방식 | 앱이 하는 일 | 매장이 할 일 |
|---|---|---|
| USB | OTG로 꽂힌 기기 중 출력(bulk out) 끝점이 있는 것을 보여 주고, 고르면 USB 사용 허용을 받아요 | OTG 케이블로 프린터 연결 |
| 블루투스 | 휴대폰에 이미 페어링된 기기를 보여 줘요(SPP). 안드로이드 12부터 '근처 기기' 권한을 받아요 | 휴대폰 설정에서 프린터 페어링 |
| 네트워크 | IP:포트(기본 9100)로 바로 보내요 | 같은 와이파이·랜, 프린터 IP 확인 |

## 빌드와 시험

- 도구: JDK 17, Android SDK 35 (`brew install openjdk@17`, `brew install --cask android-commandlinetools`, `sdkmanager "platforms;android-35" "build-tools;35.0.0" "platform-tools"`). `android/local.properties`에 `sdk.dir`을 적어요(커밋하지 않아요).
- `cd android && ./gradlew testDebugUnitTest assembleDebug` → `app/build/outputs/apk/debug/app-debug.apk`.
- 2026-12-16 로컬 시험: 에뮬레이터 + `adb reverse tcp:3417 tcp:3417` + 개발 서버의 `/__qa/native-print`(개발 전용, 로그인 없이 주방 주문서·청구서를 앱으로 인쇄). 개발 서버는 `localhost`가 아닌 주소(10.0.2.2)에서 온 요청을 막아 화면이 살아나지 않으니 `adb reverse`로 `localhost`를 써요. 디버그 빌드는 `adb shell am start -n com.artimenu.app/.MainActivity -e url <주소>`로 시작 주소를 바꿀 수 있어요. 9100번 포트로 받은 래스터를 PNG로 풀어 보는 가상 네트워크 프린터로, 두 장이 따로 잘리고 한글이 잘 나오는 것, 프린터가 꺼졌을 때 사유 문구가 돌아오는 것, 프린터 설정 화면의 시험 인쇄를 확인했어요.
- 확인하지 못한 것: 실제 USB·블루투스 프린터(빅솔론 SRP-B300II 등), 실제 기기에서 로그인(Turnstile·카카오 로그인), 앱을 뒤로 보냈을 때 자동 인쇄가 계속되는지.

## 남은 일

1. 실제 안드로이드 기기와 영수증 프린터로 시험.
2. 릴리스 서명 키 만들기와 보관, 앱 아이콘(지금은 임시 표시), 배포 방법(플레이스토어 또는 설치 파일).
3. VAN 제휴 뒤 카드 결제(앱투앱) 연결.
