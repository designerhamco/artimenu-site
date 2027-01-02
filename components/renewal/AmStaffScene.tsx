"use client";

import AmScenePlayer, { type SceneClock } from "./AmScenePlayer";
import { ShopStage, shopScene, type SceneProps } from "./AmShopSetupScene";

/**
 * 이용가이드 마이페이지 '직원 초대하기' 장면 (2027-01-02). 화면은 scripts/capture-guide-staff.mjs가 시험용 직원 관리에서 초대 창을 채워 가며 찍은
 * 사진이고, 휴대폰은 직원이 받는 실제 초대 메일과 수락 화면이다.
 */
const INTRO = "직원에게 일을 나눠 맡기려면?";
const SCREENS = ["staff-empty", "staff-code", "staff-code-typed", "staff-form", "staff-typed", "staff-role", "staff-sent", "staff-joined"] as const;

export default function AmStaffScene({ startAt = 0, startPaused = false, inPopup = false }: SceneProps) {
  const build = (clock: SceneClock) => shopScene(clock, {
    intro: INTRO, first: "staff-empty",
    result: ({ shot, camera }, write) => { shot("staff-role"); camera.to(720, 360, 1.6); write(3, "이메일을 적고 역할을 골라요"); },
    story: async ({ wait, say, shot, camera, tap, at, phone, cursor }) => {
      await say(1, "‘직원 관리’에서 ‘직원 초대’를 눌러요"); await wait(500);
      camera.to(...at("sInvite"), 1.8); await tap("sInvite", "staff-code");
      camera.to(720, 440, 1.9);
      await say(2, "메일로 온 확인 코드를 넣어요"); await tap("sCode"); await wait(300); shot("staff-code-typed"); await wait(1300);
      shot("staff-form"); camera.to(720, 290, 1.8);
      await say(3, "이메일을 적고 역할을 골라요"); await tap("sEmail"); shot("staff-typed"); await wait(1000);
      camera.to(720, 430, 1.8); await tap("sRole", "staff-role"); await wait(1300);
      await say(4, "‘초대 이메일 보내기’를 눌러요"); camera.to(...at("sSend"), 1.8); await wait(700); await tap("sSend", "staff-sent");
      camera.home(); await wait(900);
      cursor(false); phone("staff-mail");
      await say(5, "직원이 메일에서 ‘초대 확인하기’를 눌러요"); await wait(2000);
      phone("staff-review");
      await say(6, "로그인하고 수락하면 끝이에요"); await wait(2000);
      shot("staff-joined"); camera.to(800, 330, 1.4); phone(null);
      await say(0, "이제 함께 일할 수 있어요"); await wait(2000);
    },
  });
  return (
    <AmScenePlayer label="마이페이지 직원 관리에서 직원 이메일과 역할을 골라 초대하고, 직원이 메일에서 초대를 수락하는 장면" largeTitle="직원 초대하기 장면 크게 보기" sceneKey="staff" build={build}
      renderLarge={start => <AmStaffScene startAt={start.at} startPaused={start.paused} inPopup />} startAt={startAt} startPaused={startPaused} inPopup={inPopup}>
      <ShopStage screens={SCREENS} phones={["staff-mail", "staff-review"]} intro={INTRO} />
    </AmScenePlayer>
  );
}
