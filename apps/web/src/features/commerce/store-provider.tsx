"use client";

import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";
import { addDays, lagosToday } from "@/features/providers/api";
import { env } from "@/lib/env";

/**
 * In-memory preview state for commerce, records and account screens.
 * Nothing is persisted or sent anywhere; it resets on reload. Each slice will be replaced by
 * its API module (orders, payments, records, family, support) as the backend lands.
 */

export interface CartLine { productId: string; qty: number; rental?: boolean }
export type OrderStatus = "awaiting_prescription" | "pharmacist_review" | "processing" | "out_for_delivery" | "delivered" | "cancelled";
export interface Order {
  id: string;
  lines: CartLine[];
  createdAt: string;
  fulfilment: "delivery" | "pickup";
  status: OrderStatus;
  totalKobo: number;
  substitution?: { from: string; to: string; decided?: "approved" | "declined" };
}
export interface ServiceBooking { id: string; serviceId: string; date: string; time: string; mode: "center" | "home" | "video"; status: "upcoming" | "completed" | "cancelled"; totalKobo: number }
export interface WalletTxn { id: string; date: string; label: string; amountKobo: number; kind: "topup" | "payment" | "refund" | "credit"; status: "completed" | "pending" }
export interface Dependant { id: string; name: string; relationship: string; dateOfBirth: string; canBook: boolean; canViewRecords: boolean }
export interface ShareGrant { id: string; recipient: string; scope: string; expires: string }
export interface UploadedDoc { id: string; name: string; category: string; date: string }
export interface Ticket { id: string; subject: string; status: "open" | "awaiting_you" | "resolved"; updated: string; messages: { from: "you" | "support"; text: string }[] }

interface StoreValue {
  cart: CartLine[];
  addToCart: (productId: string, rental?: boolean) => void;
  setQty: (productId: string, qty: number) => void;
  clearCart: () => void;
  orders: Order[];
  placeOrder: (order: Omit<Order, "id" | "createdAt">) => Order;
  decideSubstitution: (orderId: string, decided: "approved" | "declined") => void;
  serviceBookings: ServiceBooking[];
  bookService: (booking: Omit<ServiceBooking, "id" | "status">) => ServiceBooking;
  cancelService: (id: string) => void;
  wallet: WalletTxn[];
  topUp: (amountKobo: number) => void;
  dependants: Dependant[];
  saveDependant: (dependant: Omit<Dependant, "id"> & { id?: string }) => void;
  removeDependant: (id: string) => void;
  grants: ShareGrant[];
  addGrant: (grant: Omit<ShareGrant, "id">) => void;
  revokeGrant: (id: string) => void;
  documents: UploadedDoc[];
  addDocument: (doc: Omit<UploadedDoc, "id">) => void;
  tickets: Ticket[];
  openTicket: (subject: string, text: string) => Ticket;
  replyTicket: (id: string, text: string) => void;
}

const StoreContext = createContext<StoreValue | null>(null);
const id = () => crypto.randomUUID().slice(0, 8);

function seed() {
  const today = lagosToday();
  if (!env.demoMode) {
    return { orders: [], serviceBookings: [], wallet: [], dependants: [], grants: [], documents: [], tickets: [] };
  }
  return {
    orders: [
      { id: "HA-1042", lines: [{ productId: "m4", qty: 1 }, { productId: "m1", qty: 2 }], createdAt: addDays(today, -1), fulfilment: "delivery", status: "pharmacist_review", totalKobo: 560000, substitution: { from: "m4", to: "Amoxicillin 500 mg capsules (alternative brand)" } },
      { id: "HA-1031", lines: [{ productId: "e1", qty: 1 }], createdAt: addDays(today, -9), fulfilment: "delivery", status: "delivered", totalKobo: 2650000 },
    ] as Order[],
    serviceBookings: [{ id: "sb-1", serviceId: "s5", date: addDays(today, 4), time: "08:00", mode: "home", status: "upcoming", totalKobo: 3800000 }] as ServiceBooking[],
    wallet: [
      { id: "w1", date: addDays(today, -2), label: "Wallet top-up", amountKobo: 2000000, kind: "topup", status: "completed" },
      { id: "w2", date: addDays(today, -9), label: "Order HA-1031", amountKobo: -2650000, kind: "payment", status: "completed" },
      { id: "w3", date: addDays(today, -12), label: "Refund · cancelled consult", amountKobo: 1500000, kind: "refund", status: "completed" },
      { id: "w4", date: addDays(today, -1), label: "Refund · order HA-1040", amountKobo: 120000, kind: "refund", status: "pending" },
      { id: "w5", date: addDays(today, -20), label: "Welcome credit", amountKobo: 500000, kind: "credit", status: "completed" },
    ] as WalletTxn[],
    dependants: [
      { id: "d1", name: "Chidi Demo", relationship: "Son", dateOfBirth: "2018-03-14", canBook: true, canViewRecords: true },
      { id: "d2", name: "Ngozi Demo", relationship: "Mother", dateOfBirth: "1956-09-02", canBook: true, canViewRecords: false },
    ] as Dependant[],
    grants: [{ id: "g1", recipient: "Dr. Adaeze Okonkwo", scope: "Results & prescriptions", expires: addDays(today, 6) }] as ShareGrant[],
    documents: [{ id: "doc1", name: "Discharge summary.pdf", category: "Hospital letter", date: addDays(today, -40) }] as UploadedDoc[],
    tickets: [
      { id: "T-208", subject: "Refund for order HA-1040", status: "awaiting_you", updated: addDays(today, -1), messages: [{ from: "you", text: "One item was missing from my order." }, { from: "support", text: "Sorry about that. We've started a refund for the missing item. Can you confirm which item it was?" }] },
    ] as Ticket[],
  };
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [initial] = useState(seed);
  const [cart, setCart] = useState<CartLine[]>([]);
  const [orders, setOrders] = useState(initial.orders);
  const [serviceBookings, setServiceBookings] = useState(initial.serviceBookings);
  const [wallet, setWallet] = useState(initial.wallet);
  const [dependants, setDependants] = useState(initial.dependants);
  const [grants, setGrants] = useState(initial.grants);
  const [documents, setDocuments] = useState(initial.documents);
  const [tickets, setTickets] = useState(initial.tickets);

  const addToCart = useCallback((productId: string, rental?: boolean) => {
    setCart((current) => {
      const existing = current.find((line) => line.productId === productId);
      if (existing) return current.map((line) => (line.productId === productId ? { ...line, qty: line.qty + 1, rental } : line));
      return [...current, { productId, qty: 1, rental }];
    });
  }, []);
  const setQty = useCallback((productId: string, qty: number) => {
    setCart((current) => (qty <= 0 ? current.filter((line) => line.productId !== productId) : current.map((line) => (line.productId === productId ? { ...line, qty } : line))));
  }, []);
  const clearCart = useCallback(() => setCart([]), []);

  const placeOrder = useCallback((input: Omit<Order, "id" | "createdAt">) => {
    const order: Order = { ...input, id: `HA-${Math.floor(1100 + Math.random() * 800)}`, createdAt: lagosToday() };
    setOrders((current) => [order, ...current]);
    return order;
  }, []);
  const decideSubstitution = useCallback((orderId: string, decided: "approved" | "declined") => {
    setOrders((current) => current.map((order) => (order.id === orderId && order.substitution ? { ...order, substitution: { ...order.substitution, decided } } : order)));
  }, []);

  const bookService = useCallback((input: Omit<ServiceBooking, "id" | "status">) => {
    const booking: ServiceBooking = { ...input, id: id(), status: "upcoming" };
    setServiceBookings((current) => [booking, ...current]);
    return booking;
  }, []);
  const cancelService = useCallback((bookingId: string) => {
    setServiceBookings((current) => current.map((item) => (item.id === bookingId ? { ...item, status: "cancelled" } : item)));
  }, []);

  const topUp = useCallback((amountKobo: number) => {
    setWallet((current) => [{ id: id(), date: lagosToday(), label: "Wallet top-up (preview)", amountKobo, kind: "topup", status: "completed" }, ...current]);
  }, []);

  const saveDependant = useCallback((input: Omit<Dependant, "id"> & { id?: string }) => {
    setDependants((current) =>
      input.id ? current.map((item) => (item.id === input.id ? { ...item, ...input, id: item.id } : item)) : [...current, { ...input, id: id() }],
    );
  }, []);
  const removeDependant = useCallback((dependantId: string) => setDependants((current) => current.filter((item) => item.id !== dependantId)), []);

  const addGrant = useCallback((grant: Omit<ShareGrant, "id">) => setGrants((current) => [{ ...grant, id: id() }, ...current]), []);
  const revokeGrant = useCallback((grantId: string) => setGrants((current) => current.filter((item) => item.id !== grantId)), []);
  const addDocument = useCallback((doc: Omit<UploadedDoc, "id">) => setDocuments((current) => [{ ...doc, id: id() }, ...current]), []);

  const openTicket = useCallback((subject: string, text: string) => {
    const ticket: Ticket = { id: `T-${Math.floor(300 + Math.random() * 600)}`, subject, status: "open", updated: lagosToday(), messages: [{ from: "you", text }] };
    setTickets((current) => [ticket, ...current]);
    return ticket;
  }, []);
  const replyTicket = useCallback((ticketId: string, text: string) => {
    setTickets((current) =>
      current.map((ticket) => (ticket.id === ticketId ? { ...ticket, status: "open", updated: lagosToday(), messages: [...ticket.messages, { from: "you", text }] } : ticket)),
    );
  }, []);

  const value = useMemo<StoreValue>(
    () => ({ cart, addToCart, setQty, clearCart, orders, placeOrder, decideSubstitution, serviceBookings, bookService, cancelService, wallet, topUp, dependants, saveDependant, removeDependant, grants, addGrant, revokeGrant, documents, addDocument, tickets, openTicket, replyTicket }),
    [cart, addToCart, setQty, clearCart, orders, placeOrder, decideSubstitution, serviceBookings, bookService, cancelService, wallet, topUp, dependants, saveDependant, removeDependant, grants, addGrant, revokeGrant, documents, addDocument, tickets, openTicket, replyTicket],
  );
  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore(): StoreValue {
  const value = useContext(StoreContext);
  if (!value) throw new Error("useStore must be used inside <StoreProvider>");
  return value;
}
