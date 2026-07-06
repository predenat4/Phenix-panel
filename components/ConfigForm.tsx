"use client";

import { useState } from "react";

type Field = { key: string; label: string; required: boolean; sensitive?: boolean };

type Props = {
  fields: Field[];
  initialValues: Record<string, string>;
  onSubmit: (values: Record<string, string>) => Promise<void>;
};

export function ConfigForm({ fields, initialValues, onSubmit }: Props) {
  const [values, setValues] = useState<Record<string, string>>(initialValues);
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onSubmit(values);
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="config-form">
      {fields.map((field) => (
        <label key={field.key} className="config-field">
          <span>
            {field.label}
            {field.required && <span className="required-mark"> *</span>}
          </span>
          <input
            type={field.sensitive ? "password" : "text"}
            value={values[field.key] ?? ""}
            onChange={(e) => setValues((v) => ({ ...v, [field.key]: e.target.value }))}
            required={field.required}
            placeholder={field.key === "PHONE_NUMBER" ? "Ex: 50912345678" : ""}
          />
        </label>
      ))}
      <button type="submit" disabled={saving}>
        {saving ? "Enregistrement..." : "Enregistrer la configuration"}
      </button>
    </form>
  );
}
