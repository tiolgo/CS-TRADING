"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { IChartApi, ISeriesApi, UTCTimestamp } from "lightweight-charts";

export type Tool = "none" | "hline" | "trend";

interface Pt {
  time: number;
  price: number;
}
interface Drawing {
  id: string;
  type: "h" | "trend";
  a: Pt;
  b?: Pt;
}

/**
 * Calque de dessin (SVG) par-dessus le graphique : lignes horizontales et de
 * tendance (2 points). Sélection au clic + touche Suppr/Backspace pour effacer.
 */
export default function ChartDrawings({
  chartRef,
  seriesRef,
  containerRef,
  tool,
  setTool,
  ready,
}: {
  chartRef: React.RefObject<IChartApi | null>;
  seriesRef: React.RefObject<ISeriesApi<"Candlestick"> | null>;
  containerRef: React.RefObject<HTMLDivElement | null>;
  tool: Tool;
  setTool: (t: Tool) => void;
  ready: boolean;
}) {
  const [drawings, setDrawings] = useState<Drawing[]>([]);
  const [pending, setPending] = useState<Pt | null>(null);
  const [cursor, setCursor] = useState<Pt | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [, setTick] = useState(0);
  const [w, setW] = useState(0);

  const drawing = tool !== "none";

  // Redessine au pan/zoom/resize.
  useEffect(() => {
    const chart = chartRef.current;
    const el = containerRef.current;
    if (!ready || !chart || !el) return;
    const redraw = () => setTick((t) => t + 1);
    const ts = chart.timeScale();
    ts.subscribeVisibleLogicalRangeChange(redraw);
    const ro = new ResizeObserver(() => {
      setW(el.clientWidth);
      redraw();
    });
    ro.observe(el);
    setW(el.clientWidth);
    return () => {
      ts.unsubscribeVisibleLogicalRangeChange(redraw);
      ro.disconnect();
    };
  }, [chartRef, containerRef, ready]);

  // Suppr/Backspace efface la sélection.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.key === "Delete" || e.key === "Backspace") && selected) {
        setDrawings((d) => d.filter((x) => x.id !== selected));
        setSelected(null);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [selected]);

  const xOf = (t: number) => chartRef.current?.timeScale().timeToCoordinate(t as UTCTimestamp) ?? null;
  const yOf = (p: number) => seriesRef.current?.priceToCoordinate(p) ?? null;

  const onClick = useCallback(
    (e: React.MouseEvent) => {
      if (tool === "none") return;
      const el = containerRef.current;
      const s = seriesRef.current;
      const chart = chartRef.current;
      if (!el || !s || !chart) return;
      const rect = el.getBoundingClientRect();
      const price = s.coordinateToPrice(e.clientY - rect.top);
      if (price == null) return;

      if (tool === "hline") {
        setDrawings((d) => [...d, { id: crypto.randomUUID(), type: "h", a: { time: 0, price } }]);
        setTool("none");
        return;
      }

      // Tendance : il faut aussi une position horizontale (temps).
      const time = chart.timeScale().coordinateToTime(e.clientX - rect.left);
      if (time == null) return;
      const pt = { time: time as number, price };
      if (!pending) setPending(pt);
      else {
        setDrawings((d) => [...d, { id: crypto.randomUUID(), type: "trend", a: pending, b: pt }]);
        setPending(null);
        setTool("none");
      }
    },
    [tool, pending, chartRef, seriesRef, containerRef, setTool],
  );

  // Suit le curseur depuis le calque (le chart ne reçoit plus la souris en mode dessin).
  function onMove(e: React.MouseEvent) {
    if (!drawing) return;
    const el = containerRef.current;
    const s = seriesRef.current;
    const chart = chartRef.current;
    if (!el || !s || !chart) return;
    const rect = el.getBoundingClientRect();
    const price = s.coordinateToPrice(e.clientY - rect.top);
    const time = chart.timeScale().coordinateToTime(e.clientX - rect.left);
    if (price == null || time == null) return;
    setCursor({ time: time as number, price });
  }

  function selectLine(e: React.MouseEvent, id: string) {
    if (drawing) return;
    e.stopPropagation();
    setSelected(id);
  }

  return (
    <svg
      className="absolute inset-0 z-20 h-full w-full"
      style={{ pointerEvents: "none", cursor: drawing ? "crosshair" : "default" }}
      onClick={onClick}
      onMouseMove={onMove}
    >
      {/* Surface de capture des clics quand un outil est actif. */}
      {drawing && <rect x={0} y={0} width="100%" height="100%" fill="transparent" style={{ pointerEvents: "all" }} />}
      {drawings.map((d) => {
        const sel = selected === d.id;
        const stroke = sel ? "#41c7d6" : "#e5e7eb";
        if (d.type === "h") {
          const y = yOf(d.a.price);
          if (y == null) return null;
          return (
            <g key={d.id}>
              {/* zone de clic large (invisible) */}
              <line
                x1={0}
                y1={y}
                x2={w}
                y2={y}
                stroke="transparent"
                strokeWidth={18}
                style={{ pointerEvents: "stroke", cursor: "pointer" }}
                onClick={(e) => selectLine(e, d.id)}
              />
              <line x1={0} y1={y} x2={w} y2={y} stroke={stroke} strokeWidth={sel ? 2 : 1} style={{ pointerEvents: "none" }} />
            </g>
          );
        }
        const x1 = xOf(d.a.time);
        const y1 = yOf(d.a.price);
        const x2 = xOf(d.b!.time);
        const y2 = yOf(d.b!.price);
        if (x1 == null || y1 == null || x2 == null || y2 == null) return null;
        return (
          <g key={d.id}>
            {/* zone de clic large (invisible) */}
            <line
              x1={x1}
              y1={y1}
              x2={x2}
              y2={y2}
              stroke="transparent"
              strokeWidth={18}
              style={{ pointerEvents: "stroke", cursor: "pointer" }}
              onClick={(e) => selectLine(e, d.id)}
            />
            <line
              x1={x1}
              y1={y1}
              x2={x2}
              y2={y2}
              stroke={stroke}
              strokeWidth={sel ? 2 : 1.5}
              style={{ pointerEvents: "none" }}
            />
            {sel && (
              <>
                <circle cx={x1} cy={y1} r={4} fill="#41c7d6" />
                <circle cx={x2} cy={y2} r={4} fill="#41c7d6" />
              </>
            )}
          </g>
        );
      })}

      {/* Aperçu de la tendance en cours de tracé. */}
      {tool === "trend" &&
        pending &&
        cursor &&
        (() => {
          const x1 = xOf(pending.time);
          const y1 = yOf(pending.price);
          const x2 = xOf(cursor.time);
          const y2 = yOf(cursor.price);
          if (x1 == null || y1 == null || x2 == null || y2 == null) return null;
          return <line x1={x1} y1={y1} x2={x2} y2={y2} stroke="#41c7d6" strokeWidth={1.5} strokeDasharray="4 4" />;
        })()}
    </svg>
  );
}
