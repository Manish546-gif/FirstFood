import { sqliteTable, text, integer, index } from "drizzle-orm/sqlite-core";
export const records = sqliteTable(
  "records",
  {
    id: text("id").primaryKey(),
    kind: text("kind").notNull(),
    payload: text("payload").notNull(),
    rev: integer("rev").notNull().default(1),
    created: text("created").notNull(),
    updated: text("updated").notNull(),
  },
  (t) => [index("records_by_kind").on(t.kind, t.created)],
);
export const limits = sqliteTable("limits", {
  key: text("key").primaryKey(),
  hits: integer("hits").notNull(),
  expires: integer("expires").notNull(),
});
