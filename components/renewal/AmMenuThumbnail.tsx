import type { CSSProperties } from "react";

import type { MenuThumbnail } from "@/lib/menu-thumbnail";

import "./menu-thumbnail.css";

/**
 * 내 메뉴판 카드 썸네일 (2026-12-07, 시안 A): 저장한 메뉴판 사진을 기기 목업에 넣어 보여준다.
 * 베이직 = 태블릿 + 휴대폰, 다이닝 = 태블릿(커버), 디스플레이 = 천장형 TV 3대.
 */
function Screen({ src }: { src: string }) {
  // eslint-disable-next-line @next/next/no-img-element -- already sized server pictures; no optimizer round trip
  return <div className="am-mt-screen"><img src={src} alt="" loading="lazy" decoding="async" /></div>;
}

function Tablet({ src }: { src: string }) {
  return <div className="am-mt-dev am-mt-tablet"><span className="am-mt-floor" /><div className="am-mt-drop"><span className="am-mt-shell" /><span className="am-mt-cam" /><Screen src={src} /></div></div>;
}

function Phone({ src }: { src: string }) {
  return <div className="am-mt-dev am-mt-phone"><span className="am-mt-floor" /><div className="am-mt-drop"><span className="am-mt-button" /><span className="am-mt-shell" /><Screen src={src} /><span className="am-mt-island" /></div></div>;
}

function Tv({ src, left }: { src: string; left: string }) {
  return <div className="am-mt-dev am-mt-tv" style={{ left }}><span className="am-mt-wire" style={{ left: "24%" }} /><span className="am-mt-wire" style={{ right: "24%" }} /><span className="am-mt-wall-shadow" /><span className="am-mt-shell" /><Screen src={src} /></div>;
}

export default function AmMenuThumbnail({ thumbnail, pictureUrl, label, tone }: {
  thumbnail: MenuThumbnail;
  /** Turns a saved Storage path into an address the browser can load. */
  pictureUrl: (path: string) => string;
  label: string;
  /** Backdrop colour from the menu's own colours (`getMenuThumbnailTone`); gray without it. */
  tone?: string;
}) {
  const { kind, files } = thumbnail;
  return (
    <div className="am-mt" data-kind={kind} data-tone={tone ? "" : undefined} style={tone ? { "--am-mt-tone": tone } as CSSProperties : undefined} role="img" aria-label={label}>
      <span className="am-mt-studio" />
      {kind === "display" ? <span className="am-mt-ceiling" /> : null}
      {kind === "display" && files.screens
        ? files.screens.map((path, index) => <Tv key={path} src={pictureUrl(path)} left={["2.5%", "34.5%", "66.5%"][index]} />)
        : null}
      {kind !== "display" && files.tablet ? <Tablet src={pictureUrl(files.tablet)} /> : null}
      {kind === "basic" && files.phone ? <Phone src={pictureUrl(files.phone)} /> : null}
    </div>
  );
}
