import http from "node:http";
import cluster, { Worker } from "node:cluster";
import { configSchema, type Config } from "./configSchema.js";
import type { WorkerMessageType, WorkerResponse } from "./serverSchema.js";

interface CreateServerConfig {
  port: number;
  workersCount: number;
  config: Config;
}

export async function createServer(config: CreateServerConfig) {
  const { port, workersCount } = config;

  if (cluster.isPrimary) {
    console.log(`Primary process is running with PID: ${process.pid}`);

    // Fork workers
    for (let i = 0; i < workersCount; i++) {
      const worker = cluster.fork({ config: JSON.stringify(config.config) });
      console.log(`Forked worker process with PID: ${worker.process.pid}`);
    }

    const server = http.createServer((req, res) => {
      // 1. Load Balancing: Pick a random worker
      const workers = Object.values(cluster.workers || {});
      if (workers.length === 0) {
        res.writeHead(500);
        res.end("No workers available");
        return;
      }

      const index = Math.floor(Math.random() * workers.length);
      const worker = workers[index];

      if (!worker) {
        res.writeHead(500);
        res.end("Worker not found");
        return;
      }

      // 2. Prepare Payload
      const payload: WorkerMessageType = {
        requestType: "HTTP",
        headers: req.headers,
        body: null,
        url: `${req.url}`,
      };

      // 3. Send to Worker
      worker.send(JSON.stringify(payload));

      const messageHandler = (message: string) => {
        const response: WorkerResponse = JSON.parse(message);

        if (response.errorCode) {
          res.writeHead(response.errorCode);
          res.end(response.error);
          return;
        }

        if (response.statusCode) {
          res.writeHead(response.statusCode, response.headers);
          res.end(response.body);
        }
      };

      worker.once("message", messageHandler);
    });

    server.on("error", (err) => {
      console.error("Server error:", err);
      process.exit(1);
    });

    server.listen(port, () => {
      console.log(`Reverse proxy server listening on port ${port}`);
    });
  } else {
    // --- WORKER PROCESS ---
    console.log(`Worker node started (PID: ${process.pid})`);

    // Parse config from env
    const rawConfig = JSON.parse(process.env.config as string);
    const config = await configSchema.parseAsync(rawConfig);

    process.on("message", async (msg: string) => {
      const messageValidated: WorkerMessageType = JSON.parse(msg);
      const requestURL = messageValidated.url;

      // Find Rule
      const rule = config.server.rules.find((e) => e.path === requestURL);
      if (!rule) {
        const errorResponse: WorkerResponse = {
          errorCode: 404,
          error: "Rule not found",
        };
        if (process.send) process.send(JSON.stringify(errorResponse));
        return;
      }

      // Find Upstream
      const upstreamId = rule.upstreams[0];
      const upstream = config.server.upstreams.find((e) => e.id === upstreamId);
      if (!upstream) {
        const errorResponse: WorkerResponse = {
          errorCode: 500,
          error: "Upstream not found",
        };
        if (process.send) process.send(JSON.stringify(errorResponse));
        return;
      }

      // Forward Request
      const requestOptions = {
        method: "GET",
        headers: messageValidated.headers,
      };

      const proxyReq = http.request(
        upstream.url + requestURL,
        requestOptions,
        (proxyRes) => {
          let body = "";
          proxyRes.setEncoding("utf8");

          proxyRes.on("data", (chunk) => {
            body += chunk;
          });

          proxyRes.on("end", () => {
            const response: any = {
              statusCode: proxyRes.statusCode,
              headers: proxyRes.headers,
              body: body,
            };
            if (process.send) process.send(JSON.stringify(response));
          });
        }
      );

      proxyReq.on("error", (e) => {
        console.error(`Upstream error: ${e.message}`);
        const errorResponse: WorkerResponse = {
          errorCode: 502,
          error: "Bad Gateway",
        };
        if (process.send) process.send(JSON.stringify(errorResponse));
      });

      proxyReq.end();
    });
  }
}
