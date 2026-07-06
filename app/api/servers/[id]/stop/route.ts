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

  await agentClient.stop(server.worker, server.id);
  await prisma.botServer.update({ where: { id: server.id }, data: { status: "STOPPED" } });

  return NextResponse.json({ ok: true });
}
