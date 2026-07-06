# VELMORTH Panel — control plane

Scaffold de départ pour le panel multi-tenant qui gère les serveurs (bots WhatsApp)
déployés sur tes workers.

## Installation

```bash
npx create-next-app@latest . --typescript --app --no-tailwind --src-dir=false
npm install @monaco-editor/react @prisma/client
npm install -D prisma
npx prisma init
# copie prisma/schema.prisma par-dessus celui généré
npx prisma migrate dev --name init
```

Variables d'environnement (`.env`) :
```
DATABASE_URL="postgresql://user:password@localhost:5432/velmorth_panel"
NEXT_PUBLIC_WS_URL="wss://panel.tondomaine.com/ws"
```

## Ce qui est déjà scaffoldé

- `prisma/schema.prisma` — User, WorkerNode, BotServer (statut, méthode de connexion, config détectée)
- `lib/agent-client.ts` — client HTTP vers l'agent Dockerode de chaque worker
- `lib/pick-worker.ts` — sélection du worker le moins chargé pour un nouveau bot
- `lib/auth.ts` — **stub à remplacer** par NextAuth ou ton système d'auth
- `app/api/servers/*` — création, upload+décompression, config dynamique, start/stop
- `app/dashboard/servers/[id]/page.tsx` — UI complète : éditeur Monaco, config, connexion QR/pairing code, logs

## Ce qui reste à coder

1. **L'agent** (à installer sur chaque worker) — reçoit les appels de `agent-client.ts` et fait
   vraiment le travail avec Dockerode : créer/décompresser le workspace, lancer/stopper le
   conteneur, lire les fichiers, streamer les logs et le QR/pairing code au panel via WebSocket.
2. **Auth réelle** — remplacer `lib/auth.ts` par NextAuth (credentials ou OAuth).
3. **WebSocket réel côté panel** — un petit serveur WS (ou Socket.io) qui relaie les événements
   de l'agent vers le navigateur (statut, QR, logs).
4. **Détection de config** — `agentClient.detectConfigFields` doit parser le `.env` ou `config.js`
   du bot pour extraire les clés modifiables (regex simple sur `KEY=` ou `KEY:` suffit pour un MVP).

## Prochaine étape suggérée

Coder l'agent lui-même (Node.js + Dockerode) — c'est la pièce qui manque pour que tout
ce scaffold devienne fonctionnel de bout en bout.
