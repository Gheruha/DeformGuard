"use client";

import { CartesianGrid, ReferenceLine, Scatter, ScatterChart, XAxis, YAxis, ZAxis } from "recharts";
import { ChartContainer, ChartTooltip } from "@/components/ui/chart";
import { dateLabel, historySummary, type ArchiveObservation } from "@/lib/archive-view";

export default function HistoryChart({ observations }: { observations: ArchiveObservation[] }) {
  const { points } = historySummary(observations);
  const first = Date.parse(observations[0].observed_on), last = Date.parse(observations.at(-1)!.observed_on);
  const tickDate = new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", year: "2-digit", month: "short" });
  return (
    <ChartContainer config={{ value: { label: "LOS displacement", color: "var(--primary)" } }} className="aspect-auto h-[300px] w-full sm:h-[340px]" aria-label="Cumulative line-of-sight displacement in millimetres, positioned by acquisition date. Exact values and missing dates are available in the table tab.">
      <ScatterChart margin={{ top: 16, right: 16, bottom: 8, left: 0 }} accessibilityLayer>
        <CartesianGrid vertical={false} strokeDasharray="3 4" />
        <XAxis type="number" dataKey="timestamp" domain={[first, last]} tickCount={5} tickFormatter={value => last - first < 3 * 365.25 * 86400000 ? tickDate.format(value) : String(new Date(value).getUTCFullYear())} tickLine={false} axisLine={false} tickMargin={12} />
        <YAxis type="number" dataKey="value" width={48} tickLine={false} axisLine={false} tickMargin={8} unit="" />
        <ZAxis range={[18, 18]} />
        <ReferenceLine y={0} stroke="var(--muted-foreground)" strokeDasharray="4 4" />
        <ChartTooltip cursor={{ strokeDasharray: "3 3" }} content={({ active, payload }) => {
          const point = payload?.[0]?.payload as { timestamp?: number; value?: number } | undefined;
          return active && typeof point?.timestamp === "number" && typeof point.value === "number" ? (
            <div className="rounded-lg border border-border bg-popover px-4 py-3 text-sm text-popover-foreground shadow-lg"><p className="font-medium">{dateLabel(point.timestamp)}</p><p className="mt-1 text-muted-foreground">LOS displacement <span className="ml-3 font-mono font-semibold text-foreground">{point.value.toFixed(2)} mm</span></p></div>
          ) : null;
        }} />
        <Scatter name="LOS displacement" data={points} fill="var(--primary)" fillOpacity={0.75} isAnimationActive={false} />
      </ScatterChart>
    </ChartContainer>
  );
}
