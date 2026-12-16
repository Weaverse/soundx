import { CUSTOMER_ACCOUNT_LOGIN_PATH } from "@shopify/hydrogen/customer-account";
import { AccountCopy } from "./account-copy";

export function AccessPanel({
  state,
  returnTo = "/account",
}: {
  state:
    | "preview"
    | "unavailable"
    | "loadError"
    | "sessionExpired"
    | "signedOut"
    | "signInFailed";
  returnTo?: string;
}) {
  let error = state !== "preview" && state !== "signedOut";
  let signIn =
    state === "signedOut" ||
    state === "signInFailed" ||
    state === "sessionExpired";
  return (
    <div className="account-card grid justify-items-start gap-3">
      <p role={error ? "alert" : undefined}>
        <AccountCopy name={state} />
      </p>
      {state === "signInFailed" && (
        <p>
          <AccountCopy name="signedOut" />
        </p>
      )}
      {signIn && (
        <a
          className="account-link"
          href={`${CUSTOMER_ACCOUNT_LOGIN_PATH}?return_to=${encodeURIComponent(returnTo)}`}
        >
          <AccountCopy name="signIn" />
        </a>
      )}
      {(state === "loadError" || state === "unavailable") && (
        <a className="account-link" href={returnTo}>
          <AccountCopy name="retry" />
        </a>
      )}
    </div>
  );
}
