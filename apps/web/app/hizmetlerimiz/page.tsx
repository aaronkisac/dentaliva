import type { Metadata } from "next";

import { Reveal, Section, Text } from "@dentaliva/ui";
import { PageHero } from "../../components/page-hero";
import { TreatmentCard } from "../../components/treatment-card";

import { fetchTreatments } from "../../src/content/treatments";
import { fetchSiteCopy } from "../../src/content/site-copy";
import { readClient } from "../../src/sanity";
import { pageMetadata } from "../../src/seo";
import { pageString } from "../../src/page-strings";
import { listingSeo } from "../../src/seo-copy";
import { uiString } from "../../src/ui-strings";
import { routes } from "../../src/routes";

// DSN-113: meta'lar siteCopy SEO sekmesinden — boşsa page-strings fallback.
export async function generateMetadata(): Promise<Metadata> {
  const seo = listingSeo(await fetchSiteCopy(readClient), "services");
  return pageMetadata({
    path: routes.treatments,
    title: seo.title || pageString("servicesTitle"),
    description: seo.description || "Dentaliva tedavileri",
    alternateKey: "treatments",
  });
}

export default async function TreatmentsPage() {
  const treatments = await fetchTreatments(readClient);

  return (
    <>
      <PageHero eyebrow="Dentaliva" title={pageString("servicesTitle")} />
      <Reveal>
        <Section>
          {treatments.length === 0 ? (
            <Text className="mt-6">{uiString("treatmentsEmptyState")}</Text>
          ) : (
            <div className="mt-8 grid gap-6 md:grid-cols-3">
              {treatments.map((treatment) => (
                <TreatmentCard key={treatment.slug} item={treatment} />
              ))}
            </div>
          )}
        </Section>
      </Reveal>
    </>
  );
}
