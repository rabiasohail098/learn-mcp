import { useState } from "react";
import { createRoot } from "react-dom/client";
import { useApp, useHostStyles } from "@modelcontextprotocol/ext-apps/react";
import { messageFor, readStructured, StateMessage, styles, type ResultEnvelope } from "./shared";

type SummaryRow = { label: string; revenue: string; units: string; orders: string };
type SummaryResult = { groupBy: "month" | "product" | "customer"; month: string | null; currency: "PKR"; rows: SummaryRow[] };

function SalesChart() {
  const [data, setData] = useState<SummaryResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const { app, isConnected, error: connectionError } = useApp({
    appInfo: { name: "Stockroom Sales Chart", version: "0.1.0" },
    capabilities: {},
    onAppCreated: created => {
      created.ontoolresult = (result: ResultEnvelope) => {
        try { setData(readStructured<SummaryResult>(result)); setError(null); }
        catch (cause) { setError(messageFor(cause)); }
      };
    },
  });
  useHostStyles(app, app?.getHostContext());
  if (connectionError) return <main style={styles.page}><StateMessage error>{connectionError.message}</StateMessage></main>;
  if (!isConnected || !data) return <main style={styles.page}><StateMessage>{error ?? "Loading sales summary…"}</StateMessage></main>;
  if (error) return <main style={styles.page}><StateMessage error>{error}</StateMessage></main>;

  const max = Math.max(...data.rows.map(row => Number(row.revenue)), 1);
  const groupLabel = data.groupBy === "month" ? "month" : data.groupBy === "product" ? "product" : "customer";
  return <main style={styles.page} aria-label="Stockroom sales summary">
    <h2 style={{ margin: "0 0 4px", fontSize: 18 }}>Sales by {groupLabel}</h2>
    <p style={styles.muted}>{data.month ? `From ${data.month}` : "All available sales"} · {data.currency}</p>
    {data.rows.length === 0 ? <StateMessage>No sales matched this summary.</StateMessage> : <div style={{ display: "grid", gap: 10 }}>{data.rows.map(row => {
      const width = `${Math.max(2, Math.round((Number(row.revenue) / max) * 100))}%`;
      return <div key={row.label} style={styles.card}>
        <div style={{ display: "flex", justifyContent: "space-between", gap: 12, fontSize: 13 }}><strong>{row.label}</strong><span>{row.revenue} {data.currency}</span></div>
        <div role="img" aria-label={`${row.label}: ${row.revenue} ${data.currency}`} style={{ height: 10, margin: "8px 0", background: "var(--color-background-secondary, #e5e7eb)", borderRadius: 99 }}><div style={{ height: "100%", width, background: "var(--color-accent-primary, #2563eb)", borderRadius: 99 }} /></div>
        <span style={styles.muted}>{row.orders} order{row.orders === "1" ? "" : "s"} · {row.units} unit{row.units === "1" ? "" : "s"}</span>
      </div>;
    })}</div>}
  </main>;
}

createRoot(document.getElementById("root")!).render(<SalesChart />);
