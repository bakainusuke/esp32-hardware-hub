# ESP32 Hardware Showcase Hub

Interactive 3D ESP32 hardware showcase built with **Next.js App Router**, **React Three Fiber**, **Shiki**, and an **Apple Liquid Glass** studio UI (`VI | EN` bilingual).

## Key Features
- **Full-Bleed 3D Hardware Studio**: Interactive boards, copper touch pad, relays, and animated SG90 servos with procedural DuPont jumper routing (`CatmullRomCurve3`).
- **Bidirectional Wire ↔ Code Sync**: Hover or click any 3D wire, Pinout row, or highlighted C++ firmware line to sync both views automatically.
- **Single Source of Truth + Security Guard**: Firmware files under `content/projects/<slug>/firmware/` drive both the web viewer and generated `.zip` downloads, validated by `npm run validate:projects` to block leaked `wifipass.h` or credentials.
- **Agent-Ready**: Drop a new ESP32 project folder and follow [AGENT_GUIDE.md](./AGENT_GUIDE.md).

## Commands

```bash
npm install
npm run validate:projects   # Validate schemas, pins, codeRefs, and secrets
npm run build:zips          # Package firmware/*.zip into public/downloads/
npm test                    # Run automated unit tests
npm run build               # Static export into ./out/
```

## Deploy to Cloudflare Workers Static Assets

The static output in `./out/` is configured via `wrangler.jsonc` and `cloudflare/worker.mjs`:

```bash
npm run build
npx wrangler deploy
```
