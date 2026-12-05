async (page) => {
  const results = [];
  const measure = () => page.evaluate(() => ({
    route: location.pathname,
    viewport: innerWidth,
    clientWidth: document.documentElement.clientWidth,
    scrollWidth: document.documentElement.scrollWidth,
    h1: getComputedStyle(document.querySelector('h1')).fontSize,
    sidebar: getComputedStyle(document.querySelector('aside')).width,
    nav: [...document.querySelectorAll('nav a[href="/watchlist"],nav a[href="/events"]')].map(el => ({href:el.getAttribute('href'),label:el.getAttribute('aria-label'),badge:el.querySelector('.nav-soon')?.textContent})),
    mainControls: document.querySelectorAll('main button,main input,main select').length,
    content: document.querySelector('main').innerText,
  }));
  for (const width of [1366, 360]) {
    await page.setViewportSize({width, height:768});
    for (const route of ['watchlist', 'events']) {
      await page.goto(`http://localhost:3000/${route}`);
      await page.locator('main h1').waitFor();
      results.push(await measure());
      await page.screenshot({path:`output/playwright/m1-15-${route}-${width === 360 ? 'mobile' : 'desktop'}.png`, fullPage:true});
    }
  }
  await page.goto('http://localhost:3000/watchlist');
  const keys = [];
  for (let i=0; i<25; i++) {
    await page.keyboard.press('Tab');
    const focus = await page.evaluate(() => ({tag:document.activeElement.tagName,href:document.activeElement.getAttribute('href'),label:document.activeElement.getAttribute('aria-label'),text:document.activeElement.textContent,outline:getComputedStyle(document.activeElement).outline,focusVisible:document.activeElement.matches(':focus-visible')}));
    keys.push(focus);
    if (focus.href === '/watchlist') break;
  }
  await page.screenshot({path:'output/playwright/m1-15-mobile-keyboard-focus.png'});
  await page.keyboard.press('Tab');
  const eventFocus = await page.evaluate(() => ({href:document.activeElement.getAttribute('href'),label:document.activeElement.getAttribute('aria-label'),outline:getComputedStyle(document.activeElement).outline,focusVisible:document.activeElement.matches(':focus-visible')}));
  await page.keyboard.press('Enter');
  await page.waitForURL('**/events');
  await page.keyboard.press('Shift+Tab');
  const reverseFocus = await page.evaluate(() => ({href:document.activeElement.getAttribute('href'),label:document.activeElement.getAttribute('aria-label'),outline:getComputedStyle(document.activeElement).outline,focusVisible:document.activeElement.matches(':focus-visible')}));
  await page.keyboard.press('Enter');
  await page.waitForURL('**/watchlist');
  const evidence = {results,keyboard:{keys,eventFocus,reverseFocus,finalRoute:new URL(page.url()).pathname}};
  await page.evaluate(data => { window.__m1_15 = data; }, evidence);
  return evidence;
}
