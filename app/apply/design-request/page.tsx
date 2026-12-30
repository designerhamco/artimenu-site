import SitePage from "@/components/layout/SitePage";
import type { Metadata } from "next";

import { createConsultingApplyAction } from "@/app/apply/actions";
import { getBusinessTypeOptions } from "@/lib/business-types";
import InquiryDraftKeeper from "@/components/apply/InquiryDraftKeeper";
import DesignWorks from "@/components/renewal/design-request/DesignWorks";
import { createClient } from "@/lib/supabase/server";

type PageProps = {
  searchParams: Promise<{ error?: string }>;
};

export const metadata: Metadata = {
  title: "아티메뉴 디자인 의뢰 | ArtiMenu",
  description: "메뉴판 맨 위 대표 이미지와 커버 페이지 이미지를 대신 만들어 드리는 디자인 의뢰 페이지입니다.",
};

const imageOptions = ["대표 이미지 (메뉴판 맨 위)", "커버 페이지 이미지 (다이닝)"];
const moodOptions = ["고급스러운", "미니멀한", "감각적인", "따뜻한", "발랄한", "아직 미정"];

function Field({ label, name, placeholder, required, type = "text" }: { label: string; name: string; placeholder?: string; required?: boolean; type?: string }) {
  return (
    <label className="block">
      <span className="text-copy font-medium text-zinc-800">
        {label}
        {required ? <span className="text-red-500"> *</span> : null}
      </span>
      <input name={name} type={type} required={required} placeholder={placeholder} className="site-field mt-2 w-full" />
    </label>
  );
}

function SelectField({ label, name, options, required, placeholder = "선택해주세요" }: {
  label: string; name: string; options: readonly (string | { value: string; label: string })[]; required?: boolean; placeholder?: string;
}) {
  return (
    <label className="block">
      <span className="text-copy font-medium text-zinc-800">
        {label}
        {required ? <span className="text-red-500"> *</span> : null}
      </span>
      <select name={name} required={required} defaultValue="" className="site-field mt-2 w-full">
        <option value="">{placeholder}</option>
        {options.map((option) => (
          <option key={typeof option === "string" ? option : option.value} value={typeof option === "string" ? option : option.value}>
            {typeof option === "string" ? option : option.label}
          </option>
        ))}
      </select>
    </label>
  );
}

/** Design request (2026-12-30): the custom inquiry's layout and inbox (`inquiries`), for the menu's top image and cover page image. */
export default async function ApplyDesignPage({ searchParams }: PageProps) {
  const { error } = await searchParams;
  const businessTypeOptions = getBusinessTypeOptions("custom");
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  // Reading and filling in is open to everyone; createConsultingApplyAction asks for the sign-in.
  return (
    <SitePage title="아티메뉴 디자인 의뢰" descriptionPurpose="content" description="메뉴판 맨 위 대표 이미지와 커버 페이지 이미지를 사장님 대신 만들어 드려요." column="gallery">
          <DesignWorks />
          <div className="site-section p-6"><p className="type-content-title">이렇게 진행해요</p><p className="type-body-sm mt-3 text-zinc-500">의뢰를 보내면 담당자가 내용을 확인하고 가격과 작업 기간을 안내해 드려요. 이 페이지에서는 결제하지 않아요.</p></div>

          <form action={createConsultingApplyAction} className="mt-10 grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
            <input type="hidden" name="serviceType" value="design-request" />
            <InquiryDraftKeeper signedIn={Boolean(user)} storageKey="artimenu:design-request-draft" />

            <section className="site-section p-6 md:p-8">
              {error ? (
                <div className="site-notice site-notice-error mb-6 px-4 py-3 text-copy font-medium">
                  {error}
                </div>
              ) : null}

              <div className="mb-6">
                <h2 className="type-subsection-title">의뢰 내용</h2>
              </div>

              <fieldset className="mb-6">
                <legend className="text-copy font-medium text-zinc-800">만들 이미지 <span className="text-red-500">*</span></legend>
                <div className="mt-3 grid gap-2 sm:grid-cols-2">
                  {imageOptions.map((image) => (
                    <label key={image} className="flex min-h-12 items-center gap-3 rounded-none border border-zinc-100 bg-zinc-50 px-4 py-3 text-copy font-medium text-zinc-700">
                      <input type="checkbox" name="designImages" value={image} className="h-4 w-4 accent-zinc-950" />
                      <span>{image}</span>
                    </label>
                  ))}
                </div>
              </fieldset>

              <div className="grid gap-6 md:grid-cols-2">
                <Field label="매장명" name="storeName" placeholder="예: 아티메뉴 다이닝" required />
                <SelectField label="업종" name="businessCategory" options={businessTypeOptions} required placeholder="업종을 선택해주세요" />
                <Field label="담당자명" name="contactName" placeholder="예: 홍길동" required />
                <Field label="연락처" name="contactPhone" placeholder="예: 010-0000-0000" required />
                <Field label="이메일" name="contactEmail" type="email" placeholder="예: hello@example.com" required />
                <Field label="쓰는 템플릿" name="templateName" placeholder="예: 루프 베이글, 아직 못 골랐어요" />
                <SelectField label="원하는 분위기" name="desiredMood" options={moodOptions} />
                <Field label="희망 일정" name="timeline" placeholder="예: 1월 둘째 주 오픈 전" />
              </div>

              <div className="mt-6">
                <Field label="참고 이미지 · 매장 사진 주소" name="referenceSite" placeholder="https://example.com" />
              </div>

              <label className="mt-6 block">
                <span className="text-copy font-medium text-zinc-800">
                  요청 내용 <span className="text-red-500">*</span>
                </span>
                <textarea
                  name="message"
                  required
                  rows={7}
                  placeholder="넣고 싶은 문구, 쓸 수 있는 메뉴 사진이 있는지, 피하고 싶은 느낌을 자유롭게 적어 주세요."
                  className="site-field mt-2 w-full"
                />
              </label>
            </section>

            <aside className="space-y-6 lg:sticky lg:top-8 lg:self-start">
              <section className="site-section p-6">
                <h2 className="type-subsection-title">의뢰 보내기</h2>
                <p className="mt-3 break-keep text-copy font-semibold leading-relaxed text-zinc-500">
                  보낸 내용은 문의 내역에 저장되고, 확인한 뒤 연락드려요.
                  {user ? null : " 보내실 때 로그인이 필요해요. 적은 내용은 로그인한 뒤에도 그대로 남아 있어요."}
                </p>
                <button type="submit" data-purpose="primary-action" className="am-btn am-btn-block am-btn-primary mt-6">
                  {user ? "디자인 의뢰하기" : "로그인하고 의뢰하기"}
                </button>
              </section>
            </aside>
          </form>
    </SitePage>
  );
}
