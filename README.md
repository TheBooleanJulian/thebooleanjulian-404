# thebooleanjulian-404

One Cloudflare Worker that shows a branded 404 page on any `*.thebooleanjulian.dev` or
`*.accurova.com` hostname that no app answers. It replaces the Zeabur 404 page.

**State: deployed to workers.dev only, no routes. The `*-lab` canary passed on 2026-12-22 (GET, POST, redirect,
cookies, WebSocket and the app's own 404 all passed through). The full wildcards are not on yet.**

![404 page](docs/screenshots/404.png)

## How it works

- `src/worker.js` forwards every request first. If an app answers, its response is returned untouched.
  If nobody claims the hostname, it returns the 404 page (plain text for non-browsers).
- `src/page.js` is the page. The brand follows the hostname. The `#stage` element is the slot for the fun part.
  The CSP currently blocks scripts, so allow them in `worker.js` when that part needs JavaScript.

## Run

```
npm test
npx wrangler dev
```

## Going live

**Never point a wildcard route at a Worker that always returns a 404.** Wildcard routes run before custom domains, so
it would replace every live app in the zone. This happened on xymiku39.com, where an old wildcard route
took over all its subdomains.

1. Deploy with no routes and check the workers.dev address.
2. Canary: attach a test Worker to `app-lab.thebooleanjulian.dev` as a custom domain, and route
   `*-lab.thebooleanjulian.dev/*` here. The app must still load, and `nope-lab` must show the 404 page.
3. Add `*.thebooleanjulian.dev/*`, check every live hostname, then do the same for `*.accurova.com/*`.

Rollback: delete the wildcard route.

## Known limits

- With wildcard routes, every request to every app in the zone also runs this Worker and counts towards the
  Workers request quota, including static files that are otherwise free.
- The wildcard DNS records must stay (proxied), or unknown hostnames stop resolving. They point to Zeabur,
  which shuts down on 2026-12-31. After that, unknown hostnames wait for a connection timeout before the page
  shows, so the records need a new target that fails fast.
- Unknown paths inside a live app are that app's own 404, not this one.
- `juliancheung.com` and `xymiku39.com` have no wildcard DNS, so unknown subdomains there do not resolve at all.
