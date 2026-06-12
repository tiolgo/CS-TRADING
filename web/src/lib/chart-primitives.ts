// Primitives canvas lightweight-charts v5 : les rendus "signature" du chart
// (fills dégradés, glow, profil horizontal, niveaux S/R, zones supply/demand).
// Convention : la géométrie (prix/index → pixels) est recalculée dans
// updateAllViews(), appelé par la lib à chaque pan/zoom/resize ; les renderers
// ne font que peindre en espace média (le DPR est géré par la lib).

import type {
  AutoscaleInfo,
  IChartApi,
  IPrimitivePaneRenderer,
  IPrimitivePaneView,
  ISeriesApi,
  ISeriesPrimitive,
  Logical,
  PrimitivePaneViewZOrder,
  SeriesAttachedParameter,
  Time,
} from "lightweight-charts";
import { volumeProfile } from "./indicators";

// Tokens de la charte (globals.css), en triplets RGB pour composer les alphas.
const CYAN = "65,199,214"; // --color-purple
const CYAN_SOFT = "142,227,236"; // --color-purple-soft
const CYAN_DEEP = "42,154,168"; // --color-purple-deep
const UP = "75,179,138"; // --color-up
const DOWN = "211,99,107"; // --color-down
const MUTED = "154,154,166"; // --color-muted

type DrawFn = (ctx: CanvasRenderingContext2D, w: number, h: number) => void;

/** Vue générique : délègue le dessin à une closure, en espace média. */
class View implements IPrimitivePaneView {
  constructor(
    private readonly _z: PrimitivePaneViewZOrder,
    private readonly _fn: DrawFn,
  ) {}
  zOrder(): PrimitivePaneViewZOrder {
    return this._z;
  }
  renderer(): IPrimitivePaneRenderer | null {
    return {
      draw: (target) =>
        target.useMediaCoordinateSpace(({ context, mediaSize }) =>
          this._fn(context, mediaSize.width, mediaSize.height),
        ),
    };
  }
}

/** Socle commun : références chart/série + invalidation. */
abstract class BasePrimitive implements ISeriesPrimitive<Time> {
  protected _chart: IChartApi | null = null;
  protected _series: ISeriesApi<"Candlestick"> | null = null;
  private _requestUpdate?: () => void;

  attached(p: SeriesAttachedParameter<Time>): void {
    this._chart = p.chart as IChartApi;
    this._series = p.series as ISeriesApi<"Candlestick">;
    this._requestUpdate = p.requestUpdate;
  }
  detached(): void {
    this._chart = null;
    this._series = null;
    this._requestUpdate = undefined;
  }
  protected invalidate(): void {
    this._requestUpdate?.();
  }

  /** Plage d'indices de bougies visibles (bornée), ou null si non prêt. */
  protected visibleRange(n: number): [number, number] | null {
    const r = this._chart?.timeScale().getVisibleLogicalRange();
    if (!r || n === 0) return null;
    const i0 = Math.max(0, Math.floor(r.from) - 1);
    const i1 = Math.min(n - 1, Math.ceil(r.to) + 1);
    return i1 < i0 ? null : [i0, i1];
  }
  protected xAt(i: number): number | null {
    return this._chart?.timeScale().logicalToCoordinate(i as Logical) ?? null;
  }
  protected yAt(price: number): number | null {
    return this._series?.priceToCoordinate(price) ?? null;
  }

  abstract updateAllViews(): void;
  abstract paneViews(): readonly IPrimitivePaneView[];
}

/* ------------------------------------------------------------------ */
/* Bande (Bollinger / Keltner) : fill dégradé + lignes glow            */
/* ------------------------------------------------------------------ */

interface BandPoint {
  x: number;
  yU: number;
  yL: number;
}

export class BandPrimitive extends BasePrimitive {
  private _upper: (number | null)[] = [];
  private _middle: (number | null)[] = [];
  private _lower: (number | null)[] = [];
  private _pts: BandPoint[] = [];
  private _mid: { x: number; y: number }[] = [];
  private readonly _views: readonly IPrimitivePaneView[];

  constructor(private readonly _rgb: string = CYAN) {
    super();
    this._views = [
      new View("bottom", (ctx) => this._drawFill(ctx)),
      new View("normal", (ctx) => this._drawLines(ctx)),
    ];
  }

  setData(upper: (number | null)[], middle: (number | null)[], lower: (number | null)[]): void {
    this._upper = upper;
    this._middle = middle;
    this._lower = lower;
    this.invalidate();
  }

  updateAllViews(): void {
    this._pts = [];
    this._mid = [];
    const range = this.visibleRange(this._upper.length);
    if (!range) return;
    for (let i = range[0]; i <= range[1]; i++) {
      const u = this._upper[i];
      const l = this._lower[i];
      const m = this._middle[i];
      const x = this.xAt(i);
      if (x == null) continue;
      if (u != null && l != null) {
        const yU = this.yAt(u);
        const yL = this.yAt(l);
        if (yU != null && yL != null) this._pts.push({ x, yU, yL });
      }
      if (m != null) {
        const y = this.yAt(m);
        if (y != null) this._mid.push({ x, y });
      }
    }
  }

  paneViews(): readonly IPrimitivePaneView[] {
    return this._views;
  }

  /** Étend l'autoscale aux bornes de la bande (elle est peinte hors séries). */
  autoscaleInfo(start: Logical, end: Logical): AutoscaleInfo | null {
    let min = Infinity;
    let max = -Infinity;
    const i0 = Math.max(0, Math.floor(start));
    const i1 = Math.min(this._upper.length - 1, Math.ceil(end));
    for (let i = i0; i <= i1; i++) {
      const u = this._upper[i];
      const l = this._lower[i];
      if (u != null && u > max) max = u;
      if (l != null && l < min) min = l;
    }
    if (!isFinite(min) || !isFinite(max)) return null;
    return { priceRange: { minValue: min, maxValue: max } };
  }

  private _drawFill(ctx: CanvasRenderingContext2D): void {
    const pts = this._pts;
    if (pts.length < 2) return;
    let top = Infinity;
    let bot = -Infinity;
    for (const p of pts) {
      if (p.yU < top) top = p.yU;
      if (p.yL > bot) bot = p.yL;
    }
    const grad = ctx.createLinearGradient(0, top, 0, bot);
    grad.addColorStop(0, `rgba(${this._rgb},0.16)`);
    grad.addColorStop(0.5, `rgba(${this._rgb},0.025)`);
    grad.addColorStop(1, `rgba(${this._rgb},0.13)`);
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].yU);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].yU);
    for (let i = pts.length - 1; i >= 0; i--) ctx.lineTo(pts[i].x, pts[i].yL);
    ctx.closePath();
    ctx.fillStyle = grad;
    ctx.fill();
  }

  private _drawLines(ctx: CanvasRenderingContext2D): void {
    const pts = this._pts;
    if (pts.length >= 2) {
      ctx.save();
      ctx.lineWidth = 1.2;
      ctx.strokeStyle = `rgba(${this._rgb},0.85)`;
      ctx.shadowColor = `rgba(${this._rgb},0.8)`;
      ctx.shadowBlur = 8;
      ctx.beginPath();
      ctx.moveTo(pts[0].x, pts[0].yU);
      for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].yU);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(pts[0].x, pts[0].yL);
      for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].yL);
      ctx.stroke();
      ctx.restore();
    }
    if (this._mid.length >= 2) {
      ctx.save();
      ctx.lineWidth = 1;
      ctx.strokeStyle = `rgba(${MUTED},0.6)`;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(this._mid[0].x, this._mid[0].y);
      for (let i = 1; i < this._mid.length; i++) ctx.lineTo(this._mid[i].x, this._mid[i].y);
      ctx.stroke();
      ctx.restore();
    }
  }
}

/* ------------------------------------------------------------------ */
/* Ruban d'EMA : bandes empilées colorées par tendance                 */
/* ------------------------------------------------------------------ */

const RIBBON_ALPHAS = [0.2, 0.14, 0.09, 0.05];

interface RibbonCol {
  x: number;
  ys: number[];
  up: boolean;
}

export class RibbonPrimitive extends BasePrimitive {
  private _emas: (number | null)[][] = [];
  private _cols: RibbonCol[] = [];
  private readonly _views: readonly IPrimitivePaneView[];

  constructor() {
    super();
    this._views = [
      new View("bottom", (ctx) => this._drawFills(ctx)),
      new View("normal", (ctx) => this._drawLines(ctx)),
    ];
  }

  /** `emas` : tableaux alignés, de la plus rapide à la plus lente. */
  setData(emas: (number | null)[][]): void {
    this._emas = emas;
    this.invalidate();
  }

  updateAllViews(): void {
    this._cols = [];
    const emas = this._emas;
    if (emas.length < 2) return;
    const n = emas[0].length;
    const range = this.visibleRange(n);
    if (!range) return;
    const last = emas[emas.length - 1];
    for (let i = range[0]; i <= range[1]; i++) {
      const x = this.xAt(i);
      if (x == null) continue;
      const ys: number[] = [];
      let ok = true;
      for (const e of emas) {
        const v = e[i];
        const y = v != null ? this.yAt(v) : null;
        if (y == null) {
          ok = false;
          break;
        }
        ys.push(y);
      }
      if (!ok) continue;
      this._cols.push({ x, ys, up: (emas[0][i] as number) >= (last[i] as number) });
    }
  }

  paneViews(): readonly IPrimitivePaneView[] {
    return this._views;
  }

  /** Parcourt les segments de tendance contiguë et peint chaque tranche. */
  private _segments(cb: (from: number, to: number, up: boolean) => void): void {
    const cols = this._cols;
    if (cols.length < 2) return;
    let s = 0;
    for (let i = 1; i <= cols.length; i++) {
      if (i === cols.length || cols[i].up !== cols[s].up) {
        if (i - s >= 2) cb(s, i - 1, cols[s].up);
        // Chevauche d'une colonne pour éviter les trous entre segments.
        s = i - 1;
      }
    }
  }

  private _drawFills(ctx: CanvasRenderingContext2D): void {
    const cols = this._cols;
    const bands = cols.length > 0 ? cols[0].ys.length - 1 : 0;
    for (let k = 0; k < bands; k++) {
      const alpha = RIBBON_ALPHAS[Math.min(k, RIBBON_ALPHAS.length - 1)];
      this._segments((from, to, up) => {
        ctx.beginPath();
        ctx.moveTo(cols[from].x, cols[from].ys[k]);
        for (let i = from + 1; i <= to; i++) ctx.lineTo(cols[i].x, cols[i].ys[k]);
        for (let i = to; i >= from; i--) ctx.lineTo(cols[i].x, cols[i].ys[k + 1]);
        ctx.closePath();
        ctx.fillStyle = `rgba(${up ? CYAN : DOWN},${alpha})`;
        ctx.fill();
      });
    }
  }

  private _drawLines(ctx: CanvasRenderingContext2D): void {
    const cols = this._cols;
    const lines = cols.length > 0 ? cols[0].ys.length : 0;
    for (let k = 0; k < lines; k++) {
      const fast = k === 0;
      this._segments((from, to, up) => {
        ctx.save();
        ctx.lineWidth = fast ? 1.4 : 1;
        ctx.strokeStyle = fast
          ? `rgba(${up ? CYAN_SOFT : DOWN},0.9)`
          : `rgba(${up ? CYAN : DOWN},${0.42 - k * 0.06})`;
        if (fast) {
          ctx.shadowColor = `rgba(${up ? CYAN : DOWN},0.7)`;
          ctx.shadowBlur = 6;
        }
        ctx.beginPath();
        ctx.moveTo(cols[from].x, cols[from].ys[k]);
        for (let i = from + 1; i <= to; i++) ctx.lineTo(cols[i].x, cols[i].ys[k]);
        ctx.stroke();
        ctx.restore();
      });
    }
  }
}

/* ------------------------------------------------------------------ */
/* Volume profile : histogramme horizontal sur la plage visible        */
/* ------------------------------------------------------------------ */

const PROFILE_BINS = 28;
const PROFILE_WIDTH = 0.26; // fraction de la largeur du pane

interface ProfileBar {
  y0: number;
  y1: number;
  frac: number;
  inVA: boolean;
  isPoc: boolean;
}

export class ProfilePrimitive extends BasePrimitive {
  private _highs: number[] = [];
  private _lows: number[] = [];
  private _vols: (number | null | undefined)[] = [];
  private _bars: ProfileBar[] = [];
  private _pocY: number | null = null;
  private _usedVolume = true;
  private readonly _views: readonly IPrimitivePaneView[];

  constructor() {
    super();
    this._views = [new View("bottom", (ctx, w) => this._draw(ctx, w))];
  }

  setData(highs: number[], lows: number[], vols: (number | null | undefined)[]): void {
    this._highs = highs;
    this._lows = lows;
    this._vols = vols;
    this.invalidate();
  }

  updateAllViews(): void {
    this._bars = [];
    this._pocY = null;
    const range = this.visibleRange(this._highs.length);
    if (!range) return;
    const [i0, i1] = range;
    const prof = volumeProfile(
      this._highs.slice(i0, i1 + 1),
      this._lows.slice(i0, i1 + 1),
      this._vols.slice(i0, i1 + 1),
      PROFILE_BINS,
    );
    if (!prof) return;
    this._usedVolume = prof.usedVolume;
    for (let b = 0; b < prof.rows.length; b++) {
      const r = prof.rows[b];
      const y0 = this.yAt(r.p1);
      const y1 = this.yAt(r.p0);
      if (y0 == null || y1 == null) continue;
      this._bars.push({
        y0,
        y1,
        frac: prof.maxW > 0 ? r.w / prof.maxW : 0,
        inVA: b >= prof.vaLow && b <= prof.vaHigh,
        isPoc: b === prof.poc,
      });
      if (b === prof.poc) this._pocY = (y0 + y1) / 2;
    }
  }

  paneViews(): readonly IPrimitivePaneView[] {
    return this._views;
  }

  private _draw(ctx: CanvasRenderingContext2D, w: number): void {
    const bars = this._bars;
    if (bars.length === 0) return;
    const maxPx = w * PROFILE_WIDTH;

    // Ligne POC sur toute la largeur (repère du prix le plus tradé).
    if (this._pocY != null) {
      ctx.save();
      ctx.strokeStyle = `rgba(${CYAN_SOFT},0.3)`;
      ctx.lineWidth = 1;
      ctx.setLineDash([3, 5]);
      ctx.beginPath();
      ctx.moveTo(0, this._pocY);
      ctx.lineTo(w, this._pocY);
      ctx.stroke();
      ctx.restore();
    }

    const grad = ctx.createLinearGradient(w - maxPx, 0, w, 0);
    grad.addColorStop(0, `rgba(${CYAN},0.04)`);
    grad.addColorStop(1, `rgba(${CYAN},0.34)`);

    for (const b of bars) {
      if (b.frac <= 0) continue;
      const bw = Math.max(1, b.frac * maxPx);
      const y = Math.min(b.y0, b.y1);
      const bh = Math.max(1, Math.abs(b.y1 - b.y0) - 1);
      if (b.isPoc) {
        ctx.save();
        ctx.shadowColor = `rgba(${CYAN_SOFT},0.8)`;
        ctx.shadowBlur = 10;
        ctx.fillStyle = `rgba(${CYAN_SOFT},0.55)`;
        ctx.fillRect(w - bw, y, bw, bh);
        ctx.restore();
      } else {
        ctx.save();
        ctx.globalAlpha = b.inVA ? 1 : 0.4;
        ctx.fillStyle = grad;
        ctx.fillRect(w - bw, y, bw, bh);
        ctx.restore();
      }
    }

    // Honnêteté de la pondération (annonces vs temps-au-prix).
    ctx.save();
    ctx.font = "9px Inter, sans-serif";
    ctx.textAlign = "right";
    ctx.fillStyle = `rgba(${MUTED},0.55)`;
    ctx.fillText(this._usedVolume ? "by listings" : "by time at price", w - 6, 12);
    ctx.restore();
  }
}

/* ------------------------------------------------------------------ */
/* Niveaux S/R : lignes glow + étiquette de prix                       */
/* ------------------------------------------------------------------ */

export interface LevelInput {
  price: number;
  strength: number;
}

interface LevelGeom {
  y: number;
  label: string;
  alpha: number;
  width: number;
  rgb: string;
}

export class LevelsPrimitive extends BasePrimitive {
  private _levels: LevelInput[] = [];
  private _lastClose = 0;
  private _geom: LevelGeom[] = [];
  private readonly _views: readonly IPrimitivePaneView[];

  constructor() {
    super();
    this._views = [new View("normal", (ctx, w) => this._draw(ctx, w))];
  }

  setData(levels: LevelInput[], lastClose: number): void {
    this._levels = levels;
    this._lastClose = lastClose;
    this.invalidate();
  }

  updateAllViews(): void {
    this._geom = [];
    for (const l of this._levels) {
      const y = this.yAt(l.price);
      if (y == null) continue;
      this._geom.push({
        y,
        label: l.price >= 1000 ? l.price.toLocaleString("en-US", { maximumFractionDigits: 0 }) : l.price.toFixed(2),
        alpha: Math.min(0.3 + l.strength * 0.1, 0.75),
        width: 1 + Math.min(l.strength, 4) * 0.35,
        rgb: l.price >= this._lastClose ? DOWN : UP,
      });
    }
  }

  paneViews(): readonly IPrimitivePaneView[] {
    return this._views;
  }

  private _draw(ctx: CanvasRenderingContext2D, w: number): void {
    ctx.font = "10px Inter, sans-serif";
    for (const g of this._geom) {
      ctx.save();
      ctx.strokeStyle = `rgba(${g.rgb},${g.alpha})`;
      ctx.lineWidth = g.width;
      ctx.shadowColor = `rgba(${g.rgb},0.65)`;
      ctx.shadowBlur = 7;
      ctx.beginPath();
      ctx.moveTo(0, g.y);
      ctx.lineTo(w, g.y);
      ctx.stroke();
      ctx.restore();

      // Pastille de prix au bord droit.
      const tw = ctx.measureText(g.label).width;
      const px = w - tw - 18;
      ctx.save();
      ctx.fillStyle = "rgba(6,6,8,0.85)";
      ctx.strokeStyle = `rgba(${g.rgb},0.45)`;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(px, g.y - 8, tw + 12, 16, 4);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "rgba(232,244,246,0.9)";
      ctx.textBaseline = "middle";
      ctx.fillText(g.label, px + 6, g.y + 0.5);
      ctx.restore();
    }
  }
}

/* ------------------------------------------------------------------ */
/* Zones supply/demand : rectangles dégradés depuis le pivot           */
/* ------------------------------------------------------------------ */

export interface ZoneInput {
  top: number;
  bottom: number;
  fromIdx: number;
  kind: "supply" | "demand";
}

interface ZoneGeom {
  x0: number;
  y0: number;
  y1: number;
  rgb: string;
}

export class ZonesPrimitive extends BasePrimitive {
  private _zones: ZoneInput[] = [];
  private _count = 0;
  private _geom: ZoneGeom[] = [];
  private readonly _views: readonly IPrimitivePaneView[];

  constructor() {
    super();
    this._views = [new View("bottom", (ctx, w) => this._draw(ctx, w))];
  }

  setData(zones: ZoneInput[], candleCount: number): void {
    this._zones = zones;
    this._count = candleCount;
    this.invalidate();
  }

  updateAllViews(): void {
    this._geom = [];
    const range = this.visibleRange(this._count);
    if (!range) return;
    for (const z of this._zones) {
      const y0 = this.yAt(z.top);
      const y1 = this.yAt(z.bottom);
      if (y0 == null || y1 == null) continue;
      // Zone née à gauche de l'écran : on l'ancre au bord.
      const x0 = z.fromIdx <= range[0] ? 0 : (this.xAt(z.fromIdx) ?? 0);
      this._geom.push({ x0, y0, y1, rgb: z.kind === "supply" ? DOWN : UP });
    }
  }

  paneViews(): readonly IPrimitivePaneView[] {
    return this._views;
  }

  private _draw(ctx: CanvasRenderingContext2D, w: number): void {
    for (const g of this._geom) {
      const y = Math.min(g.y0, g.y1);
      const h = Math.abs(g.y1 - g.y0);
      if (h < 1 || g.x0 >= w) continue;
      const grad = ctx.createLinearGradient(g.x0, 0, w, 0);
      grad.addColorStop(0, `rgba(${g.rgb},0.13)`);
      grad.addColorStop(1, `rgba(${g.rgb},0.015)`);
      ctx.fillStyle = grad;
      ctx.fillRect(g.x0, y, w - g.x0, h);
      // Bord d'origine accentué + liserés haut/bas.
      ctx.fillStyle = `rgba(${g.rgb},0.5)`;
      ctx.fillRect(g.x0, y, 2, h);
      ctx.strokeStyle = `rgba(${g.rgb},0.18)`;
      ctx.lineWidth = 1;
      ctx.strokeRect(g.x0 + 0.5, y + 0.5, w - g.x0 - 1, h - 1);
    }
  }
}

export { CYAN_DEEP };
