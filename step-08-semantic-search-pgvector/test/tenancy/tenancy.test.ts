import { expect, it } from "vitest";
import { tenantDatabaseBinding, tenantKey, tenantObjectName, type TenantContext } from "../../src/tenant";

const shared: TenantContext = { orgId: "company-a", userId: "user-a", role: "admin", tier: "shared" };
const enterprise: TenantContext = { orgId: "company-b", userId: "user-b", role: "member", tier: "enterprise" };

it("keeps tenant-derived names and database bindings isolated", () => {
  expect(tenantKey(shared, "settings")).toBe("org:company-a:settings");
  expect(tenantObjectName(shared)).toBe("org:company-a:state");
  expect(tenantKey(enterprise, "settings")).toBe("org:company-b:settings");
  expect(tenantKey(shared, "settings")).not.toBe(tenantKey(enterprise, "settings"));
  expect(tenantDatabaseBinding(shared)).toBe("HYPERDRIVE");
  expect(tenantDatabaseBinding(enterprise)).toBe("ENTERPRISE_HYPERDRIVE");
});

it("rejects unsafe tenant name parts instead of allowing a cross-tenant key", () => {
  expect(() => tenantKey(shared, "company-b/secret")).toThrow("Invalid tenant name part");
});
