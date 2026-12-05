import type { ReactNode } from "react";
import Image from "next/image";
import { ArrowUpRight } from "@/app/components/ui/site-arrow";

import { getCatalogDesign, type CatalogDesign } from "@/lib/catalog-designs";
import type { TemplateCatalogItem } from "@/lib/templates";
import { getTemplateTypeLabelByTemplateKey } from "@/lib/template-types";

type TemplateCardProps = {
  template: TemplateCatalogItem;
  selected?: boolean;
  inverted?: boolean;
  showServiceBadge?: boolean;
  action?: ReactNode;
  className?: string;
};

function getThumbnailClassName(tone: TemplateCatalogItem["thumbnailTone"]) {
  const toneClasses: Record<TemplateCatalogItem["thumbnailTone"], string> = {
    light: "bg-zinc-100 text-zinc-950",
    warm: "bg-stone-100 text-zinc-950",
    dark: "bg-zinc-900 text-white",
  };

  return toneClasses[tone];
}

export function TemplateThumbnail({ template, design }: { template: TemplateCatalogItem; design?: CatalogDesign | null }) {
  const previewDesign = design ?? ((template.key === "cafe_mocha_forest_a" || template.key === "cafe_sunday_line_a") ? getCatalogDesign(template.key) : null);
  if (previewDesign && (previewDesign.kind === "standard" || previewDesign.id === "cafe_mocha_forest_a" || previewDesign.id === "cafe_sunday_line_a")) return <div data-template-artwork className="site-template-artwork"><Image src={previewDesign.image} alt={`${previewDesign.kind === "standard" ? "기본 디자인 / " : ""}${previewDesign.name}`} width={1200} height={900} className="aspect-[4/3] w-full object-cover" /></div>;
  return <div data-template-artwork className="site-template-artwork"><TemplateArtwork template={template} /></div>;
}

function TemplateArtwork({ template }: { template: TemplateCatalogItem }) {
  const isDark = template.thumbnailTone === "dark";
  const previewImage = template.previewImage ?? template.thumbnailUrl;

  if (template.key === "dining_aube_table_b") {
    return (
      <div className="relative aspect-[4/3] overflow-hidden rounded-none bg-[#f3ebdc] text-[#401e24]">
        <div className="grid h-full grid-cols-[34%_66%]">
          <div className="flex flex-col justify-between bg-[#401e24] px-5 py-6 text-[#f3ebdc]">
            <p className="text-xs font-semibold tracking-[0.18em]">MAISON MARAIS</p>
            <div className="space-y-3 text-sm font-semibold">
              <p className="border-y border-[#f3ebdc]/35 py-2">The Menu</p>
              <p className="border-b border-[#f3ebdc]/35 pb-2">Seasonal Course</p>
              <p className="border-b border-[#f3ebdc]/35 pb-2">Wine Selection</p>
            </div>
          </div>
          <div className="flex flex-col justify-center px-7">
            <p className="font-serif text-3xl leading-none">Seasonal Course</p>
            <p className="mt-3 text-xs text-[#401e24]/60">A modern French dining menu</p>
            <div className="mt-7 space-y-3">
              {["Amuse-bouche", "Cold starter", "Main course"].map((item) => (
                <div key={item} className="flex items-center gap-3 text-xs font-semibold">
                  <span>{item}</span><span className="h-px flex-1 bg-[#401e24]/25" />
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (template.key === "cafe_noir_a") {
    return (
      <div className="relative aspect-[4/3] overflow-hidden rounded-none border border-zinc-200 bg-[#f8f8f5] p-5 text-zinc-950">
        <div className="grid h-full grid-cols-[0.8fr_1fr_1fr] gap-4">
          <div className="flex flex-col justify-between border-r border-zinc-900 pr-3">
            <div className="flex">
              <span className="grid h-8 w-8 place-items-center rounded-full border border-zinc-900 text-xs font-semibold">N</span>
              <span className="-ml-2 grid h-8 w-8 place-items-center rounded-full border border-zinc-900 bg-[#f8f8f5] text-xs font-semibold">R</span>
            </div>
            <p className="text-5xl font-light uppercase leading-none tracking-[-0.12em] [writing-mode:vertical-rl]">MENU</p>
            <div className="space-y-1 text-[6px] uppercase tracking-[0.12em] text-zinc-500">
              <p>Cold desserts</p>
              <p>Quiet coffee</p>
            </div>
          </div>
          {[0, 1].map((column) => (
            <div key={column} className="flex flex-col gap-4">
              <div className="h-3 w-20 bg-zinc-950" />
              {[0, 1].map((group) => (
                <div key={group} className="space-y-2 border-t border-zinc-900 pt-2">
                  <div className="h-2 w-16 bg-zinc-900" />
                  {[0, 1, 2].map((row) => (
                    <div key={row} className="flex items-center justify-between gap-2">
                      <span className="h-1.5 w-16 bg-zinc-500/70" />
                      <span className="h-1.5 w-5 bg-zinc-800" />
                    </div>
                  ))}
                </div>
              ))}
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (previewImage) {
    return (
      <div
        aria-label={`${template.name} 템플릿 미리보기`}
        className="relative aspect-[4/3] overflow-hidden rounded-none bg-zinc-100 bg-cover bg-center"
        role="img"
        style={{ backgroundImage: `url(${previewImage})` }}
      />
    );
  }

  return (
    <div className={`relative aspect-[4/3] overflow-hidden rounded-none p-5 ${getThumbnailClassName(template.thumbnailTone)}`}>
      <div className={`absolute inset-x-0 top-0 h-28 ${isDark ? "bg-white/10" : "bg-white/60"}`} />
      <div className="relative flex h-full flex-col rounded-none border border-current/10 bg-white/95 p-4 text-zinc-950 shadow-xl shadow-zinc-900/10">
        <div className="mb-4 flex items-center justify-between gap-3 border-b border-zinc-100 pb-3">
          <div className="h-2.5 w-24 rounded-full bg-zinc-950" />
          <div className="flex gap-1.5">
            <span className="h-2 w-8 rounded-full bg-zinc-200" />
            <span className="h-2 w-8 rounded-full bg-zinc-200" />
          </div>
        </div>
        <div className="mb-4 grid grid-cols-[1fr_auto] items-end gap-4">
          <div className="space-y-2">
            <div className="h-5 w-28 rounded-full bg-zinc-950" />
            <div className="h-2.5 w-40 max-w-full rounded-full bg-zinc-200" />
          </div>
          <div className="h-12 w-12 rounded-none bg-zinc-100" />
        </div>
        <div className="grid flex-1 grid-cols-2 gap-3">
          {[0, 1, 2, 3].map((item) => (
            <div key={item} className="flex min-w-0 flex-col justify-between rounded-none border border-zinc-100 bg-zinc-50/80 p-3">
              <div className="space-y-2">
                <div className="h-2.5 w-16 rounded-full bg-zinc-800" />
                <div className="h-2 w-20 max-w-full rounded-full bg-zinc-200" />
              </div>
              <div className="mt-4 h-2 w-12 rounded-full bg-zinc-950" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export default function TemplateCard({
  template,
  selected = false,
  inverted = false,
  action,
  className = "",
}: TemplateCardProps) {
  const templateTypeLabel = template.templateTypeLabel ?? getTemplateTypeLabelByTemplateKey(template.key);

  return (
    <div
      className={`group flex h-full flex-col rounded-none bg-transparent transition ${
        selected ? "ring-2 ring-zinc-950 ring-offset-4 ring-offset-white" : ""
      } ${className}`}
    >
      <div className="site-template-media relative">
        <TemplateThumbnail template={template} />
        <div className="absolute left-4 top-4 flex flex-wrap gap-2">
          <span className="rounded-full bg-white px-3 py-1.5 text-xs font-bold text-zinc-950">
            {templateTypeLabel}
          </span>
          {template.status === "coming_soon" ? (
            <span className="rounded-full bg-white px-3 py-1.5 text-xs font-bold text-zinc-950">
              준비 중
            </span>
          ) : null}
        </div>
      </div>

      <div className="flex flex-1 flex-col pt-3">
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <h3 className={`type-content-title inline-flex max-w-full items-center gap-1.5 break-keep ${inverted ? "text-white" : "text-zinc-950"}`}>
              <span className="min-w-0">{template.name}</span>
              <ArrowUpRight className="mt-0.5 h-4 w-4 shrink-0 md:h-[18px] md:w-[18px]" aria-hidden="true" />
            </h3>
          </div>
          {action}
        </div>
        <p className={`type-body-sm mt-2 ${inverted ? "text-zinc-400" : "text-zinc-600"}`}>
          {template.description}
        </p>
      </div>
    </div>
  );
}
