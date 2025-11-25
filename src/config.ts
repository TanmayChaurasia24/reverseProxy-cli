import fs from "node:fs/promises";
import { parse } from "yaml";
import { configSchema } from "./configSchema.js";

export async function parseYAMLfile(filepath: string) {
    const file = await fs.readFile(filepath, "utf8");
    const parsed_file = parse(file);
    return JSON.stringify(parsed_file);
}

export async function validateConfig(config: string) {
    const validatedConfig = await configSchema.parseAsync(JSON.parse(config));
    return validatedConfig;
}