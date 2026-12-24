import { closeDb } from "../db";
import { closeQueues } from "../queue";
import { run as createAdmin } from "./create-admin";

async function runCleanup() {
  const { cleanup } = await import("../jobs/cleanup");
  const option = process.argv.find((arg) => arg.startsWith("--hours="));
  try {
    const removed = await cleanup({ hours: option ? Number(option.split("=")[1]) : 2 });
    console.log(`Subidas abandonadas eliminadas: ${removed}.`);
  } catch (error) {
    console.error((error as Error).message);
    process.exitCode = 1;
  } finally {
    await closeQueues();
    await closeDb();
  }
}

const name = process.argv.splice(2, 1)[0];
if (name === "create-admin") void createAdmin();
else if (name === "cleanup") void runCleanup();
else {
  console.error("Comandos: create-admin, cleanup [--hours=2]");
  process.exitCode = 1;
}
