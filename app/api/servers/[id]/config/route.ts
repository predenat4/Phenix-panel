import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { agentClient } from "@/lib/agent-client";
import { getCurrentUserId } from "@/lib/auth";

async function loadOwnedServer(req: NextRequest, id: string) {
  const userId = await getCurrentUserId(req);
  const server = await prisma.botServer.findUnique({ where: { id }, include: { worker: true } });
  if (!server || server.ownerId !== userId || !server.worker) return null;
  return server;
}

// GET : renvoie les champs détectés dans .env/config.js (ex: PHONE_NUMBER, BOT_NAME)
// pour que le panel génère un formulaire dynamique.
export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  const server = await loadOwnedServer(req, params.id);
  if (!server) return NextResponse.json({ error: "Serveur introuvable" }, { status: 404 });

  const fields = await agentClient.detectConfigFields(server.worker!, server.id);
  return NextResponse.json({ fields, currentValues: server.configValues });
}

// POST : applique les valeurs saisies par l'utilisateur (numéro, variables) au workspace
export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  const server = await loadOwnedServer(req, params.id);
  if (!server) return NextResponse.json({ error: "Serveur introuvable" }, { status: 404 });

  const { values } = (await req.json()) as { values: Record<string, string> };

  await agentClient.applyConfig(server.worker!, server.id, values);

  await prisma.botServer.update({
    where: { id: server.id },
    data: {
      configValues: values,
      phoneNumber: values.PHONE_NUMBER ?? server.phoneNumber,
    },
  });

  return NextResponse.json({ ok: true });
}
