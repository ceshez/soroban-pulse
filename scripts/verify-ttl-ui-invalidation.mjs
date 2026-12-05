async (page) => {
  const id = 'CAYPAQDKNWMHRATKU5DQ327VDHVRSIVK7UGVWT2A5SUZCUFTLUHXH2JA';
  const input = page.getByRole('textbox', { name: 'Contract ID' });
  const fixture = {
    network: 'testnet', source: 'ledger', contractId: id, observedLedger: 7777777,
    cadenceSeconds: 5, cadenceSource: 'two_recent_ledgers',
    entries: ['instance', 'wasm'].map(kind => ({ kind, status: 'active', source: 'ledger', observedLedger: 7777777, liveUntilLedgerSeq: 7786417, remainingLedgers: 8640, estimatedHours: 12, estimatedDays: 0.5, risk: 'Critical' }))
  };
  let delay = false;
  let gate;
  let release;
  let started;
  const handler = async route => {
    if (delay) { started(); await gate; }
    await route.fulfill({ json: fixture }).catch(() => {});
  };
  await page.route('**/api/ttl?*', handler);
  await input.fill(id);
  await page.locator('.metric-state').filter({ hasText: 'Critical' }).first().waitFor();
  const critical = await page.locator('.metric-state').first().evaluate(e => ({ text: e.textContent, color: getComputedStyle(e).color }));
  if (!critical.text.includes('!') || critical.color !== 'rgb(161, 44, 48)') throw new Error('Critical lacks red icon/text');
  await page.screenshot({ path: 'output/playwright/m1-16-critical-fixture.png' });
  delay = true;
  gate = new Promise(resolve => { release = resolve; });
  const pending = new Promise(resolve => { started = resolve; });
  await page.getByRole('button', { name: 'Check TTL' }).click();
  await pending;
  await input.fill('replacement-input');
  release();
  await page.waitForTimeout(650);
  if (await page.locator('.metric-card').count()) throw new Error('Late response restored stale input result');
  if (await input.inputValue() !== 'replacement-input') throw new Error('Replacement input lost');
  gate = new Promise(resolve => { release = resolve; });
  const pendingNetwork = new Promise(resolve => { started = resolve; });
  await input.fill(id);
  await pendingNetwork;
  await page.getByRole('button', { name: 'Network: Testnet' }).click();
  await page.getByRole('option', { name: 'Mainnet' }).click();
  release();
  await page.waitForTimeout(650);
  if (await page.locator('.metric-card').count()) throw new Error('Late Testnet result visible on Mainnet');
  await page.unroute('**/api/ttl?*', handler);
  return { critical, invalidation: 'PASS input + network + late responses', fixture: 'Controlled browser fixture, no chain transaction' };
}
