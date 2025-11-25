import { program } from "commander";
import { pasrseYAMLfile, validateConfig } from "./config.js";

import os from "node:os";
import { createServer } from "./server.js";



async function main() {
  program.option("--config <path>");
  program.parse();

  const options = program.opts();
  console.log(options);

  if (options && options.config) {
    const validatedConfig = await validateConfig(
      await pasrseYAMLfile(options.config)
    );
    await createServer({
      port: validatedConfig.server.listen,
      workersCount: validatedConfig.server.workers ?? os.cpus().length,
      config: validatedConfig,
    });
  }
}

main();
