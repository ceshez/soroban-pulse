async (page) => {
  const input = page.getByRole('textbox', { name: 'Contract ID' });
  const response = page.waitForResponse(r => r.url().includes('/api/ttl?'));
  await input.fill('CAS3J7GYLGXMF6TDJBBYYSE3HQ6BBSMLNUQ34T6TZMYMW2EVH34XOWMA');
  const live = await (await response).json();
  await page.locator('.result-summary').waitFor();
  await page.waitForTimeout(150);
  const states = await page.locator('.metric-state').allTextContents();
  if (live.network !== 'mainnet') throw new Error('Wrong network');
  if (live.cadenceSeconds === undefined) {
    if (states.some(t => /Healthy|At risk|Critical/.test(t))) throw new Error('Invented risk without cadence');
    const values = await page.locator('.metric-value').allTextContents();
    if (values.some(t => !t.includes('—'))) throw new Error('Invented time without cadence');
  }
  await page.screenshot({ path: 'output/playwright/m1-16-mainnet.png' });
  await page.getByRole('button', { name: 'Network: Mainnet' }).click();
  await page.getByRole('option', { name: 'Testnet' }).click();
  let requests = 0;
  const track = r => { if (r.url().includes('/api/ttl?')) requests++; };
  page.on('request', track);
  await page.getByRole('button', { name: 'Recorded expiry' }).click();
  await page.waitForTimeout(800);
  if (requests !== 0) throw new Error('Recorded snapshot triggered RPC');
  if (!await page.getByText('Recorded data cannot be renewed.', { exact: true }).count()) throw new Error('Recorded label lost');
  const inputTestnet = page.getByRole('textbox', { name: 'Contract ID' });
  await inputTestnet.fill('bad-id');
  await inputTestnet.press('Enter');
  await page.getByRole('alert').filter({ hasText: 'Enter a valid Stellar contract ID' }).waitFor();
  if (await inputTestnet.inputValue() !== 'bad-id') throw new Error('Invalid input lost');
  await page.setViewportSize({ width: 360, height: 800 });
  await inputTestnet.fill('CA73V4LFEBZ3S5D6S6FV7LNV7SIX4MTJH3RLRTRLC5255ZNC3FAOW4WY');
  await page.locator('.result-summary').waitFor();
  const mobile = await page.evaluate(() => ({ width: document.documentElement.clientWidth, fullWidth: document.documentElement.scrollWidth }));
  if (mobile.width !== mobile.fullWidth) throw new Error('Mobile overflow');
  await inputTestnet.focus();
  await page.keyboard.press('Tab');
  const firstTab = await page.evaluate(() => document.activeElement.textContent);
  if (!firstTab.includes('Check TTL')) throw new Error('Tab cannot reach action');
  await page.keyboard.press('Shift+Tab');
  if (!await inputTestnet.evaluate(e => e === document.activeElement)) throw new Error('Shift+Tab cannot return');
  await page.keyboard.press('Enter');
  await page.getByRole('button', { name: 'Check TTL' }).waitFor();
  await page.screenshot({ path: 'output/playwright/m1-16-mobile.png' });
  await page.setViewportSize({ width: 1366, height: 768 });
  page.off('request', track);
  return { mainnet: live, states, recorded: 'PASS zero requests', mobile, keyboard: 'PASS Tab Shift+Tab Enter' };
}
