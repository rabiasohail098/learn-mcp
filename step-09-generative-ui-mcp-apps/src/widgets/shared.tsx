import type { AppToolResult } from "@modelcontextprotocol/ext-apps";

export type ResultEnvelope = AppToolResult;

export function readStructured<T>(result: ResultEnvelope): T {
  if (result.structuredContent && typeof result.structuredContent === "object") {
    return result.structuredContent as T;
  }
  const text = result.content?.find(block => block.type === "text")?.text ?? "";
  const start = text.indexOf("{");
  if (start < 0) throw new Error("The server returned no structured data.");
  return JSON.parse(text.slice(start)) as T;
}

export function messageFor(error: unknown) {
  return error instanceof Error ? error.message : "The widget could not read the server response.";
}

export const styles = {
  page: { fontFamily: "var(--font-family, system-ui, sans-serif)", color: "var(--color-text-primary, inherit)", padding: 12, lineHeight: 1.4 } as const,
  muted: { color: "var(--color-text-secondary, #6b7280)", fontSize: 13 } as const,
  error: { color: "var(--color-text-danger, #b42318)", fontSize: 13 } as const,
  card: { border: "1px solid var(--color-border-primary, #d1d5db)", borderRadius: 8, padding: 12, overflowX: "auto" as const } as const,
  table: { borderCollapse: "collapse" as const, width: "100%", minWidth: 480, fontSize: 13 } as const,
  cell: { borderBottom: "1px solid var(--color-border-secondary, #e5e7eb)", padding: "7px 8px", textAlign: "left" as const } as const,
};

export function StateMessage({ children, error = false }: { children: React.ReactNode; error?: boolean }) {
  return <p style={error ? styles.error : styles.muted} role={error ? "alert" : undefined}>{children}</p>;
}
