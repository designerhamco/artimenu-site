import Image from "next/image";
import { MARKETING_SERVICE_FEATURES as features } from "@/lib/marketing-service-features";
import SitePageHeader from "@/components/layout/SitePageHeader";
import Link from "next/link";
import { ArrowRight } from "@/app/components/ui/site-arrow";
import { buttonVariants } from "@/app/components/ui/button";
import OfficialSiteNavbar from "@/components/layout/OfficialSiteNavbar";
import Footer from "@/app/components/layout/Footer";
import TabletTemplateCarousel from "@/app/components/home/TabletTemplateCarousel";
import MarketingVisual from "./MarketingVisual";
import UsageGuides from "./UsageGuides";
import styles from "./marketing.module.css";
import HomeStory from "@/components/renewal/home/HomeStory";
import HomeHeroMotion from "./HomeHeroMotion";

type Service = "basic" | "dining" | "display";

const serviceCopy = {
  basic: {
    name: "베이직",
    eyebrow: "ARTIMENU BASIC",
    title: (
      <>
        한 화면에 담는
        <br />
        우리 매장의 매력
      </>
    ),
    body: "시그니처부터 오늘의 혜택까지, 매장에 어울리는 한 장의 메뉴판.",
    image: "/assets/artimenu-home-hero-psd-v3-1536.webp",
    alt: "매장 모니터와 태블릿, 스마트폰에 연결하는 디지털 메뉴판",
    section: "한 장의 메뉴판에, 필요한 기능을",
  },
  dining: {
    name: "다이닝",
    eyebrow: "ARTIMENU DINING",
    title: (
      <>
        첫 장부터 마지막 메뉴까지,
        <br />
        하나의 다이닝 경험
      </>
    ),
    body: "커버와 사진, 코스와 이야기를 여러 페이지에 여유롭게 담으세요.",
    image: "/menu-templates/dining_aube_table_a/aube-table-cover.png",
    alt: "오브 테이블 다이닝 메뉴판의 커버",
    section: "메뉴를 읽는 시간이, 매장의 경험으로",
  },
  display: {
    name: "디스플레이",
    eyebrow: "ARTIMENU DISPLAY",
    title: (
      <>
        매장의 큰 화면을
        <br />
        가장 매력적인 메뉴판으로
      </>
    ),
    body: "메뉴와 프로모션을 화면마다 다르게. 큰 화면에 맞춘 새로운 전달 방식.",
    image: "/assets/artimenu-home-hero-psd-v3-1536.webp",
    alt: "매장의 모니터와 디지털 기기",
    section: "큰 화면의 가능성을 넓히는 기능",
  },
} as const;

export function MarketingShell({ children, surface = "default" }: { children: React.ReactNode; surface?: "default" | "dining" }) {
  return (
    <div className={styles.shell} data-surface={surface}>
      <OfficialSiteNavbar />
      <main>{children}</main>
      <Footer column="home" />
    </div>
  );
}

function Showcase({
  dark = false,
  service,
}: {
  dark?: boolean;
  service?: Service;
}) {
  return (
    <section
      className={`${styles.showcase} ${dark ? styles.darkShowcase : ""}`}
      aria-labelledby="showcase-heading"
    >
      <div className="site-marketing-container">
        <div className={styles.sectionHeading}>

          <h2 id="showcase-heading" className="type-section-title">
            같은 메뉴도,
            <br />
            매장답게 보이도록
          </h2>
          <p className="type-body-lg">
            공간의 분위기에 맞는 디자인을 고르고 나만의 메뉴를 담아보세요.
          </p>
        </div>
        <TabletTemplateCarousel showControls={false} compact continuous />
        <div className={styles.centerAction}>
            <Link
              href={
                service === "display"
                  ? "/templates?plan=display"
                  : service === "dining"
                  ? "/templates?plan=dining"
                  : "/templates?plan=basic"
              }
              className={buttonVariants({ variant: dark ? "secondary" : "outline", size: "lg" })}
            >
              더 많은 디자인 보기
              <ArrowRight size={16} aria-hidden="true" />
            </Link>
        </div>
      </div>
    </section>
  );
}

export function MarketingServicePage({ service }: { service: Service }) {
  const copy = serviceCopy[service];
  const dark = service === "dining";
  return (
    <div
      className={`site-marketing-page ${styles.page} ${dark ? styles.darkPage : ""}`}
      data-service-page={service}
    >
      <section className={styles.hero}>
        <div className="site-marketing-container">
          <SitePageHeader title={copy.title} descriptionPurpose="content" description={copy.body} />
          {service !== "basic" ? <div className={styles.serviceIntroAction}>
            {service === "display" || service === "dining" ? (
              <Link
                href={`/templates?plan=${service}`}
                className={buttonVariants({ variant: dark ? "secondary" : "default", size: "lg" })}
              >
                {copy.name} 디자인 선택
                <ArrowRight size={16} aria-hidden="true" />
              </Link>
            ) : null}
          </div> : null}
          <div
            className={`${styles.heroImage} ${dark ? styles.diningHeroImage : ""}`}
          >
            <Image
              src={copy.image}
              alt={copy.alt}
              width={1536}
              height={864}
              sizes="(min-width: 1920px) calc(100vw - 96px), (min-width: 1334px) calc(100vw - 80px), 94vw"
              priority
            />
          </div>
        </div>
      </section>
      <Showcase dark={dark} service={service} />
      <section
        className={styles.featureStory}
        aria-labelledby="feature-heading"
      >
        <div className="site-marketing-container">
          <div className={styles.sectionHeading}>
            <h2 id="feature-heading" className="type-section-title">
              {copy.section}
            </h2>
            <p className="type-body-lg">
              {service === "display"
                ? "매장 TV와 모니터에 띄우는 디스플레이의 구성과 활용 방법을 소개합니다."
                : "메뉴를 보여주는 일부터 매장을 운영하는 순간까지."}
            </p>
          </div>
          <div className={styles.storyList}>
            {features[service].map((feature, i) => (
              <article className={styles.storyRow} key={feature.kind}>
                <div className={styles.storyCopy}>
                  <span className={styles.featureNumber}>
                    {String(i + 1).padStart(2, "0")} / {feature.label}
                  </span>
                  <h3 className="type-section-title" data-marketing-story-title>{feature.title}</h3>
                  <p className="site-body">{feature.body}</p>
                </div>
                <MarketingVisual kind={feature.kind} />
              </article>
            ))}
          </div>
        </div>
      </section>
      <UsageGuides display={service === "display"} />
      {service !== "display" ? (
        <section className={styles.serviceCta}>
          <div className="site-marketing-container">
            <h2 className="type-section-title">
              우리 매장의 메뉴판을 만나보세요
            </h2>
            <Link
              href={`/templates?plan=${service}`}
              className={buttonVariants({ variant: dark ? "secondary" : "default", size: "lg" })}
            >
              디자인 고르고 시작하기
              <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </div>
        </section>
      ) : null}
    </div>
  );
}

/** 2026-12-29: the first screen plus the new story (docs/home-page.md). */
export function MarketingHome() {
  return (
    <div className={`site-marketing-page ${styles.page}`} data-marketing-page="home">
      <HomeHeroMotion />
      <HomeStory />
    </div>
  );
}
