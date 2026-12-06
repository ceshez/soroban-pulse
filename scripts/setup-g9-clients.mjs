// Install/remove the separately named fixture MCP entry, preserving other entries.
import { readFile, writeFile, copyFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
const name = "soroban-pulse-g9-fixture";
const entry = {
  command: process.execPath,
  args: [fileURLToPath(new URL("./g9-fixture-server.mjs", import.meta.url))],
};
const remove = process.argv.includes("--remove");
const paths = [
  fileURLToPath(new URL("../.cursor/mcp.json", import.meta.url)),
  join(process.env.APPDATA, "Claude", "claude_desktop_config.json"),
];
// Validate both files before making any changes.
const configurations = await Promise.all(
  paths.map(async (path) => ({
    path,
    config: JSON.parse(await readFile(path, "utf8")),
  })),
);
for (const { config } of configurations) {
  const existing = config.mcpServers?.[name];
  if (existing && JSON.stringify(existing) !== JSON.stringify(entry))
    throw new Error(
      "Existing fixture entry differs; refusing to overwrite it.",
    );
}
for (const { path, config } of configurations) {
  await copyFile(path, `${path}.g9-backup-${Date.now()}`);
  config.mcpServers ??= {};
  if (remove) delete config.mcpServers[name];
  else config.mcpServers[name] = entry;
  await writeFile(path, JSON.stringify(config, null, 2) + "\n");
  console.log(`${remove ? "Removed" : "Added"} ${name}: ${path}`);
}
