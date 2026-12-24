import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";

type MetadataProps = {
  params: Promise<{ locale: string }>;
};

export async function generateMetadata({ params }: MetadataProps): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "userMenu" });

  return {
    title: t("login"),
    robots: { index: false, follow: false },
  };
}

export default function LoginRouteLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}