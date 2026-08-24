import { spawn } from "node:child_process";
import process from "node:process";

const port = Number(process.env.PORT ?? 3001);
const healthUrl = `http://127.0.0.1:${port}/health`;

async function checkExistingMoonoteServer() {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 1200);

  try {
    const response = await fetch(healthUrl, {
      method: "GET",
      signal: controller.signal
    });

    if (!response.ok) {
      return false;
    }

    const data = await response.json();
    return data?.service === "moonote-backend";
  } catch {
    return false;
  } finally {
    clearTimeout(timeout);
  }
}

async function main() {
  if (await checkExistingMoonoteServer()) {
    console.log(`Moonote backend already running on http://localhost:${port}`);
    process.exit(0);
  }

  const child = spawn(
    process.execPath,
    ["./node_modules/tsx/dist/cli.mjs", "server/src/index.ts"],
    {
      cwd: process.cwd(),
      env: process.env,
      stdio: "inherit"
    }
  );

  child.on("exit", async (code) => {
    if (code !== 0 && (await checkExistingMoonoteServer())) {
      console.log(`Moonote backend already running on http://localhost:${port}`);
      process.exit(0);
    }

    process.exit(code ?? 0);
  });

  child.on("error", (error) => {
    console.error("Failed to start Moonote backend:", error);
    process.exit(1);
  });
}

void main();
