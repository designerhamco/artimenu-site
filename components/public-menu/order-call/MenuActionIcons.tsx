import { ConciergeBell, ShoppingCart } from "lucide-react";
import type { SVGProps } from "react";

/** Customer staff calls use a service bell; site notification bells remain separate. */
export const StaffCallIcon = ConciergeBell;
/** "fine" is the same cart with a thinner stroke for Dining (2026-12-04: the document glyph did not read as a cart). */
export type MenuOrderIconVariant = "cart" | "fine";

export function MenuOrderIcon({ variant = "cart", purpose = "add", ...props }: SVGProps<SVGSVGElement> & { variant?: MenuOrderIconVariant; purpose?: "add" | "view" }) {
  if (variant === "cart") return <ShoppingCart aria-hidden="true" strokeWidth={1.8} {...props} />;
  return <ShoppingCart aria-hidden="true" strokeWidth={1.5} data-menu-order-icon="fine" data-menu-order-purpose={purpose} {...props} />;
}
