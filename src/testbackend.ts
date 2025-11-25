import http from "node:http";

const createBackend = (port: number, id: string) => {
  http
    .createServer((req, res) => {
      console.log(`[${id}] Received request: ${req.url}`);
      res.writeHead(200, { "Content-Type": "text/plain" });
      res.end(`Response from ${id} on port ${port}`);
    })
    .listen(port, () => {
      console.log(`${id} listening on port ${port}`);
    });
};

createBackend(3001, "backend1");
createBackend(3002, "backend2");
createBackend(3003, "backend3");