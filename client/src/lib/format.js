/** Format an amount of money with thousands separators, e.g. ₦12,500.00 */
export const formatMoney = (value, symbol = '₦') => {
  const n = Number(value) || 0;
  return `${symbol}${n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
};
