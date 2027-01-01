import "./renewal.css";
import "./delegation-form.css";

import type { DelegationFormValues } from "@/lib/delegation-form";

function Lines({ rows }: { rows: [string, string | undefined][] }) {
  return <table><tbody>{rows.map(([label, value]) => <tr key={label}><th scope="row">{label}</th><td>{value}</td></tr>)}</tbody></table>;
}

/** 위임장 A4 한 장. 모르는 값은 손으로 쓰게 비워 둔다. */
export default function AmDelegationPaper({ value }: { value: DelegationFormValues }) {
  return (
    <article className="am-df-paper">
      <h2 className="am-df-title">위임장</h2>
      <h3>위임하는 사람 (대표자)</h3>
      <Lines rows={[["상호", value.businessName], ["사업자등록번호", value.businessNumber], ["대표자 이름", value.representative], ["생년월일", undefined], ["연락처", undefined]]} />
      <h3>위임받는 사람 (신청하는 사람)</h3>
      <Lines rows={[["이름", value.applicant], ["생년월일", value.applicantBirthDate], ["대표자와의 관계", value.relation || "직원 · 가족 · 공동대표 · 법인 담당자"], ["연락처", value.applicantPhone]]} />
      <h3>위임하는 일</h3>
      <ol><li>아티메뉴 이용 신청과 약관 동의</li><li>결제수단 등록과 월 구독 신청</li></ol>
      <p>위 사람에게 위의 일을 맡기며, 위 사람이 이 범위에서 한 신청은 대표자가 책임집니다.<br />이 위임장은 작성한 날부터 30일 동안 쓸 수 있습니다.</p>
      <p className="am-df-date"><span />년<span />월<span />일</p>
      <div className="am-df-sign">대표자 <u>{value.representative}</u><u /><small>서명 또는 도장</small></div>
      <p className="am-df-to">아티메뉴 (디앤디커머스) 귀중</p>
      <footer>· 대표자가 직접 서명하거나 도장을 찍어 주세요. 법인은 법인 도장을 찍어 주세요.<br />· 주민등록번호는 적지 마세요.<br />· 사진으로 찍어 올려도 돼요. 네 모서리와 글자가 모두 보이게 찍어 주세요.</footer>
    </article>
  );
}
