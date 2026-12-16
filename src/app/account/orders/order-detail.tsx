import { formatMoney } from "@shopify/hydrogen";
import { Icon } from "@/components/icon";
import { storefrontImageUrl } from "@/lib/storefront/image";
import type { AccountOrder } from "@/lib/storefront/shopify/customer-account-order";
import { AccountCopy } from "../account-copy";
import { httpsUrl, orderDate } from "../order-display";

type Line = AccountOrder["lineItems"]["nodes"][number];
type Money = AccountOrder["totalPrice"];
type SummaryProps = { order: AccountOrder; savings: Money | null };

function money(value: Money) {
  return formatMoney(value, { locale: "en-US" }).toString();
}

function Discounts({ line }: { line: Line }) {
  if (!line.discountAllocations?.length) return null;
  return (
    <ul className="account-line-discounts">
      {line.discountAllocations.map((allocation, index) => {
        let application = allocation?.discountApplication;
        let amount = allocation?.allocatedAmount;
        if (!application || !amount) return null;
        let label =
          application.__typename === "DiscountCodeApplication"
            ? application.code
            : application.title;
        return (
          // biome-ignore lint/suspicious/noArrayIndexKey: recorded allocations have no ID and never reorder.
          <li key={index}>
            <Icon name="ticket" size={16} />
            <span>
              {label} (-{money(amount)})
            </span>
          </li>
        );
      })}
    </ul>
  );
}

function OrderLine({ line }: { line: Line }) {
  let image = httpsUrl(line.image?.url);
  let current = line.currentTotalPrice ?? line.totalPrice;
  let original = line.totalPrice;
  return (
    <li className="account-detail-line">
      <div className="account-thumbnail">
        {image ? (
          // biome-ignore lint/performance/noImgElement: load Shopify images directly without proxying private order data.
          <img
            src={storefrontImageUrl(image, 240)}
            width={120}
            height={120}
            alt={line.image?.altText ?? ""}
            referrerPolicy="no-referrer"
          />
        ) : (
          <Icon name="shopping-bag" size={32} />
        )}
      </div>
      <div className="flex min-w-0 flex-col gap-2">
        <div className="grid flex-1 content-start gap-4">
          <div className="grid leading-none">
            <h2 className="font-sans text-ui-base-medium">{line.title}</h2>
            {line.variantTitle && (
              <p className="text-xs leading-none text-text-subtle">
                {line.variantTitle}
              </p>
            )}
            <p className="mt-1">
              <AccountCopy name="quantity" values={{ count: line.quantity }} />
            </p>
          </div>
          <Discounts line={line} />
        </div>
        {current && (
          <p className="flex flex-wrap gap-2 text-xs leading-[1.3]">
            {original &&
              original.currencyCode === current.currencyCode &&
              Number(original.amount) > Number(current.amount) && (
                <s className="text-text-subtle">{money(original)}</s>
              )}
            <span>{money(current)}</span>
          </p>
        )}
        {!current && line.price && (
          <p className="text-xs leading-[1.3]">
            <AccountCopy
              name="unitPrice"
              values={{ price: money(line.price) }}
            />
          </p>
        )}
      </div>
    </li>
  );
}

function OrderSummary({ order, savings }: SummaryProps) {
  let rows = [
    ["subtotal", order.subtotal],
    ["tax", order.totalTax],
    ["shipping", order.totalShipping],
  ] as const;
  return (
    <div className="account-summary">
      <dl>
        {rows.map(([label, amount]) =>
          amount ? (
            <div key={label} className="account-summary-row">
              <dt>
                <AccountCopy name={label} />
              </dt>
              <dd>{money(amount)}</dd>
            </div>
          ) : null,
        )}
        <div className="account-summary-row account-total font-sans text-emphasis">
          <dt className="pb-1.5">
            <AccountCopy name="total" />
          </dt>
          <dd>{money(order.totalPrice)}</dd>
        </div>
        {savings && (
          <div className="account-summary-row font-bold uppercase">
            <dt className="flex items-center gap-1">
              <Icon name="ticket" size={16} />
              <AccountCopy name="totalSavings" />
            </dt>
            <dd className="text-text-subtle">{money(savings)}</dd>
          </div>
        )}
      </dl>
    </div>
  );
}

export function OrderDetail({
  order,
  savings,
  back,
}: SummaryProps & { back: string }) {
  let address = order.shippingAddress;
  return (
    <>
      <header className="grid justify-items-start gap-1 font-sans leading-normal">
        <h1 className="font-heading text-heading-h3">
          <AccountCopy name="orderDetail" />
        </h1>
        <a href={back} className="account-link">
          <AccountCopy name="returnToAccount" />
        </a>
      </header>
      <div className="font-sans leading-normal">
        <p>
          <AccountCopy name="orderName" values={{ name: order.name }} />
        </p>
        <time dateTime={order.processedAt}>
          <AccountCopy
            name="placedOn"
            values={{ date: orderDate(order.processedAt, "en-US") }}
          />
        </time>
      </div>
      <div className="account-detail-grid">
        <div className="grid min-w-0 gap-6">
          <ul className="grid gap-6">
            {order.lineItems.nodes.map((line) => (
              <OrderLine key={line.id} line={line} />
            ))}
          </ul>
          <OrderSummary order={order} savings={savings} />
        </div>
        <div className="grid min-w-0 gap-6 leading-normal">
          <section className="grid gap-3">
            <h2 className="font-sans text-emphasis">
              <AccountCopy name="shippingAddress" />
            </h2>
            {address ? (
              <address className="not-italic">
                <p>{address.name}</p>
                <p className="whitespace-pre-line text-text-subtle">
                  {address.formatted.join("\n")}
                </p>
              </address>
            ) : (
              <p>
                <AccountCopy name="noShippingAddress" />
              </p>
            )}
          </section>
          <section className="grid gap-3">
            <h2 className="font-sans text-emphasis">
              <AccountCopy name="orderStatus" />
            </h2>
            <span className="account-badge">
              <AccountCopy
                name={
                  order.cancelledAt
                    ? "cancelled"
                    : `status.${order.fulfillmentStatus}`
                }
              />
            </span>
          </section>
        </div>
      </div>
    </>
  );
}
