"use client";

import { ClockCounterClockwiseIcon, KeyboardIcon } from "@phosphor-icons/react";
import type { BarcodeDetector, BarcodeFormat } from "barcode-detector/ponyfill";
import { useEffect, useEffectEvent, useRef, useState, type ReactNode } from "react";
import { Mascot } from "@/components/ui/mascot";
import { readScan } from "@/lib/food/gtin";

const FORMATS: BarcodeFormat[] = ["ean_13", "ean_8", "upc_a", "upc_e", "qr_code"];

/** Detectorul nativ când știe toate formatele (Chrome pe Android); altfel ZXing în WebAssembly (Safari pe iPhone), încărcat abia acum. */
async function createDetector(): Promise<BarcodeDetector> {
  const Native = (globalThis as { BarcodeDetector?: typeof BarcodeDetector }).BarcodeDetector;
  if (Native) {
    try {
      const supported = await Native.getSupportedFormats();
      if (FORMATS.every((format) => supported.includes(format))) return new Native({ formats: FORMATS });
    } catch {}
  }
  const ponyfill = await import("barcode-detector/ponyfill");
  try {
    // Fișierul .wasm (~1 MB) e servit de noi (scripts/copy-maplibre.mjs), ca scanarea să meargă și fără internet pe scenă.
    // Îl cerem acum ca o eroare să se vadă imediat.
    await ponyfill.prepareZXingModule({ overrides: { locateFile: (path: string, prefix: string) => (path.endsWith(".wasm") ? `/zxing/${path}` : prefix + path) }, fireImmediately: true });
  } catch (error) {
    ponyfill.purgeZXingModule(); // altfel următoarea încercare ar primi aceeași eroare din cache
    throw error;
  }
  return new ponyfill.BarcodeDetector({ formats: FORMATS });
}

function cameraError(error: unknown): string {
  const name = error instanceof DOMException ? error.name : "";
  if (name === "NotAllowedError" || name === "SecurityError")
    return "Camera e blocată pentru acest site: permite-o din setările browserului (pe iPhone, Setări › Safari › Cameră).";
  if (name === "NotFoundError" || name === "OverconstrainedError") return "Nu găsim o cameră pe acest dispozitiv, așa că scrie codul de sub bare.";
  return "Poate o folosește altă aplicație: închide-o și încearcă din nou.";
}

type Status = "starting" | "ready" | { error: string };

/**
 * Ecranul „Ce mănânc” e camera: pornește imediat, pe toată zona de deasupra barei de jos.
 * Se oprește când găsește un cod, când pagina trece în fundal (și repornește la întoarcere) și la ieșire.
 * Dacă nu pornește, în locul imaginii apare motivul și `fallback` (codul scris de mână, exemplele), ca omul să nu rămână blocat.
 */
export function BarcodeScanner({
  onCode,
  onManual,
  onHistory,
  fallback,
}: {
  onCode: (code: string) => void;
  onManual: () => void;
  onHistory: () => void;
  fallback: ReactNode;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [status, setStatus] = useState<Status>("starting");
  const [hint, setHint] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const found = useEffectEvent(onCode);

  useEffect(() => {
    let stopSession: (() => void) | null = null;

    function startSession() {
      let stopped = false;
      let stream: MediaStream | null = null;
      let timer = 0;
      const stop = () => {
        stopped = true;
        window.clearTimeout(timer);
        stream?.getTracks().forEach((track) => track.stop());
      };
      setStatus("starting");

      (async () => {
        if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia)
          return setStatus({ error: "Camera merge doar pe o adresă sigură (https), așa că scrie codul de sub bare." });
        const detecting = createDetector();
        detecting.catch(() => {}); // eroarea se tratează mai jos, după cameră
        try {
          stream = await navigator.mediaDevices.getUserMedia({
            audio: false,
            video: { facingMode: { ideal: "environment" }, width: { ideal: 1280 }, height: { ideal: 720 } },
          });
        } catch (error) {
          if (!stopped) setStatus({ error: cameraError(error) });
          return;
        }
        const video = videoRef.current;
        if (stopped || !video) return stop(); // oprit cât se aștepta permisiunea
        video.srcObject = stream;
        await video.play().catch(() => {});

        let detector: BarcodeDetector;
        try {
          detector = await detecting;
        } catch {
          stop();
          return setStatus({ error: "Cititorul de coduri nu s-a încărcat: încearcă din nou sau scrie codul." });
        }
        if (stopped) return;
        setStatus("ready");

        const tick = async () => {
          if (stopped) return;
          const codes = video.readyState >= 2 ? await detector.detect(video).catch(() => []) : [];
          for (const barcode of codes) {
            const scan = readScan(barcode.rawValue, barcode.format);
            if (stopped || !scan) continue; // o citire cu cifra de control greșită se ignoră
            if ("error" in scan) {
              setHint("Codul QR nu e un cod de produs.");
              continue;
            }
            stop();
            navigator.vibrate?.(60);
            return found(scan.code);
          }
          if (!stopped) timer = window.setTimeout(tick, 120);
        };
        tick();
      })();
      return stop;
    }

    // În fundal camera se oprește de tot; la întoarcere pornește din nou.
    const onVisibility = () => {
      stopSession?.();
      stopSession = document.hidden ? null : startSession();
    };
    stopSession = startSession();
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      stopSession?.();
    };
  }, [attempt]);

  // Legat de `pt` și `pb` din `main` (layout.tsx): camera umple exact zona de deasupra barei de jos.
  const area = { height: "calc(100dvh - 1rem - 120px - env(safe-area-inset-bottom))" };

  return (
    <section aria-label="Camera pentru codul de bare" className="relative overflow-hidden rounded-card bg-black" style={area}>
      {/* Video-ul rămâne montat și când apare o problemă, ca „Încearcă din nou” să-l găsească. */}
      <video ref={videoRef} playsInline muted autoPlay aria-hidden className="absolute inset-0 h-full w-full object-cover" />
      {typeof status === "object" ? (
        <div className="absolute inset-0 flex flex-col overflow-y-auto bg-panel p-6">
          <Mascot pose="nu-stiu" size={96} />
          <p className="mt-4 text-lg font-semibold">{status.error}</p>
          <button type="button" onClick={() => setAttempt((n) => n + 1)} className="inline-flex min-h-touch items-center self-start font-semibold text-primary">
            Încearcă din nou
          </button>
          <div className="mt-4">{fallback}</div>
        </div>
      ) : (
        <>
        {/* Chenarul: patru colțuri subțiri, fără umbră și fără animație. */}
        <div aria-hidden className="pointer-events-none absolute left-1/2 top-[42%] h-40 w-[80%] -translate-x-1/2 -translate-y-1/2">
          <span className="absolute left-0 top-0 h-7 w-7 rounded-tl-2xl border-l-2 border-t-2 border-panel" />
          <span className="absolute right-0 top-0 h-7 w-7 rounded-tr-2xl border-r-2 border-t-2 border-panel" />
          <span className="absolute bottom-0 left-0 h-7 w-7 rounded-bl-2xl border-b-2 border-l-2 border-panel" />
          <span className="absolute bottom-0 right-0 h-7 w-7 rounded-br-2xl border-b-2 border-r-2 border-panel" />
        </div>
        {/* Text alb simplu peste cameră, cu o umbră moale ca să se citească pe orice fundal (Figma, 5 Scan). */}
        <p aria-live="polite" className="absolute inset-x-6 top-[calc(42%+6rem)] text-center font-semibold text-panel [text-shadow:0_1px_4px_rgb(0_0_0/0.65)]">
          {status === "starting" ? "Se deschide camera…" : (hint ?? "Încadrează codul de bare")}
        </p>
        {/* O singură bară de sticlă, două butoane text despărțite de un fir. */}
        <div className="glass absolute inset-x-4 bottom-4 flex divide-x divide-fg/15 rounded-control">
          <button type="button" onClick={onManual} className="flex min-h-[56px] flex-1 items-center justify-center gap-2 font-semibold text-fg">
            <KeyboardIcon size={22} aria-hidden />
            Introdu codul
          </button>
          <button type="button" onClick={onHistory} className="flex min-h-[56px] flex-1 items-center justify-center gap-2 font-semibold text-fg">
            <ClockCounterClockwiseIcon size={22} aria-hidden />
            Istoric
          </button>
        </div>
        </>
      )}
    </section>
  );
}
