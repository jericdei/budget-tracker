"use client";

import { Pie, PieChart, Cell, Label } from "recharts";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";
import { formatCurrency } from "@/lib/format";

// Purple-led palette with playful accents.
const CHART_COLORS = [
  "oklch(0.56 0.24 293)", // violet
  "oklch(0.66 0.24 330)", // magenta
  "oklch(0.78 0.15 75)", // sunny amber
  "oklch(0.7 0.13 185)", // teal
  "oklch(0.7 0.2 15)", // coral
  "oklch(0.62 0.2 265)", // indigo
  "oklch(0.75 0.15 320)", // orchid
  "oklch(0.72 0.17 145)", // mint
  "oklch(0.68 0.16 230)", // sky
  "oklch(0.48 0.2 300)", // grape
  "oklch(0.8 0.13 100)", // lime
  "oklch(0.68 0.17 50)", // tangerine
];

type CategorySpending = {
  categoryId: string;
  categoryName: string;
  categoryType: string;
  allocatedAmount: number;
  spent: number;
  remaining: number;
};

export function BudgetPieChart({
  data,
}: {
  data: CategorySpending[];
}) {
  const chartData = data
    .filter((d) => d.allocatedAmount > 0)
    .map((d, i) => ({
      name: d.categoryName,
      value: d.allocatedAmount,
      fill: CHART_COLORS[i % CHART_COLORS.length],
    }));

  const total = chartData.reduce((acc, d) => acc + d.value, 0);

  const chartConfig = chartData.reduce((acc, d) => {
    acc[d.name] = { label: d.name, color: d.fill };
    return acc;
  }, {} as ChartConfig);

  if (chartData.length === 0) {
    return null;
  }

  return (
    <ChartContainer
      config={chartConfig}
      className="mx-auto aspect-square w-full max-w-[320px]"
    >
      <PieChart>
        <ChartTooltip
          content={
            <ChartTooltipContent
              hideLabel
              formatter={(value, _name, item) => (
                <div className="flex w-full items-center gap-2">
                  <div
                    className="size-2.5 shrink-0 rounded-full"
                    style={{ backgroundColor: item?.payload?.fill }}
                  />
                  <span className="text-muted-foreground">
                    {item?.payload?.name}
                  </span>
                  <span className="ml-auto font-mono font-medium tabular-nums">
                    {formatCurrency(Number(value))}
                  </span>
                </div>
              )}
            />
          }
        />
        <Pie
          data={chartData}
          dataKey="value"
          nameKey="name"
          innerRadius="62%"
          outerRadius="95%"
          cornerRadius={8}
          paddingAngle={3}
          stroke="none"
        >
          {chartData.map((entry) => (
            <Cell key={entry.name} fill={entry.fill} />
          ))}
          <Label
            content={({ viewBox }) => {
              if (!viewBox || !("cx" in viewBox) || !("cy" in viewBox)) {
                return null;
              }
              return (
                <text
                  x={viewBox.cx}
                  y={viewBox.cy}
                  textAnchor="middle"
                  dominantBaseline="middle"
                >
                  <tspan
                    x={viewBox.cx}
                    y={(viewBox.cy ?? 0) - 10}
                    className="fill-muted-foreground text-xs"
                  >
                    Budgeted
                  </tspan>
                  <tspan
                    x={viewBox.cx}
                    y={(viewBox.cy ?? 0) + 14}
                    className="fill-foreground font-display text-lg font-semibold"
                  >
                    {formatCurrency(total)}
                  </tspan>
                </text>
              );
            }}
          />
        </Pie>
      </PieChart>
    </ChartContainer>
  );
}
