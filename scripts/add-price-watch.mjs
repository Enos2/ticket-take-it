// ==========================================
// FILE: scripts/add-price-watch.mjs
// PURPOSE: Run once: connects the ticket change record, and fixes a timing problem in the email verification test.
// ==========================================
import { readFileSync, writeFileSync } from "node:fs";

function swap(file, from, to, marker) {
  const text = readFileSync(file, "utf8").replace(/\r\n/g, "\n");
  if (text.includes(marker)) return console.log(`Already done: ${file}`);
  if (!text.includes(from)) throw new Error(`Could not find the expected code in ${file}.`);
  writeFileSync(file, text.replace(from, () => to));
  console.log(`Updated: ${file}`);
}

const index = "backend/src/routes/index.ts";
swap(
  index,
  'router.use("/events", eventsRoutes);\n',
  'router.patch("/events/:eventId/tickets/:ticketId", watchTicketChanges); // records price and quantity changes\nrouter.use("/events", eventsRoutes);\n',
  "watchTicketChanges); //"
);
swap(index, 'import ordersRoutes', 'import { watchTicketChanges } from "../modules/tickets/priceWatch";\nimport ordersRoutes', "import { watchTicketChanges }");

// Registering sends a verification email in the background, which can replace the token the test just made.
swap(
  "backend/tests/auth.test.ts",
  '    const userId = reg.body.data.user.id as string;\n    const token = await makeEmailToken(userId, "VERIFY_EMAIL");',
  '    const userId = reg.body.data.user.id as string;\n    await new Promise((resolve) => setTimeout(resolve, 500)); // let the background email finish\n    const token = await makeEmailToken(userId, "VERIFY_EMAIL");',
  "let the background email finish"
);
// ==========================================
// END OF FILE: scripts/add-price-watch.mjs
// ==========================================