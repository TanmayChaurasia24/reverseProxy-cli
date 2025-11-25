import { program } from "commander";
import { parseYAMLfile, validateConfig } from "./config.js";
import os from "node:os";
import { createServer } from "./server.js";

async function main() {
  program.option("--config <path>");
  program.parse();

  const options = program.opts();

  if (options && options.config) {
    try {
        const validatedConfig = await validateConfig(
          await parseYAMLfile(options.config)
        );
        
        await createServer({
          port: validatedConfig.server.listen,
          workersCount: validatedConfig.server.workers ?? os.cpus().length,
          config: validatedConfig,
        });
    } catch (e) {
        console.error("Failed to start server:", e);
    }
  } else {
      console.log("Please provide a config file using --config");
  }
}

main();