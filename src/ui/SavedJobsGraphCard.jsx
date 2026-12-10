import { useCallback, useEffect, useMemo, useState } from "react";
import { getAppliedJobsGraph, getSavedJobsGraph } from "../api/dashboardApi";
import { formatJobSourceLabel } from "../utils/format";
import { getJobSourceColor } from "../utils/jobSourceColors";

const RANGE_OPTIONS = [7, 14, 30, 60, 90];

const CHART_W = 720;
const CHART_H = 220;
const PAD_LEFT = 40;
const PAD_RIGHT = 16;
const PAD_TOP = 16;
const PAD_BOTTOM = 8;
const X_AXIS_INSET_LEFT = `${(PAD_LEFT / CHART_W) * 100}%`;
const X_AXIS_INSET_RIGHT = `${(PAD_RIGHT / CHART_W) * 100}%`;
const PLOT_W = CHART_W - PAD_LEFT - PAD_RIGHT;
const PLOT_H = CHART_H - PAD_TOP - PAD_BOTTOM;

function parseUtcDay(isoDate) {
  if (!isoDate) return null;
  const d = new Date(`${isoDate}T00:00:00Z`);
  return Number.isNaN(d.getTime()) ? null : d;
}

function formatDayLong(isoDate) {
  const d = parseUtcDay(isoDate);
  if (!d) return isoDate || "";
  return d.toLocaleDateString(undefined, {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}

function formatDayShort(isoDate) {
  const d = parseUtcDay(isoDate);
  if (!d) return isoDate || "";
  return d.toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  });
}

/** Evenly spaced x-axis indices — capped so labels never overlap. */
function pickXLabelIndices(dayCount, rangeDays) {
  if (dayCount <= 0) return [];
  if (dayCount === 1) return [0];
  let maxLabels = 6;
  if (rangeDays <= 7) maxLabels = dayCount;
  else if (rangeDays <= 14) maxLabels = 7;
  const count = Math.min(maxLabels, dayCount);
  if (count <= 1) return [0];
  const indices = [];
  for (let i = 0; i < count; i += 1) {
    indices.push(Math.round((i / (count - 1)) * (dayCount - 1)));
  }
  return [...new Set(indices)];
}

function xLabelPositionInPlot(index, dayCount, barW, gap) {
  if (dayCount <= 1) return 50;
  const x = index * (barW + gap) + barW / 2;
  return (x / PLOT_W) * 100;
}

function sourceEntries(bySource = {}) {
  return Object.entries(bySource)
    .filter(([, n]) => Number(n) > 0)
    .sort((a, b) => Number(b[1]) - Number(a[1]));
}

function buildStackSegments(bySource, platformOrder, barPixelHeight) {
  if (barPixelHeight <= 0) return [];

  let total = 0;
  for (const platform of platformOrder) {
    total += Number(bySource?.[platform]) || 0;
  }
  for (const [platform, raw] of Object.entries(bySource || {})) {
    if (platformOrder.includes(platform)) continue;
    total += Number(raw) || 0;
  }
  if (total <= 0) return [];

  let yOffset = 0;
  const segments = [];
  const push = (platform, count) => {
    const h = (count / total) * barPixelHeight;
    segments.push({ platform, count, h, y: yOffset });
    yOffset += h;
  };

  for (const platform of platformOrder) {
    const count = Number(bySource?.[platform]) || 0;
    if (count > 0) push(platform, count);
  }
  for (const [platform, raw] of Object.entries(bySource || {})) {
    if (platformOrder.includes(platform)) continue;
    const count = Number(raw) || 0;
    if (count > 0) push(platform, count);
  }
  return segments;
}

/**
 * @param {{
 *   eyebrow: string,
 *   title: string,
 *   lead: string,
 *   rangeVerb: string,
 *   emptyRangeMessage: string,
 *   chartAriaLabel: string,
 *   loadErrorMessage: string,
 *   fetchGraph: (params: { days: number, interval: 'day' }) => Promise<{ data?: object }>,
 * }} props
 */
export function DashboardJobsGraphCard({
  eyebrow,
  title,
  lead,
  rangeVerb,
  emptyRangeMessage,
  chartAriaLabel,
  loadErrorMessage,
  fetchGraph,
}) {
  const [days, setDays] = useState(30);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [graph, setGraph] = useState(null);
  const [activeIndex, setActiveIndex] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    setActiveIndex(null);
    try {
      const res = await fetchGraph({ days, interval: "day" });
      setGraph(res.data ?? null);
    } catch (err) {
      setGraph(null);
      setError(err.message || loadErrorMessage);
    } finally {
      setLoading(false);
    }
  }, [days, fetchGraph, loadErrorMessage]);

  useEffect(() => {
    load();
  }, [load]);

  const points = graph?.points ?? [];
  const sourceSlices = graph?.by_source_platform ?? [];

  const platformOrder = useMemo(
    () => sourceSlices.map((s) => s.source_platform),
    [sourceSlices],
  );

  const maxCount = useMemo(
    () => Math.max(1, ...points.map((p) => Number(p.count) || 0)),
    [points],
  );

  const yGrid = useMemo(() => {
    const mid = Math.round(maxCount / 2);
    return [0, mid, maxCount].filter((v, i, arr) => i === 0 || v !== arr[i - 1]);
  }, [maxCount]);

  const chart = useMemo(() => {
    const n = points.length;
    if (!n) return { bars: [], gap: 0, barW: 0, xLabels: [] };

    const gap = n > 45 ? 1 : n > 20 ? 2 : 4;
    const barW = Math.max(3, (PLOT_W - gap * (n - 1)) / n);
    const baseY = PAD_TOP + PLOT_H;
    const labelIndices = pickXLabelIndices(n, days);
    const xLabels = labelIndices.map((index) => ({
      index,
      label: formatDayShort(points[index]?.label),
      leftPct: xLabelPositionInPlot(index, n, barW, gap),
    }));

    const bars = points.map((point, i) => {
      const count = Number(point.count) || 0;
      const rawBySource = point.by_source ?? {};
      const bySource =
        count > 0 && !Object.keys(rawBySource).length ? { unknown: count } : rawBySource;
      const x = PAD_LEFT + i * (barW + gap);
      const barPixelHeight = count > 0 ? (count / maxCount) * PLOT_H : 0;
      const segments = buildStackSegments(bySource, platformOrder, barPixelHeight).map(
        (seg) => ({
        ...seg,
        x,
        w: barW,
          rectY: baseY - seg.y - seg.h,
        }),
      );

      return {
        index: i,
        key: point.label || i,
        x,
        w: barW,
        count,
        label: point.label,
        bySource,
        segments,
      };
    });

    return { bars, gap, barW, xLabels };
  }, [points, maxCount, platformOrder, days]);

  const activeBar =
    activeIndex != null && chart.bars[activeIndex] ? chart.bars[activeIndex] : null;

  const detailText = useMemo(() => {
    if (!activeBar) {
      return "Hover or tap a bar to see the date and source breakdown.";
    }
    const parts = sourceEntries(activeBar.bySource).map(
      ([platform, n]) => `${formatJobSourceLabel(platform)} ${n}`,
    );
    const breakdown = parts.length ? ` — ${parts.join(" · ")}` : "";
    return `${formatDayLong(activeBar.label)}: ${activeBar.count} job${
      activeBar.count === 1 ? "" : "s"
    } ${rangeVerb}${breakdown}`;
  }, [activeBar, rangeVerb]);

  return (
    <article className="dashboard-graph-card kpi-card">
      <header className="dashboard-graph-head">
        <div>
          <p className="eyebrow">{eyebrow}</p>
          <h3>{title}</h3>
          <p className="dashboard-graph-lead muted">{lead}</p>
        </div>
        <div className="dashboard-graph-meta">
          {!loading && graph ? (
            <p className="dashboard-graph-stat muted">
              <strong>{graph.total_in_range}</strong> {rangeVerb} in {graph.days}d
              <span className="dashboard-graph-stat-sep">·</span>
              <strong>{graph.total_all_time}</strong> all time
            </p>
          ) : null}
        </div>
      </header>

      {!loading && platformOrder.length > 0 ? (
        <ul className="dashboard-graph-legend" aria-label="Job sources">
          {sourceSlices.slice(0, 8).map((slice, i) => (
            <li key={slice.source_platform}>
              <span
                className="dashboard-graph-legend-swatch"
                style={{ background: getJobSourceColor(slice.source_platform, i) }}
              />
              {formatJobSourceLabel(slice.source_platform)}
            </li>
          ))}
        </ul>
      ) : null}

      <div className="dashboard-graph-range" role="group" aria-label="Chart range">
        {RANGE_OPTIONS.map((value) => (
          <button
            key={value}
            className={`dashboard-graph-range-btn${days === value ? " is-active" : ""}`}
            disabled={loading && days === value}
            onClick={() => setDays(value)}
            type="button"
          >
            {value}d
          </button>
        ))}
      </div>

      {error ? <p className="error-text">{error}</p> : null}

      <p className="dashboard-graph-detail" aria-live="polite">
        {loading ? "Loading…" : detailText}
      </p>

      <div className={`dashboard-graph-plot${loading ? " is-loading" : ""}`} aria-hidden={loading}>
        {loading ? (
          <p className="muted dashboard-graph-placeholder">Loading chart…</p>
        ) : points.length === 0 ? (
          <p className="muted dashboard-graph-placeholder">{emptyRangeMessage}</p>
        ) : (
          <svg
            aria-label={chartAriaLabel}
            className="dashboard-graph-svg"
            role="img"
            viewBox={`0 0 ${CHART_W} ${CHART_H}`}
          >
            {yGrid.map((tick) => {
              const y = PAD_TOP + PLOT_H - (tick / maxCount) * PLOT_H;
              return (
                <g key={`y-${tick}`}>
                  <line
                    className="dashboard-graph-grid"
                    x1={PAD_LEFT}
                    x2={CHART_W - PAD_RIGHT}
                    y1={y}
                    y2={y}
                  />
                  <text
                    className="dashboard-graph-y-label"
                    dominantBaseline="middle"
                    textAnchor="end"
                    x={PAD_LEFT - 8}
                    y={y}
                  >
                    {tick}
                  </text>
                </g>
              );
            })}

            <line
              className="dashboard-graph-axis"
              x1={PAD_LEFT}
              x2={CHART_W - PAD_RIGHT}
              y1={PAD_TOP + PLOT_H}
              y2={PAD_TOP + PLOT_H}
            />

            {chart.bars.map((bar) => (
              <g
                key={bar.key}
                className={`dashboard-graph-bar-group${
                  activeIndex === bar.index ? " is-active" : ""
                }`}
                onBlur={() => setActiveIndex(null)}
                onFocus={() => setActiveIndex(bar.index)}
                onMouseEnter={() => setActiveIndex(bar.index)}
                onMouseLeave={() => setActiveIndex(null)}
                role="presentation"
              >
                {bar.count === 0 ? (
                  <rect
                    className="dashboard-graph-bar-empty"
                    height={4}
                    rx={1}
                    width={bar.w}
                    x={bar.x}
                    y={PAD_TOP + PLOT_H - 4}
                  />
                ) : (
                  bar.segments.map((seg) => (
                    <rect
                      key={`${bar.key}-${seg.platform}`}
                      fill={getJobSourceColor(
                        seg.platform,
                        platformOrder.indexOf(seg.platform),
                      )}
                      height={Math.max(seg.h, 2)}
                      rx={2}
                      width={bar.w}
                      x={seg.x}
                      y={seg.rectY}
                    >
                      <title>
                        {formatDayLong(bar.label)} — {formatJobSourceLabel(seg.platform)}:{" "}
                        {seg.count}
                      </title>
                    </rect>
                  ))
                )}
              </g>
            ))}
          </svg>
        )}

        {!loading && chart.xLabels?.length > 0 ? (
          <div className="dashboard-graph-xaxis">
            {/* <p className="dashboard-graph-xaxis-caption muted">Date (UTC)</p> */}
            <div
              className="dashboard-graph-xaxis-track"
              style={{
                marginLeft: X_AXIS_INSET_LEFT,
                marginRight: X_AXIS_INSET_RIGHT,
              }}
            >
              {chart.xLabels.map((tick) => (
                <span
                  key={`${tick.index}-${tick.label}`}
                  className="dashboard-graph-xaxis-tick"
                  style={{ left: `${tick.leftPct}%` }}
                >
                  {tick.label}
                </span>
              ))}
            </div>
          </div>
        ) : null}
      </div>

      {!loading && sourceSlices.length > 0 ? (
        <div className="dashboard-graph-sources">
          <p className="dashboard-graph-sources-title muted">By source (this range)</p>
          <ul className="dashboard-graph-source-list">
            {sourceSlices.slice(0, 8).map((slice, i) => {
              const count = Number(slice.count) || 0;
              const totalInRange = Number(graph?.total_in_range) || 1;
              const pct = Math.round((count / totalInRange) * 100);
              const color = getJobSourceColor(slice.source_platform, i);
              return (
                <li key={slice.source_platform} className="dashboard-graph-source-row">
                  <span className="dashboard-graph-source-name">
                    <span
                      className="dashboard-graph-legend-swatch dashboard-graph-legend-swatch-inline"
                      style={{ background: color }}
                    />
                    {formatJobSourceLabel(slice.source_platform)}
                  </span>
                  <span className="dashboard-graph-source-track" aria-hidden>
                    <span
                      className="dashboard-graph-source-fill"
                      style={{ width: `${pct}%`, background: color }}
                    />
                  </span>
                  <span className="dashboard-graph-source-count">
                    {count}
                    <span className="dashboard-graph-source-pct muted"> ({pct}%)</span>
                  </span>
                </li>
              );
            })}
          </ul>
        </div>
      ) : null}
    </article>
  );
}

export function SavedJobsGraphCard() {
  return (
    <DashboardJobsGraphCard
      chartAriaLabel="Stacked bar chart of jobs saved per day by source"
      emptyRangeMessage="No saved jobs in this range yet."
      eyebrow="Saved jobs"
      fetchGraph={getSavedJobsGraph}
      lead="Each bar is one calendar day (UTC). Colors show where jobs came from."
      loadErrorMessage="Could not load saved jobs graph"
      rangeVerb="saved"
      title="Recent activity"
    />
  );
}

export function AppliedJobsGraphCard() {
  return (
    <DashboardJobsGraphCard
      chartAriaLabel="Stacked bar chart of jobs applied per day by source"
      emptyRangeMessage="No applications marked in this range yet."
      eyebrow="Applied jobs"
      fetchGraph={getAppliedJobsGraph}
      lead="Each bar is the day you marked a job as applied (UTC). Colors show the job source."
      loadErrorMessage="Could not load applied jobs graph"
      rangeVerb="applied"
      title="Application activity"
    />
  );
}