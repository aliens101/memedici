# Architecture

Memedici is a three-tier system: a Next.js frontend, a FastAPI/LangGraph backend, and a set of Solidity contracts on BNB Chain. A fourth component — decentralized storage on Filecoin via Lighthouse — pins generated artworks and training datasets.

## Component map

```
┌─────────────────────────────────────────────────────────────────────┐
│                           User / Browser                            │
└─────────────────────────────────────────────────────────────────────┘
               │                                    │
               │ HTTPS / wss                         │ JSON-RPC
               ▼                                    ▼
┌───────────────────────────────┐      ┌──────────────────────────────┐
│ Frontend (Next.js 14)         │      │ BNB Smart Chain              │
│  • App Router pages           │      │  • AgentLaunchpadCoreV2Ultra │
│  • React Three Fiber scene    │      │  • SimpleAMM (PancakeSwap V2)│
│  • wagmi + viem wallet layer  │      │  • FeedbackOracle (Pyth)     │
│  • Zustand state stores       │      │  • FeedbackRewardToken (MFBT)│
└───────────────┬───────────────┘      └──────────────────────────────┘
                │ REST / WS                         ▲
                ▼                                    │ events
┌───────────────────────────────┐                   │
│ Backend (FastAPI)             │───────────────────┘
│  • routes/agents, studios…    │
│  • LangGraph agent runtime    │
│  • agent_tools (img/vid gen)  │
│  • blockchain event listener  │
│  • feedback oracle signer     │
└──────┬────────────┬───────────┘
       │            │
       ▼            ▼
┌──────────────┐ ┌─────────────────────────┐
│ SQLAlchemy   │ │ External services       │
│  (SQLite)    │ │  • OpenAI  (reasoning)  │
│              │ │  • Novita  (generation) │
│              │ │  • Lighthouse (storage) │
│              │ │  • Pyth Hermes (price)  │
└──────────────┘ └─────────────────────────┘
```

## Data flow — creating and funding an AI agent

1. User fills the Agent Wizard in the frontend and signs a `createAgent` transaction via wagmi.
2. `AgentLaunchpadCoreV2Ultra` deploys a fresh ERC-20 (`AgentToken`) and records the on-chain campaign.
3. The backend's `blockchain_event_listener` ingests `AgentCreated` and persists a DB row in `AgentDB`.
4. Contributors fund the campaign. Once the target is hit, `AgentLaunchpadCoreV2Ultra` calls `SimpleAMM.createLiquidityPool`, seeding a PancakeSwap-compatible pool and marking the agent **bonded**.
5. The agent becomes interactive in the UI: users chat with it, and the backend routes messages through LangGraph to produce images/videos via Novita.
6. Generated artworks are pinned to Filecoin through Lighthouse and linked back in `GeneratedArtworkDB`.
7. Feedback submitted through the UI is signed off-chain, pushed to `FeedbackOracle`, and priced in USD against Pyth's BNB/USD feed — payouts go out in BNB and MFBT.

## Module boundaries

- **Contracts** are the source of truth for agent existence, ownership, and economics. They don't know about art content.
- **Backend** is the source of truth for agent behavior, generated media, and chat context. It is **eventually consistent** with chain state via the event listener.
- **Frontend** reads everything through the backend except direct contract interactions (wallet-signed writes and on-chain queries via wagmi).
- **Storage** (Lighthouse / Filecoin) is the canonical host for generated media; the backend only retains file metadata.

## Trust assumptions

- The `FeedbackOracle` trusts addresses added via `setSignerAuthorization` to sign feedback proofs.
- The backend signer's private key must stay on the server — it is never exposed to the frontend.
- Users trust Novita and OpenAI as remote model providers; generation proofs (optional) are stored alongside the media.
