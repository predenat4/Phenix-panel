import { prisma } from "./prisma";

// Choisit le worker actif qui a le moins de serveurs actifs, sans dépasser sa capacité max.
export async function pickWorker() {
  const workers = await prisma.workerNode.findMany({
    where: { isActive: true },
    include: { _count: { select: { servers: true } } },
  });

  const available = workers
    .filter((w) => w._count.servers < w.maxServers)
    .sort((a, b) => a._count.servers - b._count.servers);

  if (available.length === 0) {
    throw new Error("Aucun worker disponible, capacité maximale atteinte partout.");
  }

  return available[0];
}
