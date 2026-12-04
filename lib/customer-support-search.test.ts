import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const readSource = (path: string) => readFileSync(new URL(path, import.meta.url), "utf8");

const faqSource = readSource("../app/components/common/FAQ.tsx");
const inquirySectionSource = readSource("../components/mypage/InquirySection.tsx");
const mypageSource = readSource("../app/mypage/page.tsx");
const inquiryPageSource = readSource("../app/mypage/inquiries/page.tsx");
const inquiryDialogsSource = readSource("../components/mypage/InquiryDialogs.tsx");

test("FAQ는 카테고리와 질문을 검색하고 빈 결과를 안내한다", () => {
  assert.match(faqSource, /<SearchField/);
  assert.match(faqSource, /category\.category} \$\{item\.question/);
  assert.match(faqSource, /검색 결과가 없습니다/);
  assert.match(faqSource, /AI 상담을 이용해 주세요/);
  assert.doesNotMatch(faqSource, /whileInView/);
});

test("FAQ 문항은 스크롤 위치와 관계없이 즉시 표시한다", () => {
  assert.match(faqSource, /const FAQItem/);
  assert.doesNotMatch(faqSource, /viewport=\{\{ once: true \}\}/);
  assert.match(faqSource, /const FAQItem[\s\S]*?return \(\s*<div/);
});

test("문의 내역은 제목과 답변 상태를 한 화면에서 조회하고 문의하기 주소는 그 화면으로 이어진다", () => {
  assert.match(inquirySectionSource, /name="inquiryQuery"/);
  assert.match(inquirySectionSource, /name="inquiryStatus"/);
  assert.match(inquirySectionSource, /조건에 맞는 문의가 없습니다/);

  assert.match(mypageSource, /normalizeInquiryQuery/);
  assert.match(mypageSource, /normalizeInquiryStatus/);
  assert.match(mypageSource, /\.ilike\("title"/);
  assert.match(mypageSource, /\.eq\("status", activeInquiryStatus\)/);

  // /mypage/inquiries forwards its result and list state to the My Page tab and opens 문의하기 on a bare visit.
  assert.match(inquiryPageSource, /redirect\(`\/mypage\?\$\{target\.toString\(\)\}`\)/);
  assert.match(inquiryPageSource, /"error", "message", "inquiryPage", "inquiryQuery", "inquiryStatus"/);
  assert.match(inquiryPageSource, /target\.set\("compose", "1"\)/);
  assert.match(mypageSource, /<InquiryCreateDialog returnTo=\{inquiryReturnPath\} defaultOpen=\{openInquiryComposer\} \/>/);
});

test("문의 작성과 수정은 같은 팝업 폼과 한글 레이블, 기존 필드 이름을 사용한다", () => {
  assert.match(inquiryDialogsSource, /<AmSelect[^>]*name="category"/);
  assert.match(inquiryDialogsSource, /<AmInput[^>]*name="title"[^>]*maxLength=\{TITLE_MAX\}/);
  assert.match(inquiryDialogsSource, /<AmTextarea[^>]*name="message"/);
  assert.match(inquiryDialogsSource, /name="returnTo"/);
  assert.match(inquiryDialogsSource, /name="inquiryId"/);
  assert.match(inquiryDialogsSource, />\s*문의 유형\s*</);
  assert.match(inquiryDialogsSource, />\s*문의 내용\s*</);
  assert.doesNotMatch(inquiryDialogsSource, />\s*(?:category|title|message)\s*</);
  assert.match(inquiryDialogsSource, /isEdit \? updateInquiryAction\(formData\) : createInquiryAction\(formData\)/);
  // 삭제는 한 번 확인한 뒤 같은 서버 액션과 숨은 값으로 실행한다.
  assert.match(inquirySectionSource, /action=\{deleteInquiryAction\}/);
  assert.match(inquirySectionSource, /fields=\{\{ returnTo: returnToPath, inquiryId: inquiry\.id \}\}/);
});
