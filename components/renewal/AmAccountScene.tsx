"use client";

import AmScenePlayer, { type SceneClock } from "./AmScenePlayer";
import { ShopStage, shopScene, type SceneProps } from "./AmShopSetupScene";

/** 이용가이드 마이페이지 장면 셋 (2027-01-02): AI 크레딧 충전하기, 비밀번호 바꾸기, 2단계 인증 켜기. 화면은 scripts/capture-guide-account.mjs가 찍은 사진이고, 인증 앱은 어느 앱에서나 보이는 모양만 그린 예시다. */
const CREDIT_INTRO = "AI 크레딧이 모자라면?";
const CREDIT_SCREENS = ["credit-before", "credit-packs", "credit-agreed", "credit-after"] as const;

export function AmCreditScene({ startAt = 0, startPaused = false, inPopup = false }: SceneProps) {
  const build = (clock: SceneClock) => shopScene(clock, {
    intro: CREDIT_INTRO, first: "credit-before",
    result: ({ shot, camera }, write) => { shot("credit-packs"); camera.to(720, 380, 2); write(2, "충전할 개수를 골라요"); },
    story: async ({ wait, say, shot, camera, tap, cursor }) => {
      await say(1, "‘AI 크레딧’에서 ‘충전하기’를 눌러요"); camera.to(1060, 320, 2); await wait(900); await tap("aCharge", "credit-packs");
      camera.to(720, 400, 2);
      await say(2, "충전할 개수를 골라요"); await wait(500); await tap("aPack"); await wait(900);
      await say(3, "안내를 읽고 동의해요"); camera.to(700, 520, 2.1); await wait(900); await tap("aAgree", "credit-agreed"); await wait(600);
      await say(4, "‘결제하기’를 누르고 카드로 결제해요"); camera.to(760, 640, 2.1); await wait(700); await tap("aPay"); await wait(900);
      cursor(false); shot("credit-after"); camera.to(600, 330, 2.2);
      await say(0, "결제가 끝나면 바로 들어와요"); await wait(2300);
    },
  });
  return (
    <AmScenePlayer label="구독/결제 내역의 AI 크레딧에서 충전할 개수를 고르고 동의한 뒤 결제해 크레딧이 늘어나는 장면" largeTitle="AI 크레딧 충전하기 장면 크게 보기" sceneKey="ai-credit" build={build}
      renderLarge={start => <AmCreditScene startAt={start.at} startPaused={start.paused} inPopup />} startAt={startAt} startPaused={startPaused} inPopup={inPopup}>
      <ShopStage screens={CREDIT_SCREENS} phones={[]} intro={CREDIT_INTRO} />
    </AmScenePlayer>
  );
}

const PASSWORD_INTRO = "비밀번호를 바꾸려면?";
const PASSWORD_SCREENS = ["account-info", "password-email", "password-typed", "password-sent"] as const;

export function AmPasswordScene({ startAt = 0, startPaused = false, inPopup = false }: SceneProps) {
  const build = (clock: SceneClock) => shopScene(clock, {
    intro: PASSWORD_INTRO, first: "account-info",
    result: ({ phone }, write) => { phone("password-new"); write(5, "새 비밀번호를 두 번 적고 바꿔요"); },
    story: async ({ wait, say, shot, camera, tap, phone, cursor }) => {
      await say(1, "‘계정 정보’에서 ‘비밀번호 재설정’을 눌러요"); camera.to(1060, 440, 2); await wait(900); await tap("wReset", "password-email");
      camera.to(720, 280, 2.1);
      await say(2, "이메일을 적고 재설정 메일을 받아요"); await tap("wEmail"); shot("password-typed"); await wait(900); await tap("wSend", "password-sent"); await wait(1100);
      cursor(false); phone("password-mail");
      await say(3, "메일에서 ‘비밀번호 재설정하기’를 눌러요"); await wait(1900);
      phone("password-continue");
      await say(4, "‘비밀번호 재설정 계속하기’를 눌러요"); await wait(1500);
      phone("password-new");
      await say(5, "새 비밀번호를 두 번 적고 바꿔요"); await wait(2000);
      await say(0, "새 비밀번호로 다시 로그인해요"); await wait(1900);
    },
  });
  return (
    <AmScenePlayer label="계정 정보에서 비밀번호 재설정 메일을 받고, 메일의 버튼으로 새 비밀번호를 정하는 장면" largeTitle="비밀번호 바꾸기 장면 크게 보기" sceneKey="password" build={build}
      renderLarge={start => <AmPasswordScene startAt={start.at} startPaused={start.paused} inPopup />} startAt={startAt} startPaused={startPaused} inPopup={inPopup}>
      <ShopStage screens={PASSWORD_SCREENS} phones={["password-mail", "password-continue", "password-new"]} intro={PASSWORD_INTRO} />
    </AmScenePlayer>
  );
}

const TWO_FACTOR_INTRO = "비밀번호가 새어 나가도 막으려면?";
const TWO_FACTOR_SCREENS = ["account-info", "account-mfa", "account-mfa-typed", "account-mfa-on"] as const;

export function AmTwoFactorScene({ startAt = 0, startPaused = false, inPopup = false }: SceneProps) {
  const build = (clock: SceneClock) => shopScene(clock, {
    intro: TWO_FACTOR_INTRO, first: "account-info",
    result: ({ shot, camera }, write) => { shot("account-mfa"); camera.to(720, 400, 1.7); write(2, "휴대폰 인증 앱으로 QR을 찍어요"); },
    story: async ({ wait, say, shot, camera, tap, phone, cursor }) => {
      await say(1, "‘계정 정보’의 2단계 인증을 켜요"); camera.to(1060, 640, 2); await wait(900); await tap("mOn", "account-mfa");
      camera.to(680, 420, 2.2);
      await say(2, "휴대폰 인증 앱으로 QR을 찍어요"); await wait(2200);
      phone("authenticator");
      await say(3, "앱에 나온 6자리를 확인해요"); await wait(1800);
      phone(null); camera.to(740, 580, 2.1);
      await say(4, "6자리를 그대로 넣어요"); await tap("mCode"); await wait(300); shot("account-mfa-typed"); await wait(1000); shot("account-mfa-on");
      cursor(false); camera.to(600, 700, 2.3); await wait(300);
      await say(0, "이제 로그인할 때 코드도 넣어요"); await wait(2300);
    },
  });
  return (
    <AmScenePlayer label="계정 정보에서 2단계 인증을 켜고, 인증 앱으로 QR을 찍어 나온 6자리를 넣는 장면" largeTitle="2단계 인증 켜기 장면 크게 보기" sceneKey="two-factor" build={build}
      renderLarge={start => <AmTwoFactorScene startAt={start.at} startPaused={start.paused} inPopup />} startAt={startAt} startPaused={startPaused} inPopup={inPopup}>
      <ShopStage screens={TWO_FACTOR_SCREENS} phones={["authenticator"]} intro={TWO_FACTOR_INTRO} />
    </AmScenePlayer>
  );
}
