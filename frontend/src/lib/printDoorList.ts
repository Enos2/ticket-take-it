// ==========================================
// FILE: frontend/src/lib/printDoorList.ts
// PURPOSE: Opens a clean, printable list of ticket holders with a tick box for each.
// ==========================================
import type { Attendee } from "./types";

// Returns false if the browser blocked the new window.
export function printDoorList(eventTitle: string, attendees: Attendee[]): boolean {
  const win = window.open("", "_blank");
  if (!win) return false;
  const doc = win.document;

  // Text is set with textContent, so a name can never run as code.
  const add = (parent: Node, tag: string, text = "") => {
    const el = doc.createElement(tag);
    el.textContent = text;
    parent.appendChild(el);
    return el;
  };

  doc.title = `${eventTitle} door list`;
  add(doc.head, "style", "body{font:13px system-ui;color:#000}table{width:100%;border-collapse:collapse}th,td{border:1px solid #999;padding:6px;text-align:left}tr{break-inside:avoid}");
  add(doc.body, "h2", eventTitle);

  const valid = attendees.filter((a) => a.status !== "VOID").sort((a, b) => a.user.fullName.localeCompare(b.user.fullName));
  add(doc.body, "p", `${valid.length} tickets. Printed ${new Date().toLocaleString()}.`);

  const table = add(doc.body, "table");
  const head = add(add(table, "thead"), "tr");
  for (const label of ["In", "Name", "Ticket", "Order"]) add(head, "th", label);

  const body = add(table, "tbody");
  for (const a of valid) {
    const row = add(body, "tr");
    for (const value of [a.status === "USED" ? "✓" : "☐", a.user.fullName, a.ticketType.name, a.order.reference]) add(row, "td", value);
  }

  win.focus();
  win.print();
  return true;
}
// ==========================================
// END OF FILE: frontend/src/lib/printDoorList.ts
// ==========================================