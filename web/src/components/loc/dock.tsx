"use client";

import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { dragTo, nearestStop, nextStop, type Stops } from "@/lib/dock";

/** Sub atâția pixeli o atingere rămâne atingere (butoanele din panou primesc clicul). */
const DRAG_THRESHOLD = 6;
/** Bara de jos (68 px, plus 12 deasupra zonei sigure) și butonul de scanare ridicat cu 28 px peste ea. */
const TAB_BAR = 108;
/** Sus, panoul lasă la vedere pastila locului (12 + 48 px) și un fir de hartă. */
const TOP_GAP = 72;
const NEXT_LABEL = ["Arată harta", "Arată toată fișa", "Ridică fișa"];

/**
 * Panoul de pe „Locul meu”, tras cu degetul peste hartă între trei opriri (sus, mijloc, jos). Se trage de mâner și de
 * antet; la mijloc și jos și de conținut, care derulează doar sus. Mânerul e și buton: atingerea, Enter și Space trec la
 * următoarea oprire, săgețile urcă și coboară. Scrie `--dock-y` (marginea de sus a panoului) pe părintele lui, ca harta
 * să-și țină controalele deasupra panoului; `data-dragging` pe același părinte oprește tranzițiile cât e sub deget.
 */
export function Dock({
  stop,
  onStop,
  onSettle,
  peek,
  header,
  children,
}: {
  /** 0 sus, 1 mijloc, 2 jos. */
  stop: number;
  onStop: (stop: number) => void;
  /** Marginea de sus a panoului după ce s-a așezat, în px de la marginea ecranului. */
  onSettle?: (y: number) => void;
  /** Ce rămâne la vedere jos (titlul verdictului): oprirea de jos se măsoară după marginea lui de dedesubt. */
  peek: () => Element | null;
  header?: ReactNode;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const scroll = useRef<HTMLDivElement>(null);
  const head = useRef<HTMLDivElement>(null);
  const body = useRef<HTMLDivElement>(null);
  const [stops, setStops] = useState<Stops | null>(null);
  const drag = useRef<{ id: number; startY: number; from: number; y: number; moved: boolean; frame: number; samples: { t: number; y: number }[] } | null>(null);
  const swallowClick = useRef(false);
  /** Jos, cardul se strânge la titlul lui: unde se taie, în px de la începutul conținutului. */
  const cut = useRef(0);

  /** Jos, conținutul se taie sub titlul verdictului, cu colțurile cardului (20 px); în rest se vede tot. */
  function clip(at: number | null) {
    const el = scroll.current;
    if (el) el.style.clipPath = at === null ? "inset(0 0 0 0 round 0)" : `inset(0 16px calc(100% - ${at}px) 16px round 0 0 20px 20px)`;
  }

  /** Mută panoul (și variabila hărții) fără o randare React: la fiecare cadru al tragerii. */
  function place(y: number) {
    const el = ref.current;
    if (!el) return;
    el.style.transform = `translate3d(0, ${y}px, 0)`;
    el.parentElement?.style.setProperty("--dock-y", `${y}px`);
  }

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const measure = () => {
      const stage = getComputedStyle(el.parentElement ?? el);
      const safeTop = parseFloat(stage.paddingTop) || 0;
      const safeBottom = parseFloat(stage.paddingBottom) || 0;
      const h = window.innerHeight;
      const top = safeTop + TOP_GAP;
      const middle = safeTop + Math.round(Math.min(300, Math.max(200, h * 0.36)));
      const shown = peek();
      const content = scroll.current?.getBoundingClientRect().top ?? 0;
      // Sub titlu, 12 px de card: cât e până la rândul următor, care nu trebuie să se vadă tăiat.
      cut.current = shown ? Math.round(shown.getBoundingClientRect().bottom - content + 12) : 120;
      const peekBottom = content - el.getBoundingClientRect().top + cut.current;
      const bottom = Math.max(middle + 80, Math.round(h - safeBottom - TAB_BAR - peekBottom - 12));
      setStops((s) => (s && s[0] === top && s[1] === middle && s[2] === bottom ? s : [top, middle, bottom]));
    };
    measure();
    const observer = new ResizeObserver(measure);
    // Alt loc, alt verdict, rândul-rezumat apărut: titlul se mută, oprirea de jos se recalculează.
    for (const part of [head.current, body.current]) if (part) observer.observe(part);
    window.addEventListener("resize", measure);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [peek]);

  useLayoutEffect(() => {
    if (!stops) return;
    place(stops[stop]);
    clip(stop === 2 ? cut.current : null);
    // Conținutul derulează doar sus: mai jos începe mereu de la verdict.
    if (stop !== 0 && scroll.current) scroll.current.scrollTop = 0;
  }, [stop, stops]);

  useEffect(() => {
    if (stops) onSettle?.(stops[stop]);
  }, [stop, stops, onSettle]);

  // Tragerea întreruptă de demontare nu lasă tranzițiile oprite.
  useEffect(() => () => ref.current?.parentElement?.removeAttribute("data-dragging"), []);

  function onPointerDown(event: PointerEvent<HTMLDivElement>) {
    if (!stops || event.button !== 0 || drag.current) return;
    // Sus, conținutul derulează: panoul se trage doar de antet.
    if (stop === 0 && !(event.target as Element).closest("[data-dock-header]")) return;
    const from = stops[stop];
    drag.current = { id: event.pointerId, startY: event.clientY, from, y: from, moved: false, frame: 0, samples: [{ t: event.timeStamp, y: event.clientY }] };
  }

  function onPointerMove(event: PointerEvent<HTMLDivElement>) {
    const d = drag.current;
    if (!d || d.id !== event.pointerId || !stops) return;
    const dy = event.clientY - d.startY;
    if (!d.moved) {
      if (Math.abs(dy) < DRAG_THRESHOLD) return;
      d.moved = true;
      event.currentTarget.setPointerCapture(event.pointerId);
      ref.current?.parentElement?.setAttribute("data-dragging", "");
      clip(null); // tras în sus, cardul se desface sub deget
    }
    d.y = dragTo(stops, d.from + dy);
    d.samples.push({ t: event.timeStamp, y: event.clientY });
    // Viteza se citește din ultimele 100 ms: o oprire înainte de ridicarea degetului nu mai „aruncă” panoul.
    while (d.samples.length > 2 && event.timeStamp - d.samples[0].t > 100) d.samples.shift();
    if (!d.frame) {
      d.frame = requestAnimationFrame(() => {
        if (drag.current) {
          drag.current.frame = 0;
          place(drag.current.y);
        }
      });
    }
  }

  function end(event: PointerEvent<HTMLDivElement>, cancelled: boolean) {
    const d = drag.current;
    if (!d || d.id !== event.pointerId) return;
    drag.current = null;
    if (!d.moved || !stops) return;
    cancelAnimationFrame(d.frame);
    ref.current?.parentElement?.removeAttribute("data-dragging");
    const first = d.samples[0];
    const last = d.samples[d.samples.length - 1];
    const velocity = cancelled || last.t === first.t ? 0 : (last.y - first.y) / (last.t - first.t);
    const next = nearestStop(stops, d.y, velocity);
    // Pornește tranziția din poziția degetului; aceeași oprire nu schimbă starea, deci așezarea se face aici.
    place(stops[next]);
    clip(next === 2 ? cut.current : null);
    onStop(next);
    // pointerup e urmat de un click pe ce era sub deget: după o tragere, clicul nu trebuie să deschidă nimic.
    if (!cancelled) {
      swallowClick.current = true;
      setTimeout(() => (swallowClick.current = false), 0); // fără ceva clicabil sub deget nu vine niciun click
    }
  }

  function onKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
    const next = event.key === "ArrowUp" ? Math.max(0, stop - 1) : event.key === "ArrowDown" ? Math.min(2, stop + 1) : null;
    if (next === null) return;
    event.preventDefault();
    onStop(next);
  }

  return (
    <div
      ref={ref}
      data-dock={["sus", "mijloc", "jos"][stop]}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={(e) => end(e, false)}
      onPointerCancel={(e) => end(e, true)}
      onClickCapture={(event) => {
        if (!swallowClick.current) return;
        swallowClick.current = false;
        event.preventDefault();
        event.stopPropagation();
      }}
      onFocus={(event) => {
        // Cu tastatura, un control ascuns sub bara de jos urcă fișa întreagă la vedere.
        const target = event.target as HTMLElement;
        if (stop !== 0 && target.matches(":focus-visible") && target.getBoundingClientRect().bottom > window.innerHeight - TAB_BAR) onStop(0);
      }}
      style={{ height: `calc(100% - ${stops?.[0] ?? TOP_GAP}px)` }}
      className={`dock-sheet absolute inset-x-0 top-0 mx-auto flex max-w-lg flex-col rounded-t-panel bg-bg shadow-float ${stops ? "" : "invisible"} ${
        stop === 0 ? "" : "touch-none"
      }`}
    >
      <div ref={head} data-dock-header className="touch-none select-none px-4">
        <button
          type="button"
          data-dock-handle
          aria-label={NEXT_LABEL[stop]}
          onClick={() => onStop(nextStop(stop))}
          onKeyDown={onKeyDown}
          className="mx-auto -mb-2 flex h-touch w-28 cursor-grab items-start justify-center rounded-control pt-2 active:cursor-grabbing"
        >
          <span aria-hidden className="h-[5px] w-9 rounded-full bg-fg/20" />
        </button>
        {header}
      </div>
      <div
        ref={scroll}
        data-dock-scroll
        className={`dock-peek min-h-0 flex-1 overscroll-contain px-4 pb-[calc(120px+env(safe-area-inset-bottom))] ${stop === 0 ? "overflow-y-auto" : "overflow-hidden"}`}
      >
        <div ref={body}>{children}</div>
      </div>
    </div>
  );
}
