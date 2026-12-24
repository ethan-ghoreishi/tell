const { chromium, webkit } = require("playwright");
const assert = require("node:assert/strict");
async function run() {
  const local = process.env.TELL_CHROMIUM_ONLY;
  const server = await (
    await import("vite")
  ).preview({ preview: { host: "127.0.0.1" } });
  const url = server.resolvedUrls.local[0];
  try {
    for (const engine of local ? [chromium] : [chromium, webkit]) {
      const browser = await engine.launch(
        local ? { executablePath: local } : {},
      );
      try {
        for (const [width, height] of [
          [375, 667],
          [390, 844],
          [1024, 800],
        ]) {
          const page = await browser.newPage({
            viewport: { width, height },
            colorScheme: width === 390 ? "dark" : "light",
          });
          page.setDefaultTimeout(3500);
          const errors = [];
          page.on("pageerror", (e) => errors.push(e));
          const click = async (text) => {
            await page.getByText(text, { exact: true }).first().click();
            assert(
              await page.evaluate(
                () => document.documentElement.scrollWidth <= innerWidth,
              ),
            );
          };
          const add = async (title) => {
            await page.locator("[name=title]").fill(title);
            await click("Add");
          };
          await page.goto(url);
          if (engine === chromium) {
            await page.evaluate(() =>
              navigator.serviceWorker.ready.then(() => true),
            );
            await page.reload();
            await page.context().setOffline(true);
            await page.reload();
          }
          assert.ok(
            (await page.getByText("Add", { exact: true }).boundingBox())
              .height < 60,
          );
          await add("Replace headphones?");
          await click("Make a decision");
          await page.locator("[name=text]").fill("Keep them");
          await page.reload();
          assert.equal(
            await page.locator("[name=text]").inputValue(),
            "Keep them",
          );
          await page.locator("[name=condition]").fill("Pads unavailable");
          await click("Save decision");
          await add("replace headphones");
          await click("Reopen decision");
          await click("Wait for something");
          await page.locator("[name=condition]").fill("Hear from supplier");
          await click("Set aside");
          await click("Waiting");
          await click("Replace headphones?");
          await click("Decide now");
          await click("Let it go");
          await click("Undo");
          await add("Book a train?");
          await click("‹ Home");
          if (local)
            await page.screenshot({ path: "/tmp/tell" + width + ".png" });
          await click("Data");
          const file = page.waitForEvent("download");
          await click("Download decisions");
          const path = await (await file).path();
          await page.locator("#restore").setInputFiles(path);
          await click("Replace decisions");
          await page.getByText("Backup restored").waitFor();
          assert.deepEqual(errors, []);
          console.log(engine.name(), width, "passed");
          await page.close();
        }
      } finally {
        await browser.close();
      }
    }
  } finally {
    await server?.close();
  }
}
run().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
