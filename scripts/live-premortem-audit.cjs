const fs = require("fs");
const path = require("path");
const { chromium } = require("playwright");

const outDir = path.join(__dirname, "..", "test-results", "2026-06-02-live-premortem");
fs.mkdirSync(outDir, { recursive: true });

async function runFlow(browser, name, viewport) {
  const page = await browser.newPage({ viewport });
  const kitRequests = [];

  await page.route("https://app.kit.com/**", (route) => {
    kitRequests.push(route.request().url());
    route.fulfill({ status: 204, body: "" });
  });

  await page.goto("https://go.nort.vip/workout-planner/?audit=20260602", {
    waitUntil: "networkidle",
  });

  const title = await page.title();
  const headerText = await page.locator("body").innerText();
  await page.screenshot({ path: path.join(outDir, `${name}-q1.png`), fullPage: true });

  const quiz = [];
  for (let i = 0; i < 9; i += 1) {
    await page.waitForTimeout(180);
    const question = await page.locator("h1").first().innerText().catch(() => null);
    const optionData = await page.locator("button").evaluateAll((buttons) =>
      buttons
        .map((button, index) => ({ index, text: button.innerText.trim() }))
        .filter(
          (button) =>
            button.text &&
            !/^(?:←\s*)?back$|^continue$|download|apply|start again/i.test(button.text),
        ),
    );
    const options = optionData.map((button) => button.text);

    quiz.push({
      step: i + 1,
      question,
      optionCount: options.length,
      options: options.slice(0, 8),
    });

    await page.locator("button").nth(optionData[0].index).click();
  }

  await page.getByPlaceholder("your name").fill("Audit");
  await page.getByPlaceholder("you@email.com").fill("audit@nort.vip");
  await page.getByRole("button", { name: /show my plan/i }).click();
  await page.waitForTimeout(1200);

  const resultText = await page.locator("body").innerText();
  await page.screenshot({ path: path.join(outDir, `${name}-result.png`), fullPage: true });

  await page.getByRole("button", { name: /download plan/i }).click().catch(() => {});
  await page.waitForTimeout(600);
  const modalText = await page.locator("body").innerText();
  await page.screenshot({ path: path.join(outDir, `${name}-pdf-modal.png`), fullPage: true });

  const logoBoxes = await page
    .locator("img,svg")
    .evaluateAll((els) =>
      els.slice(0, 5).map((el) => {
        const rect = el.getBoundingClientRect();
        return { tag: el.tagName, width: rect.width, height: rect.height };
      }),
    )
    .catch(() => []);

  return {
    name,
    title,
    viewport,
    headerHasBadText: headerText.includes("Muscle. Fat loss. Structure."),
    logoBoxes,
    quiz,
    result: {
      hasShare: /\bshare\b/i.test(resultText),
      hasChecklist: resultText.includes("Your next 24 hours"),
      hasSchedule: resultText.includes("Seven days. One clear plan."),
      hasApply:
        resultText.includes("Apply For 1:1 Coaching") ||
        resultText.includes("Apply Now") ||
        resultText.includes("Apply"),
      hasBadWaterAdvice: /drink water/i.test(resultText),
      textSample: resultText.slice(0, 1800),
    },
    pdf: {
      iframeCount: await page.locator("iframe").count(),
      modalHasDownload: /Download PDF/i.test(modalText),
    },
    kitRequestCount: kitRequests.length,
  };
}

(async () => {
  const browser = await chromium.launch({ headless: true });
  try {
    const desktop = await runFlow(browser, "desktop", { width: 1440, height: 1100 });
    const mobile = await runFlow(browser, "mobile", { width: 390, height: 844 });
    console.log(JSON.stringify({ desktop, mobile, outDir }, null, 2));
  } finally {
    await browser.close();
  }
})();
