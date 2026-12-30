import { expect, test } from "@playwright/test";

test("filter, save tools and keep local view preferences", async ({ page }) => {
  await page.goto("/");
  const catalog = page.locator("#tools");
  const tiles = catalog.locator(".tool-card");
  await catalog.getByRole("button", { name: "Images", exact: true }).click();
  await expect(tiles).toHaveCount(2);
  await catalog.getByRole("switch", { name: "Favorite Image Editor", checked: false }).click();
  await catalog.getByRole("button", { name: "List view" }).click();
  await page.reload();
  await expect(catalog).toHaveAttribute("data-view", "list");
  await catalog.getByRole("button", { name: "Favorites", exact: true }).click();
  await expect(tiles).toHaveCount(1);
  await expect(tiles.first()).toHaveAccessibleName("Image Editor");
  await catalog.getByRole("switch", { name: "Favorite Image Editor", checked: true }).click();
  await expect(catalog.getByText("No favorites yet")).toBeVisible();
  await catalog.getByRole("button", { name: "View all tools" }).click();
  await expect(tiles).toHaveCount(19);
});

test("keyboard search can find Thai aliases, clear results and launch a tool", async ({ page }) => {
  await page.goto("/");
  const input = page.getByRole("textbox", { name: "What do you want to do?" });
  await page.getByRole("button", { name: "List view" }).click();
  await page.keyboard.press("Control+k");
  await expect(input).toBeFocused();
  await input.fill("unknown-tool");
  await expect(page.getByText("No matching tools")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(input).toHaveValue("");
  await input.fill("รวมไฟล์ pdf");
  await expect(page.locator("#tools .tool-card")).toHaveCount(1);
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/tools\/merge-pdf$/);
  await expect(page.getByRole("heading", { name: "Merge PDF" })).toBeVisible();
});

test("search includes QR, and the selected theme and language follow the tool", async ({ page }) => {
  await page.goto("/");
  await page.getByLabel("Theme").selectOption("dark");
  await page.getByRole("button", { name: "TH", exact: true }).click();
  await page.getByRole("textbox").fill("wifi");
  await page.getByRole("button", { name: "สร้าง QR Code", exact: true }).click();
  await expect(page).toHaveURL(/\/qr$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("สร้าง QR Code");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
});

test("on a phone the file picker explains that files stay local", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto("/");
  const picker = page.getByRole("region", { name: /Drop\. Edit\. Done\./ });
  await expect(picker.getByText("No uploads needed")).toBeInViewport();
  await page.getByRole("button", { name: "TH", exact: true }).click();
  await expect(page.getByText("ไม่ต้องอัปโหลดไฟล์ขึ้นเซิร์ฟเวอร์")).toBeInViewport();
});

test("dropping another file on a queue row adds it to the selection", async ({ page }) => {
  await page.goto("/");
  const data = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAgAAAAICAIAAABLbSncAAAAFElEQVR4nGOsOLGAARtgwio6aCUAei8B8F0+AyAAAAAASUVORK5CYII=", "base64");
  await page.locator('input[type="file"]').setInputFiles({ name: "first.png", mimeType: "image/png", buffer: data });
  const rows = page.getByTestId("file-queue").locator(".queue-row");
  await rows.first().evaluate((row, bytes) => {
    const dataTransfer = new DataTransfer();
    dataTransfer.items.add(new File([new Uint8Array(bytes)], "second.png", { type: "image/png" }));
    for (const type of ["dragover", "drop"]) {
      row.dispatchEvent(new DragEvent(type, { bubbles: true, cancelable: true, dataTransfer }));
    }
  }, [...data]);
  await expect(rows).toHaveCount(2);
  await expect(rows.nth(1)).toContainText("second.png");
  await expect(page.locator(".drag-overlay")).toHaveCount(0);
});
