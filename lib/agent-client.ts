// Client pour communiquer avec l'agent Node.js/Dockerode installé sur chaque worker.
// L'agent expose une API REST protégée par une clé (header x-agent-key).

type WorkerTarget = { host: string; apiKey: string };

async function agentFetch(worker: WorkerTarget, path: string, init: RequestInit = {}) {
  const res = await fetch(`${worker.host}${path}`, {
    ...init,
    headers: {
      "content-type": "application/json",
      "x-agent-key": worker.apiKey,
      ...(init.headers || {}),
    },
  });

  if (!res.ok) {
    const body = await res.text().catch(() => "");
    throw new Error(`Agent error ${res.status} sur ${path}: ${body}`);
  }
  return res.json();
}

export const agentClient = {
  // Crée le workspace du bot (dossier isolé) et écrit le code de départ
  async createWorkspace(worker: WorkerTarget, serverId: string, files: Record<string, string>) {
    return agentFetch(worker, `/servers/${serverId}/workspace`, {
      method: "POST",
      body: JSON.stringify({ files }),
    });
  },

  // Upload d'un zip -> l'agent le décompresse dans le workspace du serveur
  async uploadZip(worker: WorkerTarget, serverId: string, zipBase64: string) {
    return agentFetch(worker, `/servers/${serverId}/upload`, {
      method: "POST",
      body: JSON.stringify({ zipBase64 }),
    });
  },

  // Liste les fichiers du workspace (pour le file manager du panel)
  async listFiles(worker: WorkerTarget, serverId: string) {
    return agentFetch(worker, `/servers/${serverId}/files`);
  },

  async readFile(worker: WorkerTarget, serverId: string, filePath: string) {
    return agentFetch(worker, `/servers/${serverId}/files/read?path=${encodeURIComponent(filePath)}`);
  },

  async writeFile(worker: WorkerTarget, serverId: string, filePath: string, content: string) {
    return agentFetch(worker, `/servers/${serverId}/files/write`, {
      method: "POST",
      body: JSON.stringify({ path: filePath, content }),
    });
  },

  // Détecte les variables de config (PHONE_NUMBER=, BOT_NAME=, ...) dans le .env/config.js
  async detectConfigFields(worker: WorkerTarget, serverId: string) {
    return agentFetch(worker, `/servers/${serverId}/config/detect`);
  },

  async applyConfig(worker: WorkerTarget, serverId: string, values: Record<string, string>) {
    return agentFetch(worker, `/servers/${serverId}/config/apply`, {
      method: "POST",
      body: JSON.stringify({ values }),
    });
  },

  // Démarre le conteneur Docker du bot avec la méthode de connexion choisie
  async start(worker: WorkerTarget, serverId: string, opts: { connectMethod: "QR" | "PAIRING_CODE"; phoneNumber?: string }) {
    return agentFetch(worker, `/servers/${serverId}/start`, {
      method: "POST",
      body: JSON.stringify(opts),
    });
  },

  async stop(worker: WorkerTarget, serverId: string) {
    return agentFetch(worker, `/servers/${serverId}/stop`, { method: "POST" });
  },

  async status(worker: WorkerTarget, serverId: string) {
    return agentFetch(worker, `/servers/${serverId}/status`);
  },

  async logs(worker: WorkerTarget, serverId: string, tail = 200) {
    return agentFetch(worker, `/servers/${serverId}/logs?tail=${tail}`);
  },
};
