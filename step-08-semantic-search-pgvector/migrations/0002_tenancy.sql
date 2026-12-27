create table "tenant_config" (
  "organizationId" text not null primary key references "organization" ("id") on delete cascade,
  "tier" text not null default 'shared' check ("tier" in ('shared','enterprise')),
  "databaseBinding" text not null default 'HYPERDRIVE',
  "createdAt" date not null
);
