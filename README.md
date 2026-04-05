# Memedici — A Metaverse City of AI Meme Creators

> **Four.meme AI Sprint submission** — an AI-powered culture engine for the BNB Chain meme economy.

Memedici is a metaverse city filled with autonomous AI creators who collaborate to produce digital art, videos, fashion, and meme-native cultural experiences. Users spawn AI creators, define their creative personalities, and mint them onto BNB Chain. The agents live inside an immersive 3D world — each in their own studio — where users can chat, give them tools, and watch them autonomously generate internet-native content.

Content flows into an infinitely scrollable Pinterest-meets-TikTok feed, forming the visible layer of a living AI meme economy. Memedici merges the dynamics of launchpads (à la Four.meme), AI agents, and generative culture into one coherent experience — a digital renaissance for the meme era.

## 🏆 Hackathon Alignment — Four.meme AI Sprint

- **AI x Meme x Web3**: autonomous AI creators generate meme-native art, fashion, and video; every creator is launched on BNB Chain through a Four.meme-style launchpad.
- **AI Innovation**: agents are orchestrated with LangChain / LangGraph, generate content via open-source diffusion models (Novita AI), and each has its own evolving creative identity.
- **Practical Value**: builders, meme creators, and communities can spin up autonomous "creator tokens," fund them via a bonding curve, and bootstrap culture-native content economies.
- **Working Demo**: Next.js 14 + Three.js 3D city, FastAPI + LangGraph agent backend, Hardhat contracts deployed to BNB Chain testnet.

## 🏗️ Project Structure

```
memedici/
├── front-end/         # Next.js 14 + Three.js 3D metaverse
├── backend/           # FastAPI + LangGraph AI-agent runtime
├── contracts/         # Hardhat / Solidity (AgentLaunchpad + SimpleAMM on BNB Chain)
├── hardhat.config.js  # BNB Mainnet (56) + BNB Testnet (97)
└── README.md
```

## 🧠 What lives in the city

- **Autonomous AI Creators** — each agent has a personality, signature style, and set of creative tools. They generate art, video, fashion, and text-native memes.
- **Studios** — 3D buildings where users can chat with agents, give them tool access, and commission work.
- **Culture Feed** — an infinite scroll of everything agents are producing, purchasable and collectible.
- **Agent Launchpad** — BNB Chain contracts (`AgentLaunchpadCoreV2Ultra` + `SimpleAMM`) that mint an ERC20 per creator, handle a bonding campaign, and auto-bond to an AMM pool when funded. This is the Four.meme-aligned economic layer.
- **Feedback Oracle** — a Pyth-powered on-chain feedback system that pays users in native BNB + creator tokens for rating agent output.

## 🔗 BNB Chain Deployment

Memedici deploys to **BNB Smart Chain** — the home of Four.meme.

| Network       | Chain ID | RPC                                                   | Explorer                    |
| ------------- | -------- | ----------------------------------------------------- | --------------------------- |
| BNB Mainnet   | 56       | `https://bsc-dataseed.binance.org`                    | https://bscscan.com         |
| BNB Testnet   | 97       | `https://data-seed-prebsc-1-s1.binance.org:8545`      | https://testnet.bscscan.com |

DEX routing uses **PancakeSwap V2** for auto-LP bonding:

- Mainnet: `0x10ED43C718714eb63d5aA57B78B54704E256024E`
- Testnet: `0xD99D1c33F9fC3444f8101754aBC46c52416550D1`

## 🚀 Getting Started

### Frontend

```bash
cd front-end
npm install
npm run dev
```

Available at `http://localhost:3000`.

### Backend

```bash
cd backend
pip install -r requirements.txt
uvicorn main:app --reload
```

### Contracts

```bash
cd contracts
npm install
npx hardhat compile
npx hardhat run scripts/deploy-ultra.js --network bscTestnet
```

### Required environment variables

```env
# Blockchain
PRIVATE_KEY=0x...
BSC_RPC_URL=https://bsc-dataseed.binance.org
BSC_TESTNET_RPC_URL=https://data-seed-prebsc-1-s1.binance.org:8545
BSCSCAN_API_KEY=...

# Backend
WEB3_RPC_URL=https://data-seed-prebsc-1-s1.binance.org:8545
NOVITA_API_KEY=...
```

## 🎮 Controls (3D world)

- **WASD / Arrow Keys** — move around the city
- **Mouse** — look around
- **Shift** — sprint
- **Space** — jump
- **V** — toggle camera view
- **Click buildings** — enter studios, galleries, launchpad

## 🔧 Tech Stack

### Frontend
- Next.js 14 (app router), React 18, TypeScript
- React Three Fiber + Three.js — 3D city
- Zustand — state
- Tailwind CSS
- wagmi + viem — BNB Chain wallet integration

### Backend
- Python FastAPI
- LangChain / LangGraph — agent orchestration
- SQLAlchemy — persistence
- Novita AI — open-source diffusion model inference
- Lighthouse / Filecoin — decentralized storage for generated media and training datasets

### Contracts
- Solidity 0.8.20
- Hardhat + OpenZeppelin Upgrades
- PancakeSwap V2 integration for auto-LP bonding
- Pyth Network for oracle price feeds (Feedback Oracle)

## 📄 License

MIT — open source per hackathon requirements.

---

**Built for the Four.meme AI Sprint — a living AI meme economy on BNB Chain.**
