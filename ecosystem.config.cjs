/****
 * Field Sales web app — PM2 process (deployed the same way as farmerApp).
 * Serves the built ./www over HTTP on PORT; nginx fronts it at fieldsales.agrohands.com.
 ****/
const fs = require("fs");
const path = require("path");
fs.mkdirSync(path.join(__dirname, "logs"), { recursive: true });

module.exports = {
  apps: [
    {
      name: "fieldSalesApp",
      script: "server.cjs",
      instances: 2,
      exec_mode: "cluster",
      merge_logs: true,
      autorestart: true,
      watch: false,
      log_date_format: "YYYY-MM-DD HH:mm Z",
      out_file: "./logs/fieldsales.pm2.access.log",
      error_file: "./logs/fieldsales.pm2.error.log",
      env: { NODE_ENV: "production", PORT: 3044 },
      env_staging: { NODE_ENV: "production", PORT: 3045, STAGING: 1 },
    },
  ],
};
