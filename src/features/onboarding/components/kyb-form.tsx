"use client";

import { useEffect, useMemo, useState } from "react";
import { getLevel } from "gics-data";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useRouter, useSearchParams } from "next/navigation";
import { getCountries, getCountryCallingCode, type Country } from "react-phone-number-input";
import flags from "react-phone-number-input/flags";
import arCountries from "react-phone-number-input/locale/ar.json";
import enCountries from "react-phone-number-input/locale/en.json";
import frCountries from "react-phone-number-input/locale/fr.json";

import ActivitySectorAutocomplete from "@/features/onboarding/components/activity-sector-autocomplete";
import { type KybStep, useAuthFlow } from "@/features/onboarding/components/auth-flow-context";
import { useI18n } from "@/i18n/components/i18n-provider";
import GlideSelect from "@/components/effects/react-bits/micro/GlideSelect";
import { Button } from "@/components/ui/button";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { useToast } from "@/components/ui/toast-provider";
import { animations } from "@/lib/animation-config";
import { useTheme } from "@/lib/theme";
import { getApiErrorCode, postJson } from "@/lib/api-client";

const countryLabels = {
  ar: arCountries,
  en: enCountries,
  fr: frCountries,
};

type KybValues = {
  activitySector: string;
  address: string;
  companyEmail: string;
  companyName: string;
  companySize: string;
  legalId: string;
  phone: string;
};

const initialValues: KybValues = {
  activitySector: "",
  address: "",
  companyEmail: "",
  companyName: "",
  companySize: "",
  legalId: "",
  phone: "",
};

const gicsIndustries = Object.values(getLevel(4));
const gicsActivityOptions = gicsIndustries
  .map((industry) => industry.name)
  .sort((a, b) => a.localeCompare(b));
const gicsCodeByName = new Map(gicsIndustries.map((industry) => [industry.name, industry.code]));

export default function KybForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { setKybStep } = useAuthFlow();
  const { direction, locale, t } = useI18n();
  const toast = useToast();
  const theme = useTheme();
  const reduceMotion = useReducedMotion();
  const [country, setCountry] = useState<Country>("MA");
  const stepDirection = 1;
  const [values, setValues] = useState<KybValues>(initialValues);
  const [pending, setPending] = useState(false);
  const step: KybStep = searchParams.get("step") === "profile" ? 2 : 1;
  const isDark = theme === "dark";
  const countryOptions = useMemo(() => {
    const labels = countryLabels[locale];

    return getCountries()
      .map((code) => {
        const Flag = flags[code];
        const name = labels[code];

        return {
          value: code,
          label: (
            <span className="kyb-country-option">
              {Flag ? (
                <span className="kyb-country-flag">
                  <Flag title={name} />
                </span>
              ) : null}
              <span>{name}</span>
            </span>
          ),
          tag: `+${getCountryCallingCode(code)}`,
          searchText: name,
        };
      })
      .sort((a, b) => a.searchText.localeCompare(b.searchText, locale));
  }, [locale]);
  const employeeOptions = ["micro", "small", "medium", "large"].map((key) => ({
    value: key,
    label: t(`auth.kyb.employeeCount.options.${key}.label`),
    tag: t(`auth.kyb.employeeCount.options.${key}.range`),
  }));
  const localizedSectorOptions = ["technology", "professionalServices", "retail", "construction", "healthcare", "hospitality", "manufacturing", "creative"].map(
    (key) => t(`auth.kyb.activitySector.options.${key}`),
  );
  const sectorOptions = [...new Set([...localizedSectorOptions, ...gicsActivityOptions])];
  const callingCode = `+${getCountryCallingCode(country)}`;
  const lateralDirection = (direction === "rtl" ? -1 : 1) * stepDirection;
  const panelOnLeft = direction === "ltr" ? step === 1 : step === 2;
  const panelPosition = panelOnLeft ? "left-0" : "right-0";
  const updateValue = (field: keyof KybValues, value: string) => {
    setValues((current) => ({ ...current, [field]: value }));
  };
  const submitStep = async () => {
    setPending(true);
    try {
      if (step === 1) {
        const result = await postJson<{ destination: string }>("/api/onboarding/company", {
          address: values.address,
          businessEmail: values.companyEmail,
          countryCode: country,
          legalId: values.legalId,
          name: values.companyName,
        });
        setKybStep(2);
        toast.success(t("notifications.companySaved"));
        router.replace(result.destination);
        return result;
      }

      const phoneDigits = values.phone.replace(/\D/g, "");
      const result = await postJson<{ destination: string }>("/api/onboarding/profile", {
        sector: values.activitySector
          ? {
              code: gicsCodeByName.get(values.activitySector) ?? "UNCLASSIFIED",
              labelSnapshot: values.activitySector,
              system: "GICS",
            }
          : null,
        sizeClass: values.companySize ? values.companySize.toUpperCase() : null,
        telephoneE164: phoneDigits ? `${callingCode}${phoneDigits}` : null,
      });
      toast.success(t("notifications.profileSaved"));
      router.replace(result.destination);
      return result;
    } catch (error) {
      toast.error(t(`apiErrors.${getApiErrorCode(error)}`));
      return null;
    } finally {
      setPending(false);
    }
  };

  useEffect(() => {
    setKybStep(step);
  }, [setKybStep, step]);

  const stepAnimation = {
    animate: { filter: "blur(0px)", opacity: 1, x: 0 },
    exit: {
      filter: reduceMotion ? "blur(0px)" : `blur(${animations.kybSteps.blurPx}px)`,
      opacity: 0,
      x: reduceMotion ? 0 : -lateralDirection * animations.kybSteps.offsetPx,
    },
    initial: {
      filter: reduceMotion ? "blur(0px)" : `blur(${animations.kybSteps.blurPx}px)`,
      opacity: 0,
      x: reduceMotion ? 0 : lateralDirection * animations.kybSteps.offsetPx,
    },
    transition: {
      duration: reduceMotion ? 0 : animations.kybSteps.durationSeconds,
      ease: animations.kybSteps.ease as [number, number, number, number],
    },
  };

  return (
    <form
      className="h-full w-full overflow-hidden"
      onSubmit={(event) => {
        event.preventDefault();
        void submitStep();
      }}
    >
      <FieldGroup className="relative h-full max-w-none">
        <AnimatePresence initial={false} mode="sync">
          {step === 1 ? (
            <motion.div
              className={`absolute inset-y-0 flex w-full flex-col justify-center gap-4 px-6 sm:px-8 md:w-[44%] lg:px-10 ${panelPosition}`}
              key="company-details"
              {...stepAnimation}
            >
              <div>
                <div className="flex items-center justify-between gap-4">
                  <p className="text-xs font-semibold uppercase tracking-[0.2em] text-black/45 dark:text-white/45">{t("auth.kyb.eyebrow")}</p>
                  <span className="shrink-0 text-xs font-semibold text-black/35 dark:text-white/35">{t("auth.kyb.step", { current: 1, total: 2 })}</span>
                </div>
                <h1 className="mt-3 text-4xl font-semibold tracking-tighter sm:text-5xl">{t("auth.kyb.title")}</h1>
                <p className="mt-3 leading-6 text-black/55 dark:text-white/60">{t("auth.kyb.description")}</p>
              </div>

              <Field>
                <FieldLabel htmlFor="kyb-company-name">{t("auth.kyb.companyName")}</FieldLabel>
                <Input
                  autoComplete="organization"
                  className="h-12 rounded-(--component-radius) border-black/12 bg-white/70 px-4 dark:border-white/12 dark:bg-white/6"
                  id="kyb-company-name"
                  name="companyName"
                  onChange={(event) => updateValue("companyName", event.target.value)}
                  placeholder={t("auth.kyb.companyNamePlaceholder")}
                  required
                  value={values.companyName}
                />
              </Field>

              <Field>
                <FieldLabel htmlFor="kyb-company-email">{t("auth.kyb.companyEmail")}</FieldLabel>
                <Input
                  autoComplete="email"
                  className="h-12 rounded-(--component-radius) border-black/12 bg-white/70 px-4 dark:border-white/12 dark:bg-white/6"
                  id="kyb-company-email"
                  name="companyEmail"
                  onChange={(event) => updateValue("companyEmail", event.target.value)}
                  placeholder={t("auth.common.emailPlaceholder")}
                  required
                  type="email"
                  value={values.companyEmail}
                />
              </Field>

              <div className="grid grid-cols-2 gap-4">
                <Field>
                  <FieldLabel htmlFor="kyb-legal-id">{t("auth.kyb.legalId")}</FieldLabel>
                  <Input
                    className="h-12 rounded-(--component-radius) border-black/12 bg-white/70 px-4 dark:border-white/12 dark:bg-white/6"
                    id="kyb-legal-id"
                    name="legalId"
                    onChange={(event) => updateValue("legalId", event.target.value)}
                    placeholder={t("auth.kyb.legalIdPlaceholder")}
                    required
                    value={values.legalId}
                  />
                </Field>

                <Field>
                  <FieldLabel>{t("auth.kyb.country")}</FieldLabel>
                  <GlideSelect
                    accentColor={isDark ? "#f5c451" : "#1d1d1b"}
                    align={direction === "rtl" ? "left" : "right"}
                    ariaLabel={t("auth.kyb.country")}
                    className="kyb-country-select"
                    emptyLabel={t("auth.kyb.countryEmpty")}
                    glideDuration={animations.select.glideDurationMs}
                    highlightColor={isDark ? "#3a3931" : "#f5c451"}
                    menuWidth={220}
                    onChange={(value) => setCountry(value as Country)}
                    options={countryOptions}
                    placement="bottom"
                    popDuration={animations.select.popDurationMs}
                    radius="var(--component-radius)"
                    searchable
                    searchPlaceholder={t("auth.kyb.countrySearch")}
                    showTags
                    size="md"
                    surfaceColor={isDark ? "#24241f" : "#fffdf8"}
                    textColor={isDark ? "#fffaf0" : "#1d1d1b"}
                    value={country}
                  />
                </Field>
              </div>

              <Field>
                <FieldLabel htmlFor="kyb-address">{t("auth.kyb.address")}</FieldLabel>
                <Input
                  autoComplete="street-address"
                  className="h-12 rounded-(--component-radius) border-black/12 bg-white/70 px-4 dark:border-white/12 dark:bg-white/6"
                  id="kyb-address"
                  name="address"
                  onChange={(event) => updateValue("address", event.target.value)}
                  placeholder={t("auth.kyb.addressPlaceholder")}
                  required
                  value={values.address}
                />
              </Field>

              <Button className="h-12 w-full bg-[#1d1d1b] font-semibold text-white hover:bg-[#30302d] dark:bg-[#f5c451] dark:text-[#1d1d1b] dark:hover:bg-[#ffd66e]" disabled={pending} type="submit">
                {t("auth.kyb.next")}
              </Button>
            </motion.div>
          ) : (
            <motion.div
              className={`absolute inset-y-0 flex w-full flex-col justify-center gap-5 px-6 sm:px-8 md:w-[44%] lg:px-10 ${panelPosition}`}
              key="company-profile"
              {...stepAnimation}
            >
              <div>
                <div className="flex items-center justify-between gap-4">
                  <p className="text-xs font-semibold uppercase tracking-[0.2em] text-black/45 dark:text-white/45">{t("auth.kyb.profileEyebrow")}</p>
                  <span className="shrink-0 text-xs font-semibold text-black/35 dark:text-white/35">{t("auth.kyb.step", { current: 2, total: 2 })}</span>
                </div>
                <h1 className="mt-4 text-4xl font-semibold tracking-tighter sm:text-5xl">{t("auth.kyb.profileTitle")}</h1>
                <p className="mt-4 leading-7 text-black/55 dark:text-white/60">{t("auth.kyb.profileDescription")}</p>
              </div>

              <Field>
                <FieldLabel>{t("auth.kyb.employeeCount.label")} <span className="text-black/40 dark:text-white/40">{t("auth.kyb.optional")}</span></FieldLabel>
                <GlideSelect
                  accentColor={isDark ? "#f5c451" : "#1d1d1b"}
                  align={direction === "rtl" ? "right" : "left"}
                  ariaLabel={t("auth.kyb.employeeCount.label")}
                  className="kyb-country-select"
                  glideDuration={animations.select.glideDurationMs}
                  highlightColor={isDark ? "#3a3931" : "#f5c451"}
                  menuWidth={250}
                  onChange={(value) => updateValue("companySize", value)}
                  options={employeeOptions}
                  placeholder={t("auth.kyb.employeeCount.placeholder")}
                  placement="bottom"
                  popDuration={animations.select.popDurationMs}
                  radius="var(--component-radius)"
                  showTags
                  size="md"
                  surfaceColor={isDark ? "#24241f" : "#fffdf8"}
                  textColor={isDark ? "#fffaf0" : "#1d1d1b"}
                  value={values.companySize}
                />
              </Field>

              <Field>
                <FieldLabel htmlFor="kyb-activity-sector">{t("auth.kyb.activitySector.label")} <span className="text-black/40 dark:text-white/40">{t("auth.kyb.optional")}</span></FieldLabel>
                <ActivitySectorAutocomplete
                  ariaLabel={t("auth.kyb.activitySector.label")}
                  id="kyb-activity-sector"
                  name="activitySector"
                  onChange={(value) => updateValue("activitySector", value)}
                  options={sectorOptions}
                  placeholder={t("auth.kyb.activitySector.placeholder")}
                  value={values.activitySector}
                />
              </Field>

              <Field>
                <FieldLabel htmlFor="kyb-phone">{t("auth.kyb.phoneNumber")} <span className="text-black/40 dark:text-white/40">{t("auth.kyb.optional")}</span></FieldLabel>
                <div className="flex h-12 overflow-hidden rounded-(--component-radius) border border-black/12 bg-white/70 focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/50 dark:border-white/12 dark:bg-white/6">
                  <span className="flex shrink-0 items-center border-e border-black/10 bg-black/4 px-3 text-sm font-semibold tabular-nums dark:border-white/10 dark:bg-white/6" id="kyb-phone-prefix">
                    {callingCode}
                  </span>
                  <Input
                    aria-describedby="kyb-phone-prefix"
                    autoComplete="tel-national"
                    className="h-full rounded-none border-0 bg-transparent px-3 shadow-none focus-visible:border-0 focus-visible:ring-0 dark:bg-transparent"
                    id="kyb-phone"
                    inputMode="tel"
                    name="phone"
                    onChange={(event) => updateValue("phone", event.target.value)}
                    placeholder={t("auth.kyb.phonePlaceholder")}
                    type="tel"
                    value={values.phone}
                  />
                </div>
              </Field>

              <Button className="h-12 w-full bg-[#1d1d1b] font-semibold text-white hover:bg-[#30302d] dark:bg-[#f5c451] dark:text-[#1d1d1b] dark:hover:bg-[#ffd66e]" disabled={pending} type="submit">
                {t("auth.kyb.submit")}
              </Button>
            </motion.div>
          )}
        </AnimatePresence>
      </FieldGroup>
    </form>
  );
}
