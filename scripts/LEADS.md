# Where website leads go

Every button on the site (Claim my seat, Book a free tour, Save my seat, Apply for incubation, Get the packages, registration, bootcamp, course) opens one short form. On submit:
1. The lead is saved (Google Sheet when live, `data/leads.csv` on this computer).
2. The visitor sees "You're in" and is taken to WhatsApp (0303 9866762) after 4 seconds, with their details already typed in. They can tap "Stay here" to cancel.

So every lead reaches you twice: a row in the sheet and a WhatsApp chat.

## The lead tracker: Google Sheet "Cobalt Leads" (free, about 5 minutes, once)
1. Open sheets.new (signed in to the Google account that should own the leads). Name it **Cobalt Leads**.
2. Extensions > Apps Script. Delete what is there, paste all of `scripts/leads-google-sheet.gs`, click Save.
3. In the function menu at the top choose **setup**, click Run, and allow access. This builds:
   - **Leads** tab: newest on top. Received time (Pakistan), Status dropdown (New, Contacted, Tour booked, Visited, Paid, Not interested, coloured), what they want, name, phone, a **Chat** link that opens WhatsApp with them, their answers, and a Follow-up notes column. Ad source columns at the end.
   - **Summary** tab: leads today, this week, total, not contacted yet, paid, and counts by product and status.
4. Deploy > New deployment > gear icon > **Web app**. Execute as **Me**. Who has access **Anyone**. Deploy.
5. Copy the web app URL (ends in `/exec`). Open it once in the browser: it should say `{"ok":true,"service":"Cobalt leads"}`.
6. In `website/index.html`, set `const LEADS_URL = 'https://script.google.com/macros/s/.../exec';`
7. Submit one form on the live site. A row appears in **Leads** and you get an email "New Cobalt lead: ...".

Share the sheet with Yaseen or the sales team from the Share button. On the phone use the Google Sheets app. File > Download > Excel gives an .xlsx at any time.

If you change the script later: Deploy > Manage deployments > edit > Version: New version (the URL stays the same).

## On this computer (testing)
`python scripts/site_server.py` (the `website` preview does this). Leads land in `data/leads.csv` (opens in Excel). The self-test (`?test`) writes to `data/leads-test.csv` and never to the real sheet.

## If something fails
If saving fails, the lead stays in the visitor's browser and is retried on their next visit, and they still land on WhatsApp, so no lead is lost.

## Daily routine
Filter Status = New. WhatsApp each one the same day with the Chat link, then set the Status.
