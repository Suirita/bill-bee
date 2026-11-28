export const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const PASSWORD_MIN_LENGTH = 8;
export const PASSWORD_MAX_LENGTH = 128;

export const PASSWORD_REQUIREMENTS = [
  { key: "minLength", pattern: new RegExp(`[\\s\\S]{${PASSWORD_MIN_LENGTH},}`) },
  { key: "number", pattern: /[0-9]/ },
  { key: "uppercase", pattern: /[A-Z]/ },
  { key: "special", pattern: /[!-/:-@[-`{-~]/ },
] as const;

export function isEmailFormatValid(value: string) {
  return EMAIL_PATTERN.test(value.trim());
}

export function satisfiesPasswordPolicy(value: string) {
  return value.length <= PASSWORD_MAX_LENGTH
    && PASSWORD_REQUIREMENTS.every(({ pattern }) => pattern.test(value));
}
