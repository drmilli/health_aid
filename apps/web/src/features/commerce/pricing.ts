import { productById } from "./catalog";
import type { CartLine } from "./store-provider";

/** Sample fees for the preview; real values come from partner pricing and the payments module. */
export const DELIVERY_FEE_KOBO = 150000;
export const SERVICE_FEE_KOBO = 50000;

export function linePrice(line: CartLine): number {
  const product = productById(line.productId);
  if (!product) return 0;
  const unit = line.rental && product.rentalPerMonthKobo ? product.rentalPerMonthKobo : product.priceKobo;
  return unit * line.qty;
}

export function cartTotals(lines: CartLine[], fulfilment: "delivery" | "pickup") {
  const subtotal = lines.reduce((sum, line) => sum + linePrice(line), 0);
  const delivery = fulfilment === "delivery" && lines.length ? DELIVERY_FEE_KOBO : 0;
  const service = lines.length ? SERVICE_FEE_KOBO : 0;
  return { subtotal, delivery, service, total: subtotal + delivery + service };
}
