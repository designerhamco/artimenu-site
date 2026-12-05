import "./renewal.css";
import "./terms.css";

/*
 * Terms and policy reading list (2026-12-05). Used inside `AmDialog` for the purchase agreements and the 알림톡
 * 충전·환불 안내. A leading "[제목]" becomes a small heading above its paragraph; every entry gets a quiet number,
 * and thin rules separate the entries instead of gray boxes. Only the look lives here: the copy stays in its source.
 */

function splitTitle(text: string) {
  const match = /^\[([^\]]+)\]\s*/.exec(text);
  return match ? { title: match[1], body: text.slice(match[0].length) } : { title: null, body: text };
}

export function AmTermsList({ items }: { items: readonly string[] }) {
  return (
    <ol className="am-terms">
      {items.map((text, index) => {
        const { title, body } = splitTitle(text);
        return (
          <li key={text}>
            <span className="am-terms-no" aria-hidden="true">{String(index + 1).padStart(2, "0")}</span>
            <div className="am-terms-copy">{title ? <b>{title}</b> : null}<p>{body}</p></div>
          </li>
        );
      })}
    </ol>
  );
}

/** "필수 동의 · 17개 항목" — the mark comes from a leading "[필수]" / "[선택]" in the consent label. */
export function amTermsSubtitle(label: string | undefined, count: number) {
  const mark = label ? /^\[(필수|선택)\]/.exec(label)?.[1] : undefined;
  return `${mark ? `${mark} 동의 · ` : ""}${count}개 항목`;
}
