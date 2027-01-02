"use client";

import AmScenePlayer, { type SceneClock } from "./AmScenePlayer";
import { ShopStage, shopScene, type SceneProps } from "./AmShopSetupScene";

/**
 * 이용가이드 매장 운영 '주문과 주방' 장면 셋 (2027-01-02): 카운터, 주방 화면, 호출 처리. 화면은 scripts/capture-guide-service.mjs가
 * 시험용 카운터 · 주방 · 호출 화면을 단계마다 찍은 사진이다. 세 장면은 같은 매장(REAL MATCHA)의 같은 주문(#1056, 테이블 2)을 쓴다.
 */
const COUNTER_INTRO = "새 주문이 오면 뭘 눌러요?";
const COUNTER_SCREENS = ["counter-none", "counter-new", "counter-open", "counter-accepted", "counter-ready", "counter-served", "counter-pay"] as const;

export function AmCounterScene({ startAt = 0, startPaused = false, inPopup = false }: SceneProps) {
  const build = (clock: SceneClock) => shopScene(clock, {
    intro: COUNTER_INTRO, first: "counter-none",
    result: ({ shot, camera }, write) => { shot("counter-new"); camera.to(480, 330, 1.9); write(1, "새 주문은 주황색 줄로 보여요"); },
    story: async ({ wait, say, shot, camera, tap, at }) => {
      shot("counter-new"); camera.to(545, 326, 1.7);
      await say(1, "새 주문은 주황색 줄로 보여요"); await wait(1500);
      await say(2, "테이블을 눌러요"); await tap("cTable", "counter-open"); await wait(400);
      await say(3, "‘접수하기’를 눌러요"); camera.to(...at("cAccept"), 1.8); await wait(500); await tap("cAccept", "counter-accepted"); await wait(700);
      await say(0, "이제 주방에서 만들어요"); camera.to(1240, 340, 1.8); await wait(1200);
      shot("counter-ready");
      await say(4, "내준 뒤 ‘픽업·서빙 완료’를 눌러요"); camera.to(...at("cServe"), 1.8); await wait(600); await tap("cServe", "counter-served"); await wait(900);
      await say(5, "‘결제하기’를 눌러요"); camera.to(...at("cPay"), 1.8); await wait(400); await tap("cPay", "counter-pay");
      camera.to(720, 450, 1.6); await wait(900); await tap("cPaid", "counter-none"); camera.home(); await wait(1200);
      await say(0, "말로 받은 주문은 직접 넣어요"); camera.to(...at("cDirect"), 2); await tap("cDirect"); await wait(1700);
    },
  });
  return (
    <AmScenePlayer label="카운터에서 새 주문을 눌러 접수하고, 음식을 낸 뒤 서빙 완료와 결제하기를 누르는 장면" largeTitle="카운터에서 주문 처리하기 장면 크게 보기" sceneKey="counter" build={build}
      renderLarge={start => <AmCounterScene startAt={start.at} startPaused={start.paused} inPopup />} startAt={startAt} startPaused={startPaused} inPopup={inPopup}>
      <ShopStage screens={COUNTER_SCREENS} phones={[]} intro={COUNTER_INTRO} />
    </AmScenePlayer>
  );
}

const KITCHEN_INTRO = "주방에서는 뭘 눌러요?";
const KITCHEN_SCREENS = ["kitchen-before", "kitchen-new", "kitchen-cooking", "kitchen-flag", "kitchen-checked", "kitchen-ready", "counter-ready-board"] as const;

export function AmKitchenScene({ startAt = 0, startPaused = false, inPopup = false }: SceneProps) {
  const build = (clock: SceneClock) => shopScene(clock, {
    intro: KITCHEN_INTRO, first: "kitchen-before",
    result: ({ shot, camera }, write) => { shot("kitchen-checked"); camera.to(550, 340, 1.9); write(3, "다 만든 메뉴는 깃발을 눌러요"); },
    story: async ({ wait, say, shot, camera, tap }) => {
      shot("kitchen-new"); camera.to(300, 320, 1.7);
      await say(1, "접수한 주문이 ‘조리 전’에 보여요"); await wait(1300);
      await say(2, "‘조리 시작’을 눌러요"); await tap("kStart", "kitchen-cooking"); camera.to(560, 340, 1.8); await wait(1000);
      await say(3, "다 만든 메뉴는 깃발을 눌러요"); await tap("kFlag1", "kitchen-flag"); await wait(500); await tap("kFlag2", "kitchen-checked"); await wait(900);
      await say(4, "‘조리 완료’를 눌러요"); await tap("kDone", "kitchen-ready"); camera.to(760, 340, 1.5); await wait(1500);
      shot("counter-ready-board"); camera.to(545, 326, 1.9);
      await say(5, "카운터에 ‘서빙 대기’로 보여요"); await wait(2200);
    },
  });
  return (
    <AmScenePlayer label="주방 화면에서 조리 시작을 누르고, 다 만든 메뉴의 깃발과 조리 완료를 누르면 카운터에 서빙 대기로 보이는 장면" largeTitle="주방 화면 쓰기 장면 크게 보기" sceneKey="kitchen" build={build}
      renderLarge={start => <AmKitchenScene startAt={start.at} startPaused={start.paused} inPopup />} startAt={startAt} startPaused={startPaused} inPopup={inPopup}>
      <ShopStage screens={KITCHEN_SCREENS} phones={[]} intro={KITCHEN_INTRO} />
    </AmScenePlayer>
  );
}

const CALLS_INTRO = "손님이 직원을 부르면?";
const CALLS_SCREENS = ["calls-before", "calls-new", "calls-checking", "calls-done"] as const;

export function AmCallsScene({ startAt = 0, startPaused = false, inPopup = false }: SceneProps) {
  const build = (clock: SceneClock) => shopScene(clock, {
    intro: CALLS_INTRO, first: "calls-before", firstPhone: "phone-call",
    result: ({ shot, camera, phone }, write) => { phone(null); shot("calls-new"); camera.to(300, 300, 2); write(2, "‘호출 처리’에 바로 떠요"); },
    story: async ({ wait, say, shot, camera, tap, phone, cursor }) => {
      cursor(false);
      await say(1, "손님이 ‘직원 호출하기’를 눌러요"); await wait(500); phone("phone-call-sheet"); await wait(2000);
      phone(null); await wait(500); shot("calls-new");
      await say(2, "‘호출 처리’에 바로 떠요"); camera.to(300, 280, 1.9); await wait(1500);
      cursor(true);
      await say(3, "‘확인하러’를 누르고 가요"); await tap("aCheck", "calls-checking"); await wait(1400);
      await say(4, "다녀와서 ‘처리 완료’를 눌러요"); await tap("aDone", "calls-done"); await wait(900);
      await say(0, "누가 다녀왔는지도 남아요"); camera.to(1230, 290, 2); await wait(2200);
    },
  });
  return (
    <AmScenePlayer label="손님이 직원 호출하기를 누르면 호출 처리에 뜨고, 확인하러와 처리 완료를 차례로 누르는 장면" largeTitle="호출 처리하기 장면 크게 보기" sceneKey="calls" build={build}
      renderLarge={start => <AmCallsScene startAt={start.at} startPaused={start.paused} inPopup />} startAt={startAt} startPaused={startPaused} inPopup={inPopup}>
      <ShopStage screens={CALLS_SCREENS} phones={["phone-call", "phone-call-sheet"]} intro={CALLS_INTRO} />
    </AmScenePlayer>
  );
}
