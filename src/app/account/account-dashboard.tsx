import { CUSTOMER_ACCOUNT_LOGOUT_PATH } from "@shopify/hydrogen/customer-account";
import { Icon } from "@/components/icon";
import { storefrontImageUrl } from "@/lib/storefront/image";
import type { AccountDashboardData } from "@/lib/storefront/shopify/customer-account-dashboard";
import { AccountCopy } from "./account-copy";
import { AccountEditor } from "./account-editor";
import { type AccountFieldValues, ADDRESS_FIELDS } from "./account-fields";
import { type AccountPaging, accountPageLinks } from "./account-navigation";
import { removeAddress, saveAddress, saveProfile } from "./actions";

type Order = AccountDashboardData["orders"]["nodes"][number];
type Address = AccountDashboardData["addresses"]["nodes"][number];

function httpsUrl(value: string | null | undefined) {
  if (typeof value !== "string") return null;
  try {
    let url = new URL(value);
    return url.protocol === "https:" && !url.username && !url.password
      ? url.href
      : null;
  } catch {
    return null;
  }
}

function OrderCard({ order, locale }: { order: Order; locale: string }) {
  let lines = order.lineItems.nodes;
  let first = lines[0];
  let more = lines.length - 1;
  let details = httpsUrl(order.statusPageUrl);
  let image = httpsUrl(first?.image?.url);
  let date = new Date(order.processedAt);
  return (
    <li className="account-card account-order">
      <div className="account-thumbnail">
        {image ? (
          // biome-ignore lint/performance/noImgElement: this image is served directly by Shopify without proxying order data.
          <img
            src={storefrontImageUrl(image, 280)}
            width={140}
            height={142}
            alt=""
            referrerPolicy="no-referrer"
          />
        ) : (
          <Icon name="shopping-bag" size={32} />
        )}
      </div>
      <div className="min-w-0">
        {first && (
          <h3 className="font-sans text-ui-base-medium">
            {more > 0 && order.lineItems.pageInfo?.hasNextPage === false ? (
              <AccountCopy
                name="orderMore"
                values={{ title: first.title, count: more }}
              />
            ) : (
              first.title
            )}
          </h3>
        )}
        <div className="account-order-meta">
          <p>
            <AccountCopy name="orderNumber" values={{ number: order.number }} />
          </p>
          <time dateTime={order.processedAt}>
            {new Intl.DateTimeFormat(locale, {
              weekday: "short",
              month: "short",
              day: "2-digit",
              year: "numeric",
              timeZone: "UTC",
            }).format(date)}
          </time>
        </div>
        <div className="mt-3 grid justify-items-start gap-3">
          <span className="account-badge">
            <AccountCopy name={`status.${order.fulfillmentStatus}`} />
          </span>
          {details && (
            <a
              className="account-link"
              href={details}
              referrerPolicy="no-referrer"
            >
              <AccountCopy name="viewDetails" />
            </a>
          )}
        </div>
      </div>
    </li>
  );
}

function AddressCard({
  address,
  isDefault,
}: {
  address: Address;
  isDefault: boolean;
}) {
  let initial: AccountFieldValues = {};
  for (let { name } of ADDRESS_FIELDS) initial[name] = address[name] ?? "";
  return (
    <li className="account-card flex min-h-[207px] flex-col gap-3">
      {isDefault && (
        <span className="account-badge self-start">
          <AccountCopy name="defaultAddress" />
        </span>
      )}
      <address className="grid gap-2 not-italic">
        <p className="font-sans text-ui-base-medium">{address.name}</p>
        <p className="whitespace-pre-line">{address.formatted.join("\n")}</p>
      </address>
      <div className="mt-auto flex flex-wrap gap-2.5 text-base">
        <AccountEditor
          kind="address"
          initial={initial}
          isDefault={isDefault}
          action={saveAddress.bind(null, address.id)}
        />
        <AccountEditor
          kind="remove"
          action={removeAddress.bind(null, address.id)}
        />
      </div>
    </li>
  );
}

function AccountPagination({
  links,
  group,
  empty,
}: {
  links: ReturnType<typeof accountPageLinks>;
  group: "orders" | "addresses";
  empty: boolean;
}) {
  let { previous, next, reset } = links;
  if (!previous && !next && !(empty && reset)) return null;
  return (
    <nav
      className="mt-4 flex flex-wrap gap-5"
      aria-labelledby={`${group}-heading`}
    >
      {previous && (
        <a className="account-link" href={previous}>
          <AccountCopy name="previous" />
        </a>
      )}
      {next && (
        <a className="account-link" href={next}>
          <AccountCopy name="next" />
        </a>
      )}
      {empty && reset && (
        <a className="account-link" href={reset}>
          <AccountCopy name="firstPage" />
        </a>
      )}
    </nav>
  );
}

export function AccountDashboard({
  data,
  paging,
  locale,
}: {
  data: AccountDashboardData;
  paging: AccountPaging;
  locale: string;
}) {
  let orders = data.orders.nodes;
  let orderLinks = accountPageLinks(paging, "orders", data.orders.pageInfo);
  let addressLinks = accountPageLinks(
    paging,
    "addresses",
    data.addresses.pageInfo,
  );
  let defaultAddress =
    !paging.addressesAfter && !data.addresses.pageInfo.hasPreviousPage
      ? data.defaultAddress
      : null;
  let otherAddresses = data.addresses.nodes.filter(
    (address) => address.id !== defaultAddress?.id,
  );
  let addresses = defaultAddress
    ? [defaultAddress, ...otherAddresses]
    : otherAddresses;
  let initial = {
    firstName: data.firstName ?? "",
    lastName: data.lastName ?? "",
  };
  let profile = { ...initial, email: data.emailAddress?.emailAddress };
  return (
    <>
      <form action={CUSTOMER_ACCOUNT_LOGOUT_PATH} method="post">
        <button type="submit" className="account-link account-sign-out">
          <Icon name="sign-out" size={16} />
          <AccountCopy name="signOut" />
        </button>
      </form>
      <div className="grid gap-10">
        <section id="orders" aria-labelledby="orders-heading">
          <h2 className="account-subheading" id="orders-heading">
            <AccountCopy name="orders" />
          </h2>
          {orders.length ? (
            <ul className="account-grid">
              {orders.map((order) => (
                <OrderCard key={order.number} order={order} locale={locale} />
              ))}
            </ul>
          ) : (
            <p>
              <AccountCopy
                name={orderLinks.reset ? "emptyPage" : "emptyOrders"}
              />
            </p>
          )}
          <AccountPagination
            links={orderLinks}
            group="orders"
            empty={!orders.length}
          />
        </section>
        <section aria-labelledby="profile-heading">
          <h2 className="account-subheading" id="profile-heading">
            <AccountCopy name="profile" />
          </h2>
          <div className="account-card account-profile grid justify-items-start gap-3">
            <dl className="grid w-full gap-3">
              {Object.entries(profile).map(([label, value]) => (
                <div className="account-profile-row" key={label}>
                  <dt>
                    <AccountCopy name={`fields.${label}`} />
                  </dt>
                  <dd>{value || "—"}</dd>
                </div>
              ))}
            </dl>
            <AccountEditor
              kind="profile"
              action={saveProfile}
              initial={initial}
            />
          </div>
        </section>
        <section id="addresses" aria-labelledby="addresses-heading">
          <h2
            className="account-subheading"
            id="addresses-heading"
            tabIndex={-1}
          >
            <AccountCopy name="addresses" />
          </h2>
          <AccountEditor kind="create" action={saveAddress.bind(null, null)} />
          {addresses.length ? (
            <ul className="account-grid mt-5">
              {addresses.map((address) => (
                <AddressCard
                  key={address.id}
                  address={address}
                  isDefault={address.id === defaultAddress?.id}
                />
              ))}
            </ul>
          ) : (
            <p className="mt-5">
              <AccountCopy
                name={addressLinks.reset ? "emptyPage" : "emptyAddresses"}
              />
            </p>
          )}
          <AccountPagination
            links={addressLinks}
            group="addresses"
            empty={!addresses.length}
          />
        </section>
      </div>
    </>
  );
}
