import "../../src/server/worker";

// Sin el servidor de pruebas no hay nada más que hacer.
let misses = 0;
setInterval(async () => {
  const alive = await fetch(`${process.env.APP_URL}/up`).then((response) => response.ok, () => false);
  misses = alive ? 0 : misses + 1;
  if (misses >= 15) process.exit(0);
}, 2000);
