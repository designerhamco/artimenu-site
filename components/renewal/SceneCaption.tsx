import type { ReactNode } from "react";
import type { SceneClock } from "./AmScenePlayer";
import "./scene-caption.css";

/**
 * 이용가이드 장면의 자막 (2027-01-02): 영상 밑에 글을 적지 않으므로 자막만 보고 따라 할 수 있어야 한다. 한 줄, 22자 안쪽.
 * It has its own strip at the top of the stage, so it never covers the scene. Step 0 shows no number (opening
 * question, closing tip).
 */
export function SceneCaption({ text }: { text: string }) {
  return <><div className="am-sc-band" data-sc="band" /><div className="am-sc-cap" data-sc="caption"><b data-sc="n" /><span data-sc="text">{text}</span></div></>;
}

/** Key caps shown large over the scene, one row per shortcut. */
export function SceneKeys({ rows }: { rows: readonly { keys: readonly string[]; label?: ReactNode }[] }) {
  return (
    <div className="am-sc-keys" data-sc="keys">
      {rows.map(row => (
        <div key={row.keys.join()}>{row.keys.map(key => <kbd key={key}>{key}</kbd>)}{row.label ? <span>{row.label}</span> : null}</div>
      ))}
    </div>
  );
}

export function sceneCaption(stage: HTMLElement, wait: SceneClock["wait"]) {
  const q = (name: string) => stage.querySelector<HTMLElement>(`[data-sc="${name}"]`);
  const caption = q("caption")!, number = q("n")!, label = q("text")!, keys = q("keys");
  const write = (step: number, text: string) => {
    number.textContent = step ? String(step) : ""; label.textContent = text; caption.removeAttribute("data-swap");
  };
  return {
    /** Sets the caption at once (reset, last frame). */
    write,
    /** Swaps the caption with a short fade. */
    say: async (step: number, text: string) => { caption.setAttribute("data-swap", ""); await wait(160); write(step, text); await wait(200); },
    showKeys: (shown: boolean) => { if (shown) keys?.setAttribute("data-on", ""); else keys?.removeAttribute("data-on"); },
  };
}

/** A 1440 × 900 screen (`world`) shown under the caption strip; `to` zooms in on a point of it, `home` shows all of it. */
export function sceneCamera(stage: HTMLElement, world: HTMLElement) {
  const to = (x: number, y: number, zoom: number) => {
    const strip = stage.querySelector<HTMLElement>('[data-sc="band"]')!.offsetHeight, room = 900 - strip;
    const size = (room / 900) * zoom;
    // Zoomed in, the screen's bottom edge may rise above the player bar, so a button down there stays visible.
    const left = size <= 1 ? (1440 - 1440 * size) / 2 : Math.min(0, Math.max(1440 - 1440 * size, 720 - x * size));
    const top = Math.min(strip, Math.max((zoom > 1 ? 740 : 900) - 900 * size, strip + room * 0.45 - y * size));
    world.style.transform = `translate(${left}px, ${top}px) scale(${size})`;
  };
  return { to, home: () => to(720, 450, 1) };
}
