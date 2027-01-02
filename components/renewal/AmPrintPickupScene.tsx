"use client";

import AmScenePlayer, { type SceneClock } from "./AmScenePlayer";
import { ShopStage, shopScene, type SceneProps } from "./AmShopSetupScene";

/**
 * 이용가이드 매장 운영 장면 둘 (2027-01-02): 영수증 인쇄하기, 픽업 요청 쓰기. 화면은 scripts/capture-guide-print-pickup.mjs가 찍은 사진이다.
 * 종이는 실제 주문서 · 청구서이고, 인쇄 창과 프린터는 특정 제품이 아닌 모양만 그린 예시다.
 */
const PRINT_INTRO = "주문서를 프린터로 뽑으려면?";
const PRINT_SCREENS = ["settings-order", "print-settings", "print-dialog", "print-auto", "paper-kitchen", "counter-served", "paper-bill"] as const;

export function AmPrintScene({ startAt = 0, startPaused = false, inPopup = false }: SceneProps) {
  const build = (clock: SceneClock) => shopScene(clock, {
    intro: PRINT_INTRO, first: "settings-order",
    result: ({ shot, camera }, write) => { shot("paper-kitchen"); camera.to(720, 560, 1.45); write(0, "접수하면 주방 주문서가 나와요"); },
    story: async ({ wait, say, shot, camera, tap, cursor }) => {
      await say(1, "‘설정’에서 ‘이 기기’를 눌러요"); camera.to(330, 290, 2); await wait(700); await tap("rDevice", "print-settings");
      camera.to(680, 620, 1.8);
      await say(2, "용지 폭을 고르고 ‘시험 인쇄’를 눌러요"); await tap("rPaper"); await wait(700); await tap("rTest", "print-dialog");
      camera.to(740, 470, 1.35);
      await say(3, "인쇄 창에서 영수증 프린터를 골라요"); await tap("rPrinter"); await wait(900); await tap("rPrint", "print-settings");
      camera.to(680, 730, 1.8);
      await say(4, "‘자동 인쇄’를 켜요"); await wait(500); await tap("rAuto", "print-auto"); await wait(1000);
      cursor(false); shot("paper-kitchen"); camera.to(720, 560, 1.45);
      await say(0, "접수하면 주방 주문서가 나와요"); await wait(2000);
      cursor(true); shot("counter-served"); camera.to(1200, 800, 2);
      await say(5, "손님 영수증은 ‘청구서’를 눌러요"); await wait(600); await tap("rBill"); await wait(300);
      cursor(false); shot("paper-bill"); camera.to(720, 560, 1.45); await wait(2000);
    },
  });
  return (
    <AmScenePlayer label="설정의 이 기기에서 용지 폭을 고르고 시험 인쇄한 뒤 자동 인쇄를 켜고, 카운터에서 청구서를 인쇄하는 장면" largeTitle="영수증 인쇄하기 장면 크게 보기" sceneKey="print" build={build}
      renderLarge={start => <AmPrintScene startAt={start.at} startPaused={start.paused} inPopup />} startAt={startAt} startPaused={startPaused} inPopup={inPopup}>
      <ShopStage screens={PRINT_SCREENS} phones={[]} intro={PRINT_INTRO} />
    </AmScenePlayer>
  );
}

const PICKUP_INTRO = "음식이 나오면 손님을 어떻게 불러요?";
const PICKUP_SCREENS = ["settings-serving", "settings-pickup", "pickup-waiting", "pickup-called", "pickup-board", "pickup-done"] as const;

export function AmPickupScene({ startAt = 0, startPaused = false, inPopup = false }: SceneProps) {
  const build = (clock: SceneClock) => shopScene(clock, {
    intro: PICKUP_INTRO, first: "settings-serving",
    result: ({ shot }, write) => { shot("pickup-board"); write(0, "손님이 번호를 보고 가지러 와요"); },
    story: async ({ wait, say, shot, camera, tap, cursor }) => {
      await say(1, "‘설정’에서 ‘손님이 가지러 와요’를 골라요"); camera.to(800, 430, 1.9); await wait(700); await tap("uMode", "settings-pickup"); await wait(600);
      camera.to(1200, 780, 1.9); await wait(400); await tap("uSave"); await wait(500);
      shot("pickup-waiting"); camera.to(720, 310, 1.8);
      await say(2, "조리가 끝나면 ‘준비됐어요’로 와요"); await wait(1700);
      await say(3, "‘대기판에 띄우기’를 눌러요"); await tap("uCall", "pickup-called"); camera.to(1180, 220, 1.8); await wait(1100);
      await say(4, "‘고객 대기판 열기’로 TV에 띄워요"); await wait(400); await tap("uBoard", "pickup-board"); cursor(false); camera.home(); await wait(900);
      await say(0, "손님이 번호를 보고 가지러 와요"); await wait(1900);
      shot("pickup-called"); cursor(true); camera.to(1180, 300, 2);
      await say(5, "음식을 주고 ‘픽업 완료’를 눌러요"); await wait(500); await tap("uDone", "pickup-done"); await wait(700);
      cursor(false); camera.to(480, 170, 2);
      await say(0, "안 눌러도 10분 뒤 저절로 완료돼요"); await wait(2200);
    },
  });
  return (
    <AmScenePlayer label="음식 전달 방식을 손님이 가지러 와요로 바꾸고, 조리가 끝난 번호를 고객 대기판에 띄운 뒤 픽업 완료를 누르는 장면" largeTitle="픽업 요청 쓰기 장면 크게 보기" sceneKey="pickup" build={build}
      renderLarge={start => <AmPickupScene startAt={start.at} startPaused={start.paused} inPopup />} startAt={startAt} startPaused={startPaused} inPopup={inPopup}>
      <ShopStage screens={PICKUP_SCREENS} phones={[]} intro={PICKUP_INTRO} />
    </AmScenePlayer>
  );
}
