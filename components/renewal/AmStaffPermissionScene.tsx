"use client";

import AmScenePlayer, { type SceneClock } from "./AmScenePlayer";
import { ShopStage, shopScene, type SceneProps } from "./AmShopSetupScene";

/** 이용가이드 마이페이지 '직원 권한 정하기' 장면 (2027-01-02). 화면은 scripts/capture-guide-staff.mjs가 시험용 직원 관리에서 권한 설정 창을 눌러 가며 찍은 사진이다. */
const INTRO = "직원이 매출도 보게 하려면?";
const SCREENS = ["staff-joined", "staff-perm", "staff-perm-fold", "staff-perm-sales", "staff-adjusted"] as const;

export default function AmStaffPermissionScene({ startAt = 0, startPaused = false, inPopup = false }: SceneProps) {
  const build = (clock: SceneClock) => shopScene(clock, {
    intro: INTRO, first: "staff-joined",
    result: ({ shot, camera }, write) => { shot("staff-perm-sales"); camera.to(720, 590, 2.3); write(4, "‘매출 보기’를 켜요"); },
    story: async ({ wait, say, camera, tap, at }) => {
      await say(1, "직원 옆의 ‘권한 설정’을 눌러요"); camera.to(...at("pOpen"), 1.8); await wait(600); await tap("pOpen", "staff-perm");
      camera.to(720, 380, 2.1);
      await say(2, "역할마다 할 수 있는 일이 달라요"); await wait(3200);
      await say(3, "더 맡기려면 ‘세부 조정’을 펼쳐요"); camera.to(720, 560, 2.2); await wait(500); await tap("pFold", "staff-perm-fold"); await wait(900);
      await say(4, "‘매출 보기’를 켜요"); camera.to(720, 590, 2.3); await tap("pSales", "staff-perm-sales"); await wait(1200);
      await say(5, "‘권한 저장’을 눌러요"); camera.to(820, 760, 2.3); await wait(400); await tap("pSave", "staff-adjusted");
      camera.to(1010, 330, 2.1);
      await say(0, "이제 이 직원도 매출을 볼 수 있어요"); await wait(2200);
    },
  });
  return (
    <AmScenePlayer label="마이페이지 직원 관리에서 권한 설정을 열어 역할을 확인하고, 세부 조정에서 매출 보기를 켜 저장하는 장면" largeTitle="직원 권한 정하기 장면 크게 보기" sceneKey="staff-permission" build={build}
      renderLarge={start => <AmStaffPermissionScene startAt={start.at} startPaused={start.paused} inPopup />} startAt={startAt} startPaused={startPaused} inPopup={inPopup}>
      <ShopStage screens={SCREENS} phones={[]} intro={INTRO} />
    </AmScenePlayer>
  );
}
