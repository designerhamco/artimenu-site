"use client";

import { QrCode } from "@/app/components/ui/site-icon";
import AmScenePlayer, { type SceneClock, type SceneTimeline } from "./AmScenePlayer";
import { SceneCaption, sceneCamera, sceneCaption } from "./SceneCaption";
import "./editor-scene.css";
import "./card-scene.css";

/**
 * 이용가이드 매장 운영 '처음 준비' 장면 둘 (2027-01-02): 테이블 등록하고 QR 받기, 주문 받기 켜기. 화면은 scripts/capture-guide-shop.mjs가 찍은
 * 실제 매장 운영 화면과 REAL MATCHA 휴대폰 화면이고, 마우스가 사진 속 버튼 자리를 누른다.
 */
export type SceneProps = { startAt?: number; startPaused?: boolean; inPopup?: boolean };
type Point = readonly [number, number];
/** Centres of the real buttons in the 1440 × 900 captures, printed by capture-guide-shop.mjs, capture-guide-service.mjs, capture-guide-staff.mjs, capture-guide-billing.mjs, capture-guide-account.mjs and capture-guide-print-pickup.mjs. */
const TAPS = {
  room: [52, 161], cell: [132, 280], name: [1195, 359], add: [1359, 359], save: [1297, 812], qr: [1231, 96], zip: [977, 347], switch: [1086, 32],
  cTable: [433, 249], cAccept: [1330, 501], cServe: [1241, 501], cPay: [1336, 816], cPaid: [879, 645], cDirect: [1340, 96],
  kStart: [277, 466], kFlag1: [676, 349], kFlag2: [676, 409], kDone: [628, 478], aCheck: [196, 353], aDone: [196, 360],
  sInvite: [1344, 118], sCode: [505, 423], sEmail: [720, 213], sRole: [850, 415], sSend: [903, 779],
  pOpen: [1258, 320], pFold: [720, 566], pSales: [475, 556], pSave: [931, 721],
  bManage: [1285, 388], bDetail: [1354, 388], bReceipt: [873, 792], bCancel: [544, 734], bConfirm: [844, 625],
  aCharge: [1301, 295], aPack: [720, 358], aAgree: [475, 552], aPay: [904, 644], wReset: [1308, 463], wEmail: [720, 266], wSend: [720, 332], mOn: [1350, 686], mCode: [738, 607],
  rDevice: [136, 311], rPaper: [836, 611], rTest: [1002, 611], rPrinter: [950, 308], rPrint: [1104, 690], rAuto: [1034, 783], rBill: [1094, 866],
  uMode: [884, 389], uSave: [1368, 847], uCall: [720, 349], uBoard: [1334, 96], uDone: [1290, 349],
} as const satisfies Record<string, Point>;

type Tools = {
  wait: SceneClock["wait"];
  say: (step: number, text: string) => Promise<void>;
  shot: (name: string) => void;
  camera: ReturnType<typeof sceneCamera>;
  /** Where a real button sits in the captures. */
  at: (key: keyof typeof TAPS) => Point;
  tap: (key: keyof typeof TAPS, after?: string) => Promise<void>;
  /** The customer's phone with this picture, or back to the store screen. */
  phone: (name: string | null) => void;
  cursor: (shown: boolean) => void;
};

export function shopScene({ stage, wait, skipping }: SceneClock, { intro, first, firstPhone = null, result, story }: {
  intro: string;
  first: string;
  /** Start on the customer's phone instead of the store screen. */
  firstPhone?: string | null;
  result: (tools: Tools, write: (step: number, text: string) => void) => void;
  story: (tools: Tools) => Promise<void>;
}): SceneTimeline {
  const q = (name: string) => stage.querySelector<HTMLElement>(`[data-ct="${name}"]`)!;
  const on = (el: Element, yes: boolean, attr = "data-on") => (yes ? el.setAttribute(attr, "") : el.removeAttribute(attr));
  const cursor = q("cursor"), ripple = q("ripple"), layer = q("phone"), fade = q("fade"), camera = sceneCamera(stage, q("world"));
  const { say, write } = sceneCaption(stage, wait);
  const show = (group: "screen" | "phone", name: string) => stage.querySelectorAll<HTMLElement>(`[data-ct-${group}]`).forEach(img => on(img, img.getAttribute(`data-ct-${group}`) === name));
  const place = (el: HTMLElement, [x, y]: Point) => { el.style.transform = `translate(${x}px, ${y}px)`; };
  const tools: Tools = {
    wait, say, camera,
    shot: name => show("screen", name),
    at: key => TAPS[key],
    tap: async (key, after) => {
      place(cursor, TAPS[key]); await wait(600);
      place(ripple, TAPS[key]);
      if (!skipping()) { on(ripple, false, "data-go"); void ripple.offsetWidth; on(ripple, true, "data-go"); }
      await wait(260);
      if (after) show("screen", after);
    },
    phone: name => { on(layer, name != null); if (name) show("phone", name); },
    cursor: shown => on(cursor, shown),
  };
  const reset = () => {
    stage.setAttribute("data-instant", "");
    show("screen", first); camera.home(); tools.phone(firstPhone); place(cursor, [720, 560]); on(cursor, true); on(ripple, false, "data-go");
    write(0, intro);
    void stage.offsetWidth;
    if (!skipping()) stage.removeAttribute("data-instant");
    on(fade, false);
  };
  return {
    reset,
    showResult: () => { reset(); stage.setAttribute("data-instant", ""); on(cursor, false); result(tools, write); },
    play: async () => { reset(); await wait(1700); await story(tools); on(fade, true); await wait(420); },
  };
}

export function ShopStage({ screens, phones, near, intro, stand }: { screens: readonly string[]; phones: readonly string[]; near?: boolean; intro: string; stand?: string }) {
  // eslint-disable-next-line @next/next/no-img-element -- fixed local guide captures shown by the timeline
  const picture = (group: "screen" | "phone", name: string) => <img key={name} src={`/guides/shop/${name}.jpg`} alt="" loading="lazy" decoding="async" {...{ [`data-ct-${group}`]: name }} />;
  return (
    <>
      <div className="am-sc-world am-ct-world" data-ct="world">
        {screens.map(name => picture("screen", name))}
        <div className="am-ct-ripple" data-ct="ripple" />
        <div className="am-ct-cursor" data-ct="cursor">
          <svg width="33" height="45" viewBox="0 0 22 30" aria-hidden="true"><path d="M2 2v22l5.5-5.2 3.6 8.4 3.4-1.5-3.6-8.2H18z" fill="#fff" stroke="#000" strokeWidth="1.4" strokeLinejoin="round" /></svg>
        </div>
      </div>
      <div className="am-es-phone am-ct-phone" data-device="phone" data-near={near ? "" : undefined} data-stand={stand ? "" : undefined} data-ct="phone">
        {stand ? <div className="am-ct-stand"><QrCode aria-hidden="true" /><strong>{stand}</strong></div> : null}
        <div className="am-es-phone-body"><div className="am-es-screen">{phones.map(name => picture("phone", name))}</div></div>
      </div>
      <SceneCaption text={intro} />
      <div className="am-gs-fade" data-ct="fade" />
    </>
  );
}

const TABLE_INTRO = "어느 테이블 주문인지 알려면?";
const TABLE_SCREENS = ["tables-empty", "tables-room", "tables-cell", "tables-name", "tables-one", "tables-three", "tables-saved", "tables-qr"] as const;

export function AmTableQrScene({ startAt = 0, startPaused = false, inPopup = false }: SceneProps) {
  const build = (clock: SceneClock) => shopScene(clock, {
    intro: TABLE_INTRO, first: "tables-empty",
    result: ({ phone }, write) => { phone("phone-top"); write(6, "인쇄해서 테이블에 붙여요"); },
    story: async ({ wait, say, shot, camera, tap, phone, cursor }) => {
      await say(1, "‘테이블 배치’에서 룸을 추가해요");
      camera.to(...TAPS.room, 1.9); await tap("room", "tables-room"); await wait(900);
      await say(2, "빈칸의 ‘추가’를 눌러요");
      camera.to(...TAPS.cell, 1.7); await tap("cell", "tables-cell"); await wait(700);
      await say(3, "이름을 적고 ‘추가’를 눌러요");
      camera.to(...TAPS.add, 2); await tap("name"); shot("tables-name"); await wait(700);
      await tap("add", "tables-one"); await wait(500);
      camera.home(); await wait(1000); shot("tables-three"); await wait(1100);
      await say(4, "‘배치도 저장’을 눌러요");
      camera.to(...TAPS.save, 1.8); await tap("save", "tables-saved"); await wait(900);
      await say(5, "‘QR 모두 받기’를 눌러요");
      camera.to(...TAPS.qr, 1.8); await tap("qr", "tables-qr");
      camera.to(720, 420, 1.5); await wait(1000); await tap("zip"); await wait(900);
      cursor(false); phone("phone-top");
      await say(6, "인쇄해서 테이블에 붙여요"); await wait(1900);
      await say(0, "손님이 찍으면 메뉴판이 열려요"); await wait(2000);
    },
  });
  return (
    <AmScenePlayer label="테이블 배치에서 룸과 테이블을 추가해 저장하고, QR을 모두 받아 테이블에 붙이는 장면" largeTitle="테이블 등록하고 QR 받기 장면 크게 보기" sceneKey="table-qr" build={build}
      renderLarge={start => <AmTableQrScene startAt={start.at} startPaused={start.paused} inPopup />} startAt={startAt} startPaused={startPaused} inPopup={inPopup}>
      <ShopStage screens={TABLE_SCREENS} phones={["phone-top"]} intro={TABLE_INTRO} stand="테이블 1" />
    </AmScenePlayer>
  );
}

const ORDER_INTRO = "손님 주문은 어디서 켜요?";

export function AmOrderOnScene({ startAt = 0, startPaused = false, inPopup = false }: SceneProps) {
  const build = (clock: SceneClock) => shopScene(clock, {
    intro: ORDER_INTRO, first: "summary-before",
    result: ({ phone }, write) => { phone("phone-on"); write(3, "손님 메뉴판에 ‘주문하기’가 생겨요"); },
    story: async ({ wait, say, shot, camera, tap, phone, cursor }) => {
      await say(1, "‘매장 운영’을 열어요"); await wait(1100);
      await say(2, "위쪽의 ‘주문 받기’를 켜요");
      camera.to(...TAPS.switch, 2.2); await wait(300); await tap("switch", "summary-on"); await wait(1200);
      cursor(false); phone("phone-off");
      await say(3, "손님 메뉴판에 ‘주문하기’가 생겨요"); await wait(500);
      phone("phone-on"); await wait(2200);
      shot("summary-after"); camera.home(); phone(null);
      await say(4, "주문이 오면 바로 보여요"); camera.to(430, 400, 1.5); await wait(2000);
      await say(0, "안 켜지면 공개와 테이블을 확인해요"); await wait(2000);
    },
  });
  return (
    <AmScenePlayer label="매장 운영 위쪽의 주문 받기를 켜면 손님 메뉴판에 장바구니와 주문하기가 생기고, 들어온 주문이 매장 운영에 보이는 장면" largeTitle="주문 받기 켜기 장면 크게 보기" sceneKey="order-on" build={build}
      renderLarge={start => <AmOrderOnScene startAt={start.at} startPaused={start.paused} inPopup />} startAt={startAt} startPaused={startPaused} inPopup={inPopup}>
      <ShopStage screens={["summary-before", "summary-on", "summary-after"]} phones={["phone-off", "phone-on"]} near intro={ORDER_INTRO} />
    </AmScenePlayer>
  );
}
