# Gittel302 / Home-assistant

Your own copy of every outside piece your Home Assistant uses, with the security fixes from the review (Dec 28, 2026) applied. Nothing here updates by itself: code only changes when a commit lands in this repo.

## What's in here

| Folder | What it is | Copied from (commit) |
|---|---|---|
| `wyze_bridge/` | Home Assistant app: Wyze cameras, **built on your machine from the source in `wyze_bridge/src`** | IDisposable/docker-wyze-bridge `316bc8a`, go2rtc fork `d7c2f78` |
| `zerotier/` | Home Assistant app: ZeroTier remote access, built from official ZeroTier source 1.16.2 | hassio-addons/addon-zerotier `b74d47f` |
| `config/custom_components/dreo/` | Dreo purifier integration (installed directly, no HACS) | JeffSteinbok/hass-dreo `7c75198` (v1.15.0) |
| `config/custom_components/localthings/` | Samsung oven, cooktop, microwave and fridge, **locally over your Wi-Fi** (no paid SmartThings plan, no Samsung cloud after setup) | mbillow/localthings `0338d07` (v0.44.0); protocol library smartthings-local v0.1.30, source in `vendor-src/` |
| `config/custom_components/resideo/` | Honeywell T9 thermostat via your **Resideo Connect** login (no developer account) | sfcodes/ha-resideo `8dfec62` (v0.7.1) |
| `config/www/gittel/` | Dashboard cards, built from `cards-src/` | Mushroom `5c73174`, Bubble Card `2c3b43d`, card-mod `1100531` (v4.2.1) |
| `config/` | Your configuration, automations, dashboard and theme | — |
| `cards-src/` | Source code of the three card packs, so they can be rebuilt and reviewed | see above |
| `repository.yaml` | Makes this repo a Home Assistant app store | — |

## Security changes compared with the originals

- **Wyze Bridge**
  - Builds from the source in this repo. No prebuilt images and no downloads from the original authors.
  - **Passwords are required at setup.** The app won't start until `bridge → username/password`, `bridge → stream_auth` and `go2rtc → api_username/api_password` are set. Login is always on for direct access from other devices.
  - Viewing through Home Assistant (its sidebar panel) never asks for a password, because Home Assistant already signed you in.
- **Bubble Card**
  - Names, states, song titles and calendar text are escaped, so they can't inject HTML into the dashboard.
  - The community module store is disabled.
  - All 1,877 of Bubble Card's own tests pass with these changes.
- **card-mod**: rebuilt from source, and the result is byte-for-byte identical to the file the author shipped.
- **LocalThings**: reviewed. It only connects to your appliances on your network. At first setup it reads one public certificate from Samsung, and sends nothing. The library is pinned to exactly v0.1.30, which I checked is identical to its published source. The one relaxed TLS setting applies only to older (2018–2022) appliances on port 8888, as its docs say.
- **Resideo**: reviewed. It has no extra libraries and only talks to Resideo's own servers. It stores a sign-in token, never your password, and its logs don't show tokens. If Resideo asks for a CAPTCHA, you solve it yourself in the browser. It uses Resideo's app connection, which isn't officially public, so Resideo could change it.
- **No HACS needed.** Dreo and the cards are installed straight from this repo.

## Install

1. **Add your app store:** Home Assistant → Settings → Apps → App Store → ⋮ → Repositories → add `https://github.com/Gittel302/Home-assistant`.
2. **Wyze Bridge:** install it from the **Gittel302 Home Assistant apps** section. The first install compiles from source and takes about 10 to 20 minutes. Fill in **all** the passwords in Configuration, then start it.
3. **ZeroTier:** to switch to your build, uninstall the community ZeroTier app, then install the one from your store. It keeps the same ZeroTier identity, so there's no need to re-authorize it.
4. **Config files:** copy everything inside `config/` into Home Assistant's `/config` folder with the Studio Code Server or Samba app. Rename `secrets.yaml.example` to `secrets.yaml` and fill it in. Then Developer tools → YAML → Check configuration → Restart.
5. **Add devices:** use the dashboard's **Connect** page.

## Rebuilding the cards

```
cd cards-src/mushroom    && npm ci --ignore-scripts && npm run build   # -> dist/mushroom.js
cd cards-src/bubble-card && npm ci --ignore-scripts && npx webpack     # -> dist/
cd cards-src/card-mod    && npm ci --ignore-scripts && npm run build   # -> card-mod.js
```
Copy the results into `config/www/gittel/`.

## Still outside (can't be avoided)

- The Go compiler image (`golang:1.27.5-alpine`), the Home Assistant base images, Alpine packages, and Go and npm modules. Go modules are checked against `go.sum`, and npm against `package-lock.json`.
- The ZeroTier app's base image (`ghcr.io/hassio-addons/base:21.1.0`), and ZeroTier's own source from github.com/zerotier.
- The vendors' clouds: Wyze, Dreo and Samsung.

## Licenses

Each copied project keeps its license: Wyze Bridge (AGPL-3.0) is in `wyze_bridge/src/bridge/LICENSE`, ZeroTier app in `zerotier/LICENSE.md`, Dreo in `licenses/`, and the cards in `cards-src/*/LICENSE*`.
