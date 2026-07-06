import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { agentClient } from "@/lib/agent-client";
import { getCurrentUserId } from "@/lib/auth";

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  const userId = await getCurrentUserId(req);
  const server = await prisma.botServer.findUnique({
    where: { id: params.id },
    include: { worker: true },
  });

  if (!server || server.ownerId !== userId) {
    return NextResponse.json({ error: "Serveur introuvable" }, { status: 404 });
  }
  if (!server.worker) {
    return NextResponse.json({ error: "Aucun worker assigné à ce serveur" }, { status: 409 });
  }

  const formData = await req.formData();
  const file = formData.get("file") as File | null;
  if (!file) return NextResponse.json({ error: "Fichier manquant" }, { status: 400 });

  // 20 Mo max côté panel, ajuste selon tes contraintes de stockage
  if (file.size > 20 * 1024 * 1024) {
    return NextResponse.json({ error: "Fichier trop volumineux (max 20 Mo)" }, { status: 413 });
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  const zipBase64 = buffer.toString("base64");

  // L'agent décompresse le zip dans le workspace isolé de ce serveur
  await agentClient.uploadZip(server.worker, server.id, zipBase64);

  await prisma.botServer.update({
    where: { id: server.id },
    data: { sourceType: "UPLOAD" },
  });

  return NextResponse.json({ ok: true });
}
