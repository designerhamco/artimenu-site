"use client";

import AmScenePlayer, { type SceneClock, type SceneTimeline } from "./AmScenePlayer";
import "./tablet-scene.css";

/**
 * 공용 태블릿 연결 장면 (2026-12-14, user: "공용 태블릿 연결 방법 영상도 만들어줄 수 있어? … 만들어줘"): how a shop tablet is
 * tied to one table, drawn on a generic landscape tablet with a finger. Steps follow the real screens: log in on the
 * tablet → 매장 운영 → 테이블 배치 → tap the table → 공용 태블릿 연결하기 → 현재 태블릿을 테이블에 연결 (the browser asks
 * once) → 연결됨 → 메뉴판 열기, which turns the tablet into that table's customer menu (REAL MATCHA capture).
 * Store and account names are examples. Shared player: bar, seek, pause shade, 크게 보기.
 */
const MENU_SHOT = "/guides/chrome/fullscreen.jpg";
const EMAIL = "owner@realmatcha.kr";
const LABEL = "매장에 둘 태블릿에서 아티메뉴에 로그인한 뒤 매장 운영의 테이블 배치에서 테이블을 누르고, 공용 태블릿의 연결하기와 현재 태블릿을 테이블에 연결을 눌러 연결한 다음, 메뉴판 열기로 그 테이블의 손님 메뉴판을 띄우는 장면";
const TABLES = ["T1", "T2", "T3", "T4", "T5", "T6"];
const NAV = ["요약", "카운터", "주방", "픽업 번호", "호출", "|", "테이블 배치", "매출", "설정"];

export default function AmTabletConnectScene({ startAt = 0, startPaused = false, inPopup = false }: { startAt?: number; startPaused?: boolean; inPopup?: boolean }) {
  const build = ({ stage, wait, skipping, scale }: SceneClock): SceneTimeline => {
    const q = (name: string) => stage.querySelector<HTMLElement>(`[data-tc="${name}"]`)!;
    const on = (el: Element, value: boolean, attr = "data-on") => (value ? el.setAttribute(attr, "") : el.removeAttribute(attr));
    const finger = q("finger"), ripple = q("ripple"), fade = q("fade");
    const caption = q("caption"), captionNumber = q("caption-n"), captionText = q("caption-t");
    const login = q("login"), email = q("email"), password = q("password"), mypage = q("mypage"), ops = q("ops");
    const summary = q("summary"), tables = q("tables"), side = q("side"), status = q("status"), connectBtn = q("connect");
    const dialog = q("dialog"), confirm = q("confirm"), linked = q("linked"), menu = q("menu");
    const navTables = q("nav-tables"), cardT1 = q("t1");
    const tabletSwitches = [...stage.querySelectorAll<HTMLElement>('[data-tc="tsw"]')];

    const setCaption = async (n: number, text: string) => {
      on(caption, true, "data-swap"); await wait(250);
      captionNumber.textContent = String(n); captionText.textContent = text;
      on(caption, false, "data-swap"); await wait(250);
    };
    /** Moves the finger onto the middle of a named target (measured, so it follows the drawn layout). */
    const point = async (name: string, ms = 650) => {
      const k = scale(), r = q(name).getBoundingClientRect(), s = stage.getBoundingClientRect();
      on(finger, true);
      finger.style.transform = `translate(${(r.left + r.width / 2 - s.left) / k}px, ${(r.top + r.height / 2 - s.top) / k}px)`;
      await wait(ms);
    };
    const tap = async () => {
      on(finger, true, "data-tap");
      if (!skipping()) {
        ripple.style.transform = finger.style.transform;
        ripple.removeAttribute("data-go"); void ripple.offsetWidth; ripple.setAttribute("data-go", "");
      }
      await wait(180); on(finger, false, "data-tap"); await wait(220);
    };
    const show = (el: HTMLElement) => [login, mypage, ops, menu].forEach(layer => on(layer, layer === el));

    const reset = () => {
      stage.setAttribute("data-instant", "");
      show(login); on(finger, false); finger.style.transform = "translate(1100px, 760px)";
      email.textContent = ""; password.textContent = "";
      on(summary, true); on(tables, false); on(side, false); on(navTables, false, "data-active"); on(cardT1, false, "data-pick");
      status.setAttribute("data-state", "off"); status.querySelector("span")!.textContent = "연결 안 됨"; on(connectBtn, true);
      tabletSwitches.forEach(sw => { on(sw, false); on(sw, true, "data-lock"); });
      on(dialog, false); on(confirm, false); on(linked, false);
      captionNumber.textContent = "1"; captionText.textContent = "매장에 둘 태블릿에서 아티메뉴에 로그인해요";
      void stage.offsetWidth;
      if (!skipping()) stage.removeAttribute("data-instant");
      on(fade, false);
    };
    const showResult = () => {
      reset();
      stage.setAttribute("data-instant", "");
      show(menu); on(finger, false);
      captionNumber.textContent = "6"; captionText.textContent = "‘메뉴판 열기’를 누르면 이 태블릿이 T1의 주문 화면이 돼요";
    };

    const play = async () => {
      reset();
      await wait(700);
      // 1. log in
      await point("email-f"); await tap();
      for (let i = 1; i <= EMAIL.length; i += 1) { email.textContent = EMAIL.slice(0, i); await wait(45); }
      await point("password-f", 450); await tap();
      for (let i = 1; i <= 8; i += 1) { password.textContent = "•".repeat(i); await wait(70); }
      await point("login-b", 500); await tap();
      show(mypage); await wait(900);
      // 2. 매장 운영 › 테이블 배치
      await setCaption(2, "‘매장 운영’을 열고 ‘테이블 배치’를 눌러요");
      await point("ops-link"); await tap();
      show(ops); await wait(900);
      await point("nav-tables"); await tap();
      on(navTables, true, "data-active"); on(summary, false); on(tables, true); await wait(900);
      // 3. the table this tablet will sit on
      await setCaption(3, "이 태블릿을 둘 테이블을 눌러요");
      await point("t1"); await tap();
      on(cardT1, true, "data-pick"); on(side, true); await wait(1000);
      // 4. 공용 태블릿 › 연결하기
      await setCaption(4, "공용 태블릿의 ‘연결하기’를 눌러요");
      await point("connect"); await tap();
      on(dialog, true); await wait(900);
      // 5. connect this tablet (the browser asks once)
      await setCaption(5, "‘현재 태블릿을 테이블에 연결’을 누르고 확인해요");
      await point("register"); await tap();
      on(confirm, true); await wait(700);
      await point("ok", 500); await tap();
      on(confirm, false); on(linked, true); await wait(900);
      status.setAttribute("data-state", "on"); status.querySelector("span")!.textContent = "연결됨"; on(connectBtn, false);
      tabletSwitches.forEach(sw => on(sw, false, "data-lock"));
      // 6. open the customer menu on this tablet
      await setCaption(6, "‘메뉴판 열기’를 누르면 이 태블릿이 T1의 주문 화면이 돼요");
      await point("open"); await tap();
      on(dialog, false); show(menu); on(finger, false);
      await wait(3200);
      on(fade, true); await wait(450);
    };
    return { play, reset, showResult };
  };

  return (
    <AmScenePlayer label={LABEL} largeTitle="공용 태블릿 연결 장면 크게 보기" sceneKey="tablet-connect" build={build}
      renderLarge={start => <AmTabletConnectScene startAt={start.at} startPaused={start.paused} inPopup />}
      stageAttributes={{ "data-kind": "tablet" }} startAt={startAt} startPaused={startPaused} inPopup={inPopup}>
      <div className="am-tc-tablet">
        <div className="am-tc-screen">
          {/* 1. login */}
          <div className="am-tc-layer am-tc-login" data-tc="login">
            <div className="am-tc-card">
              <b className="am-tc-word">ArtiMenu</b>
              <label>이메일<span className="am-tc-field" data-tc="email-f"><i data-tc="email" /><em className="am-tc-caret" /></span></label>
              <label>비밀번호<span className="am-tc-field" data-tc="password-f"><i data-tc="password" /></span></label>
              <span className="am-tc-btn" data-primary="" data-tc="login-b">로그인</span>
            </div>
          </div>
          {/* 2. My Page with the header's 매장 운영 */}
          <div className="am-tc-layer am-tc-mypage" data-tc="mypage">
            <div className="am-tc-head"><b className="am-tc-word">ArtiMenu</b><span>디자인 템플릿</span><span>요금 안내</span><i /><span>내 메뉴판</span><span data-hot="" data-tc="ops-link">매장 운영 ↗</span></div>
            <div className="am-tc-mybody"><b>내 메뉴판</b><div className="am-tc-mycards"><i /><i /><i /></div></div>
          </div>
          {/* 3. store operations: 요약, then 테이블 배치 */}
          <div className="am-tc-layer am-tc-ops" data-tc="ops">
            <div className="am-tc-top">
              <span className="am-tc-mark">리</span><b>리얼 말차</b>
              <nav>{NAV.map((item, index) => item === "|" ? <i key={index} /> : <span key={item} data-tc={item === "테이블 배치" ? "nav-tables" : undefined} data-active={item === "요약" ? "" : undefined}>{item}</span>)}</nav>
            </div>
            <div className="am-tc-body">
              <div className="am-tc-summary" data-tc="summary">{["처리할 주문", "기다리는 호출", "오늘 결제", "오늘 주문"].map(name => <div key={name}><small>{name}</small><b>{name.startsWith("오늘 결제") ? "0원" : "0"}</b></div>)}</div>
              <div className="am-tc-tables" data-tc="tables">
                <div className="am-tc-grid">{TABLES.map(name => <div key={name} className="am-tc-t" data-tc={name === "T1" ? "t1" : undefined}><b>{name}</b><small>주문·호출</small></div>)}</div>
                <div className="am-tc-side" data-tc="side">
                  <b className="am-tc-side-title">T1</b>
                  <div className="am-tc-group"><header><b>손님 휴대폰 (QR)</b><small>연결 없이 바로 써요</small></header>
                    <p><span>주문 받기</span><i className="am-tc-sw" data-on="" /></p><p><span>호출 받기</span><i className="am-tc-sw" data-on="" /></p></div>
                  <div className="am-tc-group"><header><b>공용 태블릿</b><span className="am-tc-status" data-tc="status" data-state="off"><i /><span>연결 안 됨</span></span><em className="am-tc-mini" data-tc="connect" data-on="">연결하기</em></header>
                    <p><span>주문 받기</span><i className="am-tc-sw" data-tc="tsw" data-lock="" /></p><p><span>호출 받기</span><i className="am-tc-sw" data-tc="tsw" data-lock="" /></p></div>
                </div>
              </div>
            </div>
            {/* the connection dialog */}
            <div className="am-tc-dim" data-tc="dialog">
              <div className="am-tc-dlg">
                <b className="am-tc-dlg-title">T1 · 공용 태블릿 연결</b>
                <div className="am-tc-dev"><small>현재 접속한 기기</small><b>Android 태블릿 · Chrome</b></div>
                <span className="am-tc-btn" data-tc="register">현재 태블릿을 테이블에 연결</span>
                <div className="am-tc-linked" data-tc="linked"><span className="am-tc-chip">연결됨</span><span className="am-tc-btn" data-primary="" data-tc="open">메뉴판 열기</span></div>
              </div>
              <div className="am-tc-confirm" data-tc="confirm"><p>현재 기기를 T1에 연결할까요?</p><div><span>취소</span><span data-primary="" data-tc="ok">확인</span></div></div>
            </div>
          </div>
          {/* 4. the customer menu on this tablet */}
          <div className="am-tc-layer am-tc-menu" data-tc="menu">
            {/* eslint-disable-next-line @next/next/no-img-element -- fixed local guide capture shown by the timeline */}
            <img src={MENU_SHOT} alt="" loading="lazy" decoding="async" />
            <span className="am-tc-tablechip">T1</span>
          </div>
        </div>
      </div>
      <div className="am-tc-finger" data-tc="finger" />
      <div className="am-tc-ripple" data-tc="ripple" />
      <div className="am-tc-cap" data-tc="caption"><b data-tc="caption-n">1</b><span data-tc="caption-t">매장에 둘 태블릿에서 아티메뉴에 로그인해요</span></div>
      <div className="am-gs-fade" data-tc="fade" />
    </AmScenePlayer>
  );
}
