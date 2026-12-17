"use client";

import { CameraIcon } from "@phosphor-icons/react";
import { useEffect, useRef, useState } from "react";
import { BTN_PRIMARY } from "@/components/ui/verdict-card";

/** Poza cu lista de ingrediente, pentru modelul care o va citi (`/api/eticheta`). Butonul principal al ecranului „Nu avem date”. */
export function LabelPhoto({ label }: { label: string }) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [message, setMessage] = useState("");

  // Eliberăm poza veche din memorie când apare alta sau când se închide ecranul.
  useEffect(() => () => void (preview && URL.revokeObjectURL(preview)), [preview]);

  async function send(file: File) {
    setPreview(URL.createObjectURL(file));
    setSending(true);
    setMessage("");
    const form = new FormData();
    form.append("poza", file);
    try {
      const response = await fetch("/api/eticheta", { method: "POST", body: form });
      const data = (await response.json()) as { message?: string };
      setMessage(
        response.status === 501
          ? "Citirea automată a etichetei nu e conectată încă."
          : (data.message ?? "Nu am putut trimite poza."),
      );
    } catch {
      setMessage("Nu am putut trimite poza. Verifică internetul și încearcă din nou.");
    }
    setSending(false);
  }

  return (
    <div>
      <button type="button" className={BTN_PRIMARY} disabled={sending} onClick={() => inputRef.current?.click()}>
        <CameraIcon size={22} weight="bold" aria-hidden />
        {preview ? "Fă altă poză" : label}
      </button>
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="sr-only"
        tabIndex={-1}
        aria-hidden
        onChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = ""; // aceeași poză aleasă din nou trebuie să declanșeze iar `change`
          if (file) send(file);
        }}
      />
      {preview ? <img src={preview} alt="Poza ta cu lista de ingrediente" className="mt-4 max-h-72 w-full rounded-control bg-raised object-contain" /> : null}
      <p aria-live="polite" className="mt-3">
        {sending ? "Trimit poza…" : message}
      </p>
    </div>
  );
}
