export default function OrderCookingFlag({ done }: { done: boolean }) {
  return <span className="am-ops-cookflag" data-done={done} aria-hidden="true" />;
}
