export function calculateVAT(
  amount: number,
  vatIncluded: boolean
): { vatAmount: number; totalAmount: number } {
  if (!vatIncluded) {
    return { vatAmount: 0, totalAmount: amount };
  }
  const vatAmount = Math.round(amount * 0.07 * 100) / 100;
  const totalAmount = amount + vatAmount;
  return { vatAmount, totalAmount };
}
