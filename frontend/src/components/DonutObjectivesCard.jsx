import React, { useEffect, useRef } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "./ui/card";
import { objectivesMock } from "../mock/objectivesMock";
import { ChevronRight } from "lucide-react";

// Use EJ2 Charts (vanilla, not React wrapper)
import {
  AccumulationChart,
  AccumulationLegend,
  PieSeries,
  AccumulationDataLabel,
  AccumulationTooltip,
  AccumulationSelection,
} from "@syncfusion/ej2-charts";

// Inject minimal modules. We use Pie + innerRadius to render a donut (works across EJ2 builds)
AccumulationChart.Inject(
  AccumulationLegend,
  PieSeries,
  AccumulationDataLabel,
  AccumulationTooltip,
  AccumulationSelection,
);

export default function DonutObjectivesCard() {
  const chartElRef = useRef(null);
  const legendElRef = useRef(null);
  const chartRef = useRef(null);

  // Interaction state (pure JS)
  const selectedIndexRef = useRef(null); // persisted selection via click
  const hoverIndexRef = useRef(null); // transient hover index

  const getMainSlicePaths = () => {
    const chart = chartRef.current;
    if (!chart) return [];
    const base = chart.element;
    return Array.from(
      base.querySelectorAll(`path[id^='${chart.element.id}_Series_0_Point_']`),
    );
  };

  const applyVisualState = () => {
    const chart = chartRef.current;
    if (!chart) return;

    const sel = selectedIndexRef.current;
    const hov = hoverIndexRef.current;

    const paths = getMainSlicePaths();
    paths.forEach((p, i) => {
      const isSel = sel !== null && i === sel;
      const isHov = hov !== null && i === hov;

      let dimLevel = 1;
      if (sel !== null) {
        // Persisted selection dims others; hovered slice also highlighted
        dimLevel = isSel || isHov ? 1 : 0.2;
      } else if (hov !== null) {
        dimLevel = isHov ? 1 : 0.35;
      }

      p.style.opacity = String(dimLevel);
      p.style.filter = isSel || isHov ? "brightness(1.05)" : "none";
      p.style.transition = "opacity 120ms ease, filter 120ms ease";
    });

    // Legend visuals mirror donut
    if (legendElRef.current) {
      const lis = legendElRef.current.querySelectorAll("li");
      lis.forEach((li) => {
        const idx = Number(li.dataset.index);
        const isSel = sel !== null && idx === sel;
        const isHov = hov !== null && idx === hov;
        const active = isSel || isHov;
        const faded = sel !== null ? (!active ? 0.6 : 1) : (hov !== null ? (!active ? 0.7 : 1) : 1);
        li.style.opacity = String(faded);
        if (active) li.classList.add("bg-accent");
        else li.classList.remove("bg-accent");
      });
    }
  };

  const setHover = (idx) => {
    hoverIndexRef.current = idx;
    applyVisualState();
  };
  const clearHover = () => {
    hoverIndexRef.current = null;
    applyVisualState();
  };
  const toggleSelect = (idx) => {
    selectedIndexRef.current = selectedIndexRef.current === idx ? null : idx;
    applyVisualState();
  };

  const wireChartPathHandlers = () => {
    const chart = chartRef.current;
    if (!chart) return;
    const paths = getMainSlicePaths();
    paths.forEach((p, i) => {
      p.addEventListener("mouseenter", () => setHover(i));
      p.addEventListener("mouseleave", () => clearHover());
      p.addEventListener("click", () => toggleSelect(i));
    });
    // Clear only hover when mouse leaves the full donut area
    if (chart.element) {
      chart.element.addEventListener("mouseleave", () => clearHover());
    }
  };

  useEffect(() => {
    // Build data for the chart
    const data = objectivesMock.items.map((it) => ({
      category: it.label,
      value: it.count,
      color: it.color,
    }));

    // Create the chart instance (vanilla)
    const chart = new AccumulationChart({
      background: "transparent",
      legendSettings: { visible: false },
      tooltip: { enable: false },
      height: "260px",
      width: "260px",
      selectionMode: "None",
      loaded: () => {
        wireChartPathHandlers();
        applyVisualState();
      },
      pointClick: (args) => {
        if (typeof args.pointIndex === "number") toggleSelect(args.pointIndex);
      },
      series: [
        // Main donut (Pie + innerRadius behaves as Doughnut in EJ2)
        {
          type: "Pie",
          dataSource: data,
          xName: "category",
          yName: "value",
          innerRadius: "56%", // donut thickness
          radius: "76%",
          startAngle: 0,
          endAngle: 360,
          explode: false,
          pointColorMapping: "color",
          border: { width: 0 },
          animation: { enable: false },
          dataLabel: { visible: false },
        },
        // Outer thin black ring (full circle)
        {
          type: "Pie",
          dataSource: [{ category: "outer", value: 100, color: "#000000" }],
          xName: "category",
          yName: "value",
          innerRadius: "77.8%",
          radius: "79.2%",
          startAngle: 0,
          endAngle: 360,
          explode: false,
          pointColorMapping: "color",
          border: { width: 0 },
          animation: { enable: false },
          dataLabel: { visible: false },
        },
        // Inner thin black ring (full circle)
        {
          type: "Pie",
          dataSource: [{ category: "inner", value: 100, color: "#000000" }],
          xName: "category",
          yName: "value",
          innerRadius: "54.0%",
          radius: "55.4%",
          startAngle: 0,
          endAngle: 360,
          explode: false,
          pointColorMapping: "color",
          border: { width: 0 },
          animation: { enable: false },
          dataLabel: { visible: false },
        },
      ],
    });

    chart.appendTo(chartElRef.current);
    chartRef.current = chart;

    // Build custom legend in plain JS with interactivity
    if (legendElRef.current) {
      const container = legendElRef.current;
      container.innerHTML = "";
      objectivesMock.items.forEach((it, idx) => {
        const li = document.createElement("li");
        li.dataset.index = String(idx);
        li.className = "flex items-center justify-between rounded-md px-2 py-1.5 cursor-pointer transition-colors";

        const left = document.createElement("div");
        left.className = "flex items-center gap-2 min-w-0";

        const dot = document.createElement("span");
        dot.className = "h-3 w-3 rounded-full flex-shrink-0";
        dot.style.backgroundColor = it.color;
        left.appendChild(dot);

        const label = document.createElement("span");
        label.className = "text-sm truncate";
        label.textContent = it.label;
        left.appendChild(label);

        const count = document.createElement("span");
        count.className = "text-sm font-medium tabular-nums ml-4";
        count.textContent = String(it.count).padStart(2, "0");

        li.appendChild(left);
        li.appendChild(count);

        li.addEventListener("mouseenter", () => setHover(idx));
        li.addEventListener("mouseleave", () => clearHover());
        li.addEventListener("click", () => toggleSelect(idx));

        container.appendChild(li);
      });
    }

    return () => {
      if (chartRef.current) {
        chartRef.current.destroy();
        chartRef.current = null;
      }
    };
  }, []);

  return (
    <Card className="max-w-3xl">
      <CardHeader className="pb-2 flex flex-row items-center justify-between">
        <CardTitle className="text-lg font-semibold flex items-center gap-2">
          {objectivesMock.title}
          <ChevronRight size={18} className="text-muted-foreground" />
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-12 gap-6 items-center">
          {/* Donut */}
          <div className="col-span-5 lg:col-span-4">
            <div className="relative mx-auto" style={{ width: 260, height: 260 }}>
              <div ref={chartElRef} id="vanilla-syncfusion-donut" className="w-[260px] h-[260px]" />
              {/* Center number overlay */}
              <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                <div className="text-4xl font-semibold tabular-nums">{String(objectivesMock.total)}</div>
              </div>
            </div>
          </div>

          {/* Legend (pure JS) */}
          <div className="col-span-7 lg:col-span-8">
            <ul ref={legendElRef} className="space-y-1.5 max-h-64 pr-2 overflow-y-auto" />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}