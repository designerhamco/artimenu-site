"use client";

import AmScenePlayer, { type SceneClock } from "./AmScenePlayer";
import { ShopStage, shopScene, type SceneProps } from "./AmShopSetupScene";

/** 이용가이드 마이페이지 '구독과 결제' 장면 둘 (2027-01-02): 결제 내역 보기, 구독 해지하기. 화면은 scripts/capture-guide-billing.mjs가 시험용 구독/결제 내역에서 찍은 사진이다. */
const DETAIL_INTRO = "결제 영수증은 어디에서 봐요?";
const DETAIL_SCREENS = ["billing-list", "billing-detail"] as const;

export function AmBillingDetailScene({ startAt = 0, startPaused = false, inPopup = false }: SceneProps) {
  const build = (clock: SceneClock) => shopScene(clock, {
    intro: DETAIL_INTRO, first: "billing-list",
    result: ({ shot, camera }, write) => { shot("billing-detail"); camera.to(720, 330, 1.9); write(3, "결제일과 금액을 확인해요"); },
    story: async ({ wait, say, camera, tap }) => {
      await say(1, "마이페이지의 ‘구독/결제 내역’을 열어요"); camera.to(800, 360, 1.3); await wait(1700);
      await say(2, "볼 결제의 ‘상세’를 눌러요"); camera.to(1060, 400, 2); await wait(600); await tap("bDetail", "billing-detail");
      camera.to(720, 330, 1.9);
      await say(3, "결제일과 금액을 확인해요"); await wait(2200);
      await say(4, "‘영수증 보기’를 눌러요"); camera.to(740, 740, 2); await wait(600); await tap("bReceipt"); await wait(500);
      await say(0, "영수증이 새 창으로 열려요"); await wait(2000);
    },
  });
  return (
    <AmScenePlayer label="마이페이지 구독/결제 내역에서 결제 상세를 열어 결제일과 금액을 확인하고 영수증을 보는 장면" largeTitle="결제 내역 보기 장면 크게 보기" sceneKey="billing" build={build}
      renderLarge={start => <AmBillingDetailScene startAt={start.at} startPaused={start.paused} inPopup />} startAt={startAt} startPaused={startPaused} inPopup={inPopup}>
      <ShopStage screens={DETAIL_SCREENS} phones={[]} intro={DETAIL_INTRO} />
    </AmScenePlayer>
  );
}

const CANCEL_INTRO = "구독을 그만두려면?";
const CANCEL_SCREENS = ["billing-list", "billing-manage", "billing-cancel", "billing-canceled"] as const;

export function AmSubscriptionCancelScene({ startAt = 0, startPaused = false, inPopup = false }: SceneProps) {
  const build = (clock: SceneClock) => shopScene(clock, {
    intro: CANCEL_INTRO, first: "billing-list",
    result: ({ shot, camera }, write) => { shot("billing-cancel"); camera.to(720, 460, 2.2); write(3, "‘다음 결제일부터 해지하기’를 눌러요"); },
    story: async ({ wait, say, camera, tap, cursor }) => {
      await say(1, "‘구독/결제 내역’에서 ‘구독 관리’를 눌러요"); camera.to(1060, 400, 2); await wait(900); await tap("bManage", "billing-manage");
      camera.to(720, 420, 1.7); await wait(900);
      await say(2, "‘구독 해지 예약’을 눌러요"); camera.to(700, 660, 2.1); await wait(700); await tap("bCancel", "billing-cancel");
      camera.to(720, 460, 2.2); await wait(1900);
      await say(3, "‘다음 결제일부터 해지하기’를 눌러요"); camera.to(740, 590, 2.2); await wait(700); await tap("bConfirm", "billing-canceled");
      cursor(false); camera.to(1060, 400, 2);
      await say(0, "결제한 기간까지는 그대로 써요"); await wait(2400);
    },
  });
  return (
    <AmScenePlayer label="마이페이지 구독/결제 내역에서 구독 관리를 열어 해지를 예약하고, 상태가 해지예약중으로 바뀌는 장면" largeTitle="구독 해지하기 장면 크게 보기" sceneKey="subscription-cancel" build={build}
      renderLarge={start => <AmSubscriptionCancelScene startAt={start.at} startPaused={start.paused} inPopup />} startAt={startAt} startPaused={startPaused} inPopup={inPopup}>
      <ShopStage screens={CANCEL_SCREENS} phones={[]} intro={CANCEL_INTRO} />
    </AmScenePlayer>
  );
}
