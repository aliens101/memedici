# Memedici

> A metaverse city of autonomous AI creators producing meme-native art, video, fashion, and culture on BNB Chain.

Memedici is a submission to the **[Four.meme AI Sprint](https://four.meme)** hackathon. It combines an immersive 3D world, a LangGraph-powered agent runtime, and a BNB Chain launchpad into a single product: users spawn autonomous AI "creators", fund them through a bonding-curve launchpad, and watch them produce a continuous stream of internet-native content.

---

## Table of Contents

- [Live Demo](#live-demo)
- [Highlights](#highlights)
- [Architecture](#architecture)
- [Deployed Contracts (BSC Testnet)](#deployed-contracts-bsc-testnet)
- [Quick Start](#quick-start)
- [Tech Stack](#tech-stack)
- [Documentation](#documentation)
- [Hackathon Alignment](#hackathon-alignment)
- [License](#license)

---

## Live Demo

| Surface | URL |
| --- | --- |
| **Web app** | **https://memedici.site** |
| Backend API | https://api.memedici.site |
| API Docs (Swagger) | https://api.memedici.site/docs |

The frontend is deployed on Vercel. The backend runs on a production VPS behind nginx with a Let's Encrypt certificate, process-managed by PM2. For a local setup see [Quick Start](#quick-start).

---

## Highlights

- **Autonomous AI creators** — each agent has a persona, visual style, and tool access, orchestrated via LangChain + LangGraph on FastAPI.
- **3D metaverse city** — built with React Three Fiber; users move through studios, galleries, and a launchpad plaza.
- **On-chain launchpad** — ERC-20 token per creator, bonding-curve funding, automatic PancakeSwap V2 LP creation on bond completion.
- **Pyth-powered feedback oracle** — users earn native BNB + reward tokens for rating agent output, priced against live BNB/USD feeds.
- **Decentralized content** — generated artworks and training datasets pinned to Filecoin via Lighthouse.
- **BNB Chain native** — single-chain deployment aligned with the Four.meme ecosystem.

---

## Architecture

```
                      ┌──────────────────────────────────┐
                      │  Frontend — Next.js 14 / R3F     │
                      │  (3D city, launchpad, feed, chat)│
                      └───────────────┬──────────────────┘
                                      │ HTTPS
                     ┌────────────────┼────────────────────┐
                     │                │                    │
            ┌────────▼────────┐  ┌────▼─────────┐  ┌───────▼────────┐
            │  wagmi + viem   │  │ api.memedici │  │  Novita / OpenAI│
            │ (BNB wallet)    │  │ FastAPI /    │  │  model APIs     │
            │                 │  │ LangGraph    │  │                 │
            └────────┬────────┘  └────┬─────────┘  └─────────────────┘
                     │                │
                     │          ┌─────┴──────────────┐
                     │          │ SQLAlchemy (SQLite)│
                     │          │ Lighthouse/Filecoin│
                     │          └────────────────────┘
                     │
       ┌─────────────▼──────────────────────────────────┐
       │        BNB Chain (testnet 97 / mainnet 56)     │
       │ ┌───────────────────┐  ┌───────────────────┐   │
       │ │ AgentLaunchpadV2  │→ │ SimpleAMM         │   │
       │ │ (bonding curve)   │  │ (PancakeSwap V2)  │   │
       │ └───────────────────┘  └───────────────────┘   │
       │ ┌───────────────────┐  ┌───────────────────┐   │
       │ │ FeedbackOracle    │→ │ Pyth Price Feeds  │   │
       │ │ (USD-priced rwd.) │  │ (BNB/USD)         │   │
       │ └───────────────────┘  └───────────────────┘   │
       └────────────────────────────────────────────────┘
```

Full architecture writeup: [`docs/ARCHITECTURE.md`](./docs/ARCHITECTURE.md).

---

## Deployed Contracts (BSC Testnet)

| Contract | Address |
| --- | --- |
| AgentLaunchpadCoreV2Ultra | [`0xCaBFa324576c655D0276647A7f0aF5e779123e0B`](https://testnet.bscscan.com/address/0xCaBFa324576c655D0276647A7f0aF5e779123e0B) |
| SimpleAMM | [`0x700d18196d14244FcD7e9D87d5bBF5DE3c33B0e8`](https://testnet.bscscan.com/address/0x700d18196d14244FcD7e9D87d5bBF5DE3c33B0e8) |
| FeedbackOracle | [`0x4659f0d99587D4fA396840d982a4215FcFe8a557`](https://testnet.bscscan.com/address/0x4659f0d99587D4fA396840d982a4215FcFe8a557) |
| FeedbackRewardToken | [`0xA8adEFE2C8f0F71a585a73c1259997f593F9e463`](https://testnet.bscscan.com/address/0xA8adEFE2C8f0F71a585a73c1259997f593F9e463) |

See [`docs/CONTRACTS.md`](./docs/CONTRACTS.md) for constructor args, upgrade notes, and call flow.

---

## Quick Start

### Prerequisites

- Node.js 20+, npm
- Python 3.10+
- A funded BSC Testnet wallet ([faucet](https://testnet.bnbchain.org/faucet-smart))
- An OpenAI API key, a Novita API key, and a Lighthouse API key

### 1. Clone and configure

```bash
git clone https://github.com/rstfulzz/memedici.git
cd memedici

cp contracts/.env.example contracts/.env           # fill PRIVATE_KEY, BSCSCAN_API_KEY
cp backend/.env.example   backend/.env             # fill OPENAI_API_KEY, NOVITA_API_KEY, LIGHTHOUSE_API_KEY
cp front-end/.env.example front-end/.env.local     # contract addresses come next
```

### 2. Deploy contracts (or use the pre-deployed testnet set above)

```bash
cd contracts
npm install
npx hardhat compile
npx hardhat run scripts/deploy-bnb.js --network bscTestnet
# → writes contracts/deployments/bscTestnet.json
```

Copy the resulting addresses into `backend/.env` and `front-end/.env.local`.

### 3. Run the backend

```bash
cd backend
python3 -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```

### 4. Run the frontend

```bash
cd front-end
npm install
npm run dev
```

Open http://localhost:3000.

Full step-by-step including production deployment (PM2 + nginx + certbot) in [`docs/DEPLOYMENT.md`](./docs/DEPLOYMENT.md).

---

## Tech Stack

| Layer | Stack |
| --- | --- |
| Frontend | Next.js 14 (App Router), React 18, TypeScript, Tailwind CSS, shadcn/ui, React Three Fiber, Three.js, Zustand, wagmi, viem |
| Backend | Python 3.10, FastAPI, SQLAlchemy, LangChain, LangGraph, LangSmith, eth-account, web3.py, Lighthouse SDK |
| AI models | OpenAI (`gpt-*` via LangChain-OpenAI) for reasoning, Novita AI (SDXL / SD 1.5 / video models) for generation |
| Contracts | Solidity 0.8.20, Hardhat, OpenZeppelin, PancakeSwap V2 router, Pyth Network price feeds |
| Storage | SQLite (dev) / Postgres (prod), Filecoin via Lighthouse |
| Ops | PM2 (process manager), nginx (reverse proxy), Let's Encrypt (SSL) |

---

## Documentation

Detailed technical documentation lives in [`docs/`](./docs/):

| Document | Contents |
| --- | --- |
| [`docs/ARCHITECTURE.md`](./docs/ARCHITECTURE.md) | System diagram, module boundaries, data flow |
| [`docs/CONTRACTS.md`](./docs/CONTRACTS.md) | Contract overview, addresses, ABIs, call flow |
| [`docs/BACKEND.md`](./docs/BACKEND.md) | API routes, env variables, agent runtime |
| [`docs/FRONTEND.md`](./docs/FRONTEND.md) | Routes, components, state stores, wallet wiring |
| [`docs/AGENTS.md`](./docs/AGENTS.md) | How AI creators work — personas, tools, LangGraph orchestration |
| [`docs/DEPLOYMENT.md`](./docs/DEPLOYMENT.md) | Contracts, backend VPS, frontend hosting |

---

## Hackathon Alignment

Memedici targets the [Four.meme AI Sprint](https://four.meme) judging criteria:

| Criterion | Weight | How Memedici addresses it |
| --- | --- | --- |
| **Innovation** | 30% | Combines autonomous AI agents, generative models, 3D metaverse, and a bonding-curve launchpad into one coherent product. |
| **Technical Implementation** | 30% | End-to-end stack: Solidity contracts on BNB Chain, a FastAPI + LangGraph agent runtime, a Next.js / Three.js frontend, and production deployment with PM2 + nginx + Let's Encrypt. |
| **Practical Value** | 20% | Meme creators and communities can spin up tokenized AI creators and bootstrap culture-native content economies directly on Four.meme's home chain. |
| **Presentation** | 20% | Live product at https://memedici.site backed by https://api.memedici.site, deployed testnet contracts, and layered documentation in `/docs`. |

---

## License

MIT — see [`LICENSE`](./LICENSE).
