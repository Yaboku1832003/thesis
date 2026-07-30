import { createFileRoute } from "@tanstack/react-router";
import { useState, useEffect, useMemo } from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  ResponsiveContainer,
  Cell,
  LineChart,
  Line,
  Legend,
} from "recharts";
import { Protected } from "@/components/Protected";
import { Loader2, Activity, Server, Zap, RotateCcw, Clock } from "lucide-react";

export const Route = createFileRoute("/admin/analytics")({
  head: () => ({ meta: [{ title: "Global Load Analytics — Vlogish Admin" }] }),
  component: () => (
    <Protected adminOnly>
      <Analytics />
    </Protected>
  ),
});

// Professional Theme Colors for Servers 1, 2, and 3
const THEME = {
  Server1: "#8b5cf6", // Purple
  Server2: "#0ea5e9", // Blue
  Server3: "#10b981", // Emerald
  Offline: "#ef4444", // Red
  Latency: "#f59e0b", // Amber
};

const SERVER_COLORS = [THEME.Server1, THEME.Server2, THEME.Server3];

export default function Analytics() {
  const [clusterData, setClusterData] = useState({ active_servers: 0, servers: [], graph: [] });
  const [isInitialLoad, setIsInitialLoad] = useState(true);
  const [isResetting, setIsResetting] = useState(false);

  useEffect(() => {
    let isMounted = true;
    let timer: NodeJS.Timeout;

    const fetchLiveStats = async () => {
      if (document.hidden) {
        timer = setTimeout(fetchLiveStats, 5000);
        return;
      }

      const token = localStorage.getItem("token");

      try {
        const res = await fetch("http://localhost:8000/api/cluster-status", {
          headers: { Accept: "application/json", Authorization: `Bearer ${token}` },
        });

        if (res.ok) {
          const data = await res.json();
          if (isMounted) setClusterData(data);
        }
      } catch (error) {
        console.error("Cluster sync failed.");
      } finally {
        if (isMounted) {
          setIsInitialLoad(false);
          timer = setTimeout(fetchLiveStats, 1000);
        }
      }
    };

    fetchLiveStats();
    return () => {
      isMounted = false;
      clearTimeout(timer);
    };
  }, []);

  const handleClearData = async () => {
    if (isResetting) return;
    setIsResetting(true);

    try {
      await fetch("http://localhost:8000/api/cluster-status", {
        method: "DELETE",
        headers: {
          Accept: "application/json",
          Authorization: `Bearer ${localStorage.getItem("token")}`,
        },
      });

      setClusterData((prev) => ({
        ...prev,
        servers: prev.servers.map((s: any) => ({
          ...s,
          requests: 0,
          avgLatency: 0,
          success_rate: 100,
        })),
        graph: [],
      }));
    } finally {
      setTimeout(() => setIsResetting(false), 500);
    }
  };

  // --- Derived Calculations (Memoized for Performance) ---
  const { totalRequests, globalLatency, globalThroughput } = useMemo(() => {
    const servers: any[] = clusterData.servers || [];
    const graph: any[] = clusterData.graph || [];

    const reqs = servers.reduce((sum, s) => sum + s.requests, 0);
    const lat =
      reqs > 0
        ? Math.round(
            servers.reduce((sum: number, s: any) => sum + s.avgLatency * s.requests, 0) / reqs,
          )
        : 0;

    const lastPoint: any = graph.length > 0 ? graph[graph.length - 1] : null;
    const currentTp = lastPoint
      ? (lastPoint.backend_1_throughput || 0) +
        (lastPoint.backend_2_throughput || 0) +
        (lastPoint.backend_3_throughput || 0)
      : 0;

    return { totalRequests: reqs, globalLatency: lat, globalThroughput: currentTp };
  }, [clusterData]);

  const isDegraded = !isInitialLoad && clusterData.active_servers < 3;

  return (
    <div className="space-y-8 max-w-7xl mx-auto pb-12 font-sans text-foreground">
      {/* --- HEADER --- */}
      <header className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-6 border-b border-border/50">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight flex items-center gap-3">
            Cluster Analytics
            <StatusPing active={!isInitialLoad && clusterData.active_servers > 0} />
          </h1>
          <p className="text-sm text-muted-foreground mt-2">
            Real-time telemetry and load distribution across Docker nodes.
          </p>
        </div>

        <button
          onClick={handleClearData}
          disabled={isResetting || isInitialLoad}
          className="group relative flex items-center gap-2 px-5 py-2.5 bg-background border border-red-500/30 text-red-500 font-semibold rounded-xl hover:bg-red-500 hover:text-white transition-all shadow-sm disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {isResetting ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <RotateCcw className="h-4 w-4 transition-transform group-hover:-rotate-180" />
          )}
          {isResetting ? "Clearing..." : "Clear Data"}
        </button>
      </header>

      {/* --- TOP LEVEL METRICS --- */}
      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard
          title="Total Handled Requests"
          value={totalRequests.toLocaleString()}
          icon={<Zap className="text-yellow-500" />}
          isLoading={isInitialLoad}
        />
        <StatCard
          title="Global Throughput"
          value={`${globalThroughput} req/s`}
          icon={<Activity className="text-blue-500" />}
          isLoading={isInitialLoad}
        />
        <StatCard
          title="Active Nodes"
          value={`${clusterData.active_servers} / 3`}
          icon={<Server className={isDegraded ? "text-red-500" : "text-green-500"} />}
          highlight={isDegraded}
          isLoading={isInitialLoad}
        />
      </div>

      {isInitialLoad ? (
        <div className="h-[400px] w-full rounded-2xl bg-muted/40 animate-pulse border border-border/50" />
      ) : (
        <div className="space-y-6">
          {/* --- SERVER NODES --- */}
          <div className="grid gap-4 sm:grid-cols-3">
            {clusterData.servers.map((server: any, index: number) => {
              const lastPoint: any =
                clusterData.graph?.length > 0
                  ? clusterData.graph[clusterData.graph.length - 1]
                  : null;
              const nodeTp = lastPoint ? lastPoint[`backend_${index + 1}_throughput`] || 0 : 0;

              return (
                <ServerNode
                  key={server.name}
                  server={server}
                  themeColor={SERVER_COLORS[index]}
                  nodeThroughput={nodeTp}
                />
              );
            })}
          </div>

          {/* --- CHARTS --- */}
          <div className="grid gap-6 lg:grid-cols-2">
            {/* Multi-Line Throughput Graph */}
            <ChartCard
              title="Real-Time Throughput (Req/s)"
              icon={<Activity className="text-blue-500 h-5 w-5" />}
            >
              <LineChart
                data={clusterData.graph}
                margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" opacity={0.15} vertical={false} />
                <XAxis
                  dataKey="time"
                  fontSize={11}
                  tickLine={false}
                  axisLine={false}
                  dy={10}
                  minTickGap={30}
                />
                <YAxis fontSize={11} tickLine={false} axisLine={false} tick={{ opacity: 0.7 }} />
                <Tooltip content={<CustomTooltip />} />
                <Legend iconType="circle" wrapperStyle={{ fontSize: "12px", paddingTop: "10px" }} />

                <Line
                  type="monotone"
                  dataKey="backend_1_throughput"
                  name="Server 1"
                  stroke={THEME.Server1}
                  strokeWidth={2.5}
                  dot={false}
                  activeDot={{ r: 6 }}
                  isAnimationActive={false}
                />
                <Line
                  type="monotone"
                  dataKey="backend_2_throughput"
                  name="Server 2"
                  stroke={THEME.Server2}
                  strokeWidth={3.5}
                  dot={false}
                  activeDot={{ r: 6 }}
                  isAnimationActive={false}
                />
                <Line
                  type="monotone"
                  dataKey="backend_3_throughput"
                  name="Server 3"
                  stroke={THEME.Server3}
                  strokeWidth={2.5}
                  strokeDasharray="6 6"
                  dot={false}
                  activeDot={{ r: 6 }}
                  isAnimationActive={false}
                />
              </LineChart>
            </ChartCard>

            {/* Dual Y-Axis Bar Chart (Requests + Latency) */}
            <div className="flex flex-col gap-6">
              <ChartCard
                title="Load vs Latency Distribution"
                icon={<Zap className="text-yellow-500 h-5 w-5" />}
              >
                <BarChart
                  data={clusterData.servers}
                  margin={{ top: 10, right: 0, left: -20, bottom: 0 }}
                >
                  <CartesianGrid strokeDasharray="3 3" opacity={0.15} vertical={false} />
                  <XAxis dataKey="name" fontSize={11} axisLine={false} tickLine={false} dy={10} />

                  <YAxis
                    yAxisId="left"
                    orientation="left"
                    fontSize={11}
                    axisLine={false}
                    tickLine={false}
                    tick={{ opacity: 0.7 }}
                  />
                  <YAxis
                    yAxisId="right"
                    orientation="right"
                    fontSize={11}
                    axisLine={false}
                    tickLine={false}
                    tick={{ opacity: 0.7 }}
                  />

                  <Tooltip
                    cursor={{ fill: "var(--muted)", opacity: 0.2 }}
                    content={<CustomTooltip />}
                  />
                  <Legend
                    iconType="circle"
                    wrapperStyle={{ fontSize: "12px", paddingTop: "10px" }}
                  />

                  <Bar
                    yAxisId="left"
                    dataKey="requests"
                    name="Total Requests"
                    radius={[4, 4, 0, 0]}
                    maxBarSize={30}
                    isAnimationActive={false}
                  >
                    {clusterData.servers.map((entry: any, index: number) => (
                      <Cell
                        key={`cell-req-${index}`}
                        fill={entry.status === "Offline" ? THEME.Offline : SERVER_COLORS[index]}
                      />
                    ))}
                  </Bar>

                  <Bar
                    yAxisId="right"
                    dataKey="avgLatency"
                    name="Average Latency (ms)"
                    fill={THEME.Latency}
                    radius={[4, 4, 0, 0]}
                    maxBarSize={30}
                    isAnimationActive={false}
                  />
                </BarChart>
              </ChartCard>

              {/* Minimalist Global Latency Banner */}
              <div className="flex items-center justify-between p-5 rounded-2xl border border-border bg-card shadow-sm">
                <div className="flex items-center gap-3">
                  <div className="p-2.5 bg-amber-500/10 rounded-xl">
                    <Clock className="h-5 w-5 text-amber-500" />
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                      Total Avg Latency
                    </p>
                    <p className="text-xl font-bold font-mono">
                      {globalLatency}{" "}
                      <span className="text-sm font-sans text-muted-foreground font-normal">
                        ms
                      </span>
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* =========================================
   Minimalist Sub-Components
========================================= */

function ServerNode({ server, themeColor }: { server: any; themeColor: string }) {
  const isOffline = server.status === "Offline";
  const color = isOffline ? THEME.Offline : themeColor;

  return (
    <div
      className={`relative overflow-hidden rounded-2xl border p-5 shadow-sm transition-all bg-card ${isOffline ? "border-red-500/30 bg-red-500/5" : "border-border/60"}`}
    >
      <div
        className="absolute top-0 left-0 w-full h-1 opacity-80"
        style={{ backgroundColor: color }}
      />

      <div className="flex justify-between items-center mb-5 mt-1">
        <h3 className="font-bold text-lg">{server.name}</h3>
        <span
          className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${isOffline ? "bg-red-500/10 text-red-500" : "bg-green-500/10 text-green-500"}`}
        >
          {server.status}
        </span>
      </div>

      <div className="space-y-2">
        <div className="grid grid-cols-2 gap-2">
          <NodeMetric
            label="Requests"
            value={server.requests.toLocaleString()}
            isOffline={isOffline}
          />
          <NodeMetric
            label="Success"
            value={server.success_rate}
            unit="%"
            isOffline={isOffline}
            colorClass={server.success_rate < 100 ? "text-yellow-500" : "text-green-500"}
          />
        </div>
        <div className="grid grid-cols-2 gap-2">
          <NodeMetric
            label="Response Time"
            value={server.total_response_time?.toLocaleString()}
            unit=" ms"
            isOffline={isOffline}
            colorClass="text-amber-500"
          />
          <NodeMetric
            label="Duration"
            value={server.duration}
            unit=" s"
            isOffline={isOffline}
            colorClass="text-blue-500"
          />
        </div>
      </div>
    </div>
  );
}

function NodeMetric({ label, value, unit = "", isOffline, colorClass = "" }: any) {
  return (
    <div className="bg-muted/30 p-2.5 rounded-xl border border-border/50 text-center flex flex-col justify-center">
      <span className="text-[9px] text-muted-foreground font-bold uppercase tracking-wider mb-1">
        {label}
      </span>
      <span
        className={`font-mono font-bold text-xs sm:text-sm ${isOffline ? "text-muted-foreground/50" : colorClass}`}
      >
        {isOffline ? "--" : `${value}${unit}`}
      </span>
    </div>
  );
}

function StatCard({ title, value, icon, highlight = false, isLoading = false }: any) {
  return (
    <div
      className={`rounded-2xl border p-5 shadow-sm bg-card ${highlight ? "border-red-500/50 bg-red-500/5" : "border-border/60"}`}
    >
      <div className="flex items-center justify-between mb-3">
        <p className="text-sm font-medium text-muted-foreground">{title}</p>
        <div className="p-2 bg-muted/40 rounded-xl">{icon}</div>
      </div>
      {isLoading ? (
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground/50" />
      ) : (
        <p className={`text-3xl font-bold ${highlight ? "text-red-500" : ""}`}>{value}</p>
      )}
    </div>
  );
}

function ChartCard({ title, icon, children }: any) {
  return (
    <div className="rounded-2xl border border-border/60 bg-card p-6 shadow-sm flex flex-col">
      <div className="flex items-center gap-2 mb-6">
        {icon}
        <h2 className="font-semibold text-lg">{title}</h2>
      </div>
      <div className="flex-1 min-h-[220px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          {children}
        </ResponsiveContainer>
      </div>
    </div>
  );
}

function CustomTooltip({ active, payload, label }: any) {
  if (active && payload && payload.length) {
    return (
      <div className="bg-background/95 border border-border p-3 rounded-xl shadow-lg backdrop-blur-sm">
        <p className="text-xs font-semibold text-muted-foreground mb-2">{label}</p>
        {payload.map((entry: any, i: number) => (
          <div key={i} className="flex items-center gap-2 text-sm font-mono mb-1">
            <div className="w-2 h-2 rounded-full" style={{ backgroundColor: entry.color }} />
            <span className="font-sans font-medium">{entry.name}:</span> {entry.value}
          </div>
        ))}
      </div>
    );
  }
  return null;
}

function StatusPing({ active }: { active: boolean }) {
  return (
    <span className="flex h-3 w-3 relative ml-2">
      <span
        className={`absolute inline-flex h-full w-full rounded-full opacity-75 ${active ? "bg-green-400 animate-ping" : "bg-muted"}`}
      />
      <span
        className={`relative inline-flex rounded-full h-3 w-3 ${active ? "bg-green-500" : "bg-muted-foreground"}`}
      />
    </span>
  );
}
