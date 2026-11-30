# Phobia 🎄 — Banat Bot

## Runtime

- Node.js 18 or newer (Node 22 recommended).
- Start command: `npm start`
- Health endpoint: `/health`
- Dashboard: `/` or `/dashboard`
- Dashboard API: origin-restricted `/api/dashboard/*` endpoints; management endpoints require the dashboard API key.

## Configuration (walang kailangang env variable)

Gagana agad ang bot at dashboard nang walang env vars.

- Dashboard: walang password, bukas agad.
- Facebook session: i-paste sa dashboard (Proxy & Session). Hindi na kailangan ang `FB_COOKIES`.
- Proxy: naka-off bilang default; i-on sa dashboard kung kailangan.
- Optional na settings (Neon `DATABASE_URL`, `BOT_ADMIN_IDS`, `PROXY_URL`): i-edit sa `config.js`. Ang env var na may parehong pangalan ang mananaig kung meron.
- Kung walang `DATABASE_URL`, hindi gagana ang naka-save na Countdown, Auto-lock, Mass SetNN, Reaction at Raid Mode; gumagana ang iba.
- Optional tuning: `BANAT_DEFAULT_ON=true`, `BANAT_GLOBAL_SEND_LIMIT=2`, `BANAT_THREAD_COOLDOWN_MS=12000`.

Never commit Facebook cookies or dashboard keys. Prefer setting them as private service environment variables. The dashboard can accept a cookie header or JSON appstate export and keeps the normalized session in process memory only. On Render Free, local files and process memory are temporary. Facebook sessions must be re-entered after restart/spin-down, and a client installation identity may need owner reapproval if its local identity file is lost. Do not commit or share session values.


## Banat commands

Send these in the target Messenger group:
- `!banat on`
- `!banat off`
- `!banat toggle`
- `!banat status`
- `!banat help`

Only IDs listed in `BOT_ADMIN_IDS` can run the state-changing `on`, `off`, and `toggle` commands. Status and help remain available to everyone. If no admin IDs are configured, state-changing commands are denied.

## Dashboard behavior

The dashboard ships with a Christmas theme: twinkling lights, falling snow, a Christmas countdown, and Christmas Red / Holly Green / Gold accent presets (Appearance → Theme). It respects `prefers-reduced-motion`.


The dashboard displays session connection state, process state, uptime, Node version, memory, and recent dashboard control events. Start/pause buttons only resume or pause message processing; they do not log in, log out, or replace the Facebook session. The event list is in-memory and resets when the process restarts.

The dashboard API's origin check is controlled by `PHOBIA_DASHBOARD_ORIGIN`. Dashboard-provided Facebook sessions are process-memory-only and are cleared by restarts or Render Free spin-downs.

## Safety and deployment

Keep this branch separate until syntax checks and a real test session are verified. Do not deploy solely because the dashboard page loads. Confirm the dashboard API key, CORS origin, session login, command handling, direct targeting, thread cooldown, and pause/resume behavior before merging.


## Phobia controls

The dashboard's Countdown, Mass SetNN, Auto-lock GC name, and MESS target settings are owner-managed. No password is needed. Dashboard origin allowlisting is an additional browser restriction, not a replacement for the owner key.

Persistent feature configuration and countdown history use Neon PostgreSQL. The controls store uses `PHOBIA_CONTROLS_DATABASE_URL` when supplied, then falls back to `PHOBIA_DATABASE_URL` or `DATABASE_URL`. No extra database is required when the existing Neon connection is available.

- **Countdown:** choose a group and a member by Messenger ID. The default inactivity period is five minutes, followed by 1–100 at two-second intervals. A message from the selected member during the count cancels the run and records a loss; a completed count records a win. Active state and history are persisted so a restart can resume safely.
- **Mass SetNN:** select up to 50 current group members and apply one nickname. Membership is revalidated server-side and changes are serialized with a delay between writes.
- **Auto-lock GC name:** save an expected title per group. Title-change events trigger repair, with a ten-minute reconciliation fallback and a bounded repair cooldown.
- **MESS reactions:** select everyone, group admins, or one chosen member. Custom targets are scoped to the selected Messenger group and saved in Neon.

The features are independent per `test-bot` namespace. They do not alter the main bot or its dashboard. Test these controls in a group where you have permission to change nicknames and group titles before relying on them.

## Raid Mode

Raid Mode is a dashboard-only persistent group-theme enforcer. It can enforce the selected group's title, one configured nickname across current members, and the configured group photo. It does not send Messenger activation or confirmation messages.

All Raid Mode data is stored in the existing Neon PostgreSQL database: theme settings, uploaded group photo bytes, selected groups, and enforcement history. The app automatically creates or upgrades the Raid Mode tables during startup. Test Bot uses the `test-bot` namespace so its group activation state stays separate from other bot instances sharing the same Neon database.

Only the existing database connection is needed:
- `PHOBIA_DATABASE_URL` (preferred when already configured), or
- `DATABASE_URL` as a fallback.
- `PHOBIA_RAID_DATABASE_URL` is optional and only needed if Raid Mode should use a different Neon database.

No Cloudflare R2, S3 bucket, object-storage credentials, or separate image service is required. Group photos are stored in Neon as BYTEA, with PNG, JPEG, and WebP uploads limited to 5 MB. Existing dashboard API-key authorization and Messenger session permissions still apply.

Activation requires a saved theme, uploaded photo, selected groups, and explicit dashboard confirmation. Event-driven repairs listen for group title/photo, nickname, and membership/admin mutations. A 10-minute reconciliation loop provides a fallback; the image is re-applied at most every 30 minutes during periodic reconciliation. Failed repairs record dashboard-visible status and use bounded backoff, with longer waits for rate-limit responses. Emergency Stop disables enforcement for all groups in this Test Bot namespace.

Before activation, verify Neon connectivity, dashboard API key authorization, Messenger session permissions, and a live test group.

## Reply timing and Spam Mode

The group dashboard's **Reply delay seconds** is an explicit minimum wait before an automatic Banat reply begins. Enter `5` for five seconds; the backend stores milliseconds and logs the scheduled delay. An empty value uses the humanized default. The send queue's separate per-group cooldown remains independent.

**Spam Mode** is an owner-controlled dashboard action for one selected Messenger group. Enter a message or a list and an interval (2–3600 seconds; default 6). A compact numbered list such as `1. lah 2. oo 3. sige`, or newline-separated entries, is split into separate messages and sent in order once (`1. lah`, then `2. oo`, then `3. sige`). Plain multi-line entries are also sent separately. A single message is repeated with an increasing number prefix through 1000 sends. Every send waits for the configured interval; the first message is delayed by that interval. Runs stop when the list finishes, after 1000 repeated sends, when manually stopped, on send failure, Messenger disconnect, bot pause, or license revocation. Only one run can be active per group; runs do not resume after a process restart.
