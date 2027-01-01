// ==========================================
// FILE: scripts/add-event-extras.mjs
// PURPOSE: Run once: adds the manager, sponsor, guide and document tables to the Prisma schema and writes the migration.
// ==========================================
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";

const schemaFile = "backend/prisma/schema.prisma";
let schema = readFileSync(schemaFile, "utf8").replace(/\r\n/g, "\n");
if (schema.includes("model EventDocument")) {
  console.log("Already added. Nothing to do.");
  process.exit(0);
}
const start = "\nmodel Event {\n";
if (!schema.includes(start)) throw new Error("Could not find model Event in the schema");

const one = "event Event @relation(fields: [eventId], references: [id], onDelete: Cascade)";
schema = schema.replace(start, `${start}  contact   EventContact?\n  guide     EventGuide?\n  sponsors  EventSponsor[]\n  documents EventDocument[]\n`);
schema += `
model EventContact {
  eventId String @id
  ${one}
  name    String
  role    String
  phone   String
  email   String
}

model EventGuide {
  eventId    String @id
  ${one}
  lineup     String
  goodToKnow String
}

model EventSponsor {
  id        String   @id @default(cuid())
  eventId   String
  ${one}
  name      String
  website   String?
  logoUrl   String?
  createdAt DateTime @default(now())

  @@index([eventId])
}

model EventDocument {
  id        String   @id @default(cuid())
  eventId   String
  ${one}
  label     String
  fileName  String
  mimeType  String
  size      Int
  data      Bytes
  status    String   @default("PENDING")
  note      String?
  createdAt DateTime @default(now())

  @@index([eventId])
}
`;

const table = (name, columns, key) =>
  `CREATE TABLE "${name}" (\n  ${columns.join(",\n  ")},\n  CONSTRAINT "${name}_pkey" PRIMARY KEY ("${key}")\n);\n` +
  `ALTER TABLE "${name}" ADD CONSTRAINT "${name}_eventId_fkey" FOREIGN KEY ("eventId") REFERENCES "Event"("id") ON DELETE CASCADE ON UPDATE CASCADE;\n` +
  (key === "id" ? `CREATE INDEX "${name}_eventId_idx" ON "${name}"("eventId");\n` : "");
const text = (name) => `"${name}" TEXT NOT NULL`;
const created = `"createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP`;

const sql = [
  table("EventContact", ["eventId", "name", "role", "phone", "email"].map(text), "eventId"),
  table("EventGuide", ["eventId", "lineup", "goodToKnow"].map(text), "eventId"),
  table("EventSponsor", [text("id"), text("eventId"), text("name"), `"website" TEXT`, `"logoUrl" TEXT`, created], "id"),
  table(
    "EventDocument",
    [...["id", "eventId", "label", "fileName", "mimeType"].map(text), `"size" INTEGER NOT NULL`, `"data" BYTEA NOT NULL`, `"status" TEXT NOT NULL DEFAULT 'PENDING'`, `"note" TEXT`, created],
    "id"
  ),
].join("\n");

const folder = "backend/prisma/migrations/20270101120000_event_extras";
mkdirSync(folder, { recursive: true });
writeFileSync(`${folder}/migration.sql`, sql);
writeFileSync(schemaFile, schema);
console.log("Schema updated and migration written.");
// ==========================================
// END OF FILE: scripts/add-event-extras.mjs
// ==========================================