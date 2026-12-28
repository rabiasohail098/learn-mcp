import { FormEvent, useState } from "react";
import { createRoot } from "react-dom/client";
import { useApp, useHostStyles } from "@modelcontextprotocol/ext-apps/react";
import { messageFor, readStructured, StateMessage, styles, type ResultEnvelope } from "./shared";

type CreatedOrder = { orderId: string; soldOn: string; customerId: string; total: string; items: Array<{ sku: string; quantity: string; unitPrice: string }> };

function OrderForm() {
  const [orderedOn, setOrderedOn] = useState(new Date().toISOString().slice(0, 10));
  const [customerId, setCustomerId] = useState("");
  const [sku, setSku] = useState("");
  const [quantity, setQuantity] = useState("1");
  const [result, setResult] = useState<CreatedOrder | null>(null);
  const [status, setStatus] = useState<string | null>(null);
  const { app, isConnected, error: connectionError } = useApp({
    appInfo: { name: "Stockroom Order Form", version: "0.1.0" },
    capabilities: {},
    onAppCreated: created => {
      created.ontoolresult = (toolResult: ResultEnvelope) => {
        try { setResult(readStructured<CreatedOrder>(toolResult)); setStatus(null); }
        catch (cause) { setStatus(messageFor(cause)); }
      };
    },
  });
  useHostStyles(app, app?.getHostContext());

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!app) return;
    setStatus("Creating order…"); setResult(null);
    try {
      const response = await app.callServerTool({ name: "create_order", arguments: { orderedOn, customerId, items: [{ sku, quantity: Number(quantity) }] } });
      setResult(readStructured<CreatedOrder>(response)); setStatus(null);
    } catch (cause) { setStatus(messageFor(cause)); }
  }

  if (connectionError) return <main style={styles.page}><StateMessage error>{connectionError.message}</StateMessage></main>;
  return <main style={styles.page} aria-label="Stockroom order form">
    <h2 style={{ margin: "0 0 4px", fontSize: 18 }}>Create an order</h2>
    <StateMessage>Review the details, then submit. Stockroom checks the customer, catalog and tenant before writing.</StateMessage>
    <form onSubmit={submit} style={{ display: "grid", gap: 10, maxWidth: 420 }}>
      <label>Order date<input required type="date" value={orderedOn} onChange={event => setOrderedOn(event.target.value)} style={{ display: "block", width: "100%" }} /></label>
      <label>Customer ID<input required value={customerId} onChange={event => setCustomerId(event.target.value)} placeholder="C1" style={{ display: "block", width: "100%" }} /></label>
      <label>SKU<input required value={sku} onChange={event => setSku(event.target.value)} placeholder="R1" style={{ display: "block", width: "100%" }} /></label>
      <label>Quantity<input required min="1" type="number" value={quantity} onChange={event => setQuantity(event.target.value)} style={{ display: "block", width: "100%" }} /></label>
      <button type="submit" disabled={!isConnected || !customerId || !sku || Number(quantity) < 1}>Create order</button>
    </form>
    {status ? <StateMessage error={status !== "Creating order…"}>{status}</StateMessage> : null}
    {result ? <div style={{ ...styles.card, marginTop: 12 }} role="status"><strong>Order {result.orderId} created</strong><div style={styles.muted}>{result.soldOn} · {result.customerId} · {result.total} PKR</div></div> : null}
  </main>;
}

createRoot(document.getElementById("root")!).render(<OrderForm />);
