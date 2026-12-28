import { test, expect } from "@playwright/test";
import { demo } from "../src/lib/demo";

test.beforeEach(async ({ page }) => {
  await page.route("**/api/v1/session", (route) =>
    route.fulfill({ json: { user: null, csrf: "a".repeat(64) } }),
  );
  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: "Vaelis Moonweaver" }),
  ).toBeVisible();
});

test("explores the sheet, spellbook, journal, and dice without pretending to save", async ({
  page,
}) => {
  await page.getByRole("button", { name: "Spells", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Your spellbook" }),
  ).toBeVisible();
  await page.getByLabel("Search spells").fill("magic missile");
  await page.getByText("Magic Missile", { exact: true }).first().click();
  await expect(page.getByRole("button", { name: "Cast spell" })).toBeVisible();
  await page.getByRole("button", { name: "Cast spell" }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(page.getByText("2 / 4 slots")).toBeVisible();
  await page.getByRole("button", { name: "Journal", exact: true }).click();
  await expect(page.getByLabel("Backstory")).toContainText("The stars");
  await page.getByRole("button", { name: "Roll dice", exact: true }).click();
  await expect(
    page.getByRole("status").filter({ hasText: "D20" }),
  ).toBeVisible();
});

test("renders a model and supports keyboard-accessible appearance changes", async ({
  page,
}) => {
  await expect(page.locator(".miniature canvas")).toBeVisible();
  await expect(page.getByText("Summoning your miniature…")).toHaveCount(0, {
    timeout: 15000,
  });
  await page
    .getByRole("button", { name: "Customize miniature", exact: true })
    .click();
  await page.getByLabel("Palette", { exact: true }).selectOption("ember");
  await page.getByLabel("Accessory", { exact: true }).selectOption("sword");
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await page.getByRole("button", { name: "Rotate miniature left" }).click();
});

test("mobile sheet has no horizontal overflow", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(
    page.getByRole("heading", { name: "Vaelis Moonweaver" }),
  ).toBeVisible();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true);
  await page.getByRole("button", { name: "Inventory", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Tools of the journey" }),
  ).toBeVisible();
});

test("missing models have a visible fallback and the sheet remains usable", async ({
  page,
}) => {
  await page.route("**/models/**", (route) => route.abort());
  await page.reload();
  await expect(page.getByText("Portrait mode")).toBeVisible();
  await page.getByRole("button", { name: "Journal", exact: true }).click();
  await expect(page.getByLabel("Adventure notes")).toBeVisible();
});

test("WebGL unavailable and reduced motion do not block the sheet", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (
      type: string,
      ...args: unknown[]
    ) {
      if (type.startsWith("webgl")) return null;
      return Reflect.apply(original, this, [type, ...args]);
    } as typeof original;
  });
  await page.reload();
  await expect(page.getByText("Portrait mode")).toBeVisible();
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(page.getByLabel("Email address")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
});

test("preview damage and healing update the sheet without account requests", async ({
  page,
}) => {
  let commands = 0;
  await page.route("**/api/v1/characters/**", (route) => {
    commands++;
    return route.abort();
  });
  await page.getByLabel("Damage or healing amount").fill("4");
  await page.getByRole("button", { name: "Damage", exact: true }).click();
  await expect(page.locator(".hp-value strong")).toHaveText("16");
  await page.getByRole("button", { name: "Heal", exact: true }).click();
  await expect(page.locator(".hp-value strong")).toHaveText("20");
  expect(commands).toBe(0);
  await expect(
    page.getByText("Interactive preview · changes are temporary."),
  ).toBeVisible();
});

test("creates a temporary character through the guided flow", async ({
  page,
}) => {
  await page
    .getByRole("button", { name: "Create your character", exact: true })
    .click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Character name").fill("Lyra Starfall");
  await dialog
    .locator(".form-grid > label")
    .filter({ hasText: "Species" })
    .locator("select")
    .selectOption({ label: "Human" });
  await expect(dialog.getByLabel("Species skill")).toBeVisible();
  await dialog.getByLabel("Species skill").selectOption("Perception");
  await dialog
    .locator(".species-choice-grid > label")
    .filter({ hasText: "Size" })
    .locator("select")
    .selectOption("medium");
  await dialog.getByLabel("Versatile Origin feat").selectOption("alert");
  await dialog.getByRole("button", { name: "Continue", exact: true }).click();
  await dialog.getByRole("button", { name: "Continue", exact: true }).click();
  await dialog.getByRole("button", { name: "Continue", exact: true }).click();
  await dialog
    .getByRole("button", { name: "Create character", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: "Lyra Starfall" }),
  ).toBeVisible();
  await expect(page.locator(".hp-value strong")).toHaveText("8");
  await page.getByRole("button", { name: "Inventory", exact: true }).click();
  await expect(page.getByText("Quarterstaff", { exact: true })).toBeVisible();
  await expect(page.getByText("8 GP")).toBeVisible();
});

test("offers validated Fighter and Rogue training choices", async ({
  page,
}) => {
  await page
    .getByRole("button", { name: "Create your character", exact: true })
    .click();
  const dialog = page.getByRole("dialog");
  const classSelect = dialog
    .locator(".form-grid > label")
    .filter({ hasText: "Class" })
    .locator("select");

  await classSelect.selectOption("fighter");
  await dialog.getByRole("button", { name: "Proficiencies" }).click();
  await expect(dialog.getByLabel("Fighting Style")).toBeVisible();
  await dialog.getByLabel("Fighting Style").selectOption("archery");

  await dialog.getByRole("button", { name: "Identity" }).click();
  await classSelect.selectOption("rogue");
  await dialog.getByRole("button", { name: "Proficiencies" }).click();
  await expect(dialog.getByText("Expertise", { exact: true })).toBeVisible();
  await expect(
    dialog.locator(".training-choice input[type=checkbox]:checked"),
  ).toHaveCount(2);
});

test("records the SRD subclass when advancing to level 3", async ({ page }) => {
  await page
    .getByRole("button", { name: "Create your character", exact: true })
    .click();
  const creator = page.getByRole("dialog");
  await creator.getByLabel("Character name").fill("Elara Voss");
  await creator.getByRole("button", { name: "Continue", exact: true }).click();
  await creator.getByRole("button", { name: "Continue", exact: true }).click();
  await creator.getByRole("button", { name: "Continue", exact: true }).click();
  await creator
    .getByRole("button", { name: "Create character", exact: true })
    .click();

  await page.getByRole("button", { name: "Level up", exact: true }).click();
  const advance = page.getByRole("button", {
    name: "Advance to level 2",
    exact: true,
  });
  // Wizard Scholar grants Expertise in one listed skill at level 2.
  await expect(page.getByText("Expertise", { exact: true })).toBeVisible();
  await expect(advance).toBeDisabled();
  await page
    .getByRole("dialog")
    .locator(".training-choice input[type=checkbox]")
    .first()
    .check();
  await advance.click();
  await expect(page.getByText("Wizard 2", { exact: true })).toBeVisible();

  await page.getByRole("button", { name: "Level up", exact: true }).click();
  await expect(page.getByLabel("Subclass path")).toHaveValue("evoker");
  await page
    .getByRole("button", { name: "Advance to level 3", exact: true })
    .click();
  await expect(page.locator(".meta-badge")).toHaveText("Evoker");
});

test("a Paladin can take Blessed Warrior cantrips instead of a feat", async ({
  page,
}) => {
  await page
    .getByRole("button", { name: "Create your character", exact: true })
    .click();
  const creator = page.getByRole("dialog");
  await creator.getByLabel("Character name").fill("Seren Vale");
  await creator
    .locator(".form-grid > label")
    .filter({ hasText: "Class" })
    .locator("select")
    .selectOption("paladin");
  await creator.getByRole("button", { name: "Continue", exact: true }).click();
  await creator.getByRole("button", { name: "Continue", exact: true }).click();
  await creator.getByRole("button", { name: "Continue", exact: true }).click();
  await creator
    .getByRole("button", { name: "Create character", exact: true })
    .click();

  await page.getByRole("button", { name: "Level up", exact: true }).click();
  const dialog = page.getByRole("dialog");
  const advance = dialog.getByRole("button", {
    name: "Advance to level 2",
    exact: true,
  });
  await dialog.getByLabel("Fighting Style").selectOption("blessed-warrior");
  await expect(advance).toBeDisabled();
  const cantrips = dialog.locator(".training-choice .choice-grid input");
  await cantrips.nth(0).check();
  await cantrips.nth(1).check();
  await expect(cantrips.nth(2)).toBeDisabled();
  await advance.click();

  await expect(page.getByText("Paladin 2", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Spells", exact: true }).click();
  await expect(page.getByText(/Cantrip · Blessed Warrior/)).toHaveCount(2);
});

test("existing level 3 characters confirm a missing subclass", async ({
  page,
}) => {
  const id = "ac568c92-3d44-4ca4-bdb0-1e4b9c0cf95d";
  const incomplete = structuredClone(demo);
  incomplete.id = id;
  incomplete.userId = "player";
  incomplete.advancements[1]!.subclassId = undefined;
  incomplete.derived.features = incomplete.derived.features.filter(
    (feature) => feature.name !== "Evoker",
  );
  const completed = structuredClone(incomplete);
  completed.revision = 1;
  completed.advancements[1]!.subclassId = "evoker";

  await page.unroute("**/api/v1/session");
  await page.route("**/api/v1/session", (route) =>
    route.fulfill({
      json: {
        user: { id: "player", username: "Elara", email: "elara@example.test" },
        csrf: "a".repeat(64),
      },
    }),
  );
  await page.route(`**/api/v1/characters/${id}/commands`, async (route) => {
    const body = route.request().postDataJSON();
    expect(body.command).toEqual({ type: "subclass", subclassId: "evoker" });
    await route.fulfill({ json: completed });
  });
  await page.route(`**/api/v1/characters/${id}`, (route) =>
    route.fulfill({ json: incomplete }),
  );
  await page.route("**/api/v1/characters", (route) =>
    route.fulfill({ json: { characters: [incomplete] } }),
  );
  await page.reload();

  await expect(page.getByLabel("Subclass required")).toBeVisible();
  await page
    .getByRole("button", { name: "Choose Evoker", exact: true })
    .click();
  await expect(page.getByLabel("Subclass required")).toHaveCount(0);
  await expect(page.locator(".meta-badge")).toHaveText("Evoker");
});

test("reading text scales with the viewport and stays readable on mobile", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const small = await page
    .locator(".skill-row")
    .first()
    .evaluate((el) => parseFloat(getComputedStyle(el).fontSize));
  expect(small).toBeGreaterThanOrEqual(14);
  await page.setViewportSize({ width: 1920, height: 1080 });
  const large = await page
    .locator(".skill-row")
    .first()
    .evaluate((el) => parseFloat(getComputedStyle(el).fontSize));
  expect(large).toBeGreaterThan(small);
});

test("tracks exhaustion and recorded death saves during manual play", async ({
  page,
}) => {
  await page.getByLabel("Exhaustion level").selectOption("2");
  await expect(page.getByLabel("Exhaustion level")).toHaveValue("2");
  await page.getByLabel("Damage or healing amount").fill("20");
  await page.getByRole("button", { name: "Damage", exact: true }).click();
  await expect(page.locator(".hp-value strong")).toHaveText("0");
  await page.getByLabel("Death save roll").fill("1");
  await page.getByRole("button", { name: "Record death save" }).click();
  await expect(page.getByText("0 successes · 2 failures")).toBeVisible();
  await page.getByLabel("Death save roll").fill("20");
  await page.getByRole("button", { name: "Record death save" }).click();
  await expect(page.locator(".hp-value strong")).toHaveText("1");
  await expect(page.getByLabel("Death save roll")).toHaveCount(0);
});

test("edits quantities and coin before saving inventory", async ({ page }) => {
  await page.getByRole("button", { name: "Inventory", exact: true }).click();
  await page.getByLabel("Add equipment").selectOption({ label: "Longsword" });
  await page.getByLabel("Gold pieces").fill("42");
  await page.getByLabel("Longsword quantity").fill("2");
  await expect(page.getByText("Inventory has unsaved changes.")).toBeVisible();
  await page.getByRole("button", { name: "Save inventory" }).click();
  await expect(page.getByText("42 GP")).toBeVisible();
  await expect(page.getByLabel("Longsword quantity")).toHaveValue("2");
  await expect(page.getByText("Inventory has unsaved changes.")).toHaveCount(0);
});
