// ==========================================
// FILE: frontend/src/lib/nodeText.ts
// PURPOSE: Reads the plain words inside React content, so it can be searched.
// ==========================================
import { isValidElement } from "react";
import type { ReactNode } from "react";

export function nodeText(node: ReactNode): string {
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(nodeText).join("");
  if (isValidElement<{ children?: ReactNode }>(node)) return ` ${nodeText(node.props.children)} `;
  return "";
}
// ==========================================
// END OF FILE: frontend/src/lib/nodeText.ts
// ==========================================