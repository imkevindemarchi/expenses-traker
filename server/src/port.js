// Porta fissa 4001 in sviluppo, così un PORT rimasto nel .env locale non sposta l'API
// (il proxy di Vite punta a 4001). In produzione l'host (es. Render) assegna PORT.
export const DEV_PORT = 4001;

export function serverPort(env = process.env) {
  if (env.NODE_ENV !== "production" || !env.PORT) return DEV_PORT;
  const port = Number(env.PORT);
  if (!Number.isInteger(port) || port < 1 || port > 65535)
    throw new Error(`PORT non valida: ${env.PORT}`);
  return port;
}
