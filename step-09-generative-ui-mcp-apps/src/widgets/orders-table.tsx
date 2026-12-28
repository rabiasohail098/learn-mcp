import { useState } from "react";
import { createRoot } from "react-dom/client";
import { useApp, useHostStyles } from "@modelcontextprotocol/ext-apps/react";
import { messageFor, readStructured, StateMessage, styles, type ResultEnvelope } from "./shared";

type Order = { orderId: string; soldOn: string; customerId: string; customerName: string; revenue: string; itemCount: string };
type OrdersResult = { orders: Order[]; nextCursor: string | null };

function OrdersTable() {
  const [data, setData] = useState<OrdersResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const { app, isConnected, error: connectionError } = useApp({
    appInfo: { name: "Stockroom Orders Table", version: "0.1.0" },
    capabilities: {},
    onAppCreated: created => {
      created.ontoolresult = (result: ResultEnvelope) => {
        try { setData(readStructured<OrdersResult>(result)); setError(null); }
        catch (cause) { setError(messageFor(cause)); }
      };
    },
  });
  useHostStyles(app, app?.getHostContext());

  if (connectionError) return <main style={styles.page}><StateMessage error>{connectionError.message}</StateMessage></main>;
  if (!isConnected || !data) return <main style={styles.page}><StateMessage>{error ?? "Loading orders…"}</StateMessage></main>;
  if (error) return <main style={styles.page}><StateMessage error>{error}</StateMessage></main>;

  return <main style={styles.page} aria-label="Stockroom orders">
    <h2 style={{ margin: "0 0 4px", fontSize: 18 }}>Orders</h2>
    <p style={styles.muted}>{data.orders.length} order{data.orders.length === 1 ? "" : "s"} in this page</p>
    {data.orders.length === 0 ? <StateMessage>No orders matched this request.</StateMessage> : <div style={styles.card}>
      <table style={styles.table}><caption style={{ textAlign: "left", paddingBottom: 8 }}>Sales orders</caption><thead><tr>
        {["Order ID", "Sold on", "Customer", "Revenue (PKR)", "Item count"].map(label => <th key={label} scope="col" style={styles.cell}>{label}</th>)}
      </tr></thead><tbody>{data.orders.map(order => <tr key={order.orderId}>
        <td style={styles.cell}>{order.orderId}</td><td style={styles.cell}>{order.soldOn}</td><td style={styles.cell}>{order.customerName} <span style={styles.muted}>({order.customerId})</span></td><td style={styles.cell}>{order.revenue}</td><td style={styles.cell}>{order.itemCount}</td>
      </tr>)}</tbody></table>
    </div>}
    {data.nextCursor ? <StateMessage>More orders are available; ask Stockroom for the next page.</StateMessage> : null}
  </main>;
}

createRoot(document.getElementById("root")!).render(<OrdersTable />);
