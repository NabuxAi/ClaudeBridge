# WPAgentra international launch
The source and database are isolated from the existing service. The original production site is unchanged.
- English-only UI and $49 USD / 30-day pilot.
- PayPal checkout: https://www.paypal.com/ncp/payment/PLB-TAMSPHJAMZ2J (verified ACTIVE in connected PayPal; can be overridden with PAYPAL_PAYMENT_LINK).
- A return URL is not proof of payment; merchant verification and manual activation are required until approved webhooks and entitlement handling are implemented.
- Run with new credentials: POSTGRES_PASSWORD, AUTH_SECRET, PUBLIC_PANEL_URL, EMAIL_SERVER, EMAIL_FROM, PAYPAL_PAYMENT_LINK.
- Production domain: https://wpagentra.nabuxai.com (configured by owner). Traefik routes traffic via existing coolify external Docker network.
- Local container run: docker compose -p wpagentra -f docker-compose.wpagentra.yaml --env-file .env.wpagentra up --build -d
- Launch blockers: final legal terms and privacy review, merchant identity, PayPal completed-payment verification, login/email/connected plugin backend localization, correct plugin branding and downloading, real-site onboarding testing.

- International deployment builds the WPAgentra connector with WPAGENTRA_PUBLIC_URL set to the exact public HTTPS origin; do not use old DigiWP connector ZIPs.
- Server tests: 414 total, 390 passed, 0 failed, 24 skipped without a dedicated test Postgres database.
