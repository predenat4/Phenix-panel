"use client";

import { useEffect, useState } from "react";
import { CodeEditor } from "@/components/CodeEditor";
import { ConfigForm } from "@/components/ConfigForm";
import "./server-page.css";

type Tab = "editor" | "files" | "config" | "connect" | "logs";

export default function ServerPage({ params }: { params: { id: string } }) {
  const [tab, setTab] = useState<Tab>("editor");
  const [status, setStatus] = useState<string>("CREATED");
  const [code, setCode] = useState("// Chargement...");
  const [connectMethod, setConnectMethod] = useState<"QR" | "PAIRING_CODE">("QR");
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
  const [pairingCode, setPairingCode] = useState<string | null>(null);

  // Statut en direct via WebSocket (le panel relaie ce que l'agent lui envoie)
  useEffect(() => {
    const ws = new WebSocket(`${process.env.NEXT_PUBLIC_WS_URL}/servers/${params.id}`);
    ws.onmessage = (event) => {
      const msg = JSON.parse(event.data);
      if (msg.type === "status") setStatus(msg.status);
      if (msg.type === "qr") setQrDataUrl(msg.dataUrl);
      if (msg.type === "pairing_code") setPairingCode(msg.code);
    };
    return () => ws.close();
  }, [params.id]);

  const saveCode = async () => {
    await fetch(`/api/servers/${params.id}/files/write`, {
      method: "POST",
      body: JSON.stringify({ path: "index.js", content: code }),
    });
  };

  const startBot = async () => {
    await fetch(`/api/servers/${params.id}/start`, {
      method: "POST",
      body: JSON.stringify({ connectMethod }),
    });
  };

  const stopBot = async () => {
    await fetch(`/api/servers/${params.id}/stop`, { method: "POST" });
  };

  return (
    <div className="server-page">
      <header className="server-header">
        <h1>Mon serveur</h1>
        <span className={`status-pill status-${status.toLowerCase()}`}>{status}</span>
        <div className="header-actions">
          <button onClick={startBot} className="btn-primary">Démarrer</button>
          <button onClick={stopBot} className="btn-ghost">Arrêter</button>
        </div>
      </header>

      <nav className="tabs">
        {(["editor", "files", "config", "connect", "logs"] as Tab[]).map((t) => (
          <button key={t} className={tab === t ? "tab active" : "tab"} onClick={() => setTab(t)}>
            {labelFor(t)}
          </button>
        ))}
      </nav>

      <section className="tab-content">
        {tab === "editor" && <CodeEditor value={code} onChange={setCode} onSave={saveCode} />}

        {tab === "config" && (
          <ConfigForm
            fields={[
              { key: "PHONE_NUMBER", label: "Numéro WhatsApp", required: connectMethod === "PAIRING_CODE" },
              { key: "BOT_NAME", label: "Nom du bot", required: false },
            ]}
            initialValues={{}}
            onSubmit={async (values) => {
              await fetch(`/api/servers/${params.id}/config`, {
                method: "POST",
                body: JSON.stringify({ values }),
              });
            }}
          />
        )}

        {tab === "connect" && (
          <div className="connect-panel">
            <div className="connect-method-toggle">
              <button
                className={connectMethod === "QR" ? "active" : ""}
                onClick={() => setConnectMethod("QR")}
              >
                QR code
              </button>
              <button
                className={connectMethod === "PAIRING_CODE" ? "active" : ""}
                onClick={() => setConnectMethod("PAIRING_CODE")}
              >
                Code d'appairage
              </button>
            </div>

            {connectMethod === "QR" && qrDataUrl && (
              <img src={qrDataUrl} alt="QR code de connexion WhatsApp" className="qr-image" />
            )}
            {connectMethod === "PAIRING_CODE" && pairingCode && (
              <div className="pairing-code">{pairingCode}</div>
            )}
            {!qrDataUrl && !pairingCode && (
              <p className="hint">Clique sur "Démarrer" pour générer le code de connexion.</p>
            )}
          </div>
        )}

        {tab === "logs" && <pre className="logs-view">Logs en direct via WebSocket...</pre>}
      </section>
    </div>
  );
}

function labelFor(tab: Tab) {
  return { editor: "Éditeur", files: "Fichiers", config: "Configuration", connect: "Connexion", logs: "Logs" }[tab];
}
