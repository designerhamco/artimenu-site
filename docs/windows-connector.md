# 아티메뉴 윈도우 연결 프로그램 (현행 · 2026-12-17)

> 담당 기능: 매장 윈도우 PC에서 아티메뉴 매장 운영(크롬·엣지)이 인쇄 창 없이 영수증 프린터로 인쇄하고, 카드 단말기로 결제하게 하는 작은 프로그램(`windows-connector/`, Go).
> 상태: 1.0.0 코드와 테스트, 맥에서의 시험(파일 프린터 · 시험용 가짜 단말기)까지 했어요. **실제 윈도우 PC · 실제 프린터 시험, 배포 위치, 코드 서명, 실제 결제사(KIS) 연결은 아직이에요.**
> 안드로이드 앱은 [아티메뉴 안드로이드 앱](android-app.md)을 봐요. 사이트 입장에서는 두 프로그램이 같은 `window.ArtiMenuNative`로 보여요.

## 동작

- 프로그램은 `http://127.0.0.1:27183`에서만 받아요(다른 PC에서 접속 불가). 사이트 요청(`/v1/*`)은 Origin이 아티메뉴 사이트(`https://artimenu-site.vercel.app`, 이 프로젝트의 Vercel 미리보기, `config.json`의 `extraOrigins`)일 때만 답해요. Host가 127.0.0.1/localhost가 아니면 거절해요(DNS 리바인딩 막기).
- 설정 화면(`/`)과 설정 API(`/api/*`)는 프로그램 자신의 화면에서만 쓸 수 있어요(Origin 검사 + `X-ArtiMenu-Connector` 헤더).
- 사이트: 매장 운영 › 설정 › 인쇄의 **윈도우 연결 프로그램** 스위치(이 브라우저에만 저장, `artimenu:windows-connector`)를 켜면, 매장 운영 화면이 5초마다 `/v1/status`를 묻고(`lib/windows-connector.ts`, `WindowsConnectorBridge`), 답이 오면 `window.ArtiMenuNative`를 안드로이드 앱과 같은 모양으로 만들어요. 그래서 자동 인쇄·청구서·시험 인쇄·카드 결제·카드 취소 화면은 그대로 써요. 스위치가 꺼져 있으면 PC에 아무것도 묻지 않아요(크롬의 "이 기기의 다른 앱 접근" 권한 창이 괜히 뜨지 않게).
- 프로그램이 응답하지 않으면 다리를 거두고 브라우저 인쇄 창으로 돌아가요.
- **영수증**: 사이트가 영수증을 캔버스에 그려 흑백 ESC/POS 래스터로 보내요(`lib/receipt-raster.ts`, 안드로이드 `ReceiptRenderer.kt`와 같은 배치·숫자, 80mm 576점 · 58mm 384점, Pretendard). 프로그램은 초기화·자르기 명령만 붙여 프린터로 넘겨요. 그래서 프로그램에 한글 글꼴이 필요 없어요.
- **프린터**: 윈도우에 설치한 프린터(드라이버가 있는 USB 영수증 프린터, 대기열 이름으로 RAW 전송, 오프라인·용지 없음은 미리 거절) 또는 네트워크 프린터(IP:9100 직접 전송).
- **카드**: `/v1/card/pay` · `/v1/card/cancel`이 안드로이드 앱과 같은 답(`CardResult`)을 돌려줘요. 단말기는 한 번에 한 결제만 받아요. 실제 결제사는 아직 없어요: KIS는 "준비 중"으로만 보여요. 결제사의 윈도우 연동 규격(대개 VAN 계약 때 받는 에이전트 문서)을 받으면 `card.go`에 결제사를 하나 추가하면 돼요. 시험용 가짜 단말기는 `-tags fakevan` 빌드에만 들어가고, 설정 화면의 승인/거절 버튼이 손님 역할을 해요.
- **자동 실행**: 처음 켤 때 윈도우 시작 시 자동 실행(사용자 Run 레지스트리, 관리자 권한 필요 없음)을 켜요. 설정 화면에서 끌 수 있어요. 이미 켜져 있을 때 다시 실행하면 설정 화면만 열어요. 콘솔 창이 없고, 기록은 `%APPDATA%\ArtiMenu\Connector\connector.log`, 설정은 같은 폴더의 `config.json`이에요.

## 빌드와 시험

- Go 1.23 이상(`brew install go`). `sh windows-connector/build.sh` → `windows-connector/dist/artimenu-connector.exe`(약 7MB, git에 안 올라가요). 시험용: `TAGS=fakevan sh windows-connector/build.sh`.
- 테스트: `cd windows-connector && go test ./... && go test -tags fakevan ./...`(Origin·Host 검사, 설정 API 보호, 인쇄 바이트, 카드 요청 검사, 가짜 단말기). 사이트: `lib/receipt-raster.test.ts`.
- 맥에서 시험(2026-12-17): `go build -tags fakevan` 후 `-dev -no-open -data <폴더>`로 실행(개발 서버 localhost 허용, 파일 프린터 사용 가능) → `/__qa/ops-settings?tab=print`에서 스위치를 켜면 "연결됨"이 보이고, 시험 인쇄의 주방 주문서·청구서가 파일로 저장돼 그림으로 풀어 확인했어요. `/__qa/ops-counter?pay=1`에서 T3 결제하기 → 카드 단말기로 결제 → 프로그램 화면의 승인으로 승인번호까지 받았어요.
- 확인 못 한 것: 실제 윈도우에서 실행·자동 실행·프린터 목록·RAW 인쇄(빅솔론 SRP-B300II 등), 크롬의 로컬 네트워크 접근 권한 창 문구, 엣지.

## 배포

- 2026-12-17 (user: "받기 버튼 넣어주고"): 시범 1.0.0을 사이트에 올렸어요. `public/downloads/artimenu-connector.exe`(`sh windows-connector/build.sh`에 `OUT=../public/downloads/artimenu-connector.exe`로 만들어요), 설정 › 인쇄의 **프로그램 받기** 버튼(`WINDOWS_CONNECTOR_DOWNLOAD`)과 받을 때·실행할 때 뜨는 경고 안내 한 줄.
- 실제 윈도우 PC에서 아직 시험하지 않은 시범 버전이에요. 버전을 올릴 때마다 실행 파일이 git에 7MB씩 쌓이니, 매장이 늘면 파일 보관소(git 밖)로 옮기고 코드 서명 인증서로 경고를 없애고 업데이트 알림을 만들어요.
- 서명이 없는 프로그램이라 크롬은 받을 때 "흔히 다운로드되지 않는 파일", 윈도우는 처음 실행할 때 "Windows의 PC 보호"를 띄워요: 유지 / 추가 정보 → 실행.
