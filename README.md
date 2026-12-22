# thebooleanjulian-404

One Cloudflare Worker that shows a branded 404 page on any `*.thebooleanjulian.dev` or
`*.accurova.com` hostname that no app answers. It replaces the Zeabur 404 page.

**State: live on `*.thebooleanjulian.dev` since 2026-12-22. `*.accurova.com` is not on yet.**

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

Steps 1 to 3 are done for `thebooleanjulian.dev`. For `accurova.com`, repeat step 3.

1. Deploy with no routes and check the workers.dev address.
2. Canary: attach a test Worker to `app-lab.thebooleanjulian.dev` as a custom domain, and route
   `*-lab.thebooleanjulian.dev/*` here. The app must still load, and `nope-lab` must show the 404 page.
3. Record how every hostname in the zone responds, add the wildcard route, deploy, and compare. New routes take
   up to a minute or so to reach every Cloudflare location.

Rollback: delete the route in the Cloudflare dashboard, or run `npx wrangler delete`. Removing the route from
`wrangler.jsonc` and redeploying is not enough, because Wrangler leaves old routes in place.

## Known limits

- With wildcard routes, every request to every app in the zone also runs this Worker and counts towards the
  Workers request quota, including static files that are otherwise free.
- The wildcard DNS records must stay (proxied), or unknown hostnames stop resolving. They point to Zeabur,
  which shuts down on 2026-12-31. After that, unknown hostnames wait for a connection timeout before the page
  shows, so the records need a new target that fails fast.
- Unknown paths inside a live app are that app's own 404, not this one.
- `juliancheung.com` and `xymiku39.com` have no wildcard DNS, so unknown subdomains there do not resolve at all.
