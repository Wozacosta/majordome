import {
  MAJORDOME_ACCOUNT,
  MAJORDOME_SERVER,
  MAJORDOME_SERVER_ON_WEB,
  serverWording,
} from "./connectWording";
import {
  askBroker,
  NO_ANSWER_ERROR,
  signupErrorMessage,
  type Fetch,
  type SignupNote,
} from "./hostedSignup.logic";
import { readEndedServer, type EndedServer } from "./serverEnded.logic";

/** Google Play caps product ids at 40 characters, so it sells the subscription under a shorter one. */
const DEFAULT_PRODUCT_ID: Record<Store, string> = {
  apple: "io.github.wozacosta.majordome.server.monthly",
  google: "majordome.server.monthly",
};

/** Who takes the payment for a purchase made in the app. */
export type Store = "apple" | "google";

/** The one subscription the App Store and Google Play sell for a server. */
export function serverProductId(store: Store, override: string | undefined): string {
  const trimmed = (override ?? "").trim();
  return trimmed === "" ? DEFAULT_PRODUCT_ID[store] : trimmed;
}

type PeriodUnit = "day" | "week" | "month" | "year";
const PERIOD_UNITS: ReadonlyArray<string> = ["day", "week", "month", "year"];

/** What the screen reads of the App Store's product. */
export interface StoreProduct {
  readonly displayPrice: string;
  readonly subscriptionPeriodUnitIOS?: string | null;
  readonly subscriptionPeriodNumberIOS?: string | null;
  readonly introductoryPricePaymentModeIOS?: string | null;
  /** The whole length of the introductory offer, counted in the unit below. */
  readonly introductoryPriceNumberOfPeriodsIOS?: string | null;
  readonly introductoryPriceSubscriptionPeriodIOS?: string | null;
}

/** What the Android module reads of Google Play's product: periods as ISO 8601, such as P1M. */
export interface PlayProduct {
  readonly displayPrice: string;
  readonly billingPeriod: string;
  /** Only on a free trial Google Play still offers this Google account. */
  readonly freeTrialPeriod?: string | null;
  readonly freeTrialCycles?: number | null;
}

const ISO_UNITS: Readonly<Record<string, PeriodUnit>> = {
  D: "day",
  W: "week",
  M: "month",
  Y: "year",
};

function isoPeriod(text: string | null | undefined) {
  const match = /^P(\d+)([DWMY])$/u.exec(text ?? "");
  const unit = ISO_UNITS[match?.[2] ?? ""];
  return match === null || unit === undefined ? null : { count: Number(match[1]), unit };
}

/** Google Play's product in the App Store's terms, so one screen says both. */
export function playProduct(product: PlayProduct): StoreProduct & { readonly trialOpen: boolean } {
  const every = isoPeriod(product.billingPeriod);
  const trial = isoPeriod(product.freeTrialPeriod);
  const cycles = product.freeTrialCycles ?? 1;
  return {
    displayPrice: product.displayPrice,
    subscriptionPeriodUnitIOS: every?.unit ?? null,
    subscriptionPeriodNumberIOS: every === null ? null : String(every.count),
    introductoryPricePaymentModeIOS: trial === null ? "empty" : "free-trial",
    introductoryPriceNumberOfPeriodsIOS: trial === null ? null : String(trial.count * cycles),
    introductoryPriceSubscriptionPeriodIOS: trial?.unit ?? null,
    trialOpen: trial !== null,
  };
}

function period(count: string | null | undefined, unit: string | null | undefined) {
  const number = Number(count);
  return Number.isInteger(number) && number > 0 && PERIOD_UNITS.includes(unit ?? "")
    ? { count: number, unit: unit as PeriodUnit }
    : null;
}

/** The price as shown beside the button. */
export interface ServerOffer {
  /** Null on Android until the account is known: the service names its price to an account. */
  readonly price: string | null;
  /** Said in place of the price while a free trial comes first. */
  readonly trial: string | null;
}

/**
 * The price and its period in the App Store's own words, or null when the product lacks either:
 * a price is never shown without how often it is charged.
 */
export function serverOffer(
  product: StoreProduct,
  /** False for someone who already used the introductory offer. */
  trialOpen: boolean,
): ServerOffer | null {
  const every = period(product.subscriptionPeriodNumberIOS, product.subscriptionPeriodUnitIOS);
  if (every === null || product.displayPrice.trim() === "") return null;
  const price =
    every.count === 1
      ? `${product.displayPrice} per ${every.unit}`
      : `${product.displayPrice} every ${every.count} ${every.unit}s`;
  const free =
    trialOpen && product.introductoryPricePaymentModeIOS === "free-trial"
      ? period(
          product.introductoryPriceNumberOfPeriodsIOS,
          product.introductoryPriceSubscriptionPeriodIOS,
        )
      : null;
  return {
    price,
    trial:
      free === null
        ? null
        : `Free for ${free.count} ${free.unit}${free.count === 1 ? "" : "s"}, then ${price}`,
  };
}

/** What the service charges on its own page, in the smallest unit of the currency. */
export interface WebPrice {
  readonly amount: number;
  readonly currency: string;
  readonly interval: string;
  readonly trialDays: number;
}

/** The website's price as the Android app shows it; no price while the account is unknown. */
export function webServerOffer(web: WebPrice | null, locale?: string): ServerOffer {
  if (web === null) return { price: null, trial: null };
  const amount = new Intl.NumberFormat(locale, {
    style: "currency",
    currency: web.currency.toUpperCase(),
    minimumFractionDigits: web.amount % 100 === 0 ? 0 : 2,
  }).format(web.amount / 100);
  const price = `${amount} per ${web.interval}`;
  return {
    price,
    trial:
      web.trialDays > 0
        ? `Free for ${web.trialDays} day${web.trialDays === 1 ? "" : "s"}, then ${price}`
        : null,
  };
}

/** What the screen reads of one App Store purchase. */
export interface StorePurchase {
  readonly productId: string;
  readonly purchaseState: string;
  readonly transactionId?: string | null;
  readonly originalTransactionIdentifierIOS?: string | null;
}

/** The transaction to show the service for a paid purchase of the server; null for any other. */
export function paidTransaction(purchase: StorePurchase, productId: string): string | null {
  const { transactionId } = purchase;
  return purchase.productId === productId &&
    purchase.purchaseState === "purchased" &&
    typeof transactionId === "string" &&
    transactionId !== ""
    ? transactionId
    : null;
}

/** False for a renewal: the App Store hands one over each period, and its server already exists. */
export function isFirstPurchase(purchase: StorePurchase): boolean {
  const original = purchase.originalTransactionIdentifierIOS ?? null;
  return original === null || original === purchase.transactionId;
}

const error = (message: string): SignupNote => ({ kind: "error", message });
const info = (message: string): SignupNote => ({ kind: "info", message });

/** What to say when the App Store's sheet closes without a purchase; null when the person closed it. */
export function purchaseFailure(cause: unknown): SignupNote | null {
  const code =
    typeof cause === "object" && cause !== null ? (cause as { code?: unknown }).code : undefined;
  if (code === "user-cancelled") return null;
  // Ask to Buy: the purchase arrives later, once it is approved.
  if (code === "deferred-payment" || code === "pending") {
    return info(MAJORDOME_SERVER.awaitingApproval);
  }
  return error(code === "network-error" ? NO_ANSWER_ERROR : MAJORDOME_SERVER.storeFailed);
}

interface BillingStatus {
  readonly live: boolean;
  /** Who takes the payment: only a subscription from Apple has to be cancelled on the phone. */
  readonly fromApple: boolean;
  readonly hasServer: boolean;
  /** The account's server while it is stopped for want of a subscription; null otherwise. */
  readonly endedServer: EndedServer | null;
  readonly canBuy: boolean;
  /** Given to Apple with the purchase, so the service can tell whose it is. */
  readonly appToken: string;
  /** What paying on the website costs this account; null where the website sells none. */
  readonly web: WebPrice | null;
}

function readWebPrice(offer: unknown): WebPrice | null {
  if (typeof offer !== "object" || offer === null) return null;
  const { amount, currency, interval, trialDays } = offer as Record<string, unknown>;
  return typeof amount === "number" && typeof currency === "string" && typeof interval === "string"
    ? { amount, currency, interval, trialDays: typeof trialDays === "number" ? trialDays : 0 }
    : null;
}

export type BillingStatusResult =
  | { readonly kind: "status"; readonly status: BillingStatus }
  /** Servers are not sold yet. */
  | { readonly kind: "notOffered" }
  | { readonly kind: "failed"; readonly message: string };

export async function readBillingStatus(
  fetch: Fetch,
  broker: string,
  accountToken: string,
): Promise<BillingStatusResult> {
  const answer = await askBroker(fetch, broker, "/v1/billing/status", { accountToken });
  if (answer === null) return { kind: "failed", message: NO_ANSWER_ERROR };
  if (answer.status === 404) return { kind: "notOffered" };
  const body =
    typeof answer.body === "object" && answer.body !== null
      ? (answer.body as Record<string, unknown>)
      : {};
  const { state, appToken } = body;
  if (answer.status >= 400 || typeof state !== "string" || typeof appToken !== "string") {
    return { kind: "failed", message: signupErrorMessage(answer.body) };
  }
  const live = state === "active" || state === "past_due";
  return {
    kind: "status",
    status: {
      live,
      fromApple: body.source === "apple",
      hasServer: typeof body.server === "object" && body.server !== null,
      endedServer: readEndedServer(live, body.server),
      canBuy: body.canBuy === true,
      appToken,
      web: readWebPrice(body.offer),
    },
  };
}

/**
 * Whether the service takes purchases made through that store, asked without an account: it then
 * refuses the account, or is not there. Asked before anything is sold, so nobody pays a store for
 * a server the service would not make.
 */
export async function payingOffered(
  fetch: Fetch,
  broker: string,
  store: Store = "apple",
): Promise<boolean> {
  const answer = await askBroker(fetch, broker, `/v1/billing/${store}`, {});
  return answer !== null && answer.status !== 404;
}

/**
 * Whether the service sells servers on its own page, asked without an account: it then refuses
 * the account, or is not there.
 */
export async function webPayingOffered(fetch: Fetch, broker: string): Promise<boolean> {
  const answer = await askBroker(fetch, broker, "/v1/billing/status", {});
  return answer !== null && answer.status !== 404;
}

/** The page where this account pays for its server, or what to say when there is none. */
export async function serverCheckout(
  fetch: Fetch,
  broker: string,
  accountToken: string,
): Promise<{ readonly url: string } | { readonly note: SignupNote }> {
  const answer = await askBroker(fetch, broker, "/v1/billing/checkout", {
    accountToken,
    startedOn: "phone",
  });
  if (answer === null) return { note: error(NO_ANSWER_ERROR) };
  if (answer.status === 409) {
    return { note: { kind: "hasServer", message: MAJORDOME_SERVER.hasServer } };
  }
  const url =
    typeof answer.body === "object" && answer.body !== null
      ? (answer.body as { url?: unknown }).url
      : undefined;
  if (answer.status >= 400 || typeof url !== "string") {
    return { note: error(signupErrorMessage(answer.body)) };
  }
  return { url };
}

/**
 * Whether the account's payment has reached the service. Stripe tells the service a moment
 * after the payment page closes, so this asks a few times before saying no.
 */
export async function paymentArrived(
  read: () => Promise<BillingStatusResult>,
  wait: (ms: number) => Promise<void>,
  pauses: ReadonlyArray<number> = [0, 2000, 3000, 5000],
): Promise<boolean> {
  for (const pause of pauses) {
    if (pause > 0) await wait(pause);
    const answer = await read();
    if (answer.kind === "status" && answer.status.live) return true;
  }
  return false;
}

type BuyDecision =
  | { readonly buy: true; readonly appToken: string }
  | { readonly buy: false; readonly note: SignupNote };

/** Whether to open Apple's sheet for this account, and what to say when not. */
export function buyDecision(read: BillingStatusResult): BuyDecision {
  if (read.kind === "failed") return { buy: false, note: error(read.message) };
  if (read.kind === "notOffered") return { buy: false, note: error(MAJORDOME_SERVER.full) };
  const { status } = read;
  if (status.canBuy) return { buy: true, appToken: status.appToken };
  return {
    buy: false,
    note: status.live
      ? { kind: "hasServer", message: MAJORDOME_SERVER.hasServer }
      : error(MAJORDOME_SERVER.full),
  };
}

/**
 * Shows the service a purchase, which asks the store whether it is this account's. Null once it
 * is confirmed; only then may the purchase be marked as delivered. Google Play's purchase is
 * named by its token, Apple's by its transaction.
 */
export async function confirmStorePurchase(
  fetch: Fetch,
  broker: string,
  accountToken: string,
  id: string,
  store: Store,
): Promise<SignupNote | null> {
  const words = serverWording(store);
  const answer = await askBroker(
    fetch,
    broker,
    `/v1/billing/${store}`,
    store === "google" ? { accountToken, purchaseToken: id } : { accountToken, transactionId: id },
  );
  if (answer === null) return error(words.notConfirmed);
  if (answer.status < 400) return null;
  if (answer.status === 402) return error(words.otherAccount);
  if (answer.status === 409) return { kind: "hasServer", message: words.alreadySubscribed };
  return error(answer.status === 401 ? words.signedOut : words.notConfirmed);
}

/**
 * Ends the account's subscription where the service can and deletes its server. True when the
 * account can now be deleted, which includes an account that never had a server.
 */
export async function endServerBilling(
  fetch: Fetch,
  broker: string,
  accountToken: string,
): Promise<boolean> {
  const answer = await askBroker(fetch, broker, "/v1/billing/delete-account", { accountToken });
  return answer !== null && (answer.status < 400 || answer.status === 404);
}

/** What deleting the account takes with it, for the question asked before it. */
export function deleteAccountDetail(read: BillingStatusResult): string {
  if (read.kind !== "status") return MAJORDOME_ACCOUNT.deleteDetail;
  const { status } = read;
  if (status.live && status.fromApple) return MAJORDOME_ACCOUNT.deleteWithAppleServer;
  return status.live || status.hasServer
    ? MAJORDOME_ACCOUNT.deleteWithServer
    : MAJORDOME_ACCOUNT.deleteDetail;
}

export const nothingToRestoreNote = (store: Store) => info(serverWording(store).nothingToRestore);
export const awaitingApprovalNote = info(MAJORDOME_SERVER.awaitingApproval);
export const storeFailedNote = error(MAJORDOME_SERVER.storeFailed);
export const signedOutNote = error(MAJORDOME_SERVER.signedOut);
export const notPaidNote = info(MAJORDOME_SERVER_ON_WEB.notPaid);
export const checkoutFailedNote = error(MAJORDOME_SERVER_ON_WEB.checkoutFailed);
