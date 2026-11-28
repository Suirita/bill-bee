import { expect, test, type Page } from "@playwright/test";

function captureBrowserErrors(page: Page) {
  const errors: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  page.on("pageerror", (error) => errors.push(error.message));
  return errors;
}

const publicPages = [
  { heading: /Create your account/i, path: "/signup" },
  { heading: /Welcome back/i, path: "/login" },
  { heading: /Reset your password/i, path: "/forgot-password" },
  { heading: /Secure your account/i, path: "/reset-password?challenge=smoke-test" },
  { heading: /Check your inbox/i, path: "/verify?challenge=smoke-test" },
] as const;

test.describe("frontend routes", () => {
  test("renders every public page without browser errors", async ({ page }) => {
    const browserErrors = captureBrowserErrors(page);

    const homeResponse = await page.goto("/");
    expect(homeResponse?.status()).toBeLessThan(400);
    await expect(page.locator("main")).toBeVisible();

    for (const publicPage of publicPages) {
      const response = await page.goto(publicPage.path);
      expect(response?.status(), publicPage.path).toBeLessThan(400);
      await expect(page.getByRole("heading", { name: publicPage.heading })).toBeVisible();
    }

    expect(browserErrors).toEqual([]);
  });

  test("keeps key pages within a mobile viewport", async ({ page }) => {
    await page.setViewportSize({ height: 844, width: 390 });

    for (const path of ["/", "/signup", "/login"]) {
      await page.goto(path);
      const horizontalOverflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(horizontalOverflow, `${path} horizontal overflow`).toBeLessThanOrEqual(1);
    }
  });

  test("redirects anonymous protected-route visits to sign in", async ({ page }) => {
    for (const path of ["/kyb", "/kyb?step=profile", "/plans", "/dashboard"]) {
      await page.goto(path);
      await expect(page).toHaveURL(/\/login$/);
      await expect(page.getByRole("heading", { name: /Welcome back/i })).toBeVisible();
    }
  });

  test("shows API errors and successes in styled swipe toasts", async ({ page }) => {
    const emailErrorMessage = "The email address is incorrect.";
    const passwordErrorMessage = "The password is incorrect.";
    const successMessage = "If an account uses that email, a reset code is on its way.";
    const email = `toast-${Date.now()}@example.com`;

    await page.goto("/login");
    const signInButton = page.getByRole("button", { name: "Sign in" });
    await expect(signInButton).toBeDisabled();
    await page.getByLabel("Email", { exact: true }).fill(email);
    await expect(signInButton).toBeDisabled();
    await page.getByLabel("Password", { exact: true }).fill("wrong");
    await expect(signInButton).toBeEnabled();
    await signInButton.click();

    const errorToast = page.locator(".bill-bee-toast--error").filter({ hasText: emailErrorMessage });
    await expect(errorToast).toBeVisible();
    await expect(errorToast).toHaveAttribute("data-inline", "true");
    await expect(page.locator("form").getByText(emailErrorMessage)).toHaveCount(0);

    const errorCard = errorToast.locator(".swipe-toast__card");
    await expect(errorCard).toHaveCSS("border-radius", "12px");
    await expect(errorCard).not.toHaveCSS("box-shadow", "none");

    const knownEmail = `known-${email}`;
    const registration = await page.request.post("/api/auth/register", {
      data: { email: knownEmail, password: "Correct1!" },
    });
    expect(registration.status()).toBe(201);
    const registrationPayload = await registration.json() as { data: { challengeId: string } };
    expect((await page.request.post("/api/auth/verify-email", {
      data: { challengeId: registrationPayload.data.challengeId, code: "420420" },
    })).status()).toBe(200);
    expect((await page.request.post("/api/auth/logout")).status()).toBe(200);

    await page.goto("/login");
    await page.getByLabel("Email", { exact: true }).fill(knownEmail);
    await page.getByLabel("Password", { exact: true }).fill("wrong");
    await page.getByRole("button", { name: "Sign in" }).click();

    const passwordToast = page.locator(".bill-bee-toast--error").filter({ hasText: passwordErrorMessage });
    await expect(passwordToast).toBeVisible();
    await expect(page.locator("form").getByText(passwordErrorMessage)).toHaveCount(0);

    await page.goto("/forgot-password");
    await page.getByLabel("Email", { exact: true }).fill(email);
    await page.getByRole("button", { name: "Send reset code" }).click();

    const successToast = page.locator(".bill-bee-toast--success").filter({ hasText: successMessage });
    await expect(successToast).toBeVisible();
    await expect(successToast.locator(".swipe-toast__card")).toHaveCSS("border-radius", "12px");
    await expect(page.locator("form").getByText(successMessage)).toHaveCount(0);
  });

  test("completes signup, verification, onboarding, and plan selection", async ({ page }) => {
    const unique = `${Date.now()}-${Math.random().toString(16).slice(2)}`;
    const email = `ui-${unique}@example.com`;
    const password = "Correct1!";
    await page.emulateMedia({ reducedMotion: "no-preference" });

    await page.goto("/signup");
    await page.getByLabel("Email", { exact: true }).fill(email);
    await page.getByLabel("Password", { exact: true }).fill(password);
    await page.getByLabel("Confirm password", { exact: true }).fill(password);
    await page.getByRole("button", { name: "Create account" }).click();

    await expect(page).toHaveURL(/\/verify\?challenge=/);
    const codeInput = page.getByLabel("Six-digit confirmation code");
    const codeRow = page.locator(".code-slots__row");
    await codeInput.fill("111111");
    await expect(page.locator(".bill-bee-toast--error").filter({ hasText: "That confirmation code is incorrect." })).toBeVisible();
    await expect(codeRow).toHaveAttribute("data-status", "error");
    await expect.poll(() => codeRow.evaluate((element) => {
      const transform = getComputedStyle(element).transform;
      return transform !== "none" && Math.abs(new DOMMatrixReadOnly(transform).m41) > 0.5;
    })).toBe(true);
    await expect(codeRow).toHaveAttribute("data-status", "idle");
    await page.emulateMedia({ reducedMotion: "reduce" });

    await codeInput.fill("420420");
    await expect(page).toHaveURL(/\/kyb$/, { timeout: 15_000 });

    await page.goto("/login");
    await expect(page).toHaveURL(/\/kyb$/);
    await page.goto("/plans");
    await expect(page).toHaveURL(/\/kyb$/);

    await page.getByLabel("Company name").fill(`Bill Bee E2E ${unique}`);
    await page.getByLabel("Company email").fill(`company-${unique}@example.com`);
    await page.getByLabel("Legal ID").fill(`E2E-${unique}`);
    await page.getByLabel("Business address").fill("1 Test Street, Casablanca");
    await page.getByRole("button", { name: "Continue" }).click();

    await expect(page).toHaveURL(/\/kyb\?step=profile$/);
    const profileStep = page
      .getByRole("heading", { name: "A little more about your company" })
      .locator("..")
      .locator("..");
    await expect(profileStep).toBeVisible();
    await expect(profileStep.getByRole("button", { name: "Back" })).toHaveCount(0);
    await page.goto("/kyb");
    await expect(page).toHaveURL(/\/kyb\?step=profile$/);
    await profileStep.getByRole("button", { name: "Continue" }).click();
    await expect(page).toHaveURL(/\/plans$/);

    await expect(page.getByRole("button", { name: "Back" })).toHaveCount(0);
    await page.goto("/kyb?step=profile");
    await expect(page).toHaveURL(/\/plans$/);

    const planCards = page.locator(".auth-plan-cards");
    await expect(planCards).toHaveCount(1);
    await planCards.getByRole("link", { name: "Choose Starter" }).click();
    await expect(page).toHaveURL(/\/dashboard$/);

    const sessionResponse = await page.request.get("/api/auth/session");
    expect(sessionResponse.status()).toBe(200);
    const dashboardResponse = await page.goto("/dashboard");
    expect(dashboardResponse?.status()).toBeLessThan(400);
    await expect(page).toHaveURL(/\/dashboard$/);
    await page.goto("/plans");
    await expect(page).toHaveURL(/\/dashboard$/);
    await page.goto("/signup");
    await expect(page).toHaveURL(/\/dashboard$/);
  });
});
