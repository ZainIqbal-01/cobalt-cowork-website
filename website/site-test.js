/* Cobalt Cowork site test runner.
   Open the site with ?test at the end of the address (for example http://localhost:4178/?test).
   It checks links, images, WhatsApp buttons, SEO tags, layout and the interactive parts,
   then shows a pass/fail panel. Results are also in window.__siteTest. Not loaded for normal visitors. */
(async () => {
  const results = [];
  const check = (name, ok, detail = '') => results.push({ name, ok: !!ok, detail });
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const mobile = innerWidth <= 860;
  // Start from the top every time (a reload would otherwise restore an old scroll spot) and say what is happening,
  // so the page scrolling on its own does not look stuck
  history.scrollRestoration = 'manual';
  scrollTo({ top: 0, behavior: 'instant' });
  const banner = document.createElement('div');
  banner.setAttribute('role', 'status');
  banner.style.cssText = 'position:fixed;left:50%;bottom:16px;transform:translateX(-50%);z-index:10000;background:#12133A;color:#FCF1DB;font:600 13px/1.3 system-ui;padding:10px 16px;border-radius:999px;box-shadow:0 10px 30px rgba(0,0,0,.35);pointer-events:none';
  banner.textContent = 'Running site checks… the page scrolls by itself for about 30 seconds';
  document.body.appendChild(banner);

  // 1. In-page links all point somewhere real
  const anchors = [...document.querySelectorAll('a[href^="#"]')];
  const broken = anchors.filter(a => a.getAttribute('href').length > 1 && !document.querySelector(a.getAttribute('href')));
  check('Every in-page link has a target', !broken.length, broken.map(a => a.getAttribute('href')).join(', '));

  // 2. No duplicate ids
  const ids = [...document.querySelectorAll('[id]')].map(e => e.id);
  const dupes = ids.filter((id, i) => ids.indexOf(id) !== i);
  check('No duplicate ids', !dupes.length, dupes.join(', '));

  // 3. Every image loads and has alt text
  const imgs = [...document.images];
  imgs.forEach(i => { i.loading = 'eager'; });
  await Promise.all(imgs.map(i => i.complete ? 0 : new Promise(r => { i.onload = i.onerror = r; setTimeout(r, 8000); })));
  const failed = imgs.filter(i => !i.naturalWidth);
  check('All images load', !failed.length, failed.map(i => i.getAttribute('src')).join(', '));
  const noAlt = imgs.filter(i => !i.hasAttribute('alt'));
  check('All images have alt text', !noAlt.length, noAlt.map(i => i.getAttribute('src')).join(', '));
  const noSize = imgs.filter(i => !i.getAttribute('width') || !i.getAttribute('height'));
  check('All images have width and height (no layout jump)', !noSize.length, noSize.map(i => i.getAttribute('src')).join(', '));

  // 4. WhatsApp buttons
  const wa = [...document.querySelectorAll('[data-wa]')];
  const badWa = wa.filter(a => !/^https:\/\/wa\.me\/\d{11,13}\?text=.+/.test(a.href) || a.target !== '_blank');
  check(`All ${wa.length} WhatsApp buttons have number and message`, wa.length && !badWa.length, badWa.map(a => a.textContent.trim()).join(', '));

  // 5. SEO basics
  const title = document.title, desc = document.querySelector('meta[name="description"]')?.content || '';
  check('Title under 66 characters', title.length > 20 && title.length < 66, `${title.length} chars`);
  check('Meta description 70 to 160 characters', desc.length >= 70 && desc.length <= 160, `${desc.length} chars`);
  check('Exactly one H1', document.querySelectorAll('h1').length === 1);
  check('Language set', !!document.documentElement.lang);
  check('Open Graph image set', !!document.querySelector('meta[property="og:image"]')?.content);
  let ldOk = true;
  document.querySelectorAll('script[type="application/ld+json"]').forEach(s => { try { JSON.parse(s.textContent); } catch { ldOk = false; } });
  check('Structured data (JSON-LD) is valid JSON', ldOk);
  const levels = [...document.querySelectorAll('h1,h2,h3')].map(h => +h.tagName[1]);
  const jump = levels.findIndex((l, i) => i && l - levels[i - 1] > 1);
  check('Headings do not skip levels', jump < 0, jump < 0 ? '' : `at heading ${jump + 1}`);

  // 6. Layout
  const W = document.documentElement.clientWidth;
  // images zoomed inside a clipped frame are fine; anything else poking past the edge is not
  const wide = [...document.querySelectorAll('main *, header *, footer *')].filter(e => e.getBoundingClientRect().right > W + 1 && !e.closest('.ovals-row, .marquee')
    && !(e.tagName === 'IMG' && getComputedStyle(e.closest('.hero-frame') || e.parentElement).overflow !== 'visible'));
  check(`Nothing wider than the screen at ${W}px`, document.documentElement.scrollWidth <= W && !wide.length, wide.slice(0, 4).map(e => e.className || e.tagName).join(', '));
  const pills = [...document.querySelectorAll('.pill')].filter(p => p.offsetHeight > 40);
  check('Section labels are not stretched', !pills.length, pills.map(p => p.textContent.trim()).join(', '));
  if (mobile) {
    const small = [...document.querySelectorAll('.btn, .wa-round, .menu-btn')].filter(b => b.offsetParent && (b.offsetHeight < 44 || b.offsetWidth < 44));
    check('Buttons are big enough to tap (44px)', !small.length, small.map(b => b.textContent.trim() || b.getAttribute('aria-label')).join(', '));
  }
  const heroFrame = document.querySelector('.hero-frame');
  check('Hero photo reaches both screen edges', Math.round(heroFrame.getBoundingClientRect().width) >= W - 1, `${Math.round(heroFrame.getBoundingClientRect().width)}px`);

  // 7. Interactive parts
  const menuBtn = document.getElementById('menu-btn'), drawer = document.getElementById('drawer');
  if (getComputedStyle(menuBtn).display !== 'none') {
    menuBtn.click(); const opened = !drawer.hidden && drawer.offsetHeight > 0;
    menuBtn.click(); const closed = drawer.hidden;
    check('Mobile menu opens and closes', opened && closed);
  } else {
    check('Menu drawer hidden on desktop', drawer.hidden && drawer.offsetHeight === 0);
  }
  const faq = [...document.querySelectorAll('.faq-list details')];
  faq[0].open = true; faq[1].open = true; await wait(50);
  check('FAQ opens one answer at a time', !faq[0].open || !faq[1].open || !('name' in HTMLDetailsElement.prototype));
  faq.forEach(d => d.open = false);
  const guide = document.querySelector('.guide'); guide.open = true; await wait(50);
  check('Guides open', guide.open && guide.querySelector('ol').offsetParent !== null); guide.open = false;

  // 7b. Every link and button goes somewhere
  const deadLinks = [...document.querySelectorAll('a')].filter(a => !a.getAttribute('href') || a.getAttribute('href') === '#');
  check('Every link has a destination', !deadLinks.length, deadLinks.map(a => a.textContent.trim()).join(', '));
  const formBtns = [...document.querySelectorAll('[data-form]')];
  const unknown = formBtns.filter(b => !(window.__forms && b.dataset.form in window.__forms));
  check(`All ${formBtns.length} form buttons point to a real form`, formBtns.length && !unknown.length, unknown.map(b => b.dataset.form).join(', '));

  // 7c. FAQ structured data matches what people see (needed for Google and AI answers)
  const ld = [...document.querySelectorAll('script[type="application/ld+json"]')].map(s => JSON.parse(s.textContent));
  const faqLd = ld.flatMap(x => x['@graph'] || [x]).find(x => x['@type'] === 'FAQPage');
  const seen = [...document.querySelectorAll('.faq-list details')].map(d => [d.querySelector('summary').textContent.trim(), d.querySelector('p').textContent.trim()]);
  const same = faqLd && faqLd.mainEntity.length === seen.length && faqLd.mainEntity.every((q, i) => q.name === seen[i][0] && q.acceptedAnswer.text === seen[i][1]);
  check('FAQ schema matches the visible FAQ', same, faqLd ? `${faqLd.mainEntity.length} in schema, ${seen.length} on page` : 'no FAQPage');
  check('No page text says the space is in Lahore Cantt (it is near it)', !/\bin Lahore Cantt\b/i.test(document.body.innerText));

  // 7d. Countdown and progress bar
  const cd = document.querySelector('[data-countdown="short"]').textContent;
  check('Offer countdown is running', /\d+[dh] \d+/.test(cd) || cd === 'ended', cd);
  scrollTo({ top: 0, behavior: 'instant' });
  const prog = document.getElementById('progress');
  for (let i = 0; i < 20 && getComputedStyle(prog).opacity !== '0'; i++) await wait(100);   // let the fade-out finish
  check('Progress bar hidden at the top of the page', getComputedStyle(prog).opacity === '0');

  // 7e. Every form opens, rejects bad input and accepts good input
  const dlg = document.getElementById('lead');
  let formsOk = [];
  for (const type of Object.keys(window.__forms || {})) {
    document.querySelector(`[data-form="${type}"]`)?.click(); await wait(80);
    const okOpen = dlg.open && document.getElementById('lead-fields').children.length >= 2 && document.getElementById('lead-title').textContent.length > 3;
    if (!okOpen) formsOk.push(type);
    dlg.close(); await wait(30);
  }
  check('Every form opens with its fields', !formsOk.length, formsOk.join(', '));
  document.querySelector('[data-form="seat"]').click(); await wait(80);
  const f = document.getElementById('lead-form');
  f.requestSubmit(); await wait(60);
  check('Empty form shows errors and does not send', f.querySelectorAll('.field.bad').length >= 3 && !document.getElementById('lead-done').hidden === false);
  f.elements.name.value = 'Site Test'; f.elements.phone.value = '12345'; f.elements.role.value = 'Freelancer'; f.elements.start.value = 'This week';
  f.requestSubmit(); await wait(60);
  check('Wrong phone number is rejected', f.elements.phone.closest('.field').classList.contains('bad'));
  f.elements.phone.value = '0300 1234567';
  window.__leadTest = true; window.__lastLead = null;
  f.requestSubmit();
  for (let i = 0; i < 40 && !window.__lastLead; i++) await wait(100);
  const lead = window.__lastLead;
  check('Seat form sends the lead and shows the thank-you', lead && lead.ok && !document.getElementById('lead-done').hidden && lead.data.phone === '+923001234567',
    lead ? (lead.ok ? '' : 'lead server not reachable (run python scripts/site_server.py)') : 'no response');
  check('Form hides once sent (only the thank-you shows)', getComputedStyle(f).display === 'none' && getComputedStyle(document.getElementById('lead-done')).display !== 'none');
  check('Thank-you has a WhatsApp button with the details', /wa\.me\/\d+\?text=.*Site%20Test/.test(document.getElementById('done-wa').href));
  dlg.close(); window.__leadTest = false;

  // 7f. Gravity playground
  const play = document.getElementById('play');
  play.scrollIntoView({ block: 'center', behavior: 'instant' });
  for (let i = 0; i < 40 && window.__play && window.__play.bodies().length < window.__play.target(); i++) await wait(200);
  await wait(1200);                                                       // let the last ones land
  const bodies = window.__play ? window.__play.bodies() : [];
  const inside = bodies.every(b => b.x >= b.r - 3 && b.x <= play.clientWidth - b.r + 3 && b.y <= play.clientHeight - b.r + 3);
  check('Gravity shapes fall in and stay inside the box', bodies.length > 10 && inside, `${bodies.length} shapes`);

  // 8. Every section reveals when scrolled to (needs a visible tab: hidden tabs draw no frames)
  const frames = await new Promise(r => { let n = 0; const t = setTimeout(() => r(n), 400); requestAnimationFrame(() => { n++; requestAnimationFrame(() => { clearTimeout(t); r(n + 1); }); }); });
  if (frames < 2) { check('Scroll animations (skipped: tab not visible, show it and run again)', true); }
  else {
  for (let y = 0; y < document.documentElement.scrollHeight; y += innerHeight * 0.5) { scrollTo({ top: y, behavior: 'instant' }); await wait(220); }
  await wait(1400);
  // a slow or background tab can scroll past a block before it draws; give each one a proper visit before failing it
  for (const el of [...document.querySelectorAll('[data-reveal], .oval')].filter(e => !e.classList.contains('in'))) {
    if (el.classList.contains('in')) continue;
    el.scrollIntoView({ block: 'center', behavior: 'instant' }); await wait(700);
  }
  const hidden = [...document.querySelectorAll('[data-reveal], .oval')].filter(e => !e.classList.contains('in'));
  check('Every animated block becomes visible', !hidden.length, `${hidden.length} still hidden`);
  if (mobile) {
    document.getElementById('coworking').scrollIntoView({ behavior: 'instant' }); await wait(1200);
    check('Mobile seat bar appears after the hero', document.getElementById('seat-bar').classList.contains('show'));
  }
  }
  scrollTo({ top: 0, behavior: 'instant' });
  banner.remove();
  // Drop ?test from the address, so a normal reload shows the normal site instead of re-running everything
  const url = new URL(location.href); url.searchParams.delete('test');
  history.replaceState(null, '', url.pathname + url.search + url.hash);
  history.scrollRestoration = 'auto';

  // Report
  window.__siteTest = results;
  const failedN = results.filter(r => !r.ok).length;
  console.table(results);
  const panel = document.createElement('div');
  panel.setAttribute('role', 'status');
  panel.style.cssText = 'position:fixed;left:12px;top:12px;z-index:9999;max-width:min(440px,calc(100vw - 24px));max-height:80vh;overflow:auto;background:#12133A;color:#FCF1DB;font:13px/1.45 system-ui;padding:14px 16px;border-radius:14px;box-shadow:0 20px 50px rgba(0,0,0,.4)';
  panel.innerHTML = `<b style="font-size:15px">${failedN ? failedN + ' check(s) failed' : 'All ' + results.length + ' checks passed'}</b> <small>at ${innerWidth}px</small>
    <button style="float:right;background:none;border:0;color:inherit;font-size:18px;cursor:pointer" aria-label="Close test results">×</button>
    <ul style="margin:10px 0 0;padding:0;list-style:none">${results.map(r => `<li style="padding:3px 0">${r.ok ? '✅' : '❌'} ${r.name}${r.detail && !r.ok ? ` <small style="opacity:.7">(${r.detail})</small>` : ''}</li>`).join('')}</ul>
    <p style="margin:10px 0 0;opacity:.75">Reloading now shows the normal site. <a href="?test" style="color:#ED622A">Run the checks again</a></p>`;
  panel.querySelector('button').onclick = () => panel.remove();
  document.body.appendChild(panel);
})();
