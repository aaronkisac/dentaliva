import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { Heading, Section, Text } from "@dentaliva/ui";
import { t } from "../../src/i18n";

import { fetchLegalPageBySlug } from "../../src/content/legal";
import { readClient } from "../../src/sanity";
import { pageMetadata } from "../../src/seo";
import { pageString } from "../../src/page-strings";
import { routes } from "../../src/routes";

// DSN-113: yasal sayfa meta'ları dokümandan — seo alanı boşsa doküman
// başlığı, o da yoksa page-strings fallback (eski davranış).
export async function generateMetadata(): Promise<Metadata> {
  const page = await fetchLegalPageBySlug(readClient, routes.legal.replace(/^\//, "")).catch(
    () => null,
  );
  return pageMetadata({
    path: routes.legal,
    title: t(page?.title) || pageString("legalTitle"),
    description: pageString("legalDescription"),
    seo: page?.seo ?? null,
    alternateKey: "legal",
  });
}

export default async function KvkkPage() {
  // INT-11: the legal document's CMS slug matches the site's legal segment
  // by convention (com: /kvkk → "kvkk", eu: /privacy → "privacy").
  const page = await fetchLegalPageBySlug(readClient, routes.legal.replace(/^\//, ""));
  if (!page) notFound();

  // DSN-35: hukuki metin tipografisi — çift satır sonlarına göre paragraf
  // bölünür (müşteri onaylı gerçek metin geldiğinde de aynı düzen çalışır).
  const paragraphs = t(page.body)
    .split(/\n{2,}/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean);

  return (
    <Section>
      <div className="flex items-center gap-3">
        <span aria-hidden="true" className="h-px w-8 bg-gold" />
        <p className="font-sans text-xs uppercase tracking-widest text-gold-deep">Dentaliva</p>
      </div>
      <Heading level="h1" size="lg" className="mt-4">
        {t(page.title) || pageString("legalTitle")}
      </Heading>
      <div className="mt-8 max-w-3xl space-y-4">
        {paragraphs.map((paragraph, index) => (
          <Text key={index} className="leading-relaxed">
            {paragraph}
          </Text>
        ))}
      </div>
    </Section>
  );
}
