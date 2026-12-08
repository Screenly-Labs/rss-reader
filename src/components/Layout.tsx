import { html, raw } from 'hono/html'
import { analyticsBootstrap } from '@screenly-labs/signage-kit/analytics-bootstrap'
import { PLAYER_PROFILE_PATH } from '@screenly-labs/signage-kit/analytics-server'
import { GATE } from '@screenly-labs/signage-kit/gate'
import type { Child } from 'hono/jsx'

interface LayoutProps {
  sentryId?: string
  gaId?: string
  feedId?: string
  feedTitle?: string
  v: string
  children?: Child
}

// Sentry / Google Analytics are optional: constants.ts ships empty IDs for this
// app, and these helpers render nothing when an ID is absent, so no broken
// script tags go out. Populate sentryIds/gaIds (per env) to enable them. When
// GA is on, main.ts tags every event with the feed `source`.
const sentryScript = (id?: string) =>
  id
    ? html`<script src="https://sentry.srly.io/js-sdk-loader/${id}.min.js" crossorigin="anonymous"></script>`
    : ''

// The `source`/`source_title` on the config call ride along on GA4's automatic
// page_view, so a visit is attributed to its feed (main.ts tags the same pair on
// every later event).
// The kit bootstrap owns the config call so it can pin client_id to the Screenly device id,
// making one screen one GA4 user: GA4's own client_id lives in the _ga cookie and these players
// largely boot with fresh storage, so it churns. The feed pair is passed as configParams and
// merged under client_id, so the feed attribution above is unchanged.
const gaScript = (id?: string, feedId?: string, feedTitle?: string) =>
  id
    ? html`
      <script async src="https://www.googletagmanager.com/gtag/js?id=${id}"></script>
      ${raw(
        analyticsBootstrap({
          gaId: id,
          profilePath: PLAYER_PROFILE_PATH,
          configParams: { source: feedId ?? '', source_title: feedTitle ?? '' }
        })
      )}`
    : ''

const Layout = (props: LayoutProps) => html`<!DOCTYPE html>
  <html lang="en">
    <head>
      <meta charset="utf-8" />
      <title>${props.feedTitle ? `${props.feedTitle} — Screenly RSS Reader` : 'Screenly RSS Reader'}</title>
      <meta name="viewport" content="width=device-width, initial-scale=1.0" />
      <meta name="description" content="A full-screen RSS / Media RSS reader for digital signage." />
      <!-- Unversioned to match the @font-face URLs in main.css, so the preload
           is actually used (no duplicate fetch). Fonts are cached immutably by
           the /static/fonts/* rule in index.tsx. -->
      <link
        rel="preload"
        href="/static/fonts/bricolage-grotesque-latin-standard-normal.woff2"
        as="font"
        type="font/woff2"
        crossorigin
      />
      <link
        rel="preload"
        href="/static/fonts/hanken-grotesk-latin-wght-normal.woff2"
        as="font"
        type="font/woff2"
        crossorigin
      />
      <!-- Shared degraded-mode gate from @screenly-labs/signage-kit, before the
           stylesheet so html.legacy is set on the first paint. -->
      ${raw(GATE)}
      <link rel="stylesheet" href="/static/styles/main.css?v=${props.v}" />
      ${sentryScript(props.sentryId)}
      ${gaScript(props.gaId, props.feedId, props.feedTitle)}
      <!-- main.js is the bundled, self-executing classic script (no ES module
           export), so a plain async <script> runs it and any cached HTML stays
           compatible across deploys. The ?v= busts it whenever the bundle
           changes. It is built from main.ts/render.ts by build.ts. -->
      <script src="/static/js/main.js?v=${props.v}" async defer></script>
    </head>
    <body>
      ${props.children}
    </body>
  </html>`

export default Layout
