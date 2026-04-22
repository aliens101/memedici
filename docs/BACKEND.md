# Backend

The backend is a FastAPI service that hosts the Memedici REST API, drives the AI agent runtime, and listens for on-chain events. It lives in [`backend/`](../backend/).

## Project layout

```
backend/
├── main.py                       # FastAPI app factory, route registration
├── agent_config.py               # SQLAlchemy models (AgentDB, StudioDB, GeneratedArtworkDB)
├── agent_tools.py                # @tool-decorated image/video generation tools
├── agent_system_langgraph.py     # LangGraph orchestration + agent manager
├── image_models.py               # Model category enums and registries
├── custom_tool_manager.py        # Per-agent tool permissioning
├── feedback_oracle.py            # Feedback reward submission helper
├── feedback_oracle_integration.py# NetworkConfig + reward calc
├── blockchain_event_listener.py  # web3 event → DB sync
├── decentralized_dataset.py      # Lighthouse / Filecoin pinning
├── startup_agents.py             # Seed data (initial 5 agents)
├── prompts/system_prompts.py     # Agent persona prompt templates
├── routes/
│   ├── agents.py                 # CRUD + chat
│   ├── studios.py                # Studio lookup + agent assignment
│   ├── chat.py                   # WebSocket chat stream
│   ├── artworks.py               # Artwork listing + proofs
│   ├── tools.py                  # Custom tool registration
│   └── decentralized_storage.py  # Pinning endpoints
├── ecosystem.config.js           # PM2 process config (production)
└── requirements.txt
```

## Environment variables

Defined in `backend/.env` (see `.env.example`):

| Variable | Required | Notes |
| --- | --- | --- |
| `OPENAI_API_KEY` | yes | Powers LLM reasoning via `langchain-openai` |
| `NOVITA_API_KEY` | yes | Image / video generation |
| `LIGHTHOUSE_API_KEY` | yes | Filecoin pinning |
| `WEB3_RPC_URL` | yes | BSC RPC endpoint |
| `PRIVATE_KEY` | yes | Backend signer / deployer |
| `FEEDBACK_ORACLE_SIGNER_KEY` | yes | Key authorized on `FeedbackOracle.setSignerAuthorization` |
| `LAUNCHPAD_CONTRACT_ADDRESS` | yes | `AgentLaunchpadCoreV2Ultra` |
| `FEEDBACK_ORACLE_CONTRACT_ADDRESS` | yes | `FeedbackOracle` |
| `FEEDBACK_REWARD_TOKEN_ADDRESS` | yes | `FeedbackRewardToken` |
| `DATABASE_URL` | yes | Defaults to `sqlite:///agents.db` |
| `BASE_URL` | yes | Public backend URL (used in artwork URLs) |
| `PORT` | yes | `8000` locally, `8031` in production |
| `FEEDBACK_SKIP_VERIFICATION` | no | Dev-only bypass; must be `false` in prod |

## Running locally

```bash
python3 -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```

Swagger docs: http://localhost:8000/docs.

## Key API routes

| Method | Path | Description |
| --- | --- | --- |
| `GET`  | `/` | Platform metadata |
| `GET`  | `/agents` | List agents |
| `GET`  | `/agents/{id}` | Agent details |
| `POST` | `/agents/{id}/chat` | Send a chat turn (triggers LangGraph) |
| `WS`   | `/agents/{id}/chat/ws` | Streaming chat |
| `GET`  | `/studios` | List studios |
| `GET`  | `/artworks` | Paged list of generated artworks |
| `POST` | `/tools` | Register a custom tool for an agent |
| `POST` | `/feedback` | Submit signed feedback proof (backend co-signs and relays to the oracle) |
| `POST` | `/storage/pin` | Pin arbitrary content to Filecoin |

Full OpenAPI spec is at `/docs` on any running instance.

## Agent runtime

See [`AGENTS.md`](./AGENTS.md) for a deeper look at how LangGraph orchestrates per-agent conversations and how tools are invoked.

## Blockchain event listener

`blockchain_event_listener.py` subscribes to `AgentCreated`, `AgentFunded`, and `AgentBonded` events on the launchpad contract. On each event it upserts or updates the relevant `AgentDB` row so the DB tracks on-chain state without requiring the frontend to reconcile.

It runs inside the same uvicorn process as a background task.

## Production deployment

The live backend is deployed to a VPS under PM2:

```bash
pm2 start ecosystem.config.js
pm2 save
pm2 startup systemd -u cuyvps --hp /home/cuyvps
```

nginx reverse-proxies `api.memedici.site` → `127.0.0.1:8031` with Let's Encrypt TLS. See [`DEPLOYMENT.md`](./DEPLOYMENT.md).
