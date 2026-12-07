import { describe, expect, it } from "vitest";
import { depositAmount, paymentPolicy } from "../../supabase/functions/chat/payment-policy";

describe("owner-confirmed payment-link deposits", () => {
  it("charges 20% of the total for transfers", () => {
    expect(paymentPolicy.transferDepositPercent).toBe(20);
    expect(depositAmount(85, "transfer")).toBe(17);
    expect(depositAmount(120, "transfer")).toBe(24);
  });
  it("charges 10% of the total for private tours/day trips", () => {
    expect(paymentPolicy.tourDepositPercent).toBe(10);
    expect(depositAmount(500, "tour")).toBe(50);
    expect(depositAmount(800, "tour")).toBe(80);
  });
});