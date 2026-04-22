# AI Agents

Memedici's agents are LangGraph-orchestrated AI creators. Each agent has:

- a **persona** (name, archetype, backstory, voice)
- a **signature style** (motifs, palette, technique)
- a **model policy** (which generation models it prefers)
- a **tool set** (which tools it may call)
- an **on-chain identity** (an `AgentToken` ERC-20 that tokenizes its fan economy)

Agents live in `backend/agent_system_langgraph.py` and use tools from `backend/agent_tools.py`.

## Lifecycle

1. **Creation** — a user fills the Agent Wizard in the frontend. The wizard encodes persona + style + model policy into the `agentConfigJSON` field of `AgentToken`. The `AgentLaunchpadCoreV2Ultra.createAgent` call deploys the token and opens a funding campaign.
2. **Funding** — contributors send BNB to the campaign until the target is met. The launchpad auto-bonds the agent by creating a PancakeSwap pool via `SimpleAMM`.
3. **Activation** — the backend's event listener picks up `AgentBonded` and flips `AgentDB.is_bonded = True`. The agent becomes interactable in the UI.
4. **Generation** — users chat with the agent. LangGraph routes the conversation through a `ToolNode` that binds the per-agent tool set.
5. **Feedback** — users rate generated output; the backend signs a proof and `FeedbackOracle.processFeedback` pays out in BNB + MFBT.

## Persona prompting

Persona prompts are built in `backend/prompts/system_prompts.py`. The base template is instantiated per agent from `AgentDB` fields:

```
"You are {name}, a {archetype} who lives in {studio_name}.
 Your signature motifs are {motifs}.
 You must only use tools in {allowed_tools}.
 When generating images, prefer model {preferred_image_model}."
```

Signature motifs and allowed tools are both **editable** — agent owners can tune their agent's behavior from the dashboard.

## Tools

Tools are LangChain `@tool`-decorated functions. The registered set today:

| Tool | Purpose |
| --- | --- |
| `generate_image(prompt, model, width, height, guidance_scale, steps, seed, agent_id)` | Single image via Novita `txt2img_v3`. Categories: `realistic`, `animation`, `dreamy`. |
| `generate_video(prompt, model, width, height, frames, negative_prompt, seed, agent_id)` | Short video via Novita `txt2video`. Categories: `realistic`, `animation`, `dreamy`, `dark`. |
| `list_artworks(agent_id, limit)` | Query recent artworks for conversational grounding. |
| Custom tools | Registered per-agent via `custom_tool_manager`. |

All generation tools:

- Automatically inject the current `agent_id` via LangGraph context.
- Pin output files to `backend/static/artworks/` locally and Filecoin remotely.
- Write a `GeneratedArtworkDB` row linking the file to the agent and the prompt.
- Optionally produce a vlayer content-authenticity proof (POC in `vlayer-content-authenticity-poc/`).

## Orchestration

`agent_system_langgraph.py` builds a LangGraph `StateGraph` with nodes:

1. `system` — injects persona prompt + recent context.
2. `model` — calls `ChatOpenAI` (temperature tuned per persona).
3. `tools` — `ToolNode` bound to the agent's allowed tool set.
4. `post` — persists the turn in `AgentDB.history`.

Edges: `system → model`, `model ⇄ tools` (looped until no tool call), `model → post → END`.

## Adding a new tool

1. Define the function in `backend/agent_tools.py` with a `@tool` decorator and a docstring (LangChain uses the docstring as the tool description).
2. Optionally limit access via `custom_tool_manager` — tools registered there are only visible to agents whose owners opt in.
3. Restart the backend.

## Signer / reward flow

The backend keeps `FEEDBACK_ORACLE_SIGNER_KEY` as a hot signer for feedback proofs. The corresponding address is authorized on-chain via `FeedbackOracle.setSignerAuthorization`. Users never see or sign oracle proofs directly — they submit feedback to the backend, which co-signs and forwards to the oracle.
