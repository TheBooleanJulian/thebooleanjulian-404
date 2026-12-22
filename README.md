# thebooleanjulian-404

One Cloudflare Worker that shows a branded 404 page on any `*.thebooleanjulian.dev` or
`*.accurova.com` hostname that no app answers. It replaces the Zeabur 404 page.

**State: live on `*.thebooleanjulian.dev` and `*.accurova.com` since 2026-12-22.**

## Screenshots

`*.thebooleanjulian.dev`: every unused address is its own planet, with Museku to fly around it.

![Museku standing next to a neon 404 sign on a desert planet](docs/screenshots/planet.webp)

`*.accurova.com`: a photograph of 404 develops in a darkroom tray.

![A developed black and white print of 404 over a harbour](docs/screenshots/darkroom.webp)

## How it works

- `src/worker.js` forwards every request first. If an app answers, its response is returned untouched.
  If nobody uses the hostname, it returns the 404 page (plain text for non-browsers).
- Both wildcard DNS records are a proxied `AAAA 100::` (no server). A request for an unused hostname therefore fails
  with a 522 in under 0.1 s, which is how the Worker recognises it. A real site that is down gives a slow 522 (~19 s)
  or another 52x, and that error passes through. Keep both records, and keep them proxied.
- `src/page.js` builds the page and picks the scene from the hostname. The message and home link are plain HTML, so
  they work without JavaScript. Everything is inline in one response, and the CSP only allows that one script.
- `src/planet.client.js`: planet, landscape and flight. The planet is generated from the name, so changing
  `planetFrom` changes everyone's planet. Controls: hold anywhere, arrow keys, WASD or space.
- `src/darkroom.client.js`: the print. It develops by itself in about 10 seconds; moving over it is faster.
- Both scenes follow light and dark mode, and stay still for visitors who prefer reduced motion.
- Museku's sprites are cut from `art/museku-lowpoly-sheet.webp` by `tools/cut_sprites.py` into `src/museku.sprites.js`.

## Run

```
npm test
node tools/preview.mjs   # http://localhost:8797/?host=any-name.accurova.com
```

## Going live

**Never point a wildcard route at a Worker that always returns a 404.** Wildcard routes run before custom domains, so
it would replace every live app in the zone. This happened on xymiku39.com, where an old wildcard route
took over all its subdomains.

These steps are done for both domains. Repeat them to add another one.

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
- Until 2026-12-31, `mikuquest`, `miku-bday` and `bot-core-canary` (all `.thebooleanjulian.dev`) have their own A
  records to Zeabur. Delete each record once its app has moved or been retired; the hostname then shows this page.
  The Zeabur check in `isUnclaimed` can be deleted at the same time.
- Unknown paths inside a live app are that app's own 404, not this one.
- `juliancheung.com` and `xymiku39.com` have no wildcard DNS, so unknown subdomains there do not resolve at all.
