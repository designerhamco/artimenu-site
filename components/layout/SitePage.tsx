import type { SiteIntroDescriptionProps } from "@/lib/site-copy-policy";
import type { ReactNode } from "react";
import Footer from "@/app/components/layout/Footer";
import OfficialSiteNavbar from "@/components/layout/OfficialSiteNavbar";
import SitePageHeader from "./SitePageHeader";
import SiteAccountLayout from "./SiteAccountLayout";
import type { SiteBreadcrumbItem } from "./SiteBreadcrumb";

/** Standard site pages inherit their shell and intro rhythm; no per-page style overrides. */
export default function SitePage({ title, description, descriptionPurpose, children, align = "center", typography = "standard", breadcrumbs, sidebar, canvas, column, workspace = false, siteChrome = true }: {
  title: ReactNode;
  breadcrumbs?: readonly SiteBreadcrumbItem[];
  sidebar?: ReactNode;
  children: ReactNode;
  align?: "center" | "start";
  typography?: "standard" | "management";
  /** Work screens on the gray canvas (page-canvas hook in styles/site-design.css); never a free colour. */
  canvas?: "muted";
  /** "home": content and footer on the home page's 62.5rem line (docs/home-page.md). */
  column?: "home";
  /**
   * Full-width work screen (store operations renewal, 2026-12-06): the children draw their own side menu and title
   * (components/renewal), so the page container, intro and account layout are left out. Header and footer stay.
   */
  workspace?: boolean;
  /**
   * Workspace only. false: no site header and footer (store operations, 2026-12-13, user-approved: the work screen
   * has its own top bar and fits one screen, as in the OpsSubC canvas).
   */
  siteChrome?: boolean;
} & SiteIntroDescriptionProps) {
  if (workspace) {
    return (
      <>
        {siteChrome ? <OfficialSiteNavbar /> : null}
        <main className={`min-h-screen ${canvas ? "" : "bg-white "}text-zinc-950${typography === "management" ? " site-management-scope" : ""}`} data-page-canvas={canvas} data-page-layout="workspace">
          {children}
        </main>
        {siteChrome ? <Footer /> : null}
      </>
    );
  }
  const heading = descriptionPurpose
    ? <SitePageHeader title={title} align={align} breadcrumbs={breadcrumbs} description={description} descriptionPurpose={descriptionPurpose} />
    : <SitePageHeader title={title} align={align} breadcrumbs={breadcrumbs} />;
  const content = <div className="site-page-content">{children}</div>;

  return (
    <>
      <OfficialSiteNavbar />
      <main className={`site-page-spacing-compact min-h-screen ${canvas ? "" : "bg-white "}text-zinc-950${typography === "management" ? " site-management-scope" : ""}`} data-page-canvas={canvas}>
        <div className="site-container" data-site-column={column}>
          {sidebar ? <SiteAccountLayout heading={heading} sidebar={sidebar}>{content}</SiteAccountLayout> : <>{heading}{content}</>}
        </div>
      </main>
      <Footer column={column} />
    </>
  );
}
