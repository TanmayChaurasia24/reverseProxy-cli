Custom Reverse Proxy

A Node.js-based reverse proxy with load balancing capabilities, built using the cluster module for multi-core performance and zod for configuration validation.

Prerequisites

Ensure you have Node.js installed. This project uses pnpm as the package manager, but npm or yarn will also work.

Install Dependencies

pnpm install


Required packages:

zod

yaml

commander

@types/node (dev)

tsx (dev - for running TypeScript directly)

Configuration

The application is controlled via config.yaml. Currently configured routes:

Root (/): Load balances between backend1 (port 3001) and backend2 (port 3002).

Admin (/admin): Routes strictly to backend3 (port 3003).

Running the Application

You will need three separate terminal windows to run the full test suite.

Terminal 1: Start Backend Services

Start the dummy backend servers that listen on ports 3001, 3002, and 3003.

npx tsx test_backends.ts


Output:

backend1 listening on port 3001
backend2 listening on port 3002
backend3 listening on port 3003


Terminal 2: Start the Reverse Proxy

Start the main proxy server pointing to the configuration file.

npx tsx index.ts --config config.yaml


Output:

Primary process is running with PID: <PID>
Forked worker process with PID: <PID>
...
Reverse proxy server listening on port 8080


Terminal 3: Test Requests

Use curl to send requests to the proxy server on port 8080.

1. Test Load Balancing (Root Path)

Run this command multiple times to see the response alternate between backend 1 and 2.

curl http://localhost:8080/


Expected Output:
Response from backend1 on port 3001
OR Response from backend2 on port 3002

2. Test Static Routing (Admin Path)

curl http://localhost:8080/admin


Expected Output:
Response from backend3 on port 3003

3. Test 404 Handling

curl -v http://localhost:8080/unknown


Expected Output:
404 Rule not found (or similar error message)