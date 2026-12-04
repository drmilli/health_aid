"use client";

import { CartButton } from "./visuals";
import { useStore } from "./store-provider";

export function LiveCartButton() {
  const { cart } = useStore();
  return <CartButton count={cart.reduce((sum, line) => sum + line.qty, 0)} />;
}
