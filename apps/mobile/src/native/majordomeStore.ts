import { requireOptionalNativeModule } from "expo";
import { Platform } from "react-native";

import {
  playProduct,
  type PlayProduct,
  type StoreProduct,
  type StorePurchase,
} from "../majordome/serverPurchase.logic";

interface MajordomeStore {
  /** The subscription as the store sells it here; null where it sells none. */
  product(id: string): Promise<(StoreProduct & { readonly trialOpen: boolean }) | null>;
  /** Opens the store's sheet. The token ties the purchase to the Majordome account. */
  buy(
    id: string,
    appAccountToken: string,
  ): Promise<
    | { readonly outcome: "purchased"; readonly purchase: StorePurchase }
    | { readonly outcome: "pending" | "cancelled"; readonly purchase: null }
  >;
  /** Purchases not yet marked delivered: the store hands them over until they are. */
  unfinished(): Promise<ReadonlyArray<StorePurchase>>;
  /** What the store account pays for now. `askAppStore` asks Apple afresh, which may ask to sign in. */
  owned(askAppStore: boolean): Promise<ReadonlyArray<StorePurchase>>;
  /** Marks an Apple purchase delivered. On Google Play the service acknowledges it instead. */
  finish(transactionId: string): Promise<void>;
  /** Opens the store's own page for seeing and cancelling the account's subscriptions. */
  manage(): Promise<void>;
  addListener(event: "purchase", listener: (purchase: StorePurchase) => void): { remove(): void };
}

type PlayStore = Omit<MajordomeStore, "product"> & {
  product(id: string): Promise<PlayProduct | null>;
};

/** Google Play's module says its product in Play's terms; the rest is the same as StoreKit's. */
const fromPlay = (play: PlayStore): MajordomeStore => ({
  product: async (id) => {
    const product = await play.product(id);
    return product === null ? null : playProduct(product);
  },
  buy: (id, appAccountToken) => play.buy(id, appAccountToken),
  unfinished: () => play.unfinished(),
  owned: (askAppStore) => play.owned(askAppStore),
  finish: (transactionId) => play.finish(transactionId),
  manage: () => play.manage(),
  addListener: (event, listener) => play.addListener(event, listener),
});

const play =
  Platform.OS === "android" ? requireOptionalNativeModule<PlayStore>("MajordomeStore") : null;

/** StoreKit on an iPhone, Google Play Billing on Android; null where neither is built in. */
export const majordomeStore: MajordomeStore | null =
  play === null ? requireOptionalNativeModule<MajordomeStore>("MajordomeStore") : fromPlay(play);
