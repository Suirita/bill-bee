import "server-only";

import { z } from "zod";

export const companyDetailsSchema = z.object({
  address: z.string().trim().min(2).max(500),
  businessEmail: z.email().max(320).transform((value) => value.trim().toLowerCase()),
  countryCode: z.string().regex(/^[A-Z]{2}$/),
  legalId: z.string().trim().min(1).max(128),
  name: z.string().trim().min(2).max(200),
});

export const additionalCompanyDetailsSchema = z.object({
  sector: z.object({
    code: z.string().trim().min(1).max(32),
    labelSnapshot: z.string().trim().min(1).max(200),
    system: z.literal("GICS"),
  }).nullable().optional(),
  sizeClass: z.enum(["MICRO", "SMALL", "MEDIUM", "LARGE"]).nullable().optional(),
  telephoneE164: z.string().regex(/^\+[1-9]\d{6,14}$/).nullable().optional(),
});

export const planSelectionSchema = z.object({
  planCode: z.enum(["starter", "studio", "business"]),
});

export type CompanyDetailsInput = z.infer<typeof companyDetailsSchema>;
export type AdditionalCompanyDetailsInput = z.infer<typeof additionalCompanyDetailsSchema>;
export type PlanSelectionInput = z.infer<typeof planSelectionSchema>;
