# BEST CAR STAR auction client portal

Only `/auction/` is changed. Direct-purchase files at the repository root are independent.

## Build

Run `npm ci` and `npm run build` in this directory. Commit the bundled `portal.js` and `catalog.js` alongside source and lockfile. GitHub Pages serves these files directly. The public Supabase key is intentionally browser-visible; authorization is enforced by database RLS. Never add service-role keys here.

## Routes

- `/auction/`: public demo catalog and authenticated demo pre-bids.
- `/auction/login/`: registration, login, confirmation landing and password recovery.
- `/auction/account/`: own bids, edits until the database deadline, logout.

## Required Supabase email setup

Project: `wicormiabeufioouzwoa`.

In Authentication → URL Configuration, set Site URL to `https://bestcar146-afk.github.io/auction/login/` and add these exact redirect URLs:

- `https://bestcar146-afk.github.io/auction/login/`
- `https://bestcar146-afk.github.io/auction/login/?mode=recovery`

Keep email confirmations enabled. Configure custom SMTP under Authentication → Emails to deliver signup and recovery emails to clients outside the Supabase organization. Default SMTP only delivers to authorized team addresses. Do not add clients as Supabase organization members to work around this restriction.

The connector does not expose SMTP/auth URL configuration. These settings need an authenticated dashboard session. Browser forms and bid persistence can be tested with disposable confirmed QA accounts without sending email. Actual email delivery still needs separate verification after SMTP/redirect setup.

## Demo state and security

Nine explicitly marked demo vehicle records have a fixed testing deadline of November 30, 2026, 23:59 Korea time. The server owns minimum bids and closing times. A page reload never extends them. Demo bids are practice only and do not authorize purchases. Do not change `is_demo` to false without first completing real auction integration and customer terms.

Profiles are initialized from registration metadata after login. Metadata is never used to grant admin access. Clients can select only their own bids (administrators may read all); insert/update access remains ownership- and deadline-limited by RLS. No public admin enrollment exists. No admin client account has been designated yet.

Registration does not auto-submit pending bids: the client returns to the selected vehicle, reviews their restored amount, and clicks Save Demo Pre-Bid.

### Bidding access and external payments

`bidding_access` is separate from client-editable profiles. Missing rows mean inactive. Only members of `auction_admins` can insert/update access. Restrictive bid policies require enabled access on INSERT and active UPDATE; withdrawal stays available under the existing deadline/ownership rules. Real bidding remains blocked by the demo-launch policies.

Admin → Clients & bidding access provides Activate/Deactivate controls. Activation is manual after external verification; it does not record or process a payment. Deactivation leaves existing bids in place. Admin → Admin WhatsApp stores the public contact in `auction_contact` (international digits, no `+`). Clients can only read that contact. An empty number displays an honest unavailable-contact message rather than routing to an unverified recipient.

Client bidding controls recheck access before review/save; database RLS enforces it independently. `qa/admin-test.cjs` verifies admin rendering and the non-admin gate. Live rollback tests verified self-activation/inactive insert rejection, admin activation, permitted active bids, revocation, preserved withdrawal and protected contact settings.

### Approved bilingual redesign (December 2026)

The shared presentation files are `ui.js`, `vehicle-ui.js`, and `approved-redesign.css`. The Kolon and Autobell loaders remain independent, and K Car weekly is an additive source in the catalog and shared refresh workflow. The public source inventory does not contain an actual registration plate in the Kolon or Autobell summary; plate-specific source fields are accepted only if supplied, and otherwise display N:A. The actual auction start is shown separately from the bid deadline; do not derive it from a deadline. Existing demo images are clearly marked illustrative; when no matching source image exists the interface shows an honest unavailable-photo placeholder.

K Car weekly inventory is read from its public weekly listing feed and its referenced vehicle photos by `scripts/update_kcarweekly.py`; daily auctions are excluded. Listed KRW starting amounts use the existing exchange-rate feed. Client pre-bids are stored with BEST CAR STAR for admin review and are never submitted to K Car. Apply `supabase/migrations/20261206010000_kcar_weekly_prebids.sql` before enabling K Car pre-bids; records remain marked demo under the current demo-launch policy.

Apply `sql/approved-redesign.sql` once before releasing the cache-busted frontend. It adds nullable vehicle metadata, authenticated bid-removal events retaining the previous amount/status, admin-only archive history, reversible saved snapshots, winner snapshots/audit and non-confidential own-bid outcome status. Existing bids aren't deleted; winner revocation removes only the current result projection while the audit retains it. Old saved-vehicle hard-delete access is intentionally disabled, rather than allowing an obsolete cached UI to destroy snapshots. Existing real-bidding-disabled policies, authorization, minimum bids and server deadlines are unchanged.

Build all three bundles (`portal.js`, `catalog.js`, and `admin.js`) with `npm ci && npm run build` from `auction/`. Run these regression tests from the repository root:

- `node auction/tests/bid-access.cjs`
- `node auction/tests/saved-vehicles.cjs`
- `node auction/tests/redesign-helpers.cjs`
- `python auction/scripts/test_catalog_lifecycle.py`

For code rollback, revert only the redesign commit(s) so newer automated inventory snapshots remain intact; leave the additive history migration in place to retain records. Do not drop archive/removal/audit tables during rollback. Older cached saved-removal controls cannot permanently delete a snapshot after the migration.
