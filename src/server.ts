import http, { request } from "node:http";
import { configSchema, type Config } from "./configSchema.js";
import cluster, { Worker } from "node:cluster";
import type { WorkerMessageType } from "./serverSchema.js";

interface CreateServerConfig {
  port: number;
  workersCount: number;
  config: Config;
}

export async function createServer(config: CreateServerConfig) {
  const { port, workersCount } = config;

  if (cluster.isPrimary) {
    console.log(`Primary process is running with PID: ${process.pid}`);

    for (let i = 0; i < workersCount; i++) {
      const worker = cluster.fork({ config: JSON.stringify(config.config) });
      console.log(`Forked worker process with PID: ${worker.process.pid}`);
    }
    const server = http.createServer(function (req, res) {
      const index = Math.floor(Math.random() * workersCount);
      const worker: Worker = Object.values(cluster.workers!)[index]!;

      const payload: WorkerMessageType = {
        requestType: "HTTP",
        headers: req.headers,
        body: null,
        url: `${req.url}`,
      };

      worker.send(JSON.stringify(payload));
    });

    server.on("error", (err) => {
      console.error("Server error:", err);
      process.exit(1);
    });

    server.listen(port, () => {
      console.log(`Reverse proxy server listening on port ${port}`);
    });
  } else {
    console.log("worker node");
    const config = await configSchema.parseAsync(
      JSON.parse(process.env.config as string)
    );
    process.on("message", async (msg: string) => {
        const messageValidated: WorkerMessageType = JSON.parse(msg);
        console.log("Worker received message:", messageValidated);

        const requestURL = messageValidated.url;
        const rule = config.server.rules.find(e => e.path === requestURL)

        if(!rule) {
            console.log("No matching rule found for URL:", requestURL);
            return;
        }


    });
  }
}
