// Playwright CLI --filename consumes this file as a function expression.
async (page) => {
  await page.goto("http://localhost:3000/debugger?network=testnet");
  const xdrTab = page.getByRole("tab", {
    name: "Transaction XDR",
    exact: true,
  });
  const hashTab = page.getByRole("tab", {
    name: "Transaction hash",
    exact: true,
  });
  await xdrTab.focus();
  await page.keyboard.press("ArrowRight");
  if ((await hashTab.getAttribute("aria-selected")) !== "true")
    throw Error("Tab arrow navigation failed");
  await page.keyboard.press("Home");
  const xdr = page.getByRole("textbox", {
    name: "Transaction XDR",
    exact: true,
  });
  await page.keyboard.press("Tab");
  if (!(await xdr.evaluate((e) => e === document.activeElement)))
    throw Error("Tab did not reach XDR");
  const focus = await xdr.evaluate((e) => ({
    style: getComputedStyle(e).outlineStyle,
    width: getComputedStyle(e).outlineWidth,
  }));
  if (focus.style === "none" || focus.width === "0px")
    throw Error("Invisible focus");
  await page.keyboard.press("Shift+Tab");
  if (!(await xdrTab.evaluate((e) => e === document.activeElement)))
    throw Error("Shift Tab failed");
  await xdr.fill("malformed-xdr");
  await page
    .getByRole("button", { name: "Simulate transaction", exact: true })
    .click();
  await page.getByRole("alert").filter({ hasText: "invalid_xdr" }).waitFor();
  if ((await xdr.inputValue()) !== "malformed-xdr")
    throw Error("Invalid XDR lost");
  const invalidXdr = await page
    .getByRole("alert")
    .filter({ hasText: "invalid_xdr" })
    .innerText();
  await hashTab.click();
  const hash = page.getByRole("textbox", {
    name: "Transaction hash",
    exact: true,
  });
  await hash.fill("bad-hash");
  await page
    .getByRole("button", { name: "Look up transaction", exact: true })
    .click();
  await page.getByRole("alert").filter({ hasText: "invalid_hash" }).waitFor();
  if ((await hash.inputValue()) !== "bad-hash")
    throw Error("Invalid hash lost");
  await hash.fill("0".repeat(64));
  await page
    .getByRole("button", { name: "Look up transaction", exact: true })
    .click();
  await page
    .getByRole("alert")
    .filter({ hasText: "transaction_unavailable" })
    .waitFor();
  const absent = await page
    .getByRole("alert")
    .filter({ hasText: "transaction_unavailable" })
    .innerText();
  if ((await hash.inputValue()) !== "0".repeat(64))
    throw Error("Absent hash lost");
  await xdrTab.click();
  if ((await xdr.inputValue()) !== "malformed-xdr") throw Error("Tab lost XDR");
  return {
    checks:
      "PASS Arrow/Home, Tab, Shift+Tab, visible focus, malformed XDR/hash, absent hash, values preserved across tabs",
    focus,
    invalidXdr,
    absent,
  };
}
