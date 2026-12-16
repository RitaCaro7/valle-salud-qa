import { spawn, spawnSync } from "node:child_process";
import { createWriteStream, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { stripVTControlCharacters } from "node:util";
import { projectRoot } from "./sites-env.mjs";

const appConfig = "dist/server/wrangler.json";
const migrationConfig = "dist/server/wrangler.qa.json";
const state = ".wrangler/state";
const logPath = "logs/portal.log";
const wrangler = "./node_modules/wrangler/bin/wrangler.js";
const binding = "DB";

function execWrangler(args, capture = false) {
  const result = spawnSync(process.execPath, [wrangler, ...args], {
    cwd: projectRoot,
    stdio: capture ? ["ignore", "pipe", "inherit"] : ["ignore", "inherit", "inherit"],
    encoding: "utf8",
  });
  if (result.error) throw result.error;
  if (result.status !== 0) throw new Error("Wrangler terminó con un error.");
  return result.stdout;
}

function localDatabase(config) {
  return [binding, "--local", "--config", config, "--persist-to", state];
}

function readD1(command) {
  return JSON.parse(execWrangler([
    "d1", "execute", ...localDatabase(appConfig), "--command", command, "--json",
  ], true)).flatMap(statement => statement.results);
}

async function serve() {
  const config = JSON.parse(readFileSync(appConfig, "utf8"));
  const database = config.d1_databases.find(db => db.binding === binding);

  if (!database) throw new Error("El proyecto no declara la conexión DB.");
  database.migrations_dir = "../../drizzle";
  writeFileSync(migrationConfig, JSON.stringify(config, null, 2));

  execWrangler(["d1", "migrations", "apply", ...localDatabase(migrationConfig)]);
  mkdirSync("logs", { recursive: true });
  const log = createWriteStream(logPath, { flags: "a" });
  const start = "[" + new Date().toISOString() + "] Inicio de Valle Salud local.\n";
  log.write("\n" + start);
  console.log("El portal estará en http://127.0.0.1:8787");
  console.log("Archivo de logs: " + logPath);
  const child = spawn(process.execPath, [
    wrangler, "dev", "--config", appConfig, "--local", "--persist-to", state,
    "--ip", "127.0.0.1", "--port", "8787", "--inspector-port", "0",
    "--show-interactive-dev-session", "false", "--log-level", "info",
  ], { cwd: projectRoot, stdio: ["inherit", "pipe", "pipe"] });
  for (const [from, to] of [[child.stdout, process.stdout], [child.stderr, process.stderr]]) {
    from.on("data", chunk => {
      const line = stripVTControlCharacters(chunk.toString());
      to.write(line);
      log.write(line);
    });
  }
  try {
    process.exitCode = await new Promise((resolve, reject) => {
      child.once("error", reject);
      child.once("close", code => resolve(code ?? 0));
    });
  } finally {
    await new Promise(resolve => log.end(resolve));
  }
}

const tables = {
  "Cuentas": "SELECT username, name, surname, email, age, dependents FROM accounts ORDER BY rowid DESC LIMIT 20",
  "Contactos": "SELECT ticket, subject, message, datetime(created_at / 1000, 'unixepoch') AS fecha_utc FROM contacts ORDER BY created_at DESC LIMIT 20",
  "Sesiones": "SELECT a.username, datetime(s.expires_at / 1000, 'unixepoch') AS vence_utc FROM sessions s JOIN accounts a ON a.id = s.account_id ORDER BY s.expires_at DESC LIMIT 20",
};

const [mode, sql] = process.argv.slice(2);
try {
  if (mode === "serve") {
    await serve();
  } else if (mode === "db") {
    for (const [title, query] of Object.entries(tables)) {
      console.log("\n" + title);
      const rows = readD1(query);
      if (rows.length > 0) console.table(rows);
      else console.log("Sin registros.");
    }
  } else if (mode === "sql" && sql) {
    execWrangler(["d1", "execute", ...localDatabase(appConfig), "--command", sql]);
  } else {
    throw new Error("Uso: node scripts/qa-local.mjs serve | db | sql \"SELECT ...\"");
  }
} catch (error) {
  console.error(error.message);
  if (error.code === "ENOENT") console.error("Primero inicia el portal con INICIAR_LOCAL.cmd.");
  process.exitCode = 1;
}
