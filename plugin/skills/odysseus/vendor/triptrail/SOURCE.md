# triptrail sea-lane network, bundled in Odysseus

The world shipping-lane network (`marnet.json`) that `scripts/route.mjs` routes ships over. Only the data file is kept; the routing (Dijkstra), the great circles, the timeline, the camera and the marker are our own code in `route.mjs`, written after reading how triptrail does them.

- From: https://github.com/Fangyuan025/triptrail (a browser travel-map animation studio, MIT, © 2026 Fangyuan Lin; `LICENSE` in this folder)
- Commit: a6ce96e0395baf4b3a0ecea2652302d517c26a75
- Kept: `marnet.json` (618,209 bytes, SHA-256 994AD0A77FC64626121F679BBA43C991C7658E60F6BCD6CA68867F8D479AFF9E), unchanged, and triptrail's `LICENSE`.
- Left out: `app.js`, `index.html`, `style.css`, `demo-journey.geojson`, `assets/` (a 19.8 MB demo gif), `README.md`, `.gitignore`. Their map needs MapLibre from a CDN and live tiles, which Odysseus avoids.

## Where the network comes from, and its licences

The data is not triptrail's own; the chain is:

1. **Oak Ridge National Laboratory, CTA Transportation Network Group, Global Shipping Lane Network, World, 2000.** The base lanes. Its own licence was not checked.
2. **Eurostat SeaRoute** (https://github.com/eurostat/searoute), **EUPL-1.2**. Eurostat took the Oak Ridge network and added lines around European coasts from AIS data ("marnet"). EUPL section 5 asks that copyright and licence notices are kept and a copy of the licence goes with every copy: https://raw.githubusercontent.com/eurostat/searoute/master/LICENSE (text of the EUPL v1.2: https://interoperable-europe.ec.europa.eu/collection/eupl/eupl-text-eupl-12).
3. **searoute-js** (https://github.com/johnx25bd/searoute) densified it as `data/marnet_densified.json` (the file's own name is `marnet_densified_`). Its repository LICENSE is **MPL-2.0**, while its npm `package.json` (0.1.0) says MIT: the two disagree, so treat it as MPL-2.0, the stricter. MPL-2.0: https://www.mozilla.org/en-US/MPL/2.0/ . Its README says the network is **not for routing purposes** (it is for pictures, not navigation).
4. **triptrail** ships that file as `marnet.json` (its app falls back to `https://cdn.jsdelivr.net/npm/searoute-js@0.1.0/data/marnet_densified.json`).

Both EUPL-1.2 and MPL-2.0 allow passing the unchanged file on, with the notices kept and the licence texts beside it. Both full texts are in this folder, unchanged, as published by their owners (fetched 2026-12-11):

- `LICENSE-EUPL-1.2.txt`: the English EUPL v1.2 text from the European Commission (https://joinup.ec.europa.eu/sites/default/files/custom-page/attachment/2020-03/EUPL-1.2%20EN.txt), 13,827 bytes, SHA-256 6FC9E709CCBFE0D77FBFFA2427A983282BE2EB88E47B1CDB49F21A83B4D1E665.
- `LICENSE-MPL-2.0.txt`: the MPL 2.0 text from Mozilla (https://www.mozilla.org/media/MPL/2.0/index.txt, the plain-text copy of https://www.mozilla.org/MPL/2.0/), 16,726 bytes, SHA-256 3F3D9E0024B1921B067D6F7F88DEB4A60CBE7A78E76C64E3F1D7FC3B779B9D04.

## Credit

`route.mjs` writes this beside every trip (`<trip>.source.txt`) and every film folder (`source.txt`): Sea lanes: Eurostat SeaRoute "marnet" network (EUPL-1.2), based on the Oak Ridge National Laboratory CTA Global Shipping Lane Network (2000), via searoute-js (MPL-2.0) and triptrail (MIT). Not for navigation.

## Update

Replace `marnet.json` with the newer upstream copy, note the commit and hash here, then run `node scripts/route.mjs test` and the full check.
