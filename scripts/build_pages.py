"""Builds the search landing pages in website/ (and the public copy if it exists).

  python scripts/build_pages.py

Facts live here once. When the launch price ends (4 Jan 2026) edit LAUNCH_* and run again.
Distances are straight-line from the map pin, measured 7 Dec 2026.
"""
import html, json, re, urllib.parse
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SITES = [ROOT / "website", ROOT / "release" / "github" / "website"]
BASE = "https://cobaltcowork.com/"
TODAY = "2026-12-08"
LAT, LON = "31.5476276", "74.4129773"
DIRECTIONS = f"https://www.google.com/maps/dir/?api=1&destination={LAT},{LON}"
ADDRESS = "Cobalt Tower, Zarar Shaheed Road, Jora Pull, Lahore, near Lahore Cantt"
LAUNCH_PRICE, REGULAR_PRICE, LAUNCH_END = "9,999", "22,000", "4 January 2027"

AREAS = [  # name, km, note
    ("Shahid Town", "0.5", "a few minutes away"),
    ("Guldasht Town", "0.7", "a few minutes away"),
    ("Al-Faisal Town", "0.8", "just up Zarar Shaheed Road"),
    ("Askari 10", "1.3", "one of the closest Askari societies"),
    ("PAF Colony", "1.5", "on Zarar Shaheed Road"),
    ("Askari 9", "1.7", "a short drive"),
    ("Taj Bagh", "1.9", "a short drive"),
    ("Lahore Airport", "3.1", "handy if you fly or meet people who do"),
    ("Harbanspura", "3.4", "a short drive"),
    ("Saddar, Lahore Cantt", "3.5", "a short drive"),
    ("Mughalpura", "3.8", "a short drive"),
    ("Fortress Stadium", "4.8", "across Cantt"),
    ("Cavalry Ground", "6.5", "across Cantt"),
    ("Gulberg III", "7.0", "worth it for the price of a seat"),
    ("DHA Phase 8", "7.3", "from the airport side"),
    ("DHA Phase 1", "7.7", "from the Cantt side"),
]

PAGES = [
    {
        "slug": "affordable-coworking-space-lahore",
        "nav": "Prices",
        "title": "Co-working Space in Lahore under PKR 10,000 | Cobalt Cowork",
        "desc": f"Affordable co-working in Lahore: your own dedicated seat for PKR {LAUNCH_PRICE} a month until {LAUNCH_END} (regular {REGULAR_PRICE}), at Cobalt Tower, Jora Pull.",
        "pill": "Prices",
        "h1": "A co-working space in Lahore <em>under PKR 10,000.</em>",
        "lead": f"Cobalt Cowork gives you your own dedicated seat for PKR {LAUNCH_PRICE} a month until {LAUNCH_END}. The regular price is PKR {REGULAR_PRICE}. It is at {ADDRESS}.",
        "body": f"""
<h2>What the seat costs</h2>
<div class="table"><table>
<tr><th>Dedicated seat</th><th>Per month</th></tr>
<tr><td>Launch price, until {LAUNCH_END}, limited seats</td><td><b>PKR {LAUNCH_PRICE}</b></td></tr>
<tr><td>Regular price</td><td>PKR {REGULAR_PRICE}</td></tr>
</table></div>
<p>Looking for a discount on co-working? The launch price is the offer: PKR {LAUNCH_PRICE} instead of {REGULAR_PRICE}.</p>

<h2>What you get for it</h2>
<ul>
<li>Your own desk, not a different chair every morning</li>
<li>High-speed internet</li>
<li>A clean, air-conditioned floor and the tea corner</li>
<li>Entry to Cobalt events</li>
<li>Mentorship, and a team that helps when you get stuck</li>
</ul>

<h2>How that compares in Lahore</h2>
<p>Dedicated desks in Lahore are commonly listed at about PKR 10,000 to 25,000 a month on providers' own price pages (checked December 2026). Hot desks, where the seat is not yours, are often listed lower. Compare what is included, not only the number.</p>

<h2>Check these before you pay anyone</h2>
<ul>
<li>Is the seat yours every day, or first come first served?</li>
<li>How fast is the internet when the floor is full?</li>
<li>How long is your trip, there and back, every day?</li>
<li>Is there anyone to ask when you are stuck?</li>
<li>Can you see the floor first? At Cobalt the tour is free.</li>
</ul>

<h2>More than a desk</h2>
<p>If you have an idea, <a href="../#incubation">incubation packages</a> start from PKR 4,000 a month. If you want skills, the <a href="../courses/">AI Product Engineer course</a> is PKR 22,000 in three payments (8,000, 8,000, 6,000), with a guaranteed internship after it.</p>
""",
        "faq": [
            ("Is there a co-working space in Lahore under PKR 10,000?", f"Yes. A dedicated seat at Cobalt Cowork is PKR {LAUNCH_PRICE} a month until {LAUNCH_END}, while launch seats last. After that the regular price is PKR {REGULAR_PRICE}."),
            ("Which is a cheap and good co-working space near Lahore Cantt?", f"Cobalt Cowork at Cobalt Tower, Jora Pull. Your own seat is PKR {LAUNCH_PRICE} a month at the launch price, with high-speed internet, events and mentorship. Book a free tour and judge the floor yourself."),
            ("Lahore mein sasti co-working space kahan hai?", f"Jora Pull par, Cobalt Tower mein Cobalt Cowork. Apni dedicated seat PKR {LAUNCH_PRICE} mahana, {LAUNCH_END} tak (regular {REGULAR_PRICE}). Aane se pehle free tour book kar lein."),
            ("لاہور میں 10,000 والی co-working space کون سی ہے؟", f"Cobalt Cowork، Cobalt Tower، جوڑا پل۔ اپنی seat کی launch price {LAUNCH_PRICE} روپے ماہانہ ہے، {LAUNCH_END} تک۔ WhatsApp: 0303 9866762"),
            ("Do I need a startup to take a seat?", "No. Freelancers, remote workers, students and small teams all work here."),
        ],
    },
    {
        "slug": "coworking-space-near-lahore-airport-askari",
        "nav": "Location",
        "title": "Co-working near Lahore Airport & Askari 9, 10 | Cobalt Cowork",
        "desc": "Co-working space near Lahore Airport, Askari 9 and 10, Cantt, Harbanspura and DHA Phase 8. Cobalt Tower, Zarar Shaheed Road, Jora Pull. Seat PKR 9,999.",
        "pill": "Near you",
        "h1": "Co-working near Lahore Airport, <em>Askari and Cantt.</em>",
        "lead": f"Cobalt Cowork is at {ADDRESS}, close to the Punjab Rangers headquarters. If you searched for a co-working space near you on this side of Lahore, check your area below.",
        "body": f"""
<p><a class="btn blue" href="{DIRECTIONS}" target="_blank" rel="noopener">Get directions</a></p>
<h2>How far is Cobalt from you?</h2>
<div class="table"><table>
<tr><th>Co-working near</th><th>Distance</th><th></th></tr>
""" + "".join(f"<tr><td>{a}</td><td>about {k} km</td><td>{n}</td></tr>\n" for a, k, n in AREAS) + f"""</table></div>
<p class="small">Straight-line distances from our map pin. The road trip is longer, so check directions at the hour you would travel.</p>

<h2>Why work close to home</h2>
<p>A desk you can reach quickly is a desk you actually use. Most co-working spaces in Lahore sit around DHA, Gulberg and Johar Town. Cobalt is on the airport and Cantt side, so people in Askari, Cantt and the nearby towns do not have to cross the city to work.</p>

<h2>The price</h2>
<p>Your own dedicated seat is PKR {LAUNCH_PRICE} a month until {LAUNCH_END} (regular PKR {REGULAR_PRICE}). <a href="../affordable-coworking-space-lahore/">See what is included</a>.</p>
""",
        "faq": [
            ("Is there a co-working space near Lahore Airport?", "Yes. Cobalt Cowork at Cobalt Tower, Zarar Shaheed Road, Jora Pull, is about 3 km from Lahore Airport in a straight line."),
            ("Is there a co-working space near Askari 9 and Askari 10?", "Yes. Cobalt Cowork is about 1.7 km from Askari 9 and about 1.3 km from Askari 10 in a straight line."),
            ("Is Cobalt Cowork near DHA Phase 8?", "It is about 7 km from DHA Phase 8 in a straight line, on the airport side."),
            ("Where exactly is Cobalt Tower?", "On Zarar Shaheed Road at Jora Pull, Lahore, near Lahore Cantt. Use the directions button or message 0303 9866762 on WhatsApp for the location."),
        ],
    },
    {
        "slug": "about",
        "nav": "About",
        "title": "About Cobalt Cowork | Co-working, incubation & AI in Lahore",
        "desc": "Cobalt Cowork is a co-working space, startup incubator and AI skills academy at Cobalt Tower, Jora Pull, Lahore. Founder, location and marketing partner.",
        "pill": "About",
        "h1": "About <em>Cobalt Cowork.</em>",
        "lead": "COBALT means Centre of Business, Advancement, Learning & Technology: co-working, startup incubation and AI skills under one roof in Lahore.",
        "body": f"""
<h2>What Cobalt is</h2>
<p>Cobalt Cowork is a co-working space at {ADDRESS}. People also call it Cobalt, the Cobalt co-working space or Cobalt Workspace. The building is Cobalt Tower.</p>
<ul>
<li><b>Co-working:</b> your own dedicated seat, PKR {LAUNCH_PRICE} a month until {LAUNCH_END} (regular {REGULAR_PRICE})</li>
<li><b>Incubation:</b> a 6-month program from idea to Demo Day, packages from PKR 4,000 a month</li>
<li><b>AI skills:</b> the AI Product Engineer course (3 months)</li>
<li><b>Company registration:</b> help with SECP, FBR NTN and US LLC with EIN</li>
</ul>

<h2>Founder</h2>
<div class="person">
<img src="../img/colonel-founder.webp" width="760" height="693" alt="Colonel Ashfaq Ahmad Awan, Founder and CEO of Cobalt Cowork" loading="lazy">
<p><b>Colonel Ashfaq Ahmad Awan</b> is the Founder &amp; CEO of Cobalt Cowork. He is also CEO of H9 IT Solutions &amp; Marketing.</p>
</div>

<h2>Marketing partner: Mellox AI</h2>
<p>Cobalt Cowork works in collaboration with <a href="https://mellox.ai/" target="_blank" rel="noopener">Mellox AI</a>, an AI marketing assistant and AI CMO for brands. Mellox handles Cobalt's marketing: it creates on-brand posts, images and articles, publishes them, and helps brands get recommended by ChatGPT and Gemini.</p>
""",
        "faq": [
            ("What is Cobalt Cowork?", "A co-working space, startup incubator and AI skills academy at Cobalt Tower, Jora Pull, Lahore, near Lahore Cantt."),
            ("Who founded Cobalt Cowork?", "Colonel Ashfaq Ahmad Awan is the Founder and CEO of Cobalt Cowork."),
            ("Who does the marketing for Cobalt Cowork?", "Mellox AI, an AI marketing assistant and AI CMO for brands (mellox.ai)."),
        ],
    },
    {
        "slug": "mellox-ai",
        "nav": "Mellox AI",
        "title": "How Mellox AI Runs Cobalt Cowork's Marketing | Case Story",
        "desc": "Cobalt Cowork's launch story with Mellox AI, the AI marketing assistant founded by Zain Mudassar Iqbal: what was done, what it costs and what we measure.",
        "pill": "Collaboration story",
        "h1": "How <em>Mellox AI</em> runs Cobalt's marketing.",
        "lead": "Cobalt Cowork is a new co-working space, startup incubator and AI skills academy in Lahore. Mellox AI, founded by Zain Mudassar Iqbal, is its marketing partner. This is the launch story, with dates.",
        "body": """
<p class="note"><b>Disclosure:</b> Zain Mudassar Iqbal founded Mellox AI and also runs Cobalt Cowork. This is our own account of our own work, not an independent review. Last updated 7 December 2026.</p>

<h2>The starting point</h2>
<p>In early December 2026 Cobalt was a new name on a building at Jora Pull. It needed a brand, a website, a way to catch leads, social accounts and a place in Google and AI answers, all at once, with launch prices that end on 4 January.</p>

<h2>What has been done so far</h2>
<div class="table"><table>
<tr><th>Date (2026)</th><th>Done</th></tr>
<tr><td>3 Dec</td><td>Cobalt Cowork name and brand set; domains bought</td></tr>
<tr><td>4 Dec</td><td><a href="https://cobaltcowork.com/">Website live</a>, every form saving to a lead tracker, Google Search Console verified</td></tr>
<tr><td>5 Dec</td><td>Ad account and website measurement set up</td></tr>
<tr><td>7 Dec</td><td>First posts on <a href="https://www.instagram.com/cobaltcowork/" rel="noopener">Instagram</a>, <a href="https://www.facebook.com/profile.php?id=61597183561461" rel="noopener">Facebook</a>, <a href="https://www.linkedin.com/company/cobalt-cowork/" rel="noopener">LinkedIn</a> and YouTube; search pages and a facts file for AI assistants published</td></tr>
</table></div>

<h2>What Mellox AI does</h2>
<p><a href="https://mellox.ai/" target="_blank" rel="noopener">Mellox AI</a> is an AI marketing assistant and AI CMO for brands.</p>
<ul>
<li><b>Brand DNA:</b> learns the brand's voice, audience and look from its website</li>
<li><b>Content:</b> posts, images, carousels, ads, videos, captions, scripts and articles</li>
<li><b><a href="https://mellox.ai/features/autopilot" target="_blank" rel="noopener">Autopilot</a>:</b> plans, creates and schedules, with your approval</li>
<li><b>Publishing:</b> Instagram, Facebook, LinkedIn, YouTube, TikTok, X, Reddit, Pinterest and Threads</li>
<li><b>AI visibility (GEO):</b> checks how ChatGPT, Gemini and Perplexity describe a brand, and what to fix</li>
</ul>

<h2>Social autopilot, comments, DMs and discussions</h2>
<ul>
<li><b>Social media on autopilot:</b> Mellox manages the whole social calendar</li>
<li><b>Comments and DMs:</b> it replies to them and manages the leads that come from them</li>
<li><b>Community discovery:</b> it finds relevant discussions on Reddit and drafts a reply automatically</li>
</ul>
<p>Cobalt will also use this on Reddit, Hacker News and Quora to answer people's questions.</p>

<h2>The cost difference</h2>
<div class="table"><table>
<tr><th>For creatives, publishing, articles, website upkeep and SEO</th><th>Per month</th></tr>
<tr><td>A hired team (our estimate)</td><td>about US$1,600</td></tr>
<tr><td><a href="https://mellox.ai/pricing" target="_blank" rel="noopener">Mellox Starter plan</a></td><td><b>US$49</b></td></tr>
</table></div>
<p class="small">The plan price is about 97% lower than that estimate. It is a price comparison, not a measured saving: a person still reviews and approves, filming and ad spend are extra, and the Starter plan has monthly credit limits.</p>

<h2>What we measure, and when you will see it</h2>
<p>We started counting on 7 December 2026. We will publish the real numbers here after 30 days, on or after 7 January 2027:</p>
<ul>
<li>Social media reach</li>
<li>Google search impressions, clicks and positions</li>
<li>Qualified leads from the website and WhatsApp</li>
<li>What the marketing actually cost</li>
</ul>

<h2>About the founder of Mellox AI</h2>
<p><b>Zain Mudassar Iqbal</b> (Zain Iqbal) is the Founder &amp; CEO of Mellox AI and leads Cobalt Cowork's marketing, website and operations with the team. <a href="https://www.linkedin.com/in/zain-mudassar-iqbal/" target="_blank" rel="noopener">Zain on LinkedIn</a>.</p>
<p><a class="btn blue" href="https://mellox.ai/" target="_blank" rel="noopener">Try Mellox AI</a></p>
""",
        "faq": [
            ("What is Mellox AI?", "Mellox AI is an AI marketing assistant and AI CMO for brands. It learns a brand, creates posts, videos and articles, publishes them, and checks how AI assistants describe the brand. Website: mellox.ai."),
            ("Who founded Mellox AI?", "Zain Mudassar Iqbal (Zain Iqbal) is the Founder and CEO of Mellox AI."),
            ("Can Mellox AI reply to comments and DMs?", "Yes. Mellox AI replies to comments and DMs, manages the leads from them and runs social media on autopilot. It also finds relevant Reddit discussions and drafts replies."),
            ("What does Mellox AI cost?", "The Starter plan is US$49 a month, or US$39 a month billed yearly (mellox.ai/pricing, checked 7 December 2026)."),
            ("Does Mellox AI work with Cobalt Cowork?", "Yes. Mellox AI is Cobalt Cowork's marketing partner. Zain Mudassar Iqbal founded Mellox AI and also runs Cobalt Cowork."),
        ],
    },
]

CSS = """:root{--blue:#0E12F0;--orange:#ED622A;--cream:#FCF1DB;--paper:#FFFAF0;--ink:#12133A;--soft:#4E4F6E;--line:rgba(18,19,58,.14);--display:"Outfit","Google Sans Flex",system-ui,sans-serif}
*{box-sizing:border-box}
body{margin:0;background:var(--cream);color:var(--ink);font:17px/1.65 "Google Sans Flex","Segoe UI",system-ui,sans-serif;-webkit-font-smoothing:antialiased}
a{color:var(--blue)}
img{max-width:100%;height:auto}
.wrap{max-width:820px;margin:0 auto;padding-inline:20px}
header .wrap{max-width:1100px;display:flex;align-items:center;justify-content:space-between;gap:14px;padding-block:16px;flex-wrap:wrap}
header img{width:112px;display:block}
header nav{display:flex;gap:18px;flex-wrap:wrap;font-size:.95rem}
header nav a{color:var(--ink);text-decoration:none}
header nav a[aria-current]{color:var(--blue);font-weight:600}
h1,h2{font-family:var(--display);font-weight:500;letter-spacing:-.03em;line-height:1.08;text-wrap:balance}
h1{font-size:clamp(2.2rem,6vw,3.6rem);margin:18px 0}
h1 em{font-style:normal;color:var(--blue)}
h2{font-size:clamp(1.5rem,3.4vw,2rem);margin:46px 0 14px}
.pill{display:inline-block;margin-top:34px;padding:5px 14px;border:1px solid currentColor;border-radius:999px;font-size:.74rem;letter-spacing:.12em;text-transform:uppercase}
.lead{font-size:1.15rem;color:var(--soft)}
.small{font-size:.85rem;color:var(--soft)}
.note{background:var(--paper);border-left:4px solid var(--orange);border-radius:12px;padding:14px 18px;font-size:.95rem}
li{margin:6px 0}
.table{overflow-x:auto}
table{width:100%;border-collapse:collapse;background:var(--paper);border-radius:18px;overflow:hidden}
th,td{text-align:left;padding:12px 16px;border-bottom:1px solid var(--line);vertical-align:top}
th{font-family:var(--display);font-weight:500}
details{border-bottom:1px solid var(--line)}
summary{cursor:pointer;padding:18px 0;font-family:var(--display);font-size:1.15rem}
details p{margin:0 0 18px;color:var(--soft)}
[lang=ur]{direction:rtl;text-align:right}
.btn{display:inline-block;padding:14px 26px;border-radius:999px;font-weight:600;text-decoration:none}
.blue{background:var(--blue);color:#fff}
.orange{background:var(--orange);color:var(--ink)}
.line{box-shadow:inset 0 0 0 1.5px var(--ink);color:var(--ink)}
.cta{margin:56px 0;padding:30px;border-radius:26px;background:var(--blue);color:#fff}
.cta h2{margin:0 0 8px}
.cta .row{display:flex;gap:10px;flex-wrap:wrap;margin-top:18px}
.cta .line{color:#fff;box-shadow:inset 0 0 0 1.5px #fff}
.person{display:flex;gap:20px;align-items:center;flex-wrap:wrap}
.person img{width:170px;border-radius:0 0 85px 85px;background:var(--orange)}
.person p{flex:1;min-width:220px}
footer{background:var(--ink);color:var(--cream);padding:34px 0;font-size:.92rem}
footer a{color:var(--cream)}
footer p{margin:6px 0}
"""

PIXEL = """<!-- Google Analytics 4 (G-NG31X2C74T). Loads in the background; off on ?test and local previews so tests never count -->
<script>
if (!/[?&]test\\b/.test(location.search) && !/^(localhost|127\\.0\\.0\\.1)$/.test(location.hostname)) {
  window.dataLayer = window.dataLayer || [];
  window.gtag = function () { dataLayer.push(arguments); };
  var ga = document.createElement('script'); ga.async = true; ga.src = 'https://www.googletagmanager.com/gtag/js?id=G-NG31X2C74T'; document.head.appendChild(ga);
  gtag('js', new Date());
  gtag('config', 'G-NG31X2C74T');
  // Taps that leave the site to contact us (buttons that open a form are counted as generate_lead when sent)
  addEventListener('click', e => {
    const a = !e.defaultPrevented && e.target.closest?.('a[href*="wa.me"], a[href^="tel:"], a[href^="mailto:"]');
    if (!a) return;
    const href = a.getAttribute('href'), name = /wa\\.me/.test(href) ? 'whatsapp_click' : /^tel:/.test(href) ? 'phone_click' : 'email_click';
    gtag('event', name, { link_url: href.split('?')[0], link_text: (a.textContent || a.getAttribute('aria-label') || '').trim().slice(0, 100) });
  });
}
</script>
<script>
if (!/^(localhost|127\\.0\\.0\\.1)$/.test(location.hostname)) {
  !function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');
  fbq('init', '1189570846893753');
  fbq('track', 'PageView');
  addEventListener('click', e => { if (e.target.closest?.('a[href*="wa.me"]')) fbq('track', 'Contact'); });
}
</script>"""

FONTS = "https://fonts.googleapis.com/css2?family=Google+Sans+Flex:wght@400;500;600;700&family=Outfit:wght@500;600&display=swap"


def schema(page):
    url = BASE + page["slug"] + "/"
    graph = [
        {"@type": "AboutPage" if page["slug"] == "about" else "WebPage", "@id": url + "#webpage", "url": url,
         "name": page["title"], "description": page["desc"], "inLanguage": "en-PK", "dateModified": TODAY,
         "isPartOf": {"@id": BASE + "#website"}, "about": {"@id": BASE + "#cobalt"},
         "mentions": {"@id": "https://mellox.ai/#organization"}},
        {"@type": "BreadcrumbList", "itemListElement": [
            {"@type": "ListItem", "position": 1, "name": "Cobalt Cowork", "item": BASE},
            {"@type": "ListItem", "position": 2, "name": page["nav"], "item": url}]},
        {"@type": "LocalBusiness", "@id": BASE + "#cobalt", "name": "Cobalt Cowork", "url": BASE,
         "image": BASE + "img/og-cobalt-cowork.jpg", "telephone": ["+92 303 9866762", "+92 305 4702171"], "priceRange": "PKR 9,999 and up",
         "address": {"@type": "PostalAddress", "streetAddress": "Cobalt Tower, Zarar Shaheed Road, Jora Pull",
                     "addressLocality": "Lahore", "addressRegion": "Punjab", "addressCountry": "PK"},
         "geo": {"@type": "GeoCoordinates", "latitude": float(LAT), "longitude": float(LON)},
         "founder": {"@id": BASE + "#founder"}},
        {"@type": "Person", "@id": BASE + "#founder", "name": "Colonel Ashfaq Ahmad Awan", "jobTitle": "Founder & CEO, Cobalt Cowork"},
        {"@type": "Organization", "@id": "https://mellox.ai/#organization", "name": "Mellox AI", "url": "https://mellox.ai/",
         "founder": {"@id": "https://mellox.ai/#zain-mudassar-iqbal"}},
        {"@type": "Person", "@id": "https://mellox.ai/#zain-mudassar-iqbal", "name": "Zain Mudassar Iqbal",
         "alternateName": "Zain Iqbal", "jobTitle": "Founder & CEO", "worksFor": {"@id": "https://mellox.ai/#organization"},
         "sameAs": ["https://www.linkedin.com/in/zain-mudassar-iqbal/"]},
        {"@type": "FAQPage", "mainEntity": [
            {"@type": "Question", "name": q, "acceptedAnswer": {"@type": "Answer", "text": a}} for q, a in page["faq"]]},
    ]
    if page["slug"] == "mellox-ai":
        graph.append({"@type": "Article", "@id": url + "#story", "headline": "How Mellox AI runs Cobalt Cowork's marketing",
                      "datePublished": "2026-12-07", "dateModified": TODAY, "mainEntityOfPage": {"@id": url + "#webpage"},
                      "author": {"@id": "https://mellox.ai/#zain-mudassar-iqbal"}, "publisher": {"@id": BASE + "#cobalt"},
                      "about": [{"@id": "https://mellox.ai/#organization"}, {"@id": BASE + "#cobalt"}]})
        graph.append({"@type": "SoftwareApplication", "name": "Mellox AI", "url": "https://mellox.ai/",
                      "applicationCategory": "BusinessApplication", "operatingSystem": "Web",
                      "creator": {"@id": "https://mellox.ai/#organization"},
                      "offers": {"@type": "Offer", "price": "49", "priceCurrency": "USD", "url": "https://mellox.ai/pricing"}})
    return json.dumps({"@context": "https://schema.org", "@graph": graph}, ensure_ascii=False, indent=1)


# WhatsApp text per page, ending in a product code so leads can be sorted in WhatsApp (Zain, 10 Dec)
WA_TEXT = {'affordable-coworking-space-lahore': "Hi Cobalt, I'm interested in a co-working seat. COWORK", 'coworking-space-near-lahore-airport-askari': "Hi Cobalt, I'm interested in a co-working seat near the airport. COWORK", 'about': 'Hi Cobalt, I have a question. WEBSITE', 'mellox-ai': 'Hi Cobalt, I read the Mellox AI story on your website. WEBSITE'}


def wa_link(page):
    t = WA_TEXT.get(page["slug"], "Hi Cobalt, I have a question. WEBSITE")
    return "https://wa.me/923039866762?text=" + urllib.parse.quote(t, safe="")


def render(page):
    e = html.escape
    url = BASE + page["slug"] + "/"
    nav = "".join(
        f'<a href="../{p["slug"]}/"{" aria-current=\"page\"" if p is page else ""}>{p["nav"]}</a>' for p in PAGES)
    urdu = lambda s: ' lang="ur"' if re.search(r"[؀-ۿ]", s) else ""
    faq = "".join(f"<details><summary{urdu(q)}>{e(q)}</summary><p{urdu(a)}>{e(a)}</p></details>\n" for q, a in page["faq"])
    return f"""<!doctype html>
<html lang="en-PK">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{e(page["title"])}</title>
<meta name="description" content="{e(page["desc"])}">
<meta name="robots" content="index, follow, max-image-preview:large">
<link rel="canonical" href="{url}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Cobalt Cowork">
<meta property="og:url" content="{url}">
<meta property="og:title" content="{e(page["title"])}">
<meta property="og:description" content="{e(page["desc"])}">
<meta property="og:image" content="{BASE}img/og-cobalt-cowork.jpg">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" type="image/png" href="../img/favicon.png">
<link rel="stylesheet" href="../page.css">
<link rel="stylesheet" href="{FONTS}" media="print" onload="this.media='all'">
<script type="application/ld+json">
{schema(page)}
</script>
{PIXEL}
</head>
<body>
<header><div class="wrap">
  <a href="../"><img src="../img/cobalt-cowork-logo.png" alt="Cobalt Cowork home" width="696" height="245"></a>
  <nav aria-label="Pages"><a href="../">Home</a>{nav}</nav>
</div></header>
<main class="wrap">
<span class="pill">{page["pill"]}</span>
<h1>{page["h1"]}</h1>
<p class="lead">{page["lead"]}</p>
{page["body"].strip()}
<h2>Questions people ask</h2>
{faq}<div class="cta">
  <h2>Come see the floor.</h2>
  <p>A free tour, a chai, then you decide. Launch seats are limited.</p>
  <div class="row">
    <a class="btn orange" href="../?book=seat">Claim your seat</a>
    <a class="btn line" href="../?book=tour">Book a free tour</a>
    <a class="btn line" href="{wa_link(page)}">WhatsApp 0303 9866762</a>
  </div>
</div>
</main>
<footer><div class="wrap">
  <p><b>Cobalt Cowork</b> · {ADDRESS}</p>
  <p><a href="{wa_link(page)}">WhatsApp 0303 9866762</a> · <a href="tel:+923054702171">Call 0305 4702171</a></p>
  <p><a href="{DIRECTIONS}" target="_blank" rel="noopener">Get directions</a> · <a href="https://www.instagram.com/cobaltcowork/" rel="noopener me">Instagram</a> · <a href="https://www.facebook.com/profile.php?id=61597183561461" rel="noopener me">Facebook</a> · <a href="https://www.linkedin.com/company/cobalt-cowork/" rel="noopener me">LinkedIn</a></p>
  <p>In collaboration with <a href="https://mellox.ai/" target="_blank" rel="noopener">Mellox AI, the AI marketing assistant for brands</a>.</p>
  <p>We use Google Analytics and the Meta Pixel (cookies) to measure visits and our ads.</p>
</div></footer>
</body>
</html>
"""


def sitemap():
    urls = [(BASE, "1.0"), (BASE + "courses/", "0.9"), (BASE + "trading-course/", "0.9")] + [(BASE + p["slug"] + "/", "0.8") for p in PAGES]
    rows = "".join(f"  <url><loc>{u}</loc><lastmod>{TODAY}</lastmod><priority>{pr}</priority></url>\n" for u, pr in urls)
    return f'<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n{rows}</urlset>\n'


def main():
    for site in SITES:
        if not site.exists():
            continue
        for page in PAGES:
            (site / page["slug"]).mkdir(exist_ok=True)
            (site / page["slug"] / "index.html").write_text(render(page), encoding="utf-8")
        (site / "page.css").write_text(CSS, encoding="utf-8")
        (site / "sitemap.xml").write_text(sitemap(), encoding="utf-8")
        print("built", len(PAGES), "pages in", site.relative_to(ROOT))


if __name__ == "__main__":
    main()
