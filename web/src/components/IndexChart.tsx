"use client";

import { useEffect, useRef, useState } from "react";
import {
  createChart,
  CandlestickSeries,
  ColorType,
  CrosshairMode,
  type IChartApi,
  type ISeriesApi,
  type UTCTimestamp,
} from "lightweight-charts";
import type { Candle } from "@/lib/types";

const REFRESH_MS = 60_000;

/** Chart d'un indice de marché : bougies 1h / 1d, style maison, sans sources multiples. */
export default function IndexChart({ id }: { id: string }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const chartRef = useRef<IChartApi | null>(null);
  const seriesRef = useRef<ISeriesApi<"Candlestick"> | null>(null);
  const fitted = useRef<string>("");
  const [tf, setTf] = useState<"1h" | "1d">("1h");
  const [candles, setCandles] = useState<Candle[]>([]);
  const [height, setHeight] = useState(480);

  useEffect(() => {
    const update = () => setHeight(Math.max(360, Math.round(window.innerHeight * 0.6)));
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, []);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const chart = createChart(el, {
      autoSize: true,
      layout: {
        background: { type: ColorType.Solid, color: "rgba(0,0,0,0)" },
        textColor: "#9a9aa6",
        fontFamily: "var(--font-inter), sans-serif",
      },
      grid: {
        vertLines: { color: "rgba(255,255,255,0.04)" },
        horzLines: { color: "rgba(255,255,255,0.04)" },
      },
      rightPriceScale: { borderColor: "rgba(255,255,255,0.08)" },
      timeScale: { borderColor: "rgba(255,255,255,0.08)", timeVisible: true, secondsVisible: false },
      crosshair: {
        mode: CrosshairMode.Normal,
        vertLine: { color: "rgba(255,255,255,0.16)", labelBackgroundColor: "#7c3aed" },
        horzLine: { color: "rgba(255,255,255,0.16)", labelBackgroundColor: "#7c3aed" },
      },
      handleScroll: { mouseWheel: true, pressedMouseMove: true, horzTouchDrag: false, vertTouchDrag: false },
      handleScale: { axisPressedMouseMove: true, mouseWheel: true, pinch: true },
    });
    seriesRef.current = chart.addSeries(CandlestickSeries, {
      upColor: "#16c784",
      downColor: "#ea3943",
      borderVisible: false,
      wickUpColor: "#16c784",
      wickDownColor: "#ea3943",
    });
    chartRef.current = chart;
    return () => {
      chart.remove();
      chartRef.current = null;
      seriesRef.current = null;
    };
  }, []);

  useEffect(() => {
    let alive = true;
    async function load() {
      try {
        const res = await fetch(`/api/indices/${id}/candles?tf=${tf}`, { cache: "no-store" });
        if (!res.ok) return;
        const data = (await res.json()) as { candles: Candle[] };
        if (alive) setCandles(data.candles);
      } catch {
        // réseau
      }
    }
    load();
    const t = setInterval(load, REFRESH_MS);
    return () => {
      alive = false;
      clearInterval(t);
    };
  }, [id, tf]);

  useEffect(() => {
    const s = seriesRef.current;
    if (!s) return;
    s.setData(
      candles.map((c) => ({ time: c.ts as UTCTimestamp, open: c.open, high: c.high, low: c.low, close: c.close })),
    );
    chartRef.current?.applyOptions({ timeScale: { timeVisible: tf !== "1d" } });
    const key = `${id}|${tf}`;
    if (candles.length > 0 && fitted.current !== key) {
      chartRef.current?.timeScale().fitContent();
      fitted.current = key;
    }
  }, [candles, tf, id]);

  const seg = (active: boolean) =>
    `rounded-md px-2.5 py-1 text-sm font-medium transition-colors ${
      active ? "bg-white text-ink" : "text-muted hover:text-white"
    }`;

  return (
    <div className="w-full">
      <div className="mb-3 flex items-center gap-1 rounded-lg border border-line bg-white/5 p-1" style={{ width: "fit-content" }}>
        {(["1h", "1d"] as const).map((t) => (
          <button key={t} className={seg(tf === t)} onClick={() => setTf(t)}>
            {t}
          </button>
        ))}
      </div>
      <div ref={containerRef} style={{ height }} className="w-full rounded-lg" />
      {candles.length === 0 && (
        <p className="mt-2 text-xs text-muted">Index history is being built — check back in a few hours.</p>
      )}
    </div>
  );
}
