import type { Metadata } from "next";

import { Heading, Reveal, Section, Text } from "@dentaliva/ui";
import { BranchGallery } from "../../components/branch-gallery";
import { PageHero } from "../../components/page-hero";
import { t } from "../../src/i18n";

import { fetchBranches } from "../../src/content/branches";
import { fetchSiteCopy } from "../../src/content/site-copy";
import { readClient } from "../../src/sanity";
import { pageMetadata } from "../../src/seo";
import { pageString } from "../../src/page-strings";
import { listingSeo } from "../../src/seo-copy";
import { uiString } from "../../src/ui-strings";
import { routes } from "../../src/routes";

// DSN-113: meta'lar siteCopy SEO sekmesinden — boşsa page-strings fallback.
export async function generateMetadata(): Promise<Metadata> {
  const seo = listingSeo(await fetchSiteCopy(readClient), "branches");
  return pageMetadata({
    path: routes.branches,
    title: seo.title || pageString("branchesTitle"),
    description: seo.description || "Dentaliva şubeleri",
    alternateKey: "branches",
  });
}

export default async function BranchesPage() {
  // DSN-71: hero lead + detay bağlantı metni siteCopy'den (copy yoksa
  // karşılığı render edilmez).
  const [branches, copy] = await Promise.all([
    fetchBranches(readClient),
    fetchSiteCopy(readClient),
  ]);
  const detailLabel = t(copy?.ui?.branchDetailLink);
  const routeLabel = t(copy?.sectionHeadings?.routeLink);
  const lightboxClose = t(copy?.ui?.lightboxClose);

  return (
    <>
      <PageHero
        eyebrow="Dentaliva"
        title={pageString("branchesTitle")}
        lead={t(copy?.sectionHeadings?.branchesLead)}
      />
      <Reveal>
        <Section>
          {branches.length === 0 ? (
            <Text className="mt-6">{uiString("branchesEmptyState")}</Text>
          ) : (
            /* DSN-71: yatay şube satırları — foto + tam iletişim (telefon,
               saatler) + yol tarifi; 3 öğeli sayfada kart grid'i yerine
               editorial dizin ritmi. DSN-76: zikzak — çift numaralı satırda
               foto sağda (kolon izi + order birlikte döner; mobilde foto
               yine üstte). */
            <div className="mt-12 space-y-14 md:space-y-20">
              {branches.map((branch, index) => (
                <article
                  key={branch.slug}
                  className={
                    "grid items-center gap-8 md:gap-12 " +
                    (index % 2 === 1 ? "md:grid-cols-[3fr_2fr]" : "md:grid-cols-[2fr_3fr]")
                  }
                >
                  {/* DSN-72: şubeye özel mini galeri — boşsa bina fotoğrafı
                      fallback (mevcut davranış korunur). Tıklayınca lightbox. */}
                  <div className={index % 2 === 1 ? "md:order-2" : undefined}>
                    <BranchGallery
                      name={branch.name}
                      photos={
                        branch.gallery?.length
                          ? branch.gallery
                          : branch.image?.ref
                            ? [branch.image]
                            : []
                      }
                      closeLabel={lightboxClose}
                    />
                  </div>
                  <div>
                    <Heading level="h2" size="md">
                      {branch.name}
                    </Heading>
                    <p className="mt-3 flex items-start gap-2.5 font-sans text-[15px] leading-relaxed text-ink/90">
                      <span aria-hidden="true" className="mt-2.5 h-px w-4 shrink-0 bg-gold" />
                      {t(branch.address)}
                    </p>
                    {branch.phone ? (
                      <a
                        href={`tel:${branch.phone}`}
                        className="mt-3 inline-block font-sans text-base font-medium text-navy underline-offset-4 hover:text-gold-deep hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold"
                      >
                        {branch.phone}
                      </a>
                    ) : null}
                    {t(branch.hours) ? (
                      <p className="mt-2 whitespace-pre-line font-sans text-sm leading-relaxed text-muted">
                        {t(branch.hours)}
                      </p>
                    ) : null}
                    <div className="mt-5 flex flex-wrap items-center gap-6">
                      {detailLabel ? (
                        <a
                          href={routes.branch(branch.slug)}
                          className="font-sans text-sm font-semibold text-navy underline-offset-4 hover:text-gold-deep hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold"
                        >
                          {detailLabel} →
                        </a>
                      ) : null}
                      {branch.mapUrl && routeLabel ? (
                        <a
                          href={branch.mapUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="font-sans text-sm font-semibold text-gold-deep underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold"
                        >
                          {routeLabel} ↗
                        </a>
                      ) : null}
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </Section>
      </Reveal>
    </>
  );
}
