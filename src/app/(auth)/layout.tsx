import { I18nProvider } from "@/i18n/components/i18n-provider";
import AuthShell from "./_components/auth-shell";

export default function AuthLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <I18nProvider>
      <AuthShell>{children}</AuthShell>
    </I18nProvider>
  );
}
