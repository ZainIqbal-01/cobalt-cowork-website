# Cobalt Cowork website

Co-working space, startup incubator and AI academy at Monetix Plaza, Jora Pull, Lahore.

## Run locally
    python scripts/site_server.py
Open http://localhost:4178 (add `?test` to run the built-in checks). Form leads save to `data/leads.csv`.

## Go live
- Upload the `website/` folder to any static host.
- Connect the Google Sheet lead tracker: `scripts/LEADS.md`.
- Set your domain: `python scripts/set_domain.py yourdomain.pk`
