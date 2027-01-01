# 아티메뉴 구독료 정기결제 PG 입점 준비

기준일: 2026-12-17. 아티메뉴(디앤디커머스)가 사장님에게 받는 **서비스 구독료** 정기결제(빌링)를 실제로 받기 위한 PG 가맹 계약 준비 문서예요. 조사와 정리만 했고, PG사 신청·문의, 실제 결제, 운영 DB·배포 설정 변경은 하지 않았어요. 신청과 서류 제출은 사장님이 직접 해요.

> 손님이 매장에 내는 **선결제(QR 주문)** 는 다른 일이에요. 그건 매장(음식점)이 자기 토스페이먼츠 키를 넣는 구조로 [선결제 PG 결정](prepay-pg-decision.md)(PR #1160)에 정리돼 있어요. 이 문서는 아티메뉴 자신이 판매자인 구독료만 다뤄요.

출처가 없는 항목은 **(확인 필요)** 로 표시했어요. PG사 안내는 자주 바뀌니 신청 직전에 다시 확인해 주세요.

## 1. 한눈에 보기

- **추천: 포트원(PortOne) 경유 + NHN KCP 정기결제(Subscription) 계약.** 코드가 이미 이 조합으로 짜여 있고, 테스트 결제(4,900원 승인)까지 KCP_V2 **테스트 채널**로 확인했어요. 실계약만 없어요.
- 해야 할 일은 크게 네 가지예요: ① 사이트에서 몇 가지 고치기 → ② 포트원 관리자콘솔에서 전자결제 신청(NHN KCP, 결제수단에 **정기결제** 포함) → ③ KCP 계약서·서류 제출, 카드사 심사 → ④ 받은 라이브 값으로 운영 환경 변수 교체(별도 승인).
- 예상 기간: 신청부터 실결제까지 **약 3~5주**(6장). 예상 비용: 가입비 0~22만 원, 카드 수수료 약 3.2~3.4%(신규 일반 등급, 부가세 별도), 보증보험은 정산 한도에 따라 면제되거나 보험료 발생.

## 2. 지금 코드는 어떻게 되어 있나요

| 항목 | 현재 상태 | 근거 |
| --- | --- | --- |
| 결제 연동 방식 | 포트원 V2 SDK·REST. 카드 빌링키 발급(`requestIssueBillingKey`, `billingKeyMethod: "CARD"`) 후 서버가 빌링키로 결제 | `components/apply/ApplyOrderForm.tsx`, `components/mypage/BusinessPlanConvertPanel.tsx`, `lib/portone-billing.ts` |
| PG사 | NHN KCP (포트원 채널). 약관·개인정보 처리방침에 포트원·NHN KCP를 결제 위탁사로 이미 적어 둠 | `lib/legal-documents.ts`, `app/privacy/page.tsx`, [알림톡 PG 문의](alimtalk-pg-review-request.md) |
| 환경 변수(이름만) | `NEXT_PUBLIC_PORTONE_STORE_ID`, `NEXT_PUBLIC_PORTONE_CHANNEL_KEY`(일반 결제: AI 크레딧·알림톡 충전 등), `NEXT_PUBLIC_PORTONE_BILLING_CHANNEL_KEY`(정기결제), `NEXT_PUBLIC_PORTONE_IDENTITY_CHANNEL_KEY`(대표자 휴대폰 본인인증, 없으면 서류 확인만), `PORTONE_API_SECRET`, `PORTONE_MOCK_ENABLED`(운영 외 모의) | `lib/portone.ts` |
| 갱신 청구 | 매일 04:00 KST Cron이 저장된 빌링키로 청구. 실제 청구는 `ENABLE_SUBSCRIPTION_CRON_EXECUTE` 스위치가 따로 결정 | [구독·결제 상태 계약](subscription-payment-state-contract.md) |
| 30일 무료 | 빌링키만 등록하고 첫 청구는 30일 뒤 | 같은 문서 |
| 지금까지 확인 | 사용자 직접 결제창 검수: 4,900원 승인·메뉴판 생성, KCP_V2 채널 타입 **TEST** | `docs/task-queue.md` |
| 포트원 계정 | 2026-11-25 기준 실연동 채널 0개, 테스트 채널 4개, 전자결제 신청 내역 없음 | [알림톡 PG 문의](alimtalk-pg-review-request.md) |

**실제 키 연결 전에 남은 것**

1. KCP 실계약과 라이브 상점 정보(사이트 코드·사이트 키·배치 결제 그룹 ID) 발급. 포트원 콘솔의 실연동 설정에서 **NHN KCP(Subscription)** 채널을 따로 추가해요 ([포트원 NHN KCP 설정](https://developers.portone.io/docs/en/payment-integration-by-pg/payment-gateways/nhh-kcp)).
2. 일반 결제용 KCP 채널도 따로 받아야 해요. AI 크레딧·알림톡 충전은 `NEXT_PUBLIC_PORTONE_CHANNEL_KEY`(일반 결제)를 써요. 알림톡 충전을 같은 계약에 넣을 수 있는지는 포트원에 문의 중이에요(2026-11-25 발송, 답변 대기).
3. Vercel 운영 환경 변수를 라이브 채널 키로 교체(별도 운영 승인).
4. 라이브 소액 실결제 1건 → 취소 대사 확인(별도 승인).
5. 갱신 Cron 실행 스위치 켜기 — [구독 갱신 유예·복구 운영 적용 런북](runbooks/subscription-renewal-recovery-rollout.md) 순서대로(별도 승인).
6. 코드 변경은 필요 없어 보여요. 다만 개별 갱신 검수 경로(`assertPortOneBillingKeyUsesConfiguredTestChannel`)는 일부러 **TEST 채널에서만** 돌게 막혀 있으니, 라이브 검수는 이 경로가 아니라 정식 신청·갱신 흐름으로 해요.

> 참고: [PG 사이트 심사 준비](pg-site-review-readiness.md)(2026-08)는 KG이니시스 경로를 적어 두었지만, 2026-11-25 사용자 결정으로 **NHN KCP 우선**으로 바뀌었어요. 그 문서의 가격(원페이지 등)도 지금 가격표와 달라요. 구독료 PG는 이 문서를 기준으로 봐요.

## 3. 추천 PG와 이유

| 선택지 | 장점 | 단점 | 판단 |
| --- | --- | --- | --- |
| **포트원 + NHN KCP** (추천) | 코드·약관·개인정보 처리방침이 이미 이 조합. 테스트 결제 확인됨. 포트원 경유라 나중에 PG를 바꿔도 연동 코드는 거의 그대로 | 빌링키는 PG사마다 따로라, PG를 바꾸면 기존 구독자에게 카드 재등록을 받아야 해요 ([포트원](https://blog.portone.io/opi_billing-key-flexibility/)) | 가장 빠르고 위험이 적어요 |
| 포트원 + 토스페이먼츠 | 정산이 빠른 편(토스 평균 5일 이내), 정산 한도 1,000만 원 이하 보증보험 면제 ([토스 요금](https://www.tosspayments.com/about/fee), [보증보험](https://www.tosspayments.com/blog/articles/54333)) | 가입비 22만 원·연관리비 11만 원, 카드 일반 3.4%. 약관·처리방침의 위탁사 문구 수정 필요 | KCP가 거절·보류될 때 2순위 |
| 포트원 + KG이니시스 / 나이스페이 | 대형 PG, 정기결제 지원 | 상위 PG는 심사가 다소 까다로울 수 있다는 안내 ([포트원 비교](https://blog.portone.io/opi_pg-comparison2026/)). 위탁사 문구 수정 필요 | 3순위 |
| PG 직접 연동(포트원 없이) | 포트원 의존 없음 | 결제 코드 전체를 다시 짜야 해요 | 추천하지 않아요 |

포트원 신청서 하나로 여러 PG사에 동시에 계약을 요청할 수도 있어요 ([포트원 PG 도입 절차](https://blog.portone.io/pg_onboarding_process/)). KCP가 늦어질 대비로 토스페이먼츠를 함께 신청할지는 사장님이 정해요. 함께 받으면 약관·개인정보 처리방침에 토스페이먼츠를 추가해야 해요.

## 4. 준비 서류

사업자등록번호 876-47-00697의 가운데 두 자리(47)로 보면 **개인사업자**로 보여요(추정, 사업자등록증으로 확인해 주세요).

**개인사업자 (지금 해당)**

- [ ] 사업자등록증 사본 — 상호·대표자·주소가 사이트 푸터와 **글자까지 같아야** 해요 ([토스 카드사 심사 체크리스트](https://www.tosspayments.com/blog/articles/53711))
- [ ] 대표자 신분증 사본
- [ ] 대표자 **인감증명서** (발급 3개월 이내) ([포트원 FAQ](https://blog.portone.io/pg_onboarding_process/))
- [ ] 정산 받을 통장 사본 — **대표자 본인 명의**만 가능, 제3자 계좌 불가 ([토스 전자계약 안내](https://www.tosspayments.com/blog/articles/34303))
- [ ] 통신판매업 신고증 (신고번호 2026-경기양평-0670) — 신고번호가 없으면 국민카드 심사에서 빠질 수 있어요 ([토스 체크리스트](https://www.tosspayments.com/blog/articles/53711))
- [ ] PG 계약서(대표자 자필 서명 또는 인감 날인) — KCP 양식은 신청 후 받아요 **(KCP 최신 서류 목록 확인 필요)**
- [ ] 개인사업자는 대표자 본인만 신청할 수 있고, 대리인은 위임장이 필요해요 ([토스 전자계약 안내](https://www.tosspayments.com/blog/articles/34303); KCP도 같은지 확인 필요)

**법인으로 바꿀 경우 추가**

- 법인인감증명서, 법인등기부등본(3개월 이내), 주주명부 등 실제 소유자 확인 서류, 법인 명의 통장 ([포트원](https://blog.portone.io/pg_onboarding_process/), [토스](https://www.tosspayments.com/blog/articles/34303))
- 개인에서 법인으로 바뀌면 PG 계약과 보증보험을 다시 해야 할 수 있어요 ([토스 보증보험](https://www.tosspayments.com/blog/articles/54333)). 법인 전환 계획이 가깝다면 **전환 뒤에 신청**하는 게 두 번 일을 덜어요. 이미 받은 빌링키도 새 계약으로 옮겨지는지 확인이 필요해요.

**서류 외에 준비할 것**

- [ ] 심사자용 테스트 계정(아이디·비밀번호) — 로그인 뒤 구매 화면까지 볼 수 있어야 해요. 계약 담당자에게 알려 달라고 안내돼 있어요 ([토스 서비스 추가 안내](https://www.tosspayments.com/blog/articles/35011)). 사장님 개인 계정 말고 심사 전용 계정을 만들어 주세요.
- [ ] 예상 월 거래액, 판매 품목 설명(“매장용 디지털 메뉴판·매장 운영 SaaS 월 구독”), 서비스 주소 — 포트원 신청서에 넣어요.

## 5. 신청 순서

1. **사이트 고치기** — 7장 체크리스트의 “꼭 고칠 것”부터. 입점 심사는 서비스 사이트부터 봐요 ([포트원](https://blog.portone.io/pg_onboarding_process/)).
2. **포트원 관리자콘솔 → 전자결제 신청** — PG사 NHN KCP, 결제수단 **신용카드 + 정기결제(빌링)**. 일반 결제(AI 크레딧·알림톡 충전)도 같은 신청에 넣어요. 신청 후 평균 3영업일 안에 연락이 와요 ([포트원](https://blog.portone.io/pg_onboarding_process/)).
3. **KCP 입점 심사 → 계약서 작성** — 서류 제출, 계약서 작성 약 1주 ([포트원](https://blog.portone.io/pg_onboarding_process/)). 정기결제(비인증 결제)는 일반 결제보다 진입 조건이 까다로워 KCP가 따로 가능 여부를 봐요 ([포트원 KCP 설정](https://developers.portone.io/docs/en/payment-integration-by-pg/payment-gateways/nhh-kcp)). 일반결제에 정기결제를 나중에 더하면 MID를 다시 받아야 할 수 있으니 **처음부터 함께** 신청해요 ([포트원](https://blog.portone.io/pg_onboarding_process/)).
4. **보증보험** — 정산 한도에 따라 요구될 수 있어요. 기준요율 통상 약 0.953%, 계약기간 1년, PG사별 각각 가입 ([포트원](https://blog.portone.io/pg_onboarding_process/)). KCP의 면제 기준은 **(확인 필요)**.
5. **카드사 심사** — 계약 뒤 통상 2주(토스 기준 최대 10~14영업일) ([포트원](https://blog.portone.io/pg_onboarding_process/), [토스](https://www.tosspayments.com/blog/articles/53711)). 이 기간에 테스트로 결제 연동을 확인해요.
6. **라이브 상점 정보 받기** — KCP 사이트 코드·사이트 키·배치 결제 그룹 ID(정기결제), 일반 결제용 값. 포트원 콘솔 실연동에 **NHN KCP(Subscription)** 채널과 일반 채널을 추가하고 채널 키를 받아요.
7. **운영 연결(별도 승인)** — Vercel 운영 환경 변수 교체 → 라이브 소액 결제·취소 1건 대사 → 갱신 Cron 스위치. 2장 “남은 것” 순서예요.

## 6. 예상 기간·비용

| 항목 | 예상 | 근거 |
| --- | --- | --- |
| 포트원 신청 → 첫 연락 | 약 3영업일 | [포트원](https://blog.portone.io/pg_onboarding_process/) |
| 계약서 작성 | 약 1주 | 같은 글 |
| 카드사 심사 | 약 2주(10~14영업일) | 같은 글, [토스](https://www.tosspayments.com/blog/articles/53711) |
| 합계 | **약 3~5주** (서류 보완이 생기면 더) | 위 합산 추정 |
| 가입비 | 0~22만 원. 포트원 추천 패키지는 가입비(평균 22만 원) 면제 혜택을 말하고, 제3자 비교표엔 KCP 22만 원 | [포트원](https://blog.portone.io/pg_onboarding_process/), [아임웹 비교](https://imweb.me/pg_event) — **KCP 공식 확인 필요** |
| 연관리비 | KCP 면제로 소개됨, 토스 11만 원 | [포트원 비교](https://blog.portone.io/opi_pg-comparison2026/), [토스 요금](https://www.tosspayments.com/about/fee) — **KCP 확인 필요** |
| 카드 수수료 | 신규 일반 가맹점 약 3.2~3.5%(KCP 3.2%로 소개), 부가세 별도. 영세·중소 등급은 매년 1월·7월 재산정 후 소급 환급 | [포트원 비교](https://blog.portone.io/opi_pg-comparison2026/), [토스 요금](https://www.tosspayments.com/about/fee) |
| 정기결제 수수료 | 일반 카드 수수료와 같은지 **확인 필요** (토스는 영중소 등급이 빌링에도 적용된다고 안내) | [토스 빌링](https://www.tosspayments.com/blog/articles/34411) |
| 보증보험 | 정산 한도에 따라. 보험료 기준요율 약 0.953% | [포트원](https://blog.portone.io/pg_onboarding_process/) |
| 정산 주기 | 카드 D+3~7영업일 수준(PG마다 다름). KCP 실제 주기 **확인 필요** | [포트원 비교](https://blog.portone.io/opi_pg-comparison2026/) |
| 포트원 이용료 | 기본 무료(부가서비스 제외) | [포트원 FAQ](https://blog.portone.io/faq_portonepg/) |

월 4,900원 구독 1건에 수수료 3.2%면 약 157원(부가세 별도)이에요. 소액 결제라 건당 최소 수수료가 있는지도 물어봐 주세요 **(확인 필요)**. 빌링 결제는 카드 정보 변경 등으로 일반 결제보다 실패율이 높을 수 있어요 ([토스 빌링](https://www.tosspayments.com/blog/articles/34411)) — 코드에는 이미 D+0·D+1·D+3 재시도와 7일 유예가 있어요.

## 7. 사이트에서 고칠 것 (심사 기준 점검)

2026-12-17에 운영 사이트(`artimenu-site.vercel.app`)의 `/`, `/pricing`, `/terms`, `/privacy`, `/policies/alimtalk`, `/templates`, 템플릿 상세, `/faq`를 읽고 비교했어요. 코드는 고치지 않았어요.

**이미 갖춘 것**

- [x] 모든 페이지 푸터에 상호(디앤디커머스)·대표자·사업자등록번호·통신판매업 신고번호·주소·전화·이메일·개인정보보호책임자, 공정위 사업자정보확인 링크
- [x] 원화 월 가격표(`/pricing`), 로그인 없이 상품·가격·상세 확인 가능, 템플릿 상세에서 바로 구매 흐름(`/apply/basic`)으로 연결
- [x] “30일 무료, 체험이 끝나면 매월 자동 결제”, “첫 결제 전에 해지하면 결제 안 됨” 고지(템플릿 상세·FAQ)
- [x] 약관에 결제 즉시 제공(제13조), 정기구독·자동결제(제14조), 구독 해지(제16조), 결제 실패(제17조), 청약철회 및 환불 제한(제18조)
- [x] 개인정보 처리방침 처리위탁에 포트원·NHN KCP 기재

**꼭 고칠 것 (심사 전)**

- [ ] **자체 도메인 연결.** 지금 운영 주소가 `*.vercel.app`이에요. 신청서의 서비스 주소·푸터 이메일 도메인(dndcommerce.co.kr)과 어울리는 정식 도메인으로 심사받는 게 안전해요 (vercel.app 주소로 심사가 되는지는 **확인 필요**).
- [x] **오픈 멤버 가격 기간 맞추기.** (2026-12-18: 요금 페이지를 약관 기간으로 맞추고, 기간을 2027년 3월 31일까지 늘렸어요.) `/pricing`은 “오픈 후 6개월 안에 가입하면 이 가격 유지”, 약관 제15조는 “2026-10-01~2026-12-31 시작한 신규 월 구독”이에요. 표시 가격과 실제 결제 금액·조건이 같아야 해요 ([토스 체크리스트](https://www.tosspayments.com/blog/articles/53711)). 12월 31일 이후 화면 가격도 정해야 해요.
- [x] **디스플레이 판매 여부 통일.** (2026-12-18: 홈 요금 카드에 가격과 시작 버튼을 보여요.) 홈은 디스플레이 “준비 중, 신규 신청은 정식 공개 후”, 템플릿·FAQ는 가격과 30일 무료로 구매 링크까지 보여요. 살 수 없는 상품은 숨기거나, 팔 거면 홈 문구를 바꿔요.
- [x] **“준비 중” 기능 정리.** (2026-12-18: 호출·주문 소개를 이용 범위 기준 문장으로 바꿨어요.) 홈의 “선결제는 준비 중”, “호출·테이블 QR 연결 준비 중” 같은 문구가 판매 상품에 포함된 기능처럼 보이지 않게 해요. 심사는 실제로 살 수 있는 상품과 실제 결제 금액이 일치하는지 봐요(같은 체크리스트).
- [x] **약관 제10조 정가와 `/pricing` 표기 대조.** (2026-12-18: 같은 가격 원본을 써서 일치해요.) 다이닝 ② 등 정가가 화면과 다를 수 있다는 점이 보였어요. 한 줄씩 맞춰 주세요.
- [ ] **결제 직전 화면에 정기결제 고지 확인.** 구매 화면(`/apply/basic`) 주문 요약에 “30일 뒤부터 매월 ○원 자동 결제, 언제든 해지” 문장이 보이는지 확인해요. 로그인 뒤 화면이라 이번엔 직접 못 봤어요 **(확인 필요)**.
- [ ] **심사자용 테스트 계정** 만들기(4장).

**있으면 좋은 것**

- [ ] 고객센터 전화가 휴대폰 번호(010)예요. 문제는 아니지만 응대 시간도 함께 적어 두면 좋아요.
- [ ] 약관 제18조 “단순 변심·미사용 환불 제한”은 카드사가 소비자 보호 관점에서 물어볼 수 있어요. 결제 전 동의 화면에서 이 내용을 고지·동의받는 화면을 보여줄 수 있게 준비해요.
- [ ] 연결제 중도해지 수수료 10%는 기존 고객 호환용이라, 공개 상품에 연결제가 없다는 점을 담당자에게 미리 설명해요.

## 8. 구독형 SaaS가 거절·보류되는 흔한 이유

- 푸터 상호·대표자·주소가 사업자등록증과 다름 ([토스](https://www.tosspayments.com/blog/articles/53711))
- 구매 가능한 상품이 없거나, 화면 가격과 실제 결제 금액이 다름 (같은 글)
- 환불 정책이 사이트에 없음 (같은 글)
- 실제 판매 중인 웹사이트·앱이 아님, 결제 화면까지 심사자가 볼 수 없음 ([포트원](https://blog.portone.io/onboarding_pg/))
- 정기배송·렌탈처럼 민원이 많은 정기 상품은 제한될 수 있음 ([포트원 고위험 업종](https://blog.portone.io/opi_high-risk-industry/)). 메뉴판 SaaS 구독이 여기에 해당하는지는 **확인 필요**예요.
- 충전형 상품(알림톡 충전금)은 환금성 상품으로 한도·별도 심사가 붙을 수 있어요 — 토스 기준 충전 1일 5만 원 미만 ([토스](https://www.tosspayments.com/blog/articles/53711)). 알림톡 충전은 10,000/30,000/50,000원이라 50,000원이 한도에 걸리는지 KCP에 꼭 물어봐 주세요.

## 9. KCP·포트원에 물어볼 것 (사장님이 직접)

1. 개인사업자, 매장용 메뉴판 SaaS 월 구독(4,900~10,900원대)으로 **정기결제(비인증) 서비스 진입**이 가능한가요? 추가 서류가 있나요?
2. 가입비·연관리비·정기결제 수수료율·건당 최소 수수료, 정산 주기, 보증보험 면제 한도는 얼마인가요?
3. 일반 결제(AI 크레딧·알림톡 충전금)와 정기결제를 한 계약에 넣을 수 있나요? MID가 따로 나오나요?
4. 알림톡 충전금(최대 50,000원, 소멸 기간 없음, 미사용 잔액 원결제 환불)이 환금성 상품 한도에 걸리나요? (이미 포트원에 보낸 문의와 같은 내용)
5. `*.vercel.app` 주소로 심사가 가능한가요, 자체 도메인이 필요한가요?
6. 심사자 테스트 계정은 어떤 방법으로 전달하나요?

## 10. 확인하지 못한 것

- NHN KCP 공식 사이트의 최신 구비서류·가입비·연관리비·정산 주기 — 공식 페이지를 찾지 못했어요. 위 숫자는 포트원 블로그·제3자 비교표 기준이에요.
- 정기결제가 일반 카드 수수료와 같은지, 정기결제만의 추가 심사 기간이 있는지.
- 로그인 뒤 구매 화면(`/apply/basic`)의 정기결제 고지 문구 — 이번엔 공개 페이지만 봤어요.
- 사업자 유형(개인/법인) — 사업자등록번호 형식으로 추정만 했어요.
- 포트원에 2026-11-25 보낸 알림톡 충전 문의의 답변.

## 출처

- 포트원: [PG 도입 절차](https://blog.portone.io/pg_onboarding_process/), [PG 온보딩](https://blog.portone.io/onboarding_pg/), [포트원 FAQ](https://blog.portone.io/faq_portonepg/), [2026 PG 비교](https://blog.portone.io/opi_pg-comparison2026/), [빌링키 유연성](https://blog.portone.io/opi_billing-key-flexibility/), [고위험 업종](https://blog.portone.io/opi_high-risk-industry/), [NHN KCP 설정(개발자센터)](https://developers.portone.io/docs/en/payment-integration-by-pg/payment-gateways/nhh-kcp), [빌링키 발급](https://developers.portone.io/opi/ko/integration/start/v2/billing/issue)
- 토스페이먼츠: [카드사 심사 체크리스트](https://www.tosspayments.com/blog/articles/53711), [빌링 결제 이해](https://www.tosspayments.com/blog/articles/34411), [요금 안내](https://www.tosspayments.com/about/fee), [보증보험](https://www.tosspayments.com/blog/articles/54333), [전자계약 신청](https://www.tosspayments.com/blog/articles/34303), [결제수단 추가 신청](https://www.tosspayments.com/blog/articles/35011)
- 제3자(참고만): [아임웹 PG 비교](https://imweb.me/pg_event), [고도몰 전자결제 안내](https://www.godo.co.kr/main/blog/32/사업자가-꼭-알아야-할-전자결제의-모든-것-4792)
