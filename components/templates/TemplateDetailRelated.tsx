"use client";

import "@/components/renewal/template-detail.css";

import { useEffect } from "react";
import { toast } from "sonner";

import { catalogDesigns } from "@/lib/catalog-designs";

import CatalogDesignCard from "./CatalogDesignCard";
import useTemplateFavorites from "./useTemplateFavorites";

/** Other templates of the same service, as the common catalog card (2026-12-04, TplDetail canvas). */
export default function TemplateDetailRelated({ ids }: { ids: readonly string[] }) {
  const { favorites, toggle, busy, message } = useTemplateFavorites();
  useEffect(() => { if (message) toast.error(message); }, [message]);
  const designs = ids.map(id => catalogDesigns.find(design => design.id === id)).filter(design => design !== undefined);
  return <div className="am-detail-related">
    {designs.map(design => <CatalogDesignCard key={design.id} design={design} liked={favorites.includes(design.id)} busy={busy} onToggle={toggle} />)}
  </div>;
}
