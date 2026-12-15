// ==========================================
// FILE: backend/src/modules/waitlist/waitlist.rules.ts
// PURPOSE: Pure rule for who gets told when tickets come back.
// ==========================================

export interface WaitingPerson {
  id: string;
  quantity: number;
}

// People are served in the order they joined. Each one told uses up part of the room, so we never tell more people
// than there are tickets. Someone whose request is too big for what is left is skipped, and the next person who fits is told.
export function planNotifications(inLine: WaitingPerson[], room: number): string[] {
  const told: string[] = [];
  let left = room;
  for (const person of inLine) {
    if (left <= 0) break;
    if (person.quantity <= left) {
      told.push(person.id);
      left -= person.quantity;
    }
  }
  return told;
}
// ==========================================
// END OF FILE: backend/src/modules/waitlist/waitlist.rules.ts
// ==========================================