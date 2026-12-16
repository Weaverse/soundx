"use client";

import { useTranslation } from "@weaverse/hydrogen/next";
import { useState } from "react";
import { cartMoney } from "@/app/cart/cart-money";
import { Icon } from "@/components/icon";
import { BUTTON_INTERACTION } from "@/components/ui/button";
import { cn } from "@/lib/cn";
import {
  useCart,
  useGiftCardUpdates,
} from "@/lib/storefront/shopify/cart-client";

export function CartGiftCards() {
  let { t } = useTranslation();
  let cards = useCart((state) => state.data.appliedGiftCards);
  if (!cards?.length) return null;

  return (
    <ul aria-label={t("cart.appliedGiftCards")} className="grid gap-2 text-sm">
      {cards.map(({ id, lastCharacters, amountUsed }) => (
        <GiftCardRow
          key={id}
          id={id}
          digits={lastCharacters}
          amount={cartMoney(amountUsed) ?? t("cart.discountAmountUnavailable")}
        />
      ))}
    </ul>
  );
}

function GiftCardRow({
  id,
  digits,
  amount,
}: {
  id: string;
  digits: string;
  amount: string;
}) {
  let { t } = useTranslation();
  let { pending, update } = useGiftCardUpdates();
  let [failed, setFailed] = useState(false);

  return (
    <li className="grid gap-1">
      <div className="flex min-w-0 items-center gap-2 rounded-sm bg-surface-subtle px-3 py-1">
        <Icon name="gift" size={16} className="text-text-subtle" />
        <span className="min-w-0 flex-1 wrap-anywhere">•••• {digits}</span>
        <span>{amount}</span>
        <button
          type="button"
          aria-label={t("cart.removeGiftCard", { digits })}
          disabled={pending}
          className={cn(
            "grid size-8 shrink-0 place-items-center rounded-sm enabled:cursor-pointer disabled:opacity-50",
            BUTTON_INTERACTION,
          )}
          onClick={async () => {
            setFailed(false);
            if (!(await update({ intent: "remove", id }))) setFailed(true);
          }}
        >
          <Icon name="x" size={16} />
        </button>
      </div>
      {failed && <p role="alert">{t("cart.removeGiftCardError")}</p>}
    </li>
  );
}
