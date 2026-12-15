import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  executablePath: process.env.CHROME || "/usr/bin/chromium",
});
try {
  const page = await browser.newPage();
  page.setDefaultTimeout(4500);
  page.on("pageerror", console.error);
  page.on("dialog", (d) => d.accept());
  const click = (s) => page.getByText(s, { exact: true }).first().click();
  const url = "https://offline.test/";
  const network = [];
  await page.route("**/*", (r) => {
    if (r.request().url() === url)
      return r.fulfill({
        path: "KopiKita-Laptop.html",
        contentType: "text/html",
      });
    network.push(r.request().url());
    return r.abort();
  });
  await page.goto(url);
  await click("Gunakan 14 menu awal");
  await click("Kasir");
  await page.waitForFunction(
    () =>
      document.images.length === 14 &&
      Array.from(document.images).every((i) => i.naturalWidth > 0),
  );
  for (const [width, height] of [
    [1366, 768],
    [1024, 768],
    [390, 844],
    [320, 640],
    [740, 360],
  ]) {
    await page.setViewportSize({ width, height });
    await page.screenshot({ path: "/tmp/shop" + width + ".png" });
    assert(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
      String(width),
    );
  }
  await page.setViewportSize({ width: 360, height: 760 });
  await click("Menu");
  await click("Es Kopi Susu");
  await page.screenshot({ path: "/tmp/form.png" });
  await page.locator("[type=file]").setInputFiles("public/menu/6.webp");
  await page.waitForSelector('.photo-picker img[src^="data:image/webp"]');
  await click("Simpan");
  await page.waitForSelector('.product img[src^="data:image/webp"]');
  await page.reload();
  await page.waitForSelector('.product img[src^="data:image/webp"]');
  await page.setViewportSize({ width: 1280, height: 820 });
  await click("Es Kopi Susu");
  await click("Bayar sekarang");
  await click("Uang pas");
  await click("Selesaikan pembayaran");
  await page.waitForSelector(".dialog h3");
  await page.reload();
  await click("Menu");
  await page.getByText("Stok 29").waitFor();
  assert.deepEqual(network, []);
  console.log("Laptop OK");
} finally {
  await browser.close();
}
