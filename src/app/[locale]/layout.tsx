import { AppLocaleBar } from "@/components/shared/app-locale-bar";
import { LocaleHtmlLang } from "@/components/shared/locale-html-lang";
import { ScrollToTop } from "@/components/shared/scroll-to-top";
import { ConfirmProvider } from "@/hooks/use-confirm";
import { NextIntlClientProvider } from "next-intl";
import { getMessages, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { routing } from "@/i18n/routing";

type Props = {
  children: React.ReactNode;
  headerActions: React.ReactNode;
  params: Promise<{ locale: string }>;
};

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export default async function LocaleLayout({
  children,
  headerActions,
  params,
}: Props) {
  const { locale } = await params;

  if (!routing.locales.includes(locale as "ru" | "en")) {
    notFound();
  }

  setRequestLocale(locale);
  const messages = await getMessages();

  return (
    <NextIntlClientProvider messages={messages}>
      <LocaleHtmlLang />
      <ScrollToTop />
      <ConfirmProvider>
        <AppLocaleBar locale={locale} actions={headerActions} />
        {children}
      </ConfirmProvider>
    </NextIntlClientProvider>
  );
}
