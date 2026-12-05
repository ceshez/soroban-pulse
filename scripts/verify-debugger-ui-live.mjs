// Playwright CLI --filename consumes this file as a function expression.
async (page) => {
  await page.goto("http://localhost:3000/debugger?network=testnet");
  await page.getByRole("button", { name: "Network: Testnet" }).waitFor();
  const results = [];
  const requestLog = [];
  const track = (request) => {
    if (request.url().includes("/api/inspect"))
      requestLog.push(request.postDataJSON());
  };
  page.on("request", track);
  const run = async (name, action) => {
    await page.waitForTimeout(1200);
    const response = page.waitForResponse((r) =>
      r.url().includes("/api/inspect"),
    );
    await action();
    let responseValue = await response;
    let data = await responseValue.json();
    for (let retry = 0; responseValue.status() === 502 && retry < 2; retry++) {
      await page.waitForTimeout(1500 * (retry + 1));
      const again = page.waitForResponse((r) =>
        r.url().includes("/api/inspect"),
      );
      await action();
      responseValue = await again;
      data = await responseValue.json();
    }
    if (responseValue.status() !== 200)
      throw new Error(name + ": " + JSON.stringify(data));
    await page
      .getByRole("heading", {
        name:
          data.result.outcome === "success"
            ? "Execution succeeded"
            : "Execution failed",
        exact: true,
      })
      .waitFor();
    results.push({
      name,
      status: responseValue.status(),
      network: data.result.network,
      origin: data.result.origin,
      ledger: data.result.observedLedger,
      outcome: data.result.outcome,
      diagnostic: data.result.diagnostic.category,
      authMode: data.result.authMode,
      auth: data.result.authorizations.entries.map((a) => ({
        address: a.address,
        status: a.status,
        scope: a.validationScope,
      })),
      calls: data.result.calls.mode,
      footprint: data.result.footprint.count,
      ram: data.result.resources.ram.value,
    });
    return data.result;
  };
  await page.setViewportSize({ width: 1366, height: 768 });
  const failure = await run("testnet-auth-failure", () =>
    page
      .getByRole("button", {
        name: "Auth failure · live simulation",
        exact: true,
      })
      .click(),
  );
  if (failure.diagnostic.category !== "auth" || failure.authMode !== "enforce")
    throw new Error("Wrong failure classification");
  await page.screenshot({
    path: "output/playwright/m1-08-auth-failure-desktop.png",
  });
  const desktop = await page.evaluate(() => ({
    scrollY,
    width: document.documentElement.clientWidth,
    fullWidth: document.documentElement.scrollWidth,
    diagnosisTop: [...document.querySelectorAll("section")]
      .find((e) => e.getAttribute("role") === "status")
      .getBoundingClientRect().top,
  }));
  const recorded = await run("testnet-record", () =>
    page
      .getByRole("button", {
        name: "Discover auth · live (record)",
        exact: true,
      })
      .click(),
  );
  if (recorded.authorizations.entries.some((a) => a.status === "signed"))
    throw new Error("Record claimed signed");
  const authCard = page
    .locator("section")
    .filter({
      has: page.getByRole("heading", { name: "Authorization", exact: true }),
    });
  await authCard.locator("details > summary").first().click();
  await page.screenshot({ path: "output/playwright/m1-08-record-auth.png" });
  await page.getByRole("button", { name: "Network: Testnet" }).click();
  await page.getByRole("option", { name: "Mainnet", exact: true }).click();
  await run("mainnet-auth-failure", () =>
    page
      .getByRole("button", {
        name: "Auth failure · live simulation",
        exact: true,
      })
      .click(),
  );
  await run("mainnet-record", () =>
    page
      .getByRole("button", {
        name: "Discover auth · live (record)",
        exact: true,
      })
      .click(),
  );
  await page.getByRole("button", { name: "Network: Mainnet" }).click();
  await page.getByRole("option", { name: "Testnet", exact: true }).click();
  await page
    .getByRole("tab", { name: "Transaction hash", exact: true })
    .click();
  await page
    .getByRole("textbox", { name: "Transaction hash", exact: true })
    .fill("db8e873f5df827bd507c4a353e65ff78e5be814519d15c1162bdc2081c55fefe");
  const before = requestLog.length;
  await run("testnet-history", () =>
    page
      .getByRole("button", { name: "Look up transaction", exact: true })
      .click(),
  );
  await page.waitForTimeout(600);
  if (
    requestLog.length !== before + 1 ||
    requestLog.at(-1).action !== "history"
  )
    throw new Error("Hash lookup resimulated");
  await run("explicit-current-simulation", () =>
    page
      .getByRole("button", {
        name: "Simulate against current state",
        exact: true,
      })
      .click(),
  );
  if (
    !(await page
      .getByRole("button", { name: /^Recorded transaction · Ledger/ })
      .count()) ||
    !(await page
      .getByRole("button", { name: /^Current simulation · Ledger/ })
      .count())
  )
    throw new Error("Lost one report");
  await page
    .getByRole("button", { name: /^Recorded transaction · Ledger/ })
    .click();
  await page
    .getByRole("button", { name: /^Current simulation · Ledger/ })
    .click();
  await page.screenshot({
    path: "output/playwright/m1-08-history-and-simulation.png",
  });
  page.off("request", track);
  return {
    results,
    desktop,
    actions: requestLog.map((r) => ({
      network: r.network,
      action: r.action,
      authMode: r.authMode,
    })),
    hashLookup:
      "One history request; simulation only after explicit button; both reports retained",
  };
}
