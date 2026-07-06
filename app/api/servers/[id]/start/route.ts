import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { agentClient } from "@/lib/agent-client";
import { getCurrentUserId } from "@/lib/auth";

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  const userId = await getCurrentUserId(req);
  const server = await prisma.botServer.findUnique({ where: { id: params.id }, include: { worker: true } });

  if (!server || server.ownerId !== userId || !server.worker) {
    return NextResponse.json({ error: "Serveur introuvable" }, { status: 404 });
  }

  const { connectMethod } = (await req.json()) as { connectMethod: "QR" | "PAIRING_CODE" };

  if (connectMethod === "PAIRING_CODE" && !server.phoneNumber) {
    return NextResponse.json(
      { error: "Un numéro de téléphone est requis pour le code d'appairage" },
      { status: 400 }
    );
  }

  await prisma.botServer.update({ where: { id: server.id }, data: { status: "STARTING", connectMethod } });

  // Lance le conteneur côté agent. La suite (QR/code, statut "RUNNING") arrive
  // en live via WebSocket depuis l'agent -> panel -> navigateur.
  const result = await agentClient.start(server.worker, server.id, {
    connectMethod,
    phoneNumber: server.phoneNumber ?? undefined,
  });

  return NextResponse.json({ ok: true, result });
}
