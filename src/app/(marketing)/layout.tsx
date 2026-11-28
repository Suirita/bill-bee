import "lenis/dist/lenis.css";

import { I18nProvider } from "@/i18n/components/i18n-provider";
import SmoothScroll from "@/features/marketing/components/smooth-scroll";

export default function PublicLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <I18nProvider>
      <SmoothScroll>
        <div className="public-scroll-shell">{children}</div>
      </SmoothScroll>
    </I18nProvider>
  );
}
