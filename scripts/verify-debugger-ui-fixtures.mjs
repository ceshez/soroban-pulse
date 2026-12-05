// Playwright CLI --filename consumes this file as a function expression.
async (page) => {
  await page.unroute("**/api/inspect");
  await page.setViewportSize({ width: 1366, height: 768 });
  await page.goto("http://localhost:3000/debugger?network=testnet");
  await page.getByRole("button", { name: "Network: Testnet" }).waitFor();
  let baseData;
  for (let attempt = 0; attempt < 3; attempt++) {
    if (attempt) await page.waitForTimeout(1200 * attempt);
    const baseResponse = page.waitForResponse((r) =>
      r.url().includes("/api/inspect"),
    );
    await page
      .getByRole("button", { name: "Discover auth · live (record)" })
      .click();
    baseData = await (await baseResponse).json();
    if (baseData.result?.authorizations.entries.length) break;
  }
  if (!baseData.result?.authorizations.entries.length)
    throw new Error(
      "Live base report unavailable: " + JSON.stringify(baseData),
    );
  await page
    .getByRole("combobox", { name: "Simulation authorization" })
    .selectOption("enforce");
  const base = baseData.result;
  const complete = structuredClone(base);
  complete.authMode = "enforce";
  complete.diagnostic.explanation =
    "Controlled UI fixture. These signatures and nested calls are rendering samples, not a chain execution.";
  complete.diagnostic.action =
    "Inspect the sample evidence; do not treat this fixture as a verified transaction.";
  const invocation = structuredClone(base.authorizations.entries[0].invocation);
  invocation.children = [
    { ...structuredClone(invocation), function: "nested_auth", children: [] },
  ];
  const auth = base.authorizations.entries[0];
  complete.authorizations.entries = [
    {
      ...structuredClone(auth),
      status: "signed",
      validationScope: "simulation",
      evidence:
        "Controlled fixture: G authentication evidence is supplied by the report.",
      validationEvidence: {
        source: "controlled_ui_fixture",
        nonceEntryXdr: "controlled-fixture-only",
      },
      invocation,
    },
    {
      ...structuredClone(auth),
      address: invocation.contract,
      status: "signed",
      validationScope: "simulation",
      evidence:
        "Controlled fixture: C authorization is validated by a contract, not Ed25519 envelope signatures.",
      validationEvidence: {
        source: "controlled_ui_fixture",
        nonceEntryXdr: "controlled-fixture-only",
      },
      invocation,
    },
    {
      ...structuredClone(auth),
      status: "missing_signature",
      validationScope: "unverified",
      invocation,
    },
    {
      ...structuredClone(auth),
      status: "unavailable",
      validationScope: "unverified",
      evidence: "Controlled fixture: no validation evidence supplied.",
      invocation,
    },
  ];
  const call = base.calls.nodes[0];
  complete.calls = {
    mode: "tree",
    unavailableReason: null,
    nodes: [
      {
        ...structuredClone(call),
        id: "root",
        function: "root_call",
        parentId: null,
        children: ["child"],
      },
      {
        ...structuredClone(call),
        id: "child",
        function: "nested_call",
        parentId: "root",
        children: [],
        arguments: [{ entries: [["amount", "9007199254740993"]] }],
      },
    ],
  };
  complete.resources.fees.inclusion.value = "100";
  complete.resources.fees.resource.value = "9007199254740993000";
  complete.resources.fees.total.value = "9007199254740993100";
  let fixture = complete;
  let delay = false,
    release,
    started,
    gate;
  let responseStatus = 200;
  const handler = async (route) => {
    if (delay) {
      started();
      await gate;
    }
    await route
      .fulfill({
        status: responseStatus,
        json:
          responseStatus === 200
            ? { result: fixture }
            : {
                code: "rpc_unavailable",
                message: "Controlled RPC failure. Retry the inspection.",
              },
      })
      .catch(() => {});
  };
  await page.route("**/api/inspect", handler);
  const show = async () => {
    const response = page.waitForResponse((r) =>
      r.url().includes("/api/inspect"),
    );
    await page
      .getByRole("button", { name: "Simulate transaction", exact: true })
      .click();
    await response;
    await page
      .getByRole("heading", {
        name:
          fixture.outcome === "success"
            ? "Execution succeeded"
            : "Execution failed",
        exact: true,
      })
      .waitFor();
  };
  await show();
  const authCard = page.locator("section").filter({
    has: page.getByRole("heading", { name: "Authorization", exact: true }),
  });
  const authSummaries = authCard.locator(":scope > details > summary");
  await authSummaries.first().focus();
  await page.keyboard.press("Enter");
  if (
    !(await authCard
      .locator(":scope > details")
      .first()
      .getAttribute("open")) &&
    (await authCard
      .locator(":scope > details")
      .first()
      .evaluate((e) => !e.open))
  )
    throw new Error("Keyboard expansion failed");
  const colors = await authSummaries
    .locator('span[class*="status"]')
    .evaluateAll((elements) =>
      elements.map((e) => ({
        text: e.textContent,
        color: getComputedStyle(e).color,
        background: getComputedStyle(e).backgroundColor,
      })),
    );
  if (
    colors.filter((c) => c.text.includes("Signed")).length !== 2 ||
    !colors.some((c) => c.text.includes("Missing signature"))
  )
    throw new Error("Auth badges incomplete");
  await authCard.getByText("approve", { exact: true }).first().click();
  if (
    !(await authCard
      .getByText("nested_auth", { exact: true })
      .first()
      .isVisible())
  )
    throw new Error("Authorized child missing");
  const calls = page.locator("section").filter({
    has: page.getByRole("heading", { name: "Observed calls", exact: true }),
  });
  await calls.getByText("root_call", { exact: true }).click();
  await calls.getByText("nested_call", { exact: true }).click();
  await calls.getByText("Decoded arguments", { exact: true }).last().click();
  if (!(await calls.getByText(/9007199254740993/).count()))
    throw new Error("Argument precision lost");
  await calls
    .getByRole("button", { name: "Copy Decoded arguments", exact: true })
    .last()
    .click();
  await calls.getByText("Copied", { exact: true }).waitFor();
  const resources = page.locator("section").filter({
    has: page.getByRole("heading", { name: "Resources", exact: true }),
  });
  if (
    !(await resources
      .getByText("900719925474.0993100 XLM", { exact: true })
      .count())
  )
    throw new Error("XLM precision lost");
  if (await page.getByRole("progressbar").count())
    throw new Error("Invented CPU/RAM usage");
  if (
    !(await resources
      .getByRole("img", { name: /Estimated fee composition/ })
      .count())
  )
    throw new Error("Fee composition missing");
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.screenshot({
    path: "output/playwright/m1-08-complete-fixture.png",
    fullPage: true,
  });
  const contrast = await page.evaluate(() => {
    const luminance = (rgb) =>
      rgb
        .match(/[\d.]+/g)
        .slice(0, 3)
        .map(Number)
        .map((v) => v / 255)
        .map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
        .reduce((s, v, i) => s + v * [0.2126, 0.7152, 0.0722][i], 0);
    return [...document.querySelectorAll('span[class*="status"]')].map((e) => {
      const s = getComputedStyle(e),
        a = luminance(s.color),
        b = luminance(s.backgroundColor);
      return {
        text: e.textContent,
        ratio: (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05),
      };
    });
  });
  if (contrast.some((item) => item.ratio < 4.5))
    throw new Error("Badge contrast below 4.5");
  await page.setViewportSize({ width: 360, height: 800 });
  const mobile = await page.evaluate(() => ({
    width: document.documentElement.clientWidth,
    fullWidth: document.documentElement.scrollWidth,
  }));
  if (mobile.width !== mobile.fullWidth) throw new Error("Mobile overflow");
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.screenshot({
    path: "output/playwright/m1-08-mobile-fixture.png",
    fullPage: true,
  });
  await page.setViewportSize({ width: 1366, height: 768 });
  await page.evaluate(() => {
    document.documentElement.style.zoom = "2";
    window.scrollTo(0, 0);
  });
  const zoom = await page.evaluate(() => ({
    zoom: getComputedStyle(document.documentElement).zoom,
    width: document.documentElement.clientWidth,
    fullWidth: document.documentElement.scrollWidth,
  }));
  if (zoom.fullWidth > zoom.width)
    throw new Error("200 percent CSS zoom overflow");
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.screenshot({ path: "output/playwright/m1-08-zoom200.png" });
  await page.evaluate(() => {
    document.documentElement.style.zoom = "";
  });
  await page.setViewportSize({ width: 683, height: 384 });
  const reflow = await page.evaluate(() => ({
    width: document.documentElement.clientWidth,
    fullWidth: document.documentElement.scrollWidth,
  }));
  if (reflow.width !== reflow.fullWidth)
    throw new Error("200 percent equivalent reflow overflow");
  await page.setViewportSize({ width: 1366, height: 768 });
  const partial = structuredClone(base);
  partial.outcome = "failed";
  partial.authMode = "enforce";
  partial.error = "Controlled budget failure";
  partial.diagnostic = {
    category: "budget",
    rawCode: "HostError: Error(Budget, ExceededLimit)",
    explanation: "Controlled UI fixture: resource limit reached.",
    action: "Inspect and reduce the sample budget.",
    evidence: ["Controlled browser response"],
  };
  partial.calls = {
    mode: "sequence",
    nodes: complete.calls.nodes.map((n) => ({
      ...n,
      parentId: null,
      children: [],
    })),
    unavailableReason:
      "Controlled partial fixture: parent relationships are unavailable.",
  };
  partial.footprint = {
    ...base.footprint,
    count: null,
    serializedBytes: null,
    readOnly: [],
    readWrite: [],
    unavailableReason: "Controlled fixture: footprint not supplied.",
  };
  partial.resources.fees.resource = {
    ...partial.resources.fees.resource,
    value: null,
    unavailableReason: "Controlled fixture: resource fee missing.",
  };
  partial.resources.fees.total = {
    ...partial.resources.fees.total,
    value: null,
    unavailableReason: "Controlled fixture: total estimate unavailable.",
  };
  fixture = partial;
  await show();
  await page
    .getByText("Observed sequence · partial trace", { exact: true })
    .waitFor();
  if (
    await resources
      .getByRole("img", { name: /Estimated fee composition/ })
      .count()
  )
    throw new Error("Bar invented for partial fees");
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.screenshot({
    path: "output/playwright/m1-08-partial-fixture.png",
    fullPage: true,
  });
  fixture = {
    ...structuredClone(complete),
    restoration: {
      required: true,
      evidence:
        "Controlled UI fixture: simulated as if archived entries were restored; no restoration submitted.",
      preamble: null,
    },
    diagnostic: {
      category: "storage",
      storageCause: "archived",
      rawCode: null,
      explanation:
        "Controlled UI fixture: simulation succeeded as if restored.",
      action: "Restore before submission; no transaction was sent.",
      evidence: [],
    },
  };
  await show();
  await page
    .getByText("Restoration required before submission.", { exact: true })
    .waitFor();
  await page
    .getByRole("heading", { name: "Execution succeeded", exact: true })
    .waitFor();
  // Regression: a repeated simulation transport failure must not hide history.
  await page
    .getByRole("tab", { name: "Transaction hash", exact: true })
    .click();
  const historyHash = "1".repeat(64);
  await page
    .getByRole("textbox", { name: "Transaction hash", exact: true })
    .fill(historyHash);
  fixture = {
    ...structuredClone(complete),
    origin: "history",
    authMode: null,
    hash: historyHash,
  };
  await page
    .getByRole("button", { name: "Look up transaction", exact: true })
    .click();
  await page
    .getByRole("heading", { name: "Execution succeeded", exact: true })
    .waitFor();
  fixture = structuredClone(complete);
  await page
    .getByRole("button", {
      name: "Simulate against current state",
      exact: true,
    })
    .click();
  await page
    .getByRole("button", { name: /^Current simulation · Ledger/ })
    .waitFor();
  responseStatus = 502;
  await page
    .getByRole("button", {
      name: "Simulate against current state",
      exact: true,
    })
    .click();
  await page
    .getByRole("alert")
    .filter({ hasText: "Controlled RPC failure" })
    .waitFor();
  if (
    !(await page
      .getByRole("heading", { name: "Execution succeeded", exact: true })
      .count())
  )
    throw new Error("Repeated failed simulation hid historical diagnosis");
  const historicalDiagnosis = page.locator('section[role="status"]');
  if (!(await historicalDiagnosis.getByText(/Recorded transaction/).count()))
    throw new Error(
      "Historical report inaccessible after failed repeated simulation",
    );
  if (
    (await page
      .getByRole("textbox", { name: "Transaction hash", exact: true })
      .inputValue()) !== historyHash
  )
    throw new Error("Repeated failed simulation lost hash input");
  if (
    !(await page
      .getByRole("button", {
        name: "Simulate against current state",
        exact: true,
      })
      .isVisible())
  )
    throw new Error("Cannot retry simulation from retained history");
  const repeatedSimulationFailure =
    "PASS history → successful resimulation → repeated resimulation 502; history visible, hash/error preserved and retry accessible";
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.screenshot({
    path: "output/playwright/m1-08-history-after-resimulation-error.png",
  });
  responseStatus = 200;
  await page.getByRole("tab", { name: "Transaction XDR", exact: true }).click();
  delay = true;
  gate = new Promise((resolve) => {
    release = resolve;
  });
  const pending = new Promise((resolve) => {
    started = resolve;
  });
  await page
    .getByRole("button", { name: "Simulate transaction", exact: true })
    .click();
  await pending;
  await page
    .getByRole("textbox", { name: "Transaction XDR", exact: true })
    .fill("replacement-input");
  release();
  await page.waitForTimeout(400);
  if (
    await page
      .getByRole("heading", { name: "Execution succeeded", exact: true })
      .count()
  )
    throw new Error("Stale input response restored");
  gate = new Promise((resolve) => {
    release = resolve;
  });
  const networkPending = new Promise((resolve) => {
    started = resolve;
  });
  await page
    .getByRole("button", { name: "Simulate transaction", exact: true })
    .click();
  await networkPending;
  await page.getByRole("button", { name: "Network: Testnet" }).click();
  await page.getByRole("option", { name: "Mainnet", exact: true }).click();
  release();
  await page.waitForTimeout(400);
  if (
    await page
      .getByRole("heading", { name: "Execution succeeded", exact: true })
      .count()
  )
    throw new Error("Stale network response restored");
  delay = false;
  responseStatus = 502;
  await page
    .getByRole("button", { name: "Simulate transaction", exact: true })
    .click();
  await page
    .getByRole("alert")
    .filter({ hasText: "Controlled RPC failure" })
    .waitFor();
  if (
    (await page
      .getByRole("textbox", { name: "Transaction XDR", exact: true })
      .inputValue()) !== "replacement-input"
  )
    throw new Error("RPC error lost input");
  await page.unroute("**/api/inspect", handler);
  return {
    fixture: "Controlled browser responses only; not chain evidence",
    repeatedSimulationFailure,
    colors,
    contrast,
    mobile,
    zoom,
    reflow,
    checks:
      "PASS G/C Signed, missing/unavailable, keyboard tree, nested calls, args/XDR copy, exact XLM, partial budgets/fees, restoration success, late input/network and RPC error",
  };
}
