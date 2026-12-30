"use client";

import AmScenePlayer, { sceneEase as ease, type SceneClock, type SceneTimeline } from "./AmScenePlayer";
import "./display-scene.css";

/**
 * 이용가이드 디스플레이 GUIDE 01 장면 (2026-12-07, user-approved draft): how a store screen shows the menu.
 * Both screens open on a TV on a stand that turns into a ceiling-hung one (2026-12-10, user: "받침대 있는 모니터에서
 * 천장형으로 바뀌는 모습이 맨 처음에"); from then on the TV (front and back) stays ceiling-hung, as store screens are.
 * After the menu shows, both screens turn off 화면 보호기 · 절전 in the settings, then zoom out to three ceiling TVs, each
 * opened on its own page with `?page=n` (2026-12-10, the guide text's last two steps).
 * 스마트 TV: power on → 홈 화면의 '인터넷' 앱 → type the menu address with the remote → the menu.
 * 일반 모니터: a TV stick goes into HDMI 1 at the back (USB power) → TV 홈 → 앱 스토어 → install a browser app → open
 * it → type the address → the menu. Drawn as a generic TV, not any product's screen; the remote button being pressed
 * lights orange. The menu is a capture of the 썸머블루 Display template; `artimenu-site.vercel.app/menu/summer-blue` is an example.
 */
export type DisplayGuideScreen = "tv" | "monitor";

const MENU_SHOT = "/guides/display/menu.jpg";
const ADDRESS = "artimenu-site.vercel.app/menu/summer-blue";
const MOUNT_CAPTION = "매장에서는 보통 TV를 천장에 달아요";
const PAGES = [1, 2, 3] as const;
const MULTI_CAPTION = "TV가 여러 대면 주소 끝에 ?page=2처럼 붙여 TV마다 다른 페이지를 열어요";
const KEY_ROWS = ["1234567890", "qwertyuiop", "asdfghjkl/-."] as const;
const LABELS: Record<DisplayGuideScreen, string> = {
  tv: "받침대에 놓인 TV가 천장에 매단 TV로 바뀐 뒤, 스마트 TV를 켜고 리모컨으로 홈 화면의 인터넷 앱을 연 뒤 메뉴판 주소를 입력해 메뉴판을 TV에 띄우고, 설정에서 화면 보호기와 절전을 끈 뒤, TV 세 대에 주소 끝 ?page=2처럼 페이지 번호를 붙여 TV마다 다른 페이지를 띄우는 장면",
  monitor: "받침대에 놓인 모니터가 천장에 매단 모니터로 바뀐 뒤, 모니터 뒤 HDMI 단자에 TV 스틱을 꽂고 USB 전원을 연결한 뒤, 앱 스토어에서 브라우저 앱을 설치하고 메뉴판 주소를 입력해 모니터에 띄우고, TV 스틱 설정에서 화면 보호기와 절전을 끈 뒤, 모니터 세 대에 주소 끝 ?page=2처럼 페이지 번호를 붙여 모니터마다 다른 페이지를 띄우는 장면",
};

const GLOBE = (color: string, size: number) => (
  <svg width={size} height={size} viewBox="0 0 52 52" aria-hidden="true">
    <circle cx="26" cy="26" r="18" fill="none" stroke={color} strokeWidth="3.5" />
    <ellipse cx="26" cy="26" rx="8" ry="18" fill="none" stroke={color} strokeWidth="3" />
    <path d="M8 26h36M11 17h30M11 35h30" stroke={color} strokeWidth="3" />
  </svg>
);

function HomeTiles({ tv }: { tv: boolean }) {
  const tiles = [
    { name: "영상", bg: "#e53935", icon: <path d="M16 12l18 10-18 10z" fill="#fff" /> },
    { name: "음악", bg: "#7e57c2", icon: <><path d="M18 30V12l16-4v18" fill="none" stroke="#fff" strokeWidth="3" /><circle cx="14" cy="30" r="5" fill="#fff" /><circle cx="30" cy="26" r="5" fill="#fff" /></> },
    { name: "사진", bg: "#26a69a", icon: <><rect x="8" y="10" width="28" height="24" rx="3" fill="none" stroke="#fff" strokeWidth="3" /><path d="M10 30l9-9 6 6 4-4 6 6" fill="none" stroke="#fff" strokeWidth="3" /></> },
    tv
      ? { name: "인터넷", bg: "#fff", icon: null }
      : { name: "앱 스토어", bg: "#fff", icon: <><path d="M10 16h28l-3 24H13z" fill="#4f8cff" /><path d="M18 16a6 6 0 0 1 12 0" fill="none" stroke="#4f8cff" strokeWidth="3" /><path d="M20 26l8 5-8 5z" fill="#fff" /></> },
    { name: "설정", bg: "#455a64", icon: <><circle cx="22" cy="22" r="6" fill="none" stroke="#fff" strokeWidth="3" /><path d="M22 8v5M22 31v5M8 22h5M31 22h5M12 12l3.5 3.5M28.5 28.5L32 32M12 32l3.5-3.5M28.5 15.5L32 12" stroke="#fff" strokeWidth="3" /></> },
  ];
  return (
    <div className="am-ds-tiles">
      {tiles.map(tile => (
        <div key={tile.name} className="am-ds-tile" data-ds="tile" style={{ background: tile.bg }}>
          {tile.icon ? <svg width="44" height="44" viewBox={tile.name === "앱 스토어" ? "0 0 48 48" : "0 0 44 44"} aria-hidden="true">{tile.icon}</svg> : GLOBE("#e0458e", 50)}
          <span>{tile.name}</span>
        </div>
      ))}
    </div>
  );
}

export default function AmDisplayGuideScene({ screen, startAt = 0, startPaused = false, inPopup = false }: {
  screen: DisplayGuideScreen;
  startAt?: number;
  startPaused?: boolean;
  inPopup?: boolean;
}) {
  const tv = screen === "tv";

  const build = ({ stage, tickFor, wait, skipping }: SceneClock): SceneTimeline => {
    const q = <T extends Element = HTMLElement>(name: string) => stage.querySelector<T>(`[data-ds="${name}"]`)!;
    const on = (el: Element, value: boolean, attr = "data-on") => (value ? el.setAttribute(attr, "") : el.removeAttribute(attr));
    const back = q("back"), front = q("front"), led = q("led"), fade = q("fade"), ripple = q("ripple");
    const home = q("home"), store = q("store"), browser = q("browser"), settings = q("settings"), multi = q("multi");
    const setRows = [q("set-1"), q("set-2")];
    const screens = [...stage.querySelectorAll<HTMLElement>('[data-ds="mtv"]')];
    const stick = q<SVGGElement>("stick"), cable = q<SVGPathElement>("cable"), plug = q<SVGGElement>("plug");
    const caption = q("caption"), captionNumber = q("caption-n"), captionText = q("caption-t");
    const query = q("query"), queryHint = q("query-hint"), results = q("results"), app = q("app"), installBar = q("install-bar"), installText = q("install-text");
    const address = q("address"), addressText = q("address-text"), keyboard = q("keyboard"), enter = q("enter"), load = q("load"), menu = q("menu");
    const tiles = [...stage.querySelectorAll<HTMLElement>('[data-ds="tile"]')];
    const keys = new Map([...stage.querySelectorAll<HTMLElement>("[data-key]")].map(key => [key.dataset.key!, key]));
    const remote = { up: q("r-up"), down: q("r-down"), right: q("r-right"), ok: q("r-ok") };

    const setCaption = async (n: number, text: string) => {
      on(caption, true, "data-swap"); await wait(250);
      captionNumber.textContent = String(n); captionText.textContent = text;
      on(caption, false, "data-swap"); await wait(250);
    };
    const pulse = (x: number, y: number) => {
      if (skipping()) return;
      ripple.style.left = `${x}px`; ripple.style.top = `${y}px`;
      ripple.removeAttribute("data-go"); void ripple.offsetWidth; ripple.setAttribute("data-go", "");
    };
    const press = async (key: keyof typeof remote) => {
      on(remote[key], true, "data-hit"); await wait(160); on(remote[key], false, "data-hit"); await wait(120);
    };
    const focusTile = (index: number) => tiles.forEach((tile, i) => on(tile, i === index, "data-focus"));
    const show = (el: HTMLElement | null) => [home, store, browser, settings].forEach(s => on(s, s === el));
    const stickAt = (share: number) => stick.setAttribute("transform", `translate(0 ${260 * (1 - share)})`);

    const mount = (place: "stand" | "ceiling") => front.setAttribute("data-mount", place);

    const reset = () => {
      stage.setAttribute("data-instant", "");
      on(back, false, "data-on"); on(back, false, "data-leave");
      on(front, true, "data-on"); on(front, false, "data-away"); mount("stand");
      stickAt(0); cable.style.strokeDashoffset = "100"; plug.setAttribute("opacity", "0");
      on(led, false); show(null); focusTile(0);
      query.textContent = ""; queryHint.style.display = ""; on(results, false); on(app, false, "data-focus");
      installBar.style.width = "0"; installText.textContent = "설치";
      addressText.textContent = "주소를 입력하세요"; on(address, false, "data-typed"); on(address, false, "data-focus");
      on(keyboard, false); on(menu, false); load.style.width = "0";
      setRows.forEach(row => { on(row, false, "data-focus"); on(row, false, "data-off"); });
      on(multi, false, "data-on"); screens.forEach(tvEl => on(tvEl, false));
      captionNumber.textContent = ""; captionText.textContent = MOUNT_CAPTION;
      void stage.offsetWidth;
      if (!skipping()) stage.removeAttribute("data-instant");
      on(fade, false);
    };
    const showResult = () => {
      reset();
      stage.setAttribute("data-instant", "");
      on(back, false, "data-on"); on(front, false, "data-on"); mount("ceiling"); on(led, true);
      on(multi, true, "data-on"); screens.forEach(tvEl => on(tvEl, true));
      captionNumber.textContent = tv ? "6" : "7"; captionText.textContent = MULTI_CAPTION;
    };

    const typeAddress = async (n: number) => {
      await setCaption(n, "리모컨으로 메뉴판 주소를 입력해요");
      on(address, true, "data-focus"); await wait(300); await press("ok");
      on(keyboard, true); await wait(500);
      on(address, true, "data-typed");
      for (let i = 1; i <= ADDRESS.length; i += 1) {
        const key = keys.get(ADDRESS[i - 1]);
        if (key) on(key, true, "data-hit");
        addressText.textContent = ADDRESS.slice(0, i);
        await wait(85);
        if (key) on(key, false, "data-hit");
      }
      await wait(300); on(enter, true, "data-hit"); await press("ok"); on(enter, false, "data-hit");
      on(keyboard, false); on(address, false, "data-focus");
      await tickFor(800, t => { load.style.width = `${ease(t) * 100}%`; });
      on(menu, true); load.style.width = "0";
      await setCaption(n + 1, tv ? "메뉴판이 TV에 나와요" : "메뉴판이 모니터에 나와요");
      await wait(2200);
      await turnOffSleep(n + 2);
      await showMany(n + 3);
      on(fade, true); await wait(450);
    };
    /** 설정 › 화면: 화면 보호기 and 절전 (자동 꺼짐) switched off, then back to the menu. */
    const turnOffSleep = async (n: number) => {
      await setCaption(n, tv ? "TV 설정에서 화면 보호기와 절전을 꺼요" : "TV 스틱 설정에서 화면 보호기와 절전을 꺼요");
      show(settings); await wait(700);
      for (const [i, row] of setRows.entries()) {
        if (i > 0) { await press("down"); on(setRows[i - 1], false, "data-focus"); }
        on(row, true, "data-focus"); await wait(450);
        await press("ok"); on(row, true, "data-off"); await wait(650);
      }
      on(setRows[1], false, "data-focus"); await wait(500);
      show(browser); await wait(1100);
    };
    /** TV가 여러 대: zoom out to three ceiling TVs, each opened on its own page. */
    const showMany = async (n: number) => {
      await setCaption(n, MULTI_CAPTION);
      on(front, true, "data-away"); await wait(400);
      on(front, false, "data-on"); on(front, false, "data-away"); on(multi, true, "data-on");
      for (const tvEl of screens) { await wait(500); on(tvEl, true); }
      await wait(3600);
    };
    const openFourthTile = async () => {
      for (let i = 1; i <= 3; i += 1) { await press("right"); focusTile(i); await wait(260); }
      await wait(300); await press("ok");
    };

    /** The opening: the stand goes away and the TV is hung from the ceiling. */
    const hang = async () => {
      await wait(900);
      mount("ceiling");
      await wait(2200);
    };

    const playTv = async () => {
      reset();
      await hang();
      await setCaption(1, "TV를 켜요");
      await wait(300);
      await press("ok"); on(led, true); await wait(400);
      show(home); await wait(900);
      await setCaption(2, "홈 화면에서 ‘인터넷’ 앱을 열어요");
      await openFourthTile();
      show(browser); await wait(700);
      await typeAddress(3);
    };
    const playMonitor = async () => {
      reset();
      await hang();
      on(front, true, "data-away"); await wait(350);
      on(front, false, "data-on"); on(front, false, "data-away"); on(back, true, "data-on");
      await setCaption(1, "모니터 HDMI 단자에 TV 스틱을 꽂아요");
      await wait(500);
      await tickFor(1300, t => stickAt(ease(t)));
      pulse(964, 606); await wait(500);
      await tickFor(1000, t => { cable.style.strokeDashoffset = String(100 * (1 - ease(t))); });
      plug.setAttribute("opacity", "1"); pulse(1204, 606);
      await wait(900);
      on(back, true, "data-leave");
      await wait(250);
      on(front, true);
      await setCaption(2, "TV 홈 화면에서 앱 스토어를 열어요");
      on(led, true); await wait(500);
      show(home); await wait(1100);
      await openFourthTile();
      show(store); await wait(500);
      await setCaption(3, "브라우저 앱을 찾아 설치해요");
      queryHint.style.display = "none";
      for (const text of ["ㅂ", "브", "브라", "브라우", "브라우저"]) { query.textContent = text; await wait(170); }
      await wait(400); on(results, true); await wait(500);
      await press("down"); on(app, true, "data-focus"); await wait(500);
      await press("ok"); installText.textContent = "설치 중";
      await tickFor(1500, t => { installBar.style.width = `${t * 100}%`; });
      installBar.style.width = "0"; installText.textContent = "열기"; await wait(600);
      await press("ok");
      show(browser); await wait(700);
      await typeAddress(4);
    };
    return { play: () => (tv ? playTv() : playMonitor()), reset, showResult };
  };

  return (
    <AmScenePlayer
      label={LABELS[screen]}
      largeTitle={`${tv ? "스마트 TV" : "일반 모니터"} 장면 크게 보기`}
      sceneKey={screen}
      build={build}
      renderLarge={start => <AmDisplayGuideScene screen={screen} startAt={start.at} startPaused={start.paused} inPopup />}
      stageAttributes={{ "data-kind": "display" }}
      startAt={startAt}
      startPaused={startPaused}
      inPopup={inPopup}
    >
      {/* 1. the back of the monitor: HDMI 1 · HDMI 2 · USB · 전원, the stick and its USB power cable */}
      <div className="am-ds-layer am-ds-back" data-ds="back">
        <svg width="1440" height="900" viewBox="0 0 1440 900" aria-hidden="true">
          <defs><linearGradient id="am-ds-back" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#34363c" /><stop offset="1" stopColor="#26282d" /></linearGradient></defs>
          <rect x="-40" y="-60" width="1520" height="680" rx="28" fill="url(#am-ds-back)" />
          <rect x="300" y="60" width="840" height="470" rx="40" fill="#2c2e33" stroke="#3a3c42" strokeWidth="2" />
          <g fill="#1d1e22"><circle cx="640" cy="230" r="9" /><circle cx="800" cy="230" r="9" /><circle cx="640" cy="390" r="9" /><circle cx="800" cy="390" r="9" /></g>
          {/* hung from the ceiling: two rods rise from the mount plate (no stand below) */}
          <g fill="#62656d" stroke="#7a7d85" strokeWidth="2"><rect x="560" y="-70" width="26" height="150" /><rect x="854" y="-70" width="26" height="150" /></g>
          <g fill="#1d1e22"><rect x="540" y="70" width="66" height="22" rx="4" /><rect x="834" y="70" width="66" height="22" rx="4" /></g>
          <rect x="880" y="560" width="440" height="60" fill="#1b1c20" />
          <g fill="#0b0b0d" stroke="#55585f" strokeWidth="2">
            <path d="M922 600h84l-8 14h-68z" />
            <path d="M1050 600h84l-8 14h-68z" />
            <rect x="1178" y="600" width="52" height="16" rx="2" />
            <circle cx="1276" cy="606" r="10" />
          </g>
          <g className="am-ds-port" fontSize="20" fontWeight="600"><text x="928" y="586">HDMI 1</text><text x="1056" y="586">HDMI 2</text><text x="1182" y="586">USB</text><text x="1250" y="586">전원</text></g>
          <path data-ds="cable" d="M964 862 C 964 900, 1204 900, 1204 700" fill="none" stroke="#111" strokeWidth="10" strokeLinecap="round" pathLength={100} strokeDasharray="100 100" strokeDashoffset="100" />
          <g data-ds="plug" opacity="0"><rect x="1186" y="618" width="36" height="72" rx="6" fill="#1a1a1a" /><rect x="1192" y="604" width="24" height="18" fill="#b9bcc2" /></g>
          <g data-ds="stick" transform="translate(0 260)">
            <rect x="954" y="600" width="20" height="10" fill="#b9bcc2" />
            <rect x="932" y="608" width="64" height="40" rx="4" fill="#cfd2d8" />
            <rect x="926" y="644" width="76" height="210" rx="14" fill="#111" stroke="#2c2c2c" strokeWidth="2" />
            <text x="964" y="760" fill="#5a5d64" fontSize="18" fontWeight="700" textAnchor="middle" transform="rotate(-90 964 760)">TV STICK</text>
          </g>
        </svg>
      </div>

      {/* 2. the front: the screen (TV home, app store, browser) and the remote */}
      <div className="am-ds-layer am-ds-front" data-ds="front" data-mount="stand">
        <div className="am-ds-ceil" />
        <div className="am-ds-mon" data-tv={tv ? "" : undefined}>
          <div className="am-ds-shadow" /><div className="am-ds-neck" /><div className="am-ds-foot" />
          <div className="am-ds-rod" data-side="left" /><div className="am-ds-rod" data-side="right" />
          <div className="am-ds-bezel" />
          <div className="am-ds-led" data-ds="led" />
          <div className="am-ds-screen">
            <div className="am-ds-scr am-ds-home" data-ds="home">
              <div className="am-ds-clock">오후 3:24</div>
              <div className="am-ds-hello">안녕하세요</div>
              <div className="am-ds-rowt">앱</div>
              <HomeTiles tv={tv} />
              <div className="am-ds-rowt" style={{ top: 330 }}>추천</div>
              <div className="am-ds-shelf">
                {["#ff8a65, #d84315", "#4dd0e1, #00838f", "#aed581, #558b2f", "#ba68c8, #6a1b9a"].map(colors => (
                  <div key={colors} className="am-ds-poster" style={{ background: `linear-gradient(120deg, ${colors})` }} />
                ))}
              </div>
            </div>

            <div className="am-ds-scr am-ds-store" data-ds="store">
              <div className="am-ds-search">
                <svg width="22" height="22" viewBox="0 0 22 22" aria-hidden="true"><circle cx="9" cy="9" r="7" fill="none" stroke="#aab0c0" strokeWidth="2.5" /><path d="M14 14l6 6" stroke="#aab0c0" strokeWidth="2.5" /></svg>
                <span data-ds="query" /><span className="am-ds-caret" /><i data-ds="query-hint">검색</i>
              </div>
              <div className="am-ds-results" data-ds="results">
                <div className="am-ds-app" data-ds="app">
                  <div className="am-ds-appicon" style={{ background: "#4f8cff" }}>{GLOBE("#fff", 52)}</div>
                  <div className="am-ds-appname">TV 브라우저</div>
                  <div className="am-ds-appsub">웹 브라우저 · 무료</div>
                  <div className="am-ds-install"><b data-ds="install-bar" /><em data-ds="install-text">설치</em></div>
                </div>
                {[["#ff7043", "빠른 웹"], ["#66bb6a", "홈 웹뷰"]].map(([color, name]) => (
                  <div key={name} className="am-ds-app" data-dim="">
                    <div className="am-ds-appicon" style={{ background: color }} />
                    <div className="am-ds-appname">{name}</div>
                    <div className="am-ds-appsub">웹 브라우저</div>
                    <div className="am-ds-install"><em>설치</em></div>
                  </div>
                ))}
              </div>
            </div>

            <div className="am-ds-scr am-ds-browser" data-ds="browser">
              <div className="am-ds-bbar">
                <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true"><path d="M11 3L5 9l6 6" fill="none" stroke="#c5cad6" strokeWidth="2" /></svg>
                <div className="am-ds-addr" data-ds="address"><span data-ds="address-text">주소를 입력하세요</span></div>
                <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true"><g fill="#c5cad6"><circle cx="9" cy="3.5" r="1.6" /><circle cx="9" cy="9" r="1.6" /><circle cx="9" cy="14.5" r="1.6" /></g></svg>
              </div>
              <div className="am-ds-bbody"><div className="am-ds-bhint">{GLOBE("#c3c7d0", 64)}<span>{tv ? "인터넷" : "TV 브라우저"}</span></div></div>
              <div className="am-ds-load" data-ds="load" />
              {/* eslint-disable-next-line @next/next/no-img-element -- fixed local guide capture shown by the timeline */}
              <img className="am-ds-menu" data-ds="menu" src={MENU_SHOT} alt="" loading="lazy" decoding="async" />
              <div className="am-ds-kbd" data-ds="keyboard">
                {KEY_ROWS.map(row => (
                  <div key={row} className="am-ds-krow">
                    {[...row].map(key => <div key={key} className="am-ds-k" data-key={key}>{key}</div>)}
                  </div>
                ))}
                <div className="am-ds-krow"><div className="am-ds-k" data-wide="">.com</div><div className="am-ds-k" data-space="">space</div><div className="am-ds-k" data-wide="" data-ds="enter">완료</div></div>
              </div>
            </div>

            <div className="am-ds-scr am-ds-set" data-ds="settings">
              <div className="am-ds-set-head">설정 <span>›</span> 화면</div>
              <div className="am-ds-set-row" data-ds="set-1"><span>화면 보호기</span><i className="am-ds-sw" /></div>
              <div className="am-ds-set-row" data-ds="set-2"><span>절전 (자동 꺼짐)</span><i className="am-ds-sw" /></div>
            </div>
          </div>
        </div>
        <div className="am-ds-remote">
          <div className="am-ds-pw" />
          <div className="am-ds-dpad"><i data-dir="up" data-ds="r-up" /><i data-dir="down" data-ds="r-down" /><i data-dir="left" /><i data-dir="right" data-ds="r-right" /></div>
          <div className="am-ds-ok" data-ds="r-ok" />
          {[170, 196, 222].map(top => <div key={top} className="am-ds-rb" style={{ top }} />)}
        </div>
      </div>

      {/* 3. TV가 여러 대: three ceiling TVs, each on its own page */}
      <div className="am-ds-layer am-ds-multi" data-ds="multi">
        <div className="am-ds-mceil" />
        {PAGES.map(page => (
          <div key={page} className="am-ds-mtv" data-ds="mtv">
            <i className="am-ds-mrod" data-side="left" /><i className="am-ds-mrod" data-side="right" />
            <div className="am-ds-mbezel">
              {/* eslint-disable-next-line @next/next/no-img-element -- fixed local guide capture shown by the timeline */}
              <img src={`/guides/display/full-${page}.jpg`} alt="" loading="lazy" decoding="async" />
            </div>
            <div className="am-ds-mpill">…/summer-blue{page > 1 ? <b>?page={page}</b> : null}</div>
          </div>
        ))}
      </div>

      <div className="am-ds-cap" data-ds="caption"><b data-ds="caption-n" /><span data-ds="caption-t">{MOUNT_CAPTION}</span></div>
      <div className="am-gs-ripple am-ds-ripple" data-ds="ripple" />
      <div className="am-gs-fade" data-ds="fade" />
    </AmScenePlayer>
  );
}
