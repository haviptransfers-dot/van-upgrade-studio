export const paymentPolicy = {
  transferDepositPercent: 20,
  tourDepositPercent: 10,
} as const;

export function depositAmount(totalEuro: number, service: "transfer" | "tour") {
  if (!Number.isFinite(totalEuro) || totalEuro < 0) throw new Error("Invalid booking total");
  const percent = service === "transfer" ? paymentPolicy.transferDepositPercent : paymentPolicy.tourDepositPercent;
  return Math.round(totalEuro * percent) / 100;
}