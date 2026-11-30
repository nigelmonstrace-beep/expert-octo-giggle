"use strict";

/*
 * Phobia built-in configuration.
 * Walang kailangang i-set na environment variable: ang bot at dashboard ay gagana agad.
 * Optional lang ang mga value dito. Kung may naka-set na env var na pareho ang pangalan,
 * iyon ang mananaig sa value dito.
 *
 * Facebook session: i-paste sa dashboard (Proxy & Session), hindi na kailangan ng FB_COOKIES.
 */
const CONFIG = {
  // Neon PostgreSQL URL (optional). Kailangan lang para sa Countdown, Auto-lock, Mass SetNN,
  // Reaction at Raid Mode na naka-save. Kung blangko, gagana pa rin ang bot at dashboard.
  DATABASE_URL: "",

  // Messenger user IDs na pwedeng mag-!banat on/off/toggle (comma-separated). Optional.
  // Gumagana pa rin ang Banat ON/OFF sa dashboard kahit blangko ito.
  BOT_ADMIN_IDS: "",

  // Authenticated proxy (optional): http://USER:PASS@HOST:PORT
  // Naka-off ang proxy bilang default; i-on sa dashboard o lagyan ng value dito.
  PROXY_URL: ""
};

for (const [key, value] of Object.entries(CONFIG)) {
  if (value && !process.env[key]) process.env[key] = value;
}

module.exports = CONFIG;
