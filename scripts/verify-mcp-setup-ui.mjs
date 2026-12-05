// Playwright CLI --filename consumes this file as a function expression.
// prettier-ignore
async (page) => {
  await page.setViewportSize({ width: 1366, height: 768 });
  await page.goto("http://localhost:3000/mcp");
  const pageErrors = [];
  page.on("pageerror", (error) => pageErrors.push(error.message));
  await page.context().grantPermissions(["clipboard-read", "clipboard-write"]);
  await page
    .getByRole("button", { name: "Copy configuration", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Copied configuration", exact: true })
    .waitFor();
  const clipboard = await page.evaluate(() => navigator.clipboard.readText());
  const config = JSON.parse(clipboard).mcpServers["soroban-pulse"];
  const shownConfig = await page.getByLabel("MCP client configuration", { exact: true }).innerText();
  if (clipboard.replaceAll("\r\n", "\n") !== shownConfig.replaceAll("\r\n", "\n")) throw new Error("Clipboard differs from shown configuration");
  const ttl = JSON.parse(await page.getByLabel("Check contract TTL arguments", { exact: true }).innerText());
  const xdr = JSON.parse(await page.getByLabel("Simulate an envelope arguments", { exact: true }).innerText());
  const history = JSON.parse(await page.getByLabel("Read a recorded transaction arguments", { exact: true }).innerText());
  if (ttl.network !== "testnet" || !/^C[A-Z2-7]{55}$/.test(ttl.contractId) || xdr.kind !== "xdr" || xdr.network !== "mainnet" || history.kind !== "hash" || history.authMode !== undefined) throw new Error("Incorrect tool examples");
  if (
    !config.env.STELLAR_MAINNET_RPC_URL ||
    !config.env.STELLAR_TESTNET_RPC_URL ||
    !config.args[0].startsWith("C:/")
  )
    throw new Error("Incomplete clipboard configuration");
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.screenshot({
    path: "output/playwright/m1-17-desktop.png",
    fullPage: false,
  });
  const desktop = await page.evaluate(() => ({
    width: innerWidth,
    document: document.documentElement.scrollWidth,
    h1: getComputedStyle(document.querySelector("h1")).fontSize,
  }));
  await page.evaluate(() => {
    Object.defineProperty(navigator.clipboard, "writeText", {
      configurable: true,
      value: () => Promise.reject(new Error("Permission denied")),
    });
  });
  await page
    .getByRole("button", { name: "Copied configuration", exact: true })
    .click();
  await page.getByRole("button", { name: "Retry copy", exact: true }).waitFor();
  const error = await page.getByRole("status").innerText();
  if (!error.includes("manually")) throw new Error("Missing recovery message");
  await page.evaluate(() => {
    Object.defineProperty(navigator.clipboard, "writeText", {
      configurable: true,
      value: () =>
        new Promise((resolve) => {
          window.completeCopy = resolve;
        }),
    });
  });
  await page.getByRole("button", { name: "Retry copy", exact: true }).focus();
  await page.keyboard.press("Enter");
  await page.getByRole("button", { name: "Copying…", exact: true }).waitFor();
  if (
    !(await page
      .getByRole("button", { name: "Copying…", exact: true })
      .isDisabled())
  )
    throw new Error("Copy must wait");
  await page.evaluate(() => window.completeCopy());
  await page
    .getByRole("button", { name: "Copied configuration", exact: true })
    .waitFor();
  await page.setViewportSize({ width: 360, height: 800 });
  await page.evaluate(() => window.scrollTo(0, 0));
  const mobile = await page.evaluate(() => ({
    width: innerWidth,
    document: document.documentElement.scrollWidth,
    body: document.body.scrollWidth,
  }));
  if (mobile.document > mobile.width) throw new Error("Mobile overflow");
  await page.screenshot({
    path: "output/playwright/m1-17-mobile.png",
    fullPage: true,
  });
  await page
    .getByRole("button", { name: "Copied configuration", exact: true })
    .focus();
  await page.keyboard.press("Shift+Tab");
  const previousFocus = await page.evaluate(
    () => document.activeElement?.textContent,
  );
  await page.keyboard.press("Tab");
  const focus = await page
    .getByRole("button", { name: "Copied configuration", exact: true })
    .evaluate((el) => el === document.activeElement);
  if (!focus) throw new Error("Keyboard copy navigation failed");
  if (pageErrors.length) throw new Error(pageErrors.join("\n"));
  return {
    timestamp: new Date().toISOString(),
    desktop,
    mobile,
    clipboard: "native success with exact JSON",
    failureRecovery: error,
    pendingBeforeResolve: true,
    keyboardEnterRetry: true,
    shiftTabThenTab: focus,
    previousFocus,
    exactConfiguration: true,
    validExamples: true,
    pageErrors,
  };
}
