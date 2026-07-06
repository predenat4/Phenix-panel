import { NextRequest } from "next/server";

// TODO: brancher sur NextAuth (getServerSession) ou ton propre système de session/JWT.
// Pour l'instant ça lit un header custom, juste pour que le reste du code compile et tourne en dev.
export async function getCurrentUserId(req: NextRequest): Promise<string | null> {
  return req.headers.get("x-user-id");
}
