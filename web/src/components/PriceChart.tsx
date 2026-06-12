"use client";

import { useEffect, useRef, useState } from "react";
import {
  createChart,
  createTextWatermark,
  createSeriesMarkers,
  CandlestickSeries,
  LineSeries,
  HistogramSeries,
  AreaSeries,
  ColorType,
  CrosshairMode,
  LineStyle,
  type IChartApi,
  type ISeriesApi,
  type ISeriesMarkersPluginApi,
  type SeriesMarker,
  type SeriesType,
  type Time,
  type UTCTimestamp,
} from "lightweight-charts";
import { sma, rsi, bollinger, stochastic, ema, atr, macd, keltner, srLevels, sdZones, pivots } from "@/lib/indicators";
import {
  BandPrimitive,
  RibbonPrimitive,
  ProfilePrimitive,
  LevelsPrimitive,
  ZonesPrimitive,
  CYAN_DEEP,
} from "@/lib/chart-primitives";
import { createSupabaseBrowser } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import ChartDrawings, { type Tool } from "./ChartDrawings";
import { Icon } from "./Icon";
import type { Candle, SourceId, Timeframe } from "@/lib/types";

/** Fusionne une bougie reçue en temps réel dans la série (remplace / ajoute). */
function mergeCandle(prev: Candle[], c: Candle): Candle[] {
  if (prev.length === 0) return [c];
  const last = prev[prev.length - 1];
  if (c.ts === last.ts) {
    const copy = prev.slice();
    copy[copy.length - 1] = c;
    return copy;
  }
  if (c.ts > last.ts) return [...prev, c];
  const idx = prev.findIndex((p) => p.ts === c.ts);
  if (idx >= 0) {
    const copy = prev.slice();
    copy[idx] = c;
    return copy;
  }
  return prev;
}

const TIMEFRAMES: Timeframe[] = ["1h", "1d"];
// Pile d'EMA du ruban (de la plus rapide à la plus lente).
const RIBBON_PERIODS = [8, 13, 21, 34, 55];
const SOURCES: { id: SourceId; label: string }[] = [
  { id: "steam", label: "Steam" },
  { id: "skinport", label: "Skinport" },
  { id: "csfloat", label: "CSFloat" },
];
const REFRESH_MS = 60_000;

type LinePoint = { time: UTCTimestamp; value: number };

/** Petit interrupteur (toggle) façon TradingView. */
function Switch({ on, onChange }: { on: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      onClick={() => onChange(!on)}
      className={`relative h-5 w-9 shrink-0 rounded-full transition-colors ${on ? "bg-white" : "bg-white/15"}`}
    >
      <span
        className={`absolute left-0.5 top-0.5 h-4 w-4 rounded-full transition-transform ${on ? "translate-x-4 bg-ink" : "translate-x-0 bg-white"}`}
      />
    </button>
  );
}

export default function PriceChart({ slug, locked = false }: { slug: string; locked?: boolean }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const chartRef = useRef<IChartApi | null>(null);
  const candleRef = useRef<ISeriesApi<"Candlestick"> | null>(null);
  const volRef = useRef<ISeriesApi<"Histogram"> | null>(null);
  const wrapRef = useRef<HTMLDivElement>(null);

  // Séries d'indicateurs recréées à chaque changement de structure.
  const indRef = useRef<{
    sma?: ISeriesApi<"Line">;
    rsi?: ISeriesApi<"Line">;
    stochK?: ISeriesApi<"Line">;
    stochD?: ISeriesApi<"Line">;
    macd?: ISeriesApi<"Line">;
    macdSig?: ISeriesApi<"Line">;
    macdHist?: ISeriesApi<"Histogram">;
    atr?: ISeriesApi<"Area">;
  }>({});
  const createdRef = useRef<ISeriesApi<SeriesType>[]>([]);
  // Primitives canvas (fills dégradés, glow, profile, S/R, zones).
  const primRef = useRef<{
    bb?: BandPrimitive;
    kelt?: BandPrimitive;
    ribbon?: RibbonPrimitive;
    profile?: ProfilePrimitive;
    levels?: LevelsPrimitive;
    zones?: ZonesPrimitive;
  }>({});
  const markersRef = useRef<ISeriesMarkersPluginApi<Time> | null>(null);
  const lastFitKey = useRef<string>("");
  const indicRef = useRef<HTMLDivElement>(null);

  const [source, setSource] = useState<SourceId>("skinport");
  const [tf, setTf] = useState<Timeframe>("1d");
  const [candles, setCandles] = useState<Candle[]>([]);
  const [currency, setCurrency] = useState("USD");
  const [error, setError] = useState<string | null>(null);
  const [lastUpdate, setLastUpdate] = useState<Date | null>(null);
  const [live, setLive] = useState(false);
  const [indicOpen, setIndicOpen] = useState(false);
  const [baseH, setBaseH] = useState(600);
  const [winH, setWinH] = useState(900);
  const [fullscreen, setFullscreen] = useState(false);
  const [tool, setTool] = useState<Tool>("none");
  const [legend, setLegend] = useState<{ o: number; h: number; l: number; c: number } | null>(null);
  const [chartReady, setChartReady] = useState(false);

  // Réglages indicateurs
  const [smaOn, setSmaOn] = useState(true);
  const [smaP, setSmaP] = useState(20);
  const [bbOn, setBbOn] = useState(false);
  const [bbP, setBbP] = useState(20);
  const [bbK, setBbK] = useState(2);
  const [rsiOn, setRsiOn] = useState(false);
  const [rsiP, setRsiP] = useState(14);
  const [stochOn, setStochOn] = useState(false);
  const [stochK, setStochK] = useState(14);
  const [stochD, setStochD] = useState(3);
  // Suite "signature"
  const [ribbonOn, setRibbonOn] = useState(false);
  const [keltOn, setKeltOn] = useState(false);
  const [keltP, setKeltP] = useState(20);
  const [keltK, setKeltK] = useState(2);
  const [macdOn, setMacdOn] = useState(false);
  const [macdF, setMacdF] = useState(12);
  const [macdS, setMacdS] = useState(26);
  const [macdSg, setMacdSg] = useState(9);
  const [atrOn, setAtrOn] = useState(false);
  const [atrP, setAtrP] = useState(14);
  const [vpOn, setVpOn] = useState(false);
  const [srOn, setSrOn] = useState(false);
  const [srP, setSrP] = useState(5);
  const [zonesOn, setZonesOn] = useState(false);
  const [pivOn, setPivOn] = useState(false);

  const [structVer, setStructVer] = useState(0);

  // 1) Création unique du graphique + série de bougies (pane 0).
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const chart = createChart(el, {
      autoSize: true,
      layout: {
        // Dégradé vertical : transparent en haut (prix) → légèrement plus clair en bas (oscillateurs).
        background: {
          type: ColorType.VerticalGradient,
          topColor: "rgba(255,255,255,0)",
          bottomColor: "rgba(255,255,255,0.06)",
        },
        textColor: "#9a9aa6",
        fontFamily: "var(--font-inter), sans-serif",
        panes: { separatorColor: "rgba(255,255,255,0.28)", separatorHoverColor: "rgba(255,255,255,0.45)" },
      },
      grid: {
        vertLines: { color: "rgba(255,255,255,0.04)" },
        horzLines: { color: "rgba(255,255,255,0.04)" },
      },
      rightPriceScale: { borderColor: "rgba(255,255,255,0.08)" },
      timeScale: { borderColor: "rgba(255,255,255,0.08)", timeVisible: true, secondsVisible: false },
      crosshair: {
        mode: CrosshairMode.Normal,
        vertLine: { color: "rgba(255,255,255,0.16)", labelBackgroundColor: "#2a9aa8" },
        horzLine: { color: "rgba(255,255,255,0.16)", labelBackgroundColor: "#2a9aa8" },
      },
      // Tactile : 1 doigt = scroll de la page (drag tactile off), pinch = zoom. Souris inchangée.
      handleScroll: { mouseWheel: true, pressedMouseMove: true, horzTouchDrag: false, vertTouchDrag: false },
      handleScale: { axisPressedMouseMove: true, mouseWheel: true, pinch: true },
    });
    const candleSeries = chart.addSeries(CandlestickSeries, {
      upColor: "#16c784",
      downColor: "#ea3943",
      borderVisible: false,
      wickUpColor: "#16c784",
      wickDownColor: "#ea3943",
    });
    candleRef.current = candleSeries;

    // Bulles de pivots (plugin marqueurs v5), vides tant que l'indicateur est off.
    markersRef.current = createSeriesMarkers(candleSeries, []);

    // Histogramme de liquidité (annonces en vente) au bas du pane des prix.
    volRef.current = chart.addSeries(HistogramSeries, {
      priceFormat: { type: "volume" },
      priceScaleId: "vol",
      color: "rgba(124,124,143,0.4)",
    });
    chart.priceScale("vol").applyOptions({ scaleMargins: { top: 0.86, bottom: 0 } });

    // Légende OHLC au survol (crosshair).
    chart.subscribeCrosshairMove((param) => {
      const cs = candleRef.current;
      if (!cs || !param.point || param.time == null) {
        setLegend(null);
        return;
      }
      const d = param.seriesData.get(cs) as
        | { open: number; high: number; low: number; close: number }
        | undefined;
      setLegend(d ? { o: d.open, h: d.high, l: d.low, c: d.close } : null);
    });

    // Watermark discret : chaque screenshot partagé devient une pub (modèle TradingView).
    createTextWatermark(chart.panes()[0], {
      horzAlign: "center",
      vertAlign: "center",
      lines: [{ text: "cschart.com", color: "rgba(255,255,255,0.05)", fontSize: 44, fontStyle: "bold" }],
    });

    chartRef.current = chart;
    setChartReady(true);
    return () => {
      chart.remove();
      chartRef.current = null;
      candleRef.current = null;
      volRef.current = null;
      indRef.current = {};
      createdRef.current = [];
      primRef.current = {};
      markersRef.current = null;
      setChartReady(false);
    };
  }, []);

  // 2) Chargement des bougies + auto-refresh sur changement source/timeframe.
  useEffect(() => {
    let alive = true;
    async function load() {
      try {
        const res = await fetch(`/api/skins/${slug}/candles?source=${source}&tf=${tf}`, {
          cache: "no-store",
        });
        if (!res.ok) throw new Error(`API ${res.status}`);
        const data = (await res.json()) as { candles: Candle[]; currency: string };
        if (!alive) return;
        setCandles(data.candles);
        setCurrency(data.currency);
        setError(null);
        setLastUpdate(new Date());
      } catch (e) {
        if (alive) setError((e as Error).message);
      }
    }
    load();
    const id = setInterval(load, REFRESH_MS);
    return () => {
      alive = false;
      clearInterval(id);
    };
  }, [slug, source, tf]);

  useEffect(() => {
    chartRef.current?.applyOptions({
      timeScale: { timeVisible: tf !== "1d", secondsVisible: false },
    });
  }, [tf]);

  // 3) (Re)construction de la structure (séries, panes, primitives canvas)
  //    quand on (dé)active un indicateur.
  useEffect(() => {
    const chart = chartRef.current;
    const candleSeries = candleRef.current;
    if (!chart || !candleSeries) return;

    // Nettoyage : séries d'indicateurs, primitives canvas, panes d'oscillateurs.
    for (const s of createdRef.current) chart.removeSeries(s);
    createdRef.current = [];
    indRef.current = {};
    for (const p of Object.values(primRef.current)) if (p) candleSeries.detachPrimitive(p);
    primRef.current = {};
    while (chart.panes().length > 1) chart.removePane(chart.panes().length - 1);

    const track = <S,>(s: S): S => {
      createdRef.current.push(s as unknown as ISeriesApi<SeriesType>);
      return s;
    };
    const attach = <P extends BandPrimitive | RibbonPrimitive | ProfilePrimitive | LevelsPrimitive | ZonesPrimitive>(p: P): P => {
      candleSeries.attachPrimitive(p);
      return p;
    };

    // Primitives canvas du pane prix (zones et profile derrière les bougies,
    // bandes/ruban/niveaux par-dessus, sous le crosshair).
    if (zonesOn) primRef.current.zones = attach(new ZonesPrimitive());
    if (vpOn) primRef.current.profile = attach(new ProfilePrimitive());
    if (bbOn) primRef.current.bb = attach(new BandPrimitive());
    if (keltOn) primRef.current.kelt = attach(new BandPrimitive(CYAN_DEEP));
    if (ribbonOn) primRef.current.ribbon = attach(new RibbonPrimitive());
    if (srOn) primRef.current.levels = attach(new LevelsPrimitive());

    // Overlay série : SMA.
    if (smaOn) {
      indRef.current.sma = track(
        chart.addSeries(LineSeries, { color: "#8ee3ec", lineWidth: 2, priceLineVisible: false, lastValueVisible: false }),
      );
    }

    // Sous-graphes : RSI, Stochastique, MACD, ATR en panes contiguës à partir de 1.
    let pane = 1;
    if (rsiOn) {
      const r = track(
        chart.addSeries(LineSeries, { color: "#8ee3ec", lineWidth: 2, priceLineVisible: false, lastValueVisible: false }, pane),
      );
      r.createPriceLine({ price: 70, color: "#d3636b", lineWidth: 1, lineStyle: LineStyle.Dashed, axisLabelVisible: true, title: "70" });
      r.createPriceLine({ price: 30, color: "#4bb38a", lineWidth: 1, lineStyle: LineStyle.Dashed, axisLabelVisible: true, title: "30" });
      indRef.current.rsi = r;
      pane++;
    }
    if (stochOn) {
      const k = track(
        chart.addSeries(LineSeries, { color: "#41c7d6", lineWidth: 2, priceLineVisible: false, lastValueVisible: false }, pane),
      );
      const d = track(
        chart.addSeries(LineSeries, { color: "#9a9aa6", lineWidth: 1, priceLineVisible: false, lastValueVisible: false }, pane),
      );
      k.createPriceLine({ price: 80, color: "#d3636b", lineWidth: 1, lineStyle: LineStyle.Dashed, axisLabelVisible: true, title: "80" });
      k.createPriceLine({ price: 20, color: "#4bb38a", lineWidth: 1, lineStyle: LineStyle.Dashed, axisLabelVisible: true, title: "20" });
      indRef.current.stochK = k;
      indRef.current.stochD = d;
      pane++;
    }
    if (macdOn) {
      indRef.current.macdHist = track(
        chart.addSeries(HistogramSeries, { color: "rgba(75,179,138,0.45)", priceLineVisible: false, lastValueVisible: false }, pane),
      );
      indRef.current.macd = track(
        chart.addSeries(LineSeries, { color: "#41c7d6", lineWidth: 2, priceLineVisible: false, lastValueVisible: false }, pane),
      );
      indRef.current.macdSig = track(
        chart.addSeries(LineSeries, { color: "#9a9aa6", lineWidth: 1, priceLineVisible: false, lastValueVisible: false }, pane),
      );
      pane++;
    }
    if (atrOn) {
      indRef.current.atr = track(
        chart.addSeries(
          AreaSeries,
          {
            lineColor: "#41c7d6",
            lineWidth: 2,
            topColor: "rgba(65,199,214,0.28)",
            bottomColor: "rgba(65,199,214,0)",
            priceLineVisible: false,
            lastValueVisible: false,
          },
          pane,
        ),
      );
      pane++;
    }

    // Le pane des prix occupe plus de place que les oscillateurs.
    const panes = chart.panes();
    panes.forEach((p, i) => p.setStretchFactor(i === 0 ? 3 : 1));

    setStructVer((v) => v + 1);
  }, [smaOn, bbOn, rsiOn, stochOn, ribbonOn, keltOn, macdOn, atrOn, vpOn, srOn, zonesOn]);

  // 4) (Re)rendu des données : bougies + indicateurs.
  useEffect(() => {
    const candleSeries = candleRef.current;
    if (!candleSeries) return;

    candleSeries.setData(
      candles.map((c) => ({ time: c.ts as UTCTimestamp, open: c.open, high: c.high, low: c.low, close: c.close })),
    );

    if (volRef.current) {
      volRef.current.setData(
        candles
          .filter((c) => c.volume != null)
          .map((c) => ({
            time: c.ts as UTCTimestamp,
            value: c.volume as number,
            color: c.close >= c.open ? "rgba(22,199,132,0.38)" : "rgba(234,57,67,0.38)",
          })),
      );
    }

    const toLine = (arr: (number | null)[]): LinePoint[] =>
      candles
        .map((c, i) => ({ time: c.ts as UTCTimestamp, value: arr[i] }))
        .filter((p): p is LinePoint => p.value != null);

    const closes = candles.map((c) => c.close);
    const highs = candles.map((c) => c.high);
    const lows = candles.map((c) => c.low);
    const ind = indRef.current;
    const prim = primRef.current;

    if (ind.sma) ind.sma.setData(toLine(sma(closes, smaP)));
    if (prim.bb) {
      const bb = bollinger(closes, bbP, bbK);
      prim.bb.setData(bb.upper, bb.middle, bb.lower);
    }
    if (prim.kelt) {
      const kc = keltner(highs, lows, closes, keltP, keltK);
      prim.kelt.setData(kc.upper, kc.middle, kc.lower);
    }
    if (prim.ribbon) prim.ribbon.setData(RIBBON_PERIODS.map((p) => ema(closes, p)));
    if (prim.profile) {
      prim.profile.setData(
        highs,
        lows,
        candles.map((c) => c.volume),
      );
    }
    if (prim.levels) prim.levels.setData(srLevels(highs, lows, srP, 6), closes[closes.length - 1] ?? 0);
    if (prim.zones) {
      prim.zones.setData(
        sdZones(
          candles.map((c) => c.open),
          highs,
          lows,
          closes,
          5,
          3,
        ),
        candles.length,
      );
    }

    if (ind.rsi) ind.rsi.setData(toLine(rsi(closes, rsiP)));
    if (ind.stochK && ind.stochD) {
      const st = stochastic(highs, lows, closes, stochK, stochD);
      ind.stochK.setData(toLine(st.k));
      ind.stochD.setData(toLine(st.d));
    }
    if (ind.macd && ind.macdSig && ind.macdHist) {
      const m = macd(closes, macdF, macdS, macdSg);
      ind.macd.setData(toLine(m.macd));
      ind.macdSig.setData(toLine(m.signal));
      // Histogramme 4 nuances : signe (up/down) × accélération (plein/atténué).
      ind.macdHist.setData(
        candles
          .map((c, i) => ({ time: c.ts as UTCTimestamp, value: m.hist[i], prev: i > 0 ? m.hist[i - 1] : null }))
          .filter((p): p is { time: UTCTimestamp; value: number; prev: number | null } => p.value != null)
          .map((p) => ({
            time: p.time,
            value: p.value,
            color:
              p.value >= 0
                ? p.prev == null || p.value >= p.prev
                  ? "rgba(75,179,138,0.85)"
                  : "rgba(75,179,138,0.4)"
                : p.prev == null || p.value <= p.prev
                  ? "rgba(211,99,107,0.85)"
                  : "rgba(211,99,107,0.4)",
          })),
      );
    }
    if (ind.atr) ind.atr.setData(toLine(atr(highs, lows, closes, atrP)));

    // Bulles de pivots : marqueurs discrets aux swing points confirmés.
    if (markersRef.current) {
      if (pivOn && candles.length > 0) {
        const piv = pivots(highs, lows, 5);
        const ms: SeriesMarker<Time>[] = [];
        candles.forEach((c, i) => {
          if (piv.high[i] != null)
            ms.push({ time: c.ts as UTCTimestamp, position: "aboveBar", shape: "circle", color: "rgba(211,99,107,0.75)", size: 1 });
          if (piv.low[i] != null)
            ms.push({ time: c.ts as UTCTimestamp, position: "belowBar", shape: "circle", color: "rgba(75,179,138,0.75)", size: 1 });
        });
        markersRef.current.setMarkers(ms);
      } else {
        markersRef.current.setMarkers([]);
      }
    }

    // Ajuste le zoom uniquement quand la série change (source/tf), pas à chaque tick live.
    const fitKey = `${source}|${tf}`;
    if (candles.length > 0 && lastFitKey.current !== fitKey) {
      chartRef.current?.timeScale().fitContent();
      lastFitKey.current = fitKey;
    }
  }, [candles, structVer, smaP, bbP, bbK, rsiP, stochK, stochD, keltP, keltK, macdF, macdS, macdSg, atrP, srP, pivOn, source, tf]);

  // 5) Temps réel : push des nouvelles bougies (Supabase Realtime) si configuré.
  useEffect(() => {
    if (!isSupabaseConfigured()) return;
    const supabase = createSupabaseBrowser();
    const channel = supabase
      .channel(`candles-${slug}-${source}-${tf}`)
      .on(
        // Pas de filtre serveur (limité avec une PK composite) : on filtre côté client.
        "postgres_changes",
        { event: "*", schema: "public", table: "candles" },
        (payload) => {
          const r = payload.new as Record<string, unknown> | null;
          if (!r || r.skin_slug !== slug || r.source !== source || r.timeframe !== tf) return;
          setCandles((prev) =>
            mergeCandle(prev, {
              skinSlug: r.skin_slug as string,
              source: r.source as SourceId,
              timeframe: r.timeframe as Timeframe,
              ts: Number(r.ts),
              open: r.open as number,
              high: r.high as number,
              low: r.low as number,
              close: r.close as number,
              volume: (r.volume as number) ?? undefined,
              synthetic: r.synthetic as boolean,
            }),
          );
          setLastUpdate(new Date());
        },
      )
      .subscribe((status) => setLive(status === "SUBSCRIBED"));

    return () => {
      setLive(false);
      supabase.removeChannel(channel);
    };
  }, [slug, source, tf]);

  // Hauteur du chart = ~72% de la fenêtre (façon TradingView), recalculée au resize.
  useEffect(() => {
    const update = () => {
      setBaseH(Math.max(440, Math.round(window.innerHeight * 0.72)));
      setWinH(window.innerHeight);
    };
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, []);

  // Plein écran natif (remplit vraiment l'écran, sans dépendre du contexte CSS parent).
  useEffect(() => {
    const onFs = () => {
      setFullscreen(!!document.fullscreenElement);
      setWinH(window.innerHeight);
    };
    document.addEventListener("fullscreenchange", onFs);
    return () => document.removeEventListener("fullscreenchange", onFs);
  }, []);

  // Fermeture du menu indicateurs au clic extérieur.
  useEffect(() => {
    if (!indicOpen) return;
    const onDown = (e: MouseEvent) => {
      if (indicRef.current && !indicRef.current.contains(e.target as Node)) setIndicOpen(false);
    };
    window.addEventListener("mousedown", onDown);
    return () => window.removeEventListener("mousedown", onDown);
  }, [indicOpen]);

  const last = candles[candles.length - 1];
  const firstReal = candles.find((c) => !c.synthetic);
  const hasSynthetic = candles.some((c) => c.synthetic);
  const chartH = fullscreen ? Math.max(420, winH - 120) : baseH;
  const height = chartH + (rsiOn ? 160 : 0) + (stochOn ? 160 : 0) + (macdOn ? 160 : 0) + (atrOn ? 160 : 0);

  function toggleFullscreen() {
    if (document.fullscreenElement) document.exitFullscreen();
    else wrapRef.current?.requestFullscreen?.();
  }

  const seg = (active: boolean) =>
    `rounded-md px-2.5 py-1 text-sm font-medium transition-colors ${
      active ? "bg-white text-ink" : "text-muted hover:text-white"
    }`;
  const numCls =
    "w-16 rounded border border-line bg-surface-2 px-2 py-1 text-xs text-white focus:border-purple/50 focus:outline-none";
  const activeCount = [smaOn, ribbonOn, bbOn, keltOn, rsiOn, stochOn, macdOn, atrOn, vpOn, srOn, zonesOn, pivOn].filter(
    Boolean,
  ).length;

  const rowCls = "rounded-lg px-2.5 py-2 transition-colors hover:bg-white/5";
  const paramCls = "mt-2 flex flex-wrap items-center gap-2 pl-[18px] text-xs text-muted";
  const groupCls = "px-2.5 pb-0.5 pt-2.5 text-[10px] font-semibold uppercase tracking-wider text-muted";
  const dot = (color: string) => (
    <span className="h-2.5 w-2.5 rounded-full" style={{ background: color }} />
  );

  return (
    <div ref={wrapRef} className={`w-full ${fullscreen ? "overflow-auto bg-ink p-4" : ""}`}>
      {/* Barre de contrôles (wrap compact ; labels en icône seule sur mobile) */}
      <div className="mb-3 flex flex-wrap items-center gap-2 sm:gap-3">
        <div className="flex items-center gap-1 rounded-lg border border-line bg-white/5 p-1">
          {SOURCES.map((s) => (
            <button key={s.id} className={seg(source === s.id)} onClick={() => setSource(s.id)}>
              {s.label}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-1 rounded-lg border border-line bg-white/5 p-1">
          {TIMEFRAMES.map((t) => (
            <button key={t} className={seg(tf === t)} onClick={() => setTf(t)}>
              {t}
            </button>
          ))}
        </div>

        {/* Visiteur : chart libre, outils avancés derrière l'inscription */}
        {locked && (
          <a
            href="/login"
            className="flex items-center gap-1.5 rounded-lg border border-purple/30 bg-purple/10 px-3 py-1.5 text-sm text-purple-soft transition-colors hover:bg-purple/20"
          >
            <Icon name="star" className="h-3.5 w-3.5" />
            Sign in free to unlock indicators, drawing & alerts
          </a>
        )}

        {/* Menu indicateurs (façon TradingView) */}
        {!locked && (
        <div className="relative" ref={indicRef}>
          <button
            onClick={() => setIndicOpen((o) => !o)}
            className="flex items-center gap-2 rounded-lg border border-line bg-white/5 px-3 py-1.5 text-sm text-white transition-colors hover:bg-white/10"
          >
            <Icon name="activity" className="h-4 w-4 text-muted" />
            <span className="hidden sm:inline">Indicators</span>
            {activeCount > 0 && (
              <span className="rounded-full bg-white px-1.5 text-xs font-semibold text-ink">{activeCount}</span>
            )}
            <Icon name="chevron-down" className={`h-3.5 w-3.5 text-muted transition-transform ${indicOpen ? "rotate-180" : ""}`} />
          </button>

          {indicOpen && (
            <div className="popover absolute left-0 z-30 mt-2 max-h-[70vh] w-80 max-w-[calc(100vw-2rem)] overflow-y-auto rounded-xl p-1.5">
              <div className={groupCls}>Trend</div>
              <div className={rowCls}>
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-2 text-sm font-medium">{dot("#8ee3ec")} Moving average (SMA)</span>
                  <Switch on={smaOn} onChange={setSmaOn} />
                </div>
                {smaOn && (
                  <div className={paramCls}>
                    Period
                    <input type="number" min={2} max={200} value={smaP} onChange={(e) => setSmaP(Math.max(2, +e.target.value || 2))} className={numCls} />
                  </div>
                )}
              </div>
              <div className={rowCls}>
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-2 text-sm font-medium">{dot("#41c7d6")} EMA ribbon</span>
                  <Switch on={ribbonOn} onChange={setRibbonOn} />
                </div>
                {ribbonOn && <div className={paramCls}>Stack 8 / 13 / 21 / 34 / 55, colored by trend</div>}
              </div>

              <div className={groupCls}>Bands</div>
              <div className={rowCls}>
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-2 text-sm font-medium">{dot("#41c7d6")} Bollinger Bands</span>
                  <Switch on={bbOn} onChange={setBbOn} />
                </div>
                {bbOn && (
                  <div className={paramCls}>
                    Period
                    <input type="number" min={2} max={200} value={bbP} onChange={(e) => setBbP(Math.max(2, +e.target.value || 2))} className={numCls} />
                    × dev
                    <input type="number" min={1} max={4} step={0.5} value={bbK} onChange={(e) => setBbK(Math.max(0.5, +e.target.value || 2))} className={numCls} />
                  </div>
                )}
              </div>
              <div className={rowCls}>
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-2 text-sm font-medium">{dot("#2a9aa8")} Keltner Channels</span>
                  <Switch on={keltOn} onChange={setKeltOn} />
                </div>
                {keltOn && (
                  <div className={paramCls}>
                    Period
                    <input type="number" min={2} max={200} value={keltP} onChange={(e) => setKeltP(Math.max(2, +e.target.value || 2))} className={numCls} />
                    × ATR
                    <input type="number" min={0.5} max={5} step={0.5} value={keltK} onChange={(e) => setKeltK(Math.max(0.5, +e.target.value || 2))} className={numCls} />
                  </div>
                )}
              </div>

              <div className={groupCls}>Oscillators</div>
              <div className={rowCls}>
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-2 text-sm font-medium">{dot("#8ee3ec")} RSI</span>
                  <Switch on={rsiOn} onChange={setRsiOn} />
                </div>
                {rsiOn && (
                  <div className={paramCls}>
                    Period
                    <input type="number" min={2} max={100} value={rsiP} onChange={(e) => setRsiP(Math.max(2, +e.target.value || 2))} className={numCls} />
                  </div>
                )}
              </div>
              <div className={rowCls}>
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-2 text-sm font-medium">{dot("#41c7d6")} Stochastic</span>
                  <Switch on={stochOn} onChange={setStochOn} />
                </div>
                {stochOn && (
                  <div className={paramCls}>
                    %K
                    <input type="number" min={2} max={100} value={stochK} onChange={(e) => setStochK(Math.max(2, +e.target.value || 2))} className={numCls} />
                    %D
                    <input type="number" min={1} max={50} value={stochD} onChange={(e) => setStochD(Math.max(1, +e.target.value || 1))} className={numCls} />
                  </div>
                )}
              </div>
              <div className={rowCls}>
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-2 text-sm font-medium">{dot("#41c7d6")} MACD</span>
                  <Switch on={macdOn} onChange={setMacdOn} />
                </div>
                {macdOn && (
                  <div className={paramCls}>
                    Fast
                    <input type="number" min={2} max={100} value={macdF} onChange={(e) => setMacdF(Math.max(2, +e.target.value || 2))} className={numCls} />
                    Slow
                    <input type="number" min={3} max={200} value={macdS} onChange={(e) => setMacdS(Math.max(3, +e.target.value || 3))} className={numCls} />
                    Signal
                    <input type="number" min={2} max={50} value={macdSg} onChange={(e) => setMacdSg(Math.max(2, +e.target.value || 2))} className={numCls} />
                  </div>
                )}
              </div>
              <div className={rowCls}>
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-2 text-sm font-medium">{dot("#8ee3ec")} ATR (volatility)</span>
                  <Switch on={atrOn} onChange={setAtrOn} />
                </div>
                {atrOn && (
                  <div className={paramCls}>
                    Period
                    <input type="number" min={2} max={100} value={atrP} onChange={(e) => setAtrP(Math.max(2, +e.target.value || 2))} className={numCls} />
                  </div>
                )}
              </div>

              <div className={groupCls}>Profile &amp; zones</div>
              <div className={rowCls}>
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-2 text-sm font-medium">{dot("#8ee3ec")} Volume profile</span>
                  <Switch on={vpOn} onChange={setVpOn} />
                </div>
                {vpOn && <div className={paramCls}>Visible range, POC and 70% value area</div>}
              </div>
              <div className={rowCls}>
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-2 text-sm font-medium">{dot("#4bb38a")} Support / Resistance</span>
                  <Switch on={srOn} onChange={setSrOn} />
                </div>
                {srOn && (
                  <div className={paramCls}>
                    Strength
                    <input type="number" min={2} max={20} value={srP} onChange={(e) => setSrP(Math.max(2, +e.target.value || 2))} className={numCls} />
                  </div>
                )}
              </div>
              <div className={rowCls}>
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-2 text-sm font-medium">{dot("#d3636b")} Supply &amp; demand zones</span>
                  <Switch on={zonesOn} onChange={setZonesOn} />
                </div>
                {zonesOn && <div className={paramCls}>Unbroken order blocks from swing points</div>}
              </div>

              <div className={groupCls}>Signals</div>
              <div className={rowCls}>
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-2 text-sm font-medium">{dot("#8ee3ec")} Pivot points</span>
                  <Switch on={pivOn} onChange={setPivOn} />
                </div>
                {pivOn && <div className={paramCls}>Bubbles at confirmed swing highs and lows</div>}
              </div>
            </div>
          )}
        </div>
        )}

        {/* Outils de dessin (masqués sur mobile : tracé tactile peu pratique) */}
        {!locked && (
        <div className="hidden items-center gap-1 rounded-lg border border-line bg-white/5 p-1 sm:flex">
          <button
            onClick={() => setTool((t) => (t === "hline" ? "none" : "hline"))}
            className={`${seg(tool === "hline")} flex items-center gap-1.5`}
            title="Horizontal line (click on the chart)"
          >
            <Icon name="minus" className="h-3.5 w-3.5" /> Line
          </button>
          <button
            onClick={() => setTool((t) => (t === "trend" ? "none" : "trend"))}
            className={`${seg(tool === "trend")} flex items-center gap-1.5`}
            title="Trend line (click point A then point B)"
          >
            <Icon name="trend" className="h-3.5 w-3.5" /> Trend
          </button>
        </div>
        )}
        <button
          onClick={toggleFullscreen}
          className="flex items-center gap-1.5 rounded-lg border border-line bg-white/5 px-3 py-1.5 text-sm text-muted transition-colors hover:text-white"
          title="Fullscreen"
        >
          <Icon name={fullscreen ? "minimize" : "maximize"} className="h-4 w-4" />
          <span className="hidden sm:inline">{fullscreen ? "Exit" : "Fullscreen"}</span>
        </button>

        {last && (
          <span className="ml-auto hidden whitespace-nowrap text-sm text-muted sm:inline">
            Last:{" "}
            <span className="font-display font-semibold text-accent">
              {last.close.toFixed(2)} {currency}
            </span>
          </span>
        )}
      </div>

      <div className="relative w-full">
        {candles.length === 0 && !error && (
          <div className="absolute inset-0 z-10 flex items-center justify-center">
            <div className="h-8 w-8 animate-spin rounded-full border-2 border-line border-t-purple" />
          </div>
        )}
        {legend && (
          <div className="pointer-events-none absolute left-3 top-3 z-10 flex gap-3 rounded-lg bg-ink/70 px-3 py-1.5 text-xs backdrop-blur">
            <span><span className="text-muted">O</span> {legend.o.toFixed(2)}</span>
            <span><span className="text-muted">H</span> {legend.h.toFixed(2)}</span>
            <span><span className="text-muted">L</span> {legend.l.toFixed(2)}</span>
            <span><span className="text-muted">C</span> {legend.c.toFixed(2)}</span>
          </div>
        )}
        <div ref={containerRef} style={{ height }} className="w-full rounded-lg" />
        <ChartDrawings
          chartRef={chartRef}
          seriesRef={candleRef}
          containerRef={containerRef}
          tool={tool}
          setTool={setTool}
          ready={chartReady}
        />
      </div>

      {/* Notes & état */}
      <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted">
        {error && <span className="text-down">Error: {error}</span>}
        {candles.length === 0 && !error && (
          <span className="text-accent">
            No history yet for this skin. It builds up as data is recorded.
          </span>
        )}
        {hasSynthetic && firstReal && (
          <span>
            History before {new Date(firstReal.ts * 1000).toLocaleDateString("en-US")} ={" "}
            <span className="text-accent">synthetic seed</span>; real data afterwards.
          </span>
        )}
        {hasSynthetic && !firstReal && (
          <span className="text-accent">
            History = synthetic seed (real data comes via ingestion).
          </span>
        )}
        <span className="ml-auto flex items-center gap-3">
          {live && (
            <span className="flex items-center gap-1 text-up">
              <span className="inline-block h-2 w-2 animate-pulse rounded-full bg-up" />
              live
            </span>
          )}
          {lastUpdate && <span>Updated {lastUpdate.toLocaleTimeString("en-US")}</span>}
        </span>
      </div>
    </div>
  );
}
