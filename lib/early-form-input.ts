type EarlyInput = { type: string; value: string; checked?: boolean; dataset: { early?: string } };

/**
 * 화면은 먼저 보이고 입력 처리는 조금 늦게 준비된다. 그 사이에 적거나 고른 것은 화면에만 남으므로,
 * 준비되면 `data-early` 이름이 붙은 칸에 지금 보이는 값을 한 번 읽어 온다.
 */
export function readEarlyInput(root: { querySelectorAll: (selector: string) => Iterable<unknown> }) {
  const text: Record<string, string> = {};
  const checks: Record<string, boolean> = {};
  for (const input of root.querySelectorAll("[data-early]") as Iterable<EarlyInput>) {
    const name = input.dataset.early;
    if (!name) continue;
    if (input.type === "checkbox") checks[name] = Boolean(input.checked);
    else if (input.type !== "radio" || input.checked) text[name] = input.value;
  }
  return { text, checks };
}
