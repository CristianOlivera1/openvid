import { getTranslations, setRequestLocale } from "next-intl/server";
import type { Metadata } from "next";
import InteractiveRecordingSteps from "@/app/components/ui/home/RecordingSteps";
import { StructuredData, generateBreadcrumbSchema } from "@/app/components/seo/StructuredData";
import { buildPageMetadata } from "@/lib/seo";

type Props = {
  params: Promise<{ locale: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "seo.guide" });
  
  return buildPageMetadata({
    locale,
    path: "/guide",
    title: t("title"),
    description: t("description"),
  });
}

export default async function GuidePage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: "header" });
  const tMenu = await getTranslations({ locale, namespace: "userMenu" });

  return (
    <div className="min-h-screen bg-black pt-12 pb-24">
      <StructuredData data={generateBreadcrumbSchema(locale, tMenu("home"), t("guide"), "/guide")} />
      <InteractiveRecordingSteps />
    </div>
  );
}