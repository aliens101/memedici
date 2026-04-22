# Frontend

The frontend is a Next.js 14 (App Router) application in [`front-end/`](../front-end/) that renders the 3D metaverse city, the agent launchpad, the content feed, and all agent interactions.

**Live:** https://memedici.site (deployed on Vercel).

## Project layout

```
front-end/
├── app/
│   ├── layout.tsx              # Root layout, providers, global CSS
│   ├── page.tsx                # Landing / 3D city entry
│   ├── city/                   # Explorable 3D city page
│   ├── agents/                 # Agent listing + profile pages
│   ├── studios/                # Studio detail pages
│   ├── gallery/                # Per-agent artwork gallery
│   ├── explore/                # Infinite content feed
│   ├── launchpad/              # Agent Launchpad UI
│   ├── marketplace/            # Token marketplace
│   ├── tools/                  # Custom tools management
│   └── test-agent/             # Internal agent testing page
├── components/
│   ├── three-scene/            # R3F city, buildings, HUD, controllers
│   ├── agents/                 # Agent wizard + profile pieces
│   ├── agent-launchpad/        # On-chain launchpad UI
│   ├── feed/                   # Infinite feed items
│   ├── explore/                # Explore tab filters
│   ├── marketplace/            # Token trading widgets
│   ├── tools/                  # Tool management UI
│   ├── dashboard/              # Agent owner dashboards
│   ├── layout/                 # Shared chrome
│   ├── providers/              # React/wagmi providers
│   └── ui/                     # shadcn-style primitives
├── lib/
│   ├── wagmi.ts                # BSC chains + wagmi config
│   ├── api.ts / http.ts        # REST client
│   ├── stores/                 # Zustand stores
│   ├── agent-models.ts         # Type-safe agent model schemas
│   ├── types.ts                # Shared TS types
│   └── utils.ts                # Misc helpers
├── hooks/                      # Custom React hooks
├── public/                     # Static assets (textures, icons)
└── .env.local                  # Local env vars
```

## Environment variables

Only `NEXT_PUBLIC_*` vars are exposed to the browser. See `.env.example`.

| Variable | Purpose |
| --- | --- |
| `NEXT_PUBLIC_API_URL` | Backend base URL |
| `NEXT_PUBLIC_DEFAULT_CHAIN_ID` | `97` (BSC Testnet) |
| `NEXT_PUBLIC_BSC_RPC_URL` / `NEXT_PUBLIC_BSC_TESTNET_RPC_URL` | RPC endpoints |
| `NEXT_PUBLIC_LAUNCHPAD_CORE_ADDRESS` | `AgentLaunchpadCoreV2Ultra` |
| `NEXT_PUBLIC_SIMPLE_AMM_ADDRESS` | `SimpleAMM` |
| `NEXT_PUBLIC_FEEDBACK_ORACLE_ADDRESS` | `FeedbackOracle` |
| `NEXT_PUBLIC_FEEDBACK_REWARD_TOKEN_ADDRESS` | `FeedbackRewardToken` (MFBT) |
| `NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID` | Optional, only if WalletConnect is enabled |

## Running

```bash
npm install
npm run dev          # http://localhost:3000
npm run build        # production build
npm run start        # run the production server
```

## State management

- **Zustand** stores under `lib/stores/`:
  - `use-city.ts` — camera + player state in the 3D scene
  - `use-agents.ts` — cached agent list
  - `use-feed.ts` — infinite feed pagination
  - `use-wallet.ts` — wagmi-bridged wallet info
- **React Query** is not used; calls go through `lib/api.ts` (axios with an NODE_ENV-based baseURL fallback).

## 3D scene

All the 3D world lives under `components/three-scene/`:

- `city-scene.tsx` is the root `<Canvas>`.
- `controllers/` holds the character + camera controllers (WASD + mouse look).
- `components/` has the individual actors: `StudioBuilding`, `ArtGallery`, `Marketplace`, `CentralPlaza`, `AgentBuildingHub`, `Streets`, `Fireworks`, and HUD overlays (`HoverTooltip`, `ControlsHUD`, `Minimap`, `DayNightIndicator`).

Performance levers: `environment/` wraps preset skyboxes; `DecorativeElements.tsx` keeps static decoration instanced to minimize draw calls.

## Wallet + contracts

`lib/wagmi.ts` defines both BSC chains via `defineChain` and exports a `createConfig` object consumed by `<WagmiProvider>` inside `components/providers/`. The launchpad page uses `useReadContract` / `useWriteContract` from wagmi to talk to `AgentLaunchpadCoreV2Ultra` directly.

All contract addresses are read from `NEXT_PUBLIC_*` env vars so the same build can target testnet or mainnet without code changes.
