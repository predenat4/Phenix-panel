import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { pickWorker } from "@/lib/pick-worker";
import { agentClient } from "@/lib/agent-client";
import { getCurrentUserId } from "@/lib/auth"; // à brancher sur ton système d'auth (NextAuth, etc.)

export async function GET(req: NextRequest) {
  const userId = await getCurrentUserId(req);
  if (!userId) return NextResponse.json({ error: "Non authentifié" }, { status: 401 });

  const servers = await prisma.botServer.findMany({
    where: { ownerId: userId },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json({ servers });
}

export async function POST(req: NextRequest) {
  const userId = await getCurrentUserId(req);
  if (!userId) return NextResponse.json({ error: "Non authentifié" }, { status: 401 });

  const body = await req.json();
  const { name, sourceType } = body as { name: string; sourceType: "EDITOR" | "UPLOAD" };

  if (!name || !sourceType) {
    return NextResponse.json({ error: "name et sourceType sont requis" }, { status: 400 });
  }

  // Assigner un worker avec de la capacité libre
  const worker = await pickWorker();

  const server = await prisma.botServer.create({
    data: {
      name,
      ownerId: userId,
      workerId: worker.id,
      sourceType,
      status: "CREATED",
    },
  });

  // Prépare un workspace vide (ou avec un template de base si EDITOR)
  if (sourceType === "EDITOR") {
    await agentClient.createWorkspace(worker, server.id, {
      "index.js": "// Ton code de bot commence ici\nconsole.log('Hello depuis', '" + name + "');\n",
      ".env": "PHONE_NUMBER=\nBOT_NAME=" + name + "\n",
    });
  }

  return NextResponse.json({ server }, { status: 201 });
}
