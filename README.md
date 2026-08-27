# VXLAN Fabric Addressing Calculator — on Pagelove

A calculator and shared register for a VXLAN fabric addressing schema, built as a
[Pagelove](https://pagelove.com/) application: HTML documents *are* the app, and the
platform supplies storage, validation, authorization, and live updates.

**One number in, everything out.** Pick a `SUBNET` (26–255) and a mask, and every
other allocation is derived deterministically:

| Resource | Formula |
|---|---|
| IP subnet | `10.<DC_ID>.<SUBNET>.<SEGMENT>/<MASK>` |
| Workload VLAN | `<SUBNET><SEGMENT_ID>` (concatenated) |
| L3 VNI VLAN / FW transit VLAN | `<VRF_ID>` / `<VRF_ID>9` |
| Workload VNI / L3 VNI | `<VRF_ID:4><VLAN:4>` / `<VRF_ID:4>0000` |
| Multicast group | `239.0.<SEGMENT_ID>.<SUBNET>` |
| Firewall /29s | `100.<DC_ID>.<150|160 + ⌊VRF/32⌋>.<(VRF%32)×8>/29` |

The **Concept**, **Calculator**, **Scenarios** and **Reference** tabs explain and
explore the schema. **Networks** turn it into a team tool: a shared register of
SUBNET allocations with server-side enforcement and a machine-readable API.

## How teams use it

1. **Create a network** from the Quick Start (name + `DC_ID`). You get a page at an
   unguessable address, `/n/<20-char-id>/`.
2. **Share the link.** There are no accounts: the link *is* the key. Everyone holding
   it can add and remove allocations and sees each other's changes live (SSE).
3. **Allocate together.** The register suggests the next free SUBNET, warns about
   overlaps, and the server rejects duplicates and misaligned prefixes.
4. **Automate.** Each network is an HTML document with microdata. Fetch it with
   `Accept: application/ld+json` for JSON-LD, or `Accept: text/event-stream` for
   its change stream.

## Architecture

```
src/                 Svelte 5 app (Vite). calc.js is the ONLY place the maths lives.
site/platform/       Pagelove data model, enforced server-side:
  schemas.tmpl.html    Network + Allocation schemas; calc.js is inlined into a JS
                       @validate so browser and server run identical rules; a Sessel
                       @validate on the parent schema enforces per-network uniqueness
  rules.html           global AuthorizationRules (hide internals, allow creation)
  constraints.html     closed ShapeConstraints on the writable regions
  triggers.html        guards: no whole-document writes; allocation ↔ network pinning
site/templates/      new-network.html — Liquid template; POST {name,dcId} → 301 to
                     the new /networks/<id>/data.html, which carries its own rules
scripts/build-site.mjs  assembles dist/ (inlines calc.js, generates the /n/:id/ route page)
scripts/deploy.mjs      WebDAV deploy with ETag If-Match
test/                vitest: primitives, documented scenarios, ~19k-case oracle parity, golden file
```

Every mutation from the browser is a plain HTTP verb on one element:
`POST /networks/<id>/data.html` with `Range: selector=#allocations` appends an
allocation; `PUT`/`DELETE` with `selector=#allocations > li#<id>` edits or removes one.
No application server exists.

### Security model

- A network's id is ~100 bits of randomness; the URL is a capability, like a
  shared-document link. Treat it accordingly.
- Network documents contain their own `AuthorizationRule`s (rules are discovered
  host-wide), so a visitor must never be able to write an arbitrary document there.
  A trigger refuses every whole-document `PUT` that arrives from a client (the
  platform's templated-creation write is internal and distinguishable), confines
  selector `PUT`s to the forms the app issues, and closed shape constraints reject
  anything but the expected elements/attributes. Nothing grants `DELETE` or `MOVE` of
  a whole document.
- Allocation rules (range, mask, boundary alignment, VRF consistency) and per-network
  SUBNET uniqueness are enforced server-side on every write.

## Develop, test, build

```bash
npm install
npm run dev        # Vite dev server (calculator only; networks need the platform)
npm test           # vitest — do not change calc.js without updating the golden file
npm run build      # vite build + scripts/build-site.mjs  → dist/
```

## Deploy

Copy `.env.example` to `.env` and fill in your Pagelove host (values come from the
Pagelove console; use the host's exact advertised `webdav-url`):

```
PAGELOVE_WEBDAV_URL=https://dav-<your-host>.onpagelove.com/
PAGELOVE_PUBLIC_URL=https://<your-host>.onpagelove.com/
PAGELOVE_API_KEY=pk_…            # or put the key alone in ./.apikey
```

Then:

```bash
npm run deploy:dry   # list what would be written
npm run deploy       # MKCOL + PUT everything in dist/, verify read-back
```

`.env` and `.apikey` are git-ignored. The host's default-GET mode should be `allow`
(the calculator is public); `rules.html` denies reads of `/platform/*` and `/templates/*`.

## Platform notes

Behaviours observed while building this (they shaped the design):

- Composite `unique` groups are enforced only on whole-document writes, not on
  selector `POST`/`PUT` — hence the Sessel uniqueness validator.
- Property-level `@validate` slots and `@computed` properties did not evaluate;
  all validation is schema-level.
- `AuthorizationRule` `action` values must be lowercase when written through the
  public plane; Liquid does not support `{%- -%}` whitespace control; templated
  creation exposes `request.body.*` but not `request.query.*`.
- End-user OIDC login is a per-organisation feature flag; without it the app uses
  the share-by-link model above.

## License

[MIT](LICENSE).
