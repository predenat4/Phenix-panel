"use client";

import Editor from "@monaco-editor/react";

type Props = {
  value: string;
  onChange: (value: string) => void;
  language?: string;
  onSave?: () => void;
};

export function CodeEditor({ value, onChange, language = "javascript", onSave }: Props) {
  return (
    <div className="editor-shell">
      <Editor
        height="60vh"
        theme="vs-dark"
        language={language}
        value={value}
        onChange={(v) => onChange(v ?? "")}
        options={{
          fontSize: 14,
          minimap: { enabled: false },
          fontFamily: "JetBrains Mono, monospace",
          padding: { top: 16 },
        }}
        onMount={(editor, monaco) => {
          editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.KeyS, () => {
            onSave?.();
          });
        }}
      />
    </div>
  );
}
