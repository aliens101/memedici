module.exports = {
  apps: [
    {
      name: "memedici-api",
      cwd: "/home/cuyvps/apps/memedici-api",
      script: "./.venv/bin/uvicorn",
      args: "main:app --host 127.0.0.1 --port 8031 --workers 1 --proxy-headers --forwarded-allow-ips=*",
      interpreter: "none",
      instances: 1,
      autorestart: true,
      watch: false,
      max_memory_restart: "1G",
      env: {
        PORT: "8031",
        BASE_URL: "https://api.memedici.site",
        PYTHONUNBUFFERED: "1",
      },
      error_file: "/home/cuyvps/apps/memedici-api/logs/error.log",
      out_file: "/home/cuyvps/apps/memedici-api/logs/out.log",
      merge_logs: true,
      time: true,
    },
  ],
};
