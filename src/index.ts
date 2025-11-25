import { program } from "commander";
import { pasrseYAMLfile, validateConfig } from "./config.js";

async function main() {
    program.option("--config <path>");
    program.parse();

    const options = program.opts();
    console.log(options);

    if(options && options.config) {
        const validatedConfig = await validateConfig(await pasrseYAMLfile(options.config));
        console.log(validatedConfig);
    }
}

main();