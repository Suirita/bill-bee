"use client";

import { Check, Eye, EyeOff, X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";

import {
  isEmailFormatValid,
  PASSWORD_MIN_LENGTH,
  PASSWORD_REQUIREMENTS,
} from "@/features/auth/auth-policy";
import { useI18n } from "@/i18n/components/i18n-provider";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { useToast } from "@/components/ui/toast-provider";
import { getApiErrorCode, postJson } from "@/lib/api-client";

type StrengthScore = 0 | 1 | 2 | 3 | 4;

const STRENGTH_COLORS: Record<StrengthScore, string> = {
  0: "bg-black/10 dark:bg-white/10",
  1: "bg-red-500",
  2: "bg-orange-500",
  3: "bg-amber-500",
  4: "bg-emerald-500",
};

const STRENGTH_LABELS = ["empty", "weak", "fair", "strong", "excellent"] as const;

export default function SignupForm() {
  const router = useRouter();
  const { t } = useI18n();
  const toast = useToast();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [passwordConfirmation, setPasswordConfirmation] = useState("");
  const [isPasswordVisible, setIsPasswordVisible] = useState(false);
  const [isConfirmationVisible, setIsConfirmationVisible] = useState(false);
  const [pending, setPending] = useState(false);
  const passwordStrength = useMemo(() => {
    const requirements = PASSWORD_REQUIREMENTS.map((requirement) => ({
      ...requirement,
      met: requirement.pattern.test(password),
    }));

    return {
      requirements,
      score: requirements.filter((requirement) => requirement.met).length as StrengthScore,
    };
  }, [password]);
  const passwordStatus = STRENGTH_LABELS[passwordStrength.score];
  const isEmailValid = isEmailFormatValid(email);
  const isPasswordValid = passwordStrength.score === PASSWORD_REQUIREMENTS.length;
  const doPasswordsMatch = passwordConfirmation.length > 0 && passwordConfirmation === password;
  const canCreateAccount = isEmailValid && isPasswordValid && doPasswordsMatch;

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!canCreateAccount) return;
    setPending(true);
    try {
      const result = await postJson<{ challengeId: string }>("/api/auth/register", { email, password });
      toast.success(t("notifications.signupSuccess"));
      router.replace(`/verify?challenge=${encodeURIComponent(result.challengeId)}`);
    } catch (error) {
      toast.error(t(`apiErrors.${getApiErrorCode(error)}`));
    } finally {
      setPending(false);
    }
  };

  return (
    <form
      className="flex h-full w-full items-center overflow-y-auto p-6 sm:p-8 lg:p-10"
      onSubmit={handleSubmit}
    >
      <FieldGroup className="mx-auto max-w-sm gap-5">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.2em] text-black/45 dark:text-white/45">
                  {t("auth.signup.eyebrow")}
                </p>
                <h1 className="mt-4 text-4xl font-semibold tracking-tighter sm:text-5xl">{t("auth.signup.title")}</h1>
                <p className="mt-4 leading-7 text-black/55 dark:text-white/60">{t("auth.signup.description")}</p>
              </div>

              <Field>
                <FieldLabel htmlFor="signup-email">{t("auth.common.email")}</FieldLabel>
                <Input
                  autoComplete="email"
                  className="h-12 rounded-(--component-radius) border-black/12 bg-white/70 px-4 dark:border-white/12 dark:bg-white/6"
                  id="signup-email"
                  name="email"
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder={t("auth.common.emailPlaceholder")}
                  required
                  type="email"
                  value={email}
                />
              </Field>

              <div className="grid gap-4 sm:grid-cols-2">
                <Field>
                  <FieldLabel htmlFor="signup-password">{t("auth.common.password")}</FieldLabel>
                  <div className="relative">
                    <Input
                      aria-describedby="signup-password-strength signup-password-requirements"
                      aria-invalid={password.length > 0 && !isPasswordValid}
                      autoComplete="new-password"
                      className="h-12 rounded-(--component-radius) border-black/12 bg-white/70 ps-4 pe-11 dark:border-white/12 dark:bg-white/6"
                      id="signup-password"
                      minLength={PASSWORD_MIN_LENGTH}
                      name="password"
                      onChange={(event) => setPassword(event.target.value)}
                      required
                      type={isPasswordVisible ? "text" : "password"}
                      value={password}
                    />
                    <button
                      aria-label={t(`auth.signup.passwordStrength.${isPasswordVisible ? "hidePassword" : "showPassword"}`)}
                      className="absolute inset-y-0 inset-e-0 grid w-11 place-items-center text-black/45 transition-colors duration-(--motion-fast) hover:text-black focus-visible:outline-2 focus-visible:-outline-offset-4 dark:text-white/45 dark:hover:text-white"
                      onClick={() => setIsPasswordVisible((visible) => !visible)}
                      type="button"
                    >
                      {isPasswordVisible ? <EyeOff aria-hidden="true" className="size-4" /> : <Eye aria-hidden="true" className="size-4" />}
                    </button>
                  </div>
                </Field>
                <Field>
                  <FieldLabel htmlFor="signup-confirm-password">{t("auth.common.confirmPassword")}</FieldLabel>
                  <div className="relative">
                    <Input
                      aria-invalid={passwordConfirmation.length > 0 && !doPasswordsMatch}
                      autoComplete="new-password"
                      className="h-12 rounded-(--component-radius) border-black/12 bg-white/70 ps-4 pe-11 dark:border-white/12 dark:bg-white/6"
                      id="signup-confirm-password"
                      minLength={PASSWORD_MIN_LENGTH}
                      name="confirmPassword"
                      onChange={(event) => setPasswordConfirmation(event.target.value)}
                      required
                      type={isConfirmationVisible ? "text" : "password"}
                      value={passwordConfirmation}
                    />
                    <button
                      aria-label={t(`auth.signup.passwordStrength.${isConfirmationVisible ? "hidePassword" : "showPassword"}`)}
                      className="absolute inset-y-0 inset-e-0 grid w-11 place-items-center text-black/45 transition-colors duration-(--motion-fast) hover:text-black focus-visible:outline-2 focus-visible:-outline-offset-4 dark:text-white/45 dark:hover:text-white"
                      onClick={() => setIsConfirmationVisible((visible) => !visible)}
                      type="button"
                    >
                      {isConfirmationVisible ? <EyeOff aria-hidden="true" className="size-4" /> : <Eye aria-hidden="true" className="size-4" />}
                    </button>
                  </div>
                </Field>
              </div>

              <div className="space-y-3">
                <div
                  aria-label={t("auth.signup.passwordStrength.progressLabel")}
                  aria-valuemax={PASSWORD_REQUIREMENTS.length}
                  aria-valuemin={0}
                  aria-valuenow={passwordStrength.score}
                  className="h-1.5 overflow-hidden rounded-full bg-black/8 dark:bg-white/10"
                  role="progressbar"
                >
                  <div
                    className={`h-full ${STRENGTH_COLORS[passwordStrength.score]} transition-[width,background-color] duration-(--motion-standard)`}
                    style={{ width: `${(passwordStrength.score / PASSWORD_REQUIREMENTS.length) * 100}%` }}
                  />
                </div>

                <p className="flex items-center justify-between gap-4 text-xs font-semibold" id="signup-password-strength">
                  <span>{t("auth.signup.passwordStrength.mustContain")}</span>
                  <span aria-live="polite" className="text-end text-black/50 dark:text-white/55">
                    {t(`auth.signup.passwordStrength.status.${passwordStatus}`)}
                  </span>
                </p>

                <ul className="grid gap-2 sm:grid-cols-2" id="signup-password-requirements">
                  {passwordStrength.requirements.map((requirement) => (
                    <li className="flex items-center gap-2" key={requirement.key}>
                      {requirement.met ? (
                        <Check aria-hidden="true" className="size-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                      ) : (
                        <X aria-hidden="true" className="size-4 shrink-0 text-black/30 dark:text-white/35" />
                      )}
                      <span className={`text-xs ${requirement.met ? "text-emerald-700 dark:text-emerald-400" : "text-black/50 dark:text-white/50"}`}>
                        {t(`auth.signup.passwordStrength.requirements.${requirement.key}`)}
                        <span className="sr-only">
                          {` — ${t(`auth.signup.passwordStrength.${requirement.met ? "requirementMet" : "requirementNotMet"}`)}`}
                        </span>
                      </span>
                    </li>
                  ))}
                </ul>
              </div>

              <Button
                className="h-12 w-full bg-[#1d1d1b] font-semibold text-white hover:bg-[#30302d] dark:bg-[#f5c451] dark:text-[#1d1d1b] dark:hover:bg-[#ffd66e]"
                disabled={!canCreateAccount || pending}
                type="submit"
              >
                {t("auth.signup.submit")}
              </Button>

              <FieldDescription className="text-center">
                {t("auth.signup.prompt")} <Link href="/login">{t("auth.signup.alternate")}</Link>
              </FieldDescription>
      </FieldGroup>
    </form>
  );
}
