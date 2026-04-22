# Deployment

Memedici's stack deploys in three layers: smart contracts on BNB Chain, a Python backend on a Linux VPS, and a Next.js frontend on any static/Node host. This guide covers the production topology we ship today.

## 1. Contracts → BSC Testnet

### Prerequisites

- A BSC Testnet wallet with ≥ 0.1 tBNB ([faucet](https://testnet.bnbchain.org/faucet-smart)).
- `contracts/.env` populated with `PRIVATE_KEY`, `BSC_TESTNET_RPC_URL`, `BSCSCAN_API_KEY`.

### Deploy

```bash
cd contracts
npm install
npx hardhat compile
npx hardhat run scripts/deploy-bnb.js --network bscTestnet
```

The script deploys `SimpleAMM`, `AgentLaunchpadCoreV2Ultra`, `FeedbackRewardToken`, `FeedbackOracle`, wires them, and writes `contracts/deployments/bscTestnet.json`.

### Verify

The end of the deploy output prints four `npx hardhat verify` commands. Run them to publish source on BscScan.

### Re-use pre-deployed addresses

See the [live addresses](./CONTRACTS.md#deployed-bsc-testnet). Wiring everything to these saves gas but means you can't modify parameters like `treasury`.

## 2. Backend → VPS with PM2 + nginx + Let's Encrypt

The live backend is served at **https://api.memedici.site** from a Ubuntu 22.04 VPS.

### Prepare the VPS

```bash
sudo apt-get install -y python3-pip python3-venv nginx certbot python3-certbot-nginx
# Node 20 for PM2
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt-get install -y nodejs
sudo npm install -g pm2
```

### Deploy the code

From a workstation:

```bash
rsync -avz --delete \
  --exclude '.venv' --exclude '__pycache__' --exclude '*.pyc' \
  --exclude 'agents.db' --exclude 'dataset_cache' \
  ./backend/ <user>@<vps>:/home/<user>/apps/memedici-api/
```

On the VPS:

```bash
cd ~/apps/memedici-api
python3 -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
```

Copy the populated `.env` (remember: do **not** commit it).

### PM2 process

The repo ships `backend/ecosystem.config.js`:

```js
module.exports = {
  apps: [{
    name: "memedici-api",
    cwd: "/home/<user>/apps/memedici-api",
    script: "./.venv/bin/uvicorn",
    args: "main:app --host 127.0.0.1 --port 8031 --workers 1 --proxy-headers --forwarded-allow-ips=*",
    interpreter: "none",
    instances: 1,
    autorestart: true,
    max_memory_restart: "1G",
    env: { PORT: "8031", BASE_URL: "https://api.memedici.site", PYTHONUNBUFFERED: "1" },
    error_file: "logs/error.log",
    out_file: "logs/out.log",
    merge_logs: true,
    time: true,
  }],
};
```

Start it and persist across reboots:

```bash
pm2 start ecosystem.config.js
pm2 save
sudo env PATH=$PATH:/usr/bin pm2 startup systemd -u <user> --hp /home/<user>
```

### nginx reverse proxy

`/etc/nginx/sites-available/api.memedici.site`:

```
server {
    listen 80;
    server_name api.memedici.site;

    location /.well-known/acme-challenge/ { root /var/www/html; }

    client_max_body_size 50M;
    proxy_read_timeout   300s;
    proxy_send_timeout   300s;

    location / {
        proxy_pass         http://127.0.0.1:8031;
        proxy_http_version 1.1;
        proxy_set_header   Host              $host;
        proxy_set_header   X-Real-IP         $remote_addr;
        proxy_set_header   X-Forwarded-For   $proxy_add_x_forwarded_for;
        proxy_set_header   X-Forwarded-Proto $scheme;
        proxy_set_header   Upgrade           $http_upgrade;
        proxy_set_header   Connection        "upgrade";
    }
}
```

Enable and reload:

```bash
sudo ln -sf /etc/nginx/sites-available/api.memedici.site /etc/nginx/sites-enabled/
sudo nginx -t && sudo systemctl reload nginx
```

### DNS

Add an A record:

| Type | Name | Value |
| --- | --- | --- |
| A | `api.memedici.site` | `<your-VPS-IPv4>` |

Verify propagation: `dig +short api.memedici.site @8.8.8.8`.

### TLS with certbot

```bash
sudo certbot --nginx -d api.memedici.site \
  --non-interactive --agree-tos --redirect \
  --email <your@email>
```

Certbot installs HTTPS, sets up a redirect, and schedules automatic renewal (`systemctl list-timers certbot.timer`).

### Smoke test

```bash
curl -s -o /dev/null -w "%{http_code}\n" https://api.memedici.site/docs     # 200
curl -s -o /dev/null -w "%{http_code}\n" http://api.memedici.site/          # 301
```

## 3. Frontend → Vercel (https://memedici.site)

The production frontend is deployed on **Vercel** and served at **https://memedici.site**.

### Vercel setup

1. Import the repo into Vercel and point the project root at `front-end/`.
2. Vercel auto-detects Next.js — no custom build command needed.
3. Add the following environment variables in *Project Settings → Environment Variables* (all flagged as `Production` and `Preview`):

   | Key | Value |
   | --- | --- |
   | `NEXT_PUBLIC_API_URL` | `https://api.memedici.site` |
   | `NEXT_PUBLIC_DEFAULT_CHAIN_ID` | `97` |
   | `NEXT_PUBLIC_BSC_RPC_URL` | `https://bsc-dataseed.binance.org` |
   | `NEXT_PUBLIC_BSC_TESTNET_RPC_URL` | `https://data-seed-prebsc-1-s1.binance.org:8545` |
   | `NEXT_PUBLIC_LAUNCHPAD_CORE_ADDRESS` | `0xCaBFa324576c655D0276647A7f0aF5e779123e0B` |
   | `NEXT_PUBLIC_SIMPLE_AMM_ADDRESS` | `0x700d18196d14244FcD7e9D87d5bBF5DE3c33B0e8` |
   | `NEXT_PUBLIC_FEEDBACK_ORACLE_ADDRESS` | `0x4659f0d99587D4fA396840d982a4215FcFe8a557` |
   | `NEXT_PUBLIC_FEEDBACK_REWARD_TOKEN_ADDRESS` | `0xA8adEFE2C8f0F71a585a73c1259997f593F9e463` |

4. Attach the apex domain `memedici.site` in *Project Settings → Domains*. Vercel issues the TLS certificate automatically.
5. Every push to `main` triggers a production build; PR branches get preview URLs.

### Local development

```bash
cd front-end
npm install
npm run dev              # http://localhost:3000
```

### Self-hosted alternative

`netlify.toml`, `render.yaml`, and `front-end/deploy.sh` in the repo are reference configs for Netlify / Render / VPS+PM2 in case you don't want to use Vercel. The frontend is fully client-rendered for the 3D scene and works on any Node-capable host.

Required build-time env vars: see [`FRONTEND.md`](./FRONTEND.md#environment-variables).

## 4. Operations

### Pushing a code update

```bash
# from workstation
rsync -avz --delete --exclude '.venv' --exclude '__pycache__' --exclude 'agents.db' \
  ./backend/ <user>@<vps>:/home/<user>/apps/memedici-api/
ssh <user>@<vps> 'cd ~/apps/memedici-api && source .venv/bin/activate && pip install -q -r requirements.txt && pm2 restart memedici-api'
```

### Tailing logs

```bash
pm2 logs memedici-api --lines 200
```

### Rotating secrets

Edit `.env` on the VPS then `pm2 restart memedici-api`. Do not commit secrets; `.env` is gitignored.
