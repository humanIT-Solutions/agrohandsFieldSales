import { describe, it, expect } from "vitest";
import { sampleBootstrap } from "@/data/sample";
import {
  openBills, customerRows, dashboard, allocateOldestFirst,
  schemeStanding, routeFor, daySummary, orderTotals, lineAmounts,
} from "@/data/logic";
import { isoDay, parseDay, round2 } from "@/lib/format";

const freshState = () => ({
  ready: true, mode: "sample", erp: sampleBootstrap(isoDay()),
  day: null, visits: [], orders: [], receipts: [], locations: {}, routes: {}, outbox: [], sentRefs: {},
});

describe("Field Sales domain logic", () => {
  const today = isoDay();

  it("openBills returns only unpaid bills, oldest first", () => {
    const bills = openBills(freshState(), today);
    expect(bills.length).toBeGreaterThan(0);
    for (const b of bills) expect(b.left).toBeGreaterThan(0.005);
    const dates = bills.map((b) => b.date);
    expect([...dates].sort()).toEqual(dates); // already ascending by date
  });

  it("customerRows totals each shop's dues and lateness", () => {
    const rows = customerRows(freshState(), today);
    const c01 = rows.find((r) => r.id === "C01");
    expect(c01).toBeTruthy();
    expect(c01.due).toBeGreaterThan(0);
    expect(c01.billCount).toBeGreaterThanOrEqual(1);
  });

  it("dashboard sums dues and builds sales/collection targets", () => {
    const b = dashboard(freshState(), today);
    expect(b.customers).toBe(sampleBootstrap(today).customers.length);
    expect(b.due).toBeGreaterThan(0);
    expect(b.sales.goal).toBe(800000);
    expect(b.sales.pct).toBeGreaterThanOrEqual(0);
    expect(b.daysLeft).toBeGreaterThan(0);
  });

  it("allocateOldestFirst settles oldest bills then leaves an advance", () => {
    const bills = openBills(freshState(), today, "C01");
    const total = bills.reduce((s, x) => s + x.left, 0);
    const { allocations, advance } = allocateOldestFirst(bills, total + 5000);
    expect(round2(allocations.reduce((s, a) => s + a.amount, 0))).toBe(round2(total));
    expect(advance).toBe(5000);
    expect(allocations[0].billId).toBe(bills[0].id); // oldest first
  });

  it("schemeStanding: free-goods earns and reports the next step", () => {
    const s = schemeStanding({ type: "free_goods", buy: 10, free: 1 }, 44);
    expect(s.earned).toBe(4);
    expect(s.more).toBe(6); // 44 % 10 = 4 → 6 more for the next free
  });

  it("orderTotals adds GST per line", () => {
    const item = { price: 100, gst: 5 };
    expect(lineAmounts(item, 2)).toEqual({ beforeTax: 200, tax: 10, total: 210 });
    expect(orderTotals([{ item, qty: 2 }]).total).toBe(210);
  });

  it("routeFor prefers the phone's route over the ERP's", () => {
    const state = freshState();
    const wd = parseDay(today).getDay();
    state.routes[wd] = ["C05", "C06"];
    expect(routeFor(state, wd)).toEqual(["C05", "C06"]);
  });

  it("daySummary reflects a started day with one visit", () => {
    const state = freshState();
    state.day = { ref: "d1", date: today, startedAt: Date.now(), start: { lat: 12.3, lng: 76.2 }, endedAt: null, end: null };
    state.visits = [{ ref: "v1", customerId: "C01", date: today, inAt: Date.now(), in: { lat: 12.3, lng: 76.2 }, outAt: null }];
    const s = daySummary(state, today);
    expect(s.day).toBeTruthy();
    expect(s.visits.length).toBe(1);
    expect(s.open?.customerId).toBe("C01");
  });
});
