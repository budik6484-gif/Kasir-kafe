import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  executablePath: process.env.CHROME || "/usr/bin/chromium",
});
try {
  const page = await browser.newPage();
  page.setDefaultTimeout(3500);
  page.on("pageerror", console.error);
  const click = (text) => page.getByText(text, { exact: true }).first().click();
  await page.goto("http://localhost:3000");
  page.on("dialog", (d) => d.accept());
  await click("Gunakan 14 menu awal");
  await click("Kasir");
  await page.waitForSelector("article");
  for (const width of [1360, 1024, 390]) {
    await page.setViewportSize({ width, height: 850 });
    await page.screenshot({ path: "/tmp/kafe" + width + ".png" });
    assert(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
  }
  await click("Es Kopi Susu");
  await page.locator(".mobile").click();
  await click("Diskon");
  await page.fill("[name=discount]", "10");
  await click("Simpan");
  await click("Bayar sekarang");
  await click("Uang pas");
  await click("Selesaikan pembayaran");
  await page.waitForSelector(".dialog h3");
  assert((await page.locator(".dialog").innerText()).includes("Rp19.800"));
  await page.reload();
  await click("Menu");
  await page.getByText("Stok 29").waitFor();
  await click("Pengaturan");
  for (const name of ["Matcha", "Lavender", "Blueberry", "Karamel", "Sakura"])
    await click(name);
  await click("Laporan");
  await page.getByText("Rp19.800 · 1 transaksi").waitFor();
  assert.equal(
    (
      await page.request.post("http://localhost:3000/api/state", { data: {} })
    ).status(),
    401,
  );
  console.log("OK");
} finally {
  await browser.close();
}
