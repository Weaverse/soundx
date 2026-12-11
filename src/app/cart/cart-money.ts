import { formatMoney, type MoneyV2 } from "@shopify/hydrogen";

export function cartMoney(money: MoneyV2 | undefined | null) {
  return money ? formatMoney(money, { locale: "en-US" }).toString() : null;
}

export function compareAtPrice(price?: MoneyV2, compareAt?: MoneyV2 | null) {
  if (!price || !compareAt || price.currencyCode !== compareAt.currencyCode)
    return null;

  let amount = Number(price.amount);
  let previous = Number(compareAt.amount);
  return price.amount.trim() &&
    compareAt.amount.trim() &&
    Number.isFinite(amount) &&
    Number.isFinite(previous) &&
    previous > amount
    ? cartMoney(compareAt)
    : null;
}

export function cartDiscountMoney(money: MoneyV2 | undefined | null) {
  // Format a Shopify allocation as a deduction without recomputing the amount.
  if (!money || !/^-?\d+(?:\.\d+)?$/.test(money.amount)) return null;

  return cartMoney({
    ...money,
    amount: Number(money.amount) > 0 ? `-${money.amount}` : money.amount,
  });
}
