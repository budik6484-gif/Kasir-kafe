import { execFileSync } from "node:child_process";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
const dir = mkdtempSync(tmpdir() + "/kopikita-");
execFileSync("unzip", ["-q", "KopiKita.apk", "assets/*", "-d", dir]);
import { chromium } from "playwright";
import assert from "node:assert/strict";
const b = await chromium.launch({ executablePath: "/usr/bin/chromium" });
try {
  const page = await b.newPage({ viewport: { width: 360, height: 740 } });
  page.setDefaultTimeout(4000);
  await page.route("**/*", (r) =>
    r.fulfill({ path: dir + "/assets" + new URL(r.request().url()).pathname }),
  );
  await page.addInitScript(
    () =>
      (window.Kopi = {
        rotation: () => localStorage.rotation || "auto",
        rotate: (m) => (localStorage.rotation = m),
        user: () => "",
        storePhoto: (encoded) => "data:image/webp;base64," + encoded,
        save: (s) => {
          localStorage.state = s;
          return true;
        },
        load: () => localStorage.state || "null",
        exportCSV: (data) => (window.csv = data),
      }),
  );
  await page.goto("https://appassets.androidplatform.net/index.html");
  const click = (s) => page.getByText(s, { exact: true }).first().click();
  await click("Pengaturan");
  for (const [label, mode] of [
    ["Lanskap", "landscape"],
    ["Potret", "portrait"],
    ["Otomatis", "auto"],
  ]) {
    await click(label);
    assert.equal(await page.evaluate(() => localStorage.rotation), mode);
    await page.reload();
    await click("Pengaturan");
    assert.equal(
      await page.locator(".rotation [aria-pressed=true]").innerText(),
      label,
    );
  }
  await click("Kasir");
  await click("Buat menu pertama");
  await page.fill("[name=name]", "Latte Aren");
  await page.fill("[name=price]", "24000");
  await page.locator("input[type=file]").setInputFiles("public/menu/3.webp");
  await page.waitForSelector('.photo-picker img[src^="data:image/webp"]');
  await click("Simpan");
  await page.waitForSelector('.product img[src^="data:image/webp"]');
  await page.reload();
  await page.waitForSelector('.product img[src^="data:image/webp"]');
  await click("Latte Aren");
  await page.locator(".mobile").click();
  for (const [width, height] of [
    [740, 320],
    [640, 280],
    [800, 360],
    [360, 740],
    [844, 390],
  ]) {
    await page.setViewportSize({ width, height });
    await page.waitForFunction(
      () => document.querySelector(".basket").clientHeight > 70,
    );
    assert(
      await page.evaluate(
        () =>
          document.querySelector(".summary .full").getBoundingClientRect()
            .bottom <= innerHeight &&
          document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    assert((await page.locator(".basket").innerText()).includes("Latte Aren"));
  }
  await click("Bayar sekarang");
  await page.setViewportSize({ width: 390, height: 844 });
  await click("Uang pas");
  await click("Selesaikan pembayaran");
  await page.waitForSelector(".dialog h3");
  await page.reload();
  await click("Riwayat");
  await click("Unduh CSV");
  assert((await page.evaluate(() => window.csv)).includes("Tunai,24000"));
  await click("Menu");
  await page.getByText("Stok 9").waitFor();
  console.log("APK assets + simulated bridge OK");
} finally {
  await b.close();
}
