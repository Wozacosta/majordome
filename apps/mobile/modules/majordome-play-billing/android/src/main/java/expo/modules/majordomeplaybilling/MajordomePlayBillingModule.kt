package expo.modules.majordomeplaybilling

import android.content.Intent
import android.net.Uri
import com.android.billingclient.api.BillingClient
import com.android.billingclient.api.BillingClient.BillingResponseCode
import com.android.billingclient.api.BillingClient.ProductType
import com.android.billingclient.api.BillingClientStateListener
import com.android.billingclient.api.BillingFlowParams
import com.android.billingclient.api.BillingResult
import com.android.billingclient.api.PendingPurchasesParams
import com.android.billingclient.api.ProductDetails
import com.android.billingclient.api.Purchase
import com.android.billingclient.api.PurchasesUpdatedListener
import com.android.billingclient.api.QueryProductDetailsParams
import com.android.billingclient.api.QueryPurchasesParams
import expo.modules.kotlin.Promise
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

/**
 * Google Play Billing for the one subscription Majordome sells, behind the same calls as the
 * iPhone's StoreKit module, so the app has one purchase flow. Purchases are acknowledged by the
 * service once it has asked Google about them, never here.
 */
class MajordomePlayBillingModule : Module() {
  private val lock = Any()
  private var client: BillingClient? = null
  private var connecting: MutableList<(BillingResult) -> Unit>? = null
  private var buying: Promise? = null
  private val products = mutableMapOf<String, ProductDetails>()

  private val context
    get() = requireNotNull(appContext.reactContext) { "The app has no context yet." }

  override fun definition() = ModuleDefinition {
    Name("MajordomeStore")
    Events("purchase")

    // Raw Play terms; `src/native/majordomeStore.ts` turns them into the App Store's.
    AsyncFunction("product") { id: String, promise: Promise ->
      details(id, promise) { product ->
        val base = product?.let(::basePlan)
        val price = base?.pricingPhases?.pricingPhaseList?.lastOrNull()
        if (product == null || price == null) return@details promise.resolve(null)
        val trial = freeTrial(product)?.pricingPhases?.pricingPhaseList?.firstOrNull()
        promise.resolve(
          mapOf(
            "displayPrice" to price.formattedPrice,
            "billingPeriod" to price.billingPeriod,
            "freeTrialPeriod" to trial?.billingPeriod,
            "freeTrialCycles" to trial?.billingCycleCount,
          ),
        )
      }
    }

    AsyncFunction("buy") { id: String, appAccountToken: String, promise: Promise ->
      details(id, promise) { product ->
        val activity = appContext.currentActivity
        val offer = product?.let { freeTrial(it) ?: basePlan(it) }
        if (product == null || offer == null || activity == null) {
          return@details promise.reject(
            "store-failed",
            "Google Play does not list this product.",
            null
          )
        }
        val params = BillingFlowParams.newBuilder()
          .setProductDetailsParamsList(
            listOf(
              BillingFlowParams.ProductDetailsParams.newBuilder()
                .setProductDetails(product)
                .setOfferToken(offer.offerToken)
                .build(),
            ),
          )
          // Ties the purchase to the Majordome account: the service reads it back from Google.
          .setObfuscatedAccountId(appAccountToken)
          .build()
        val earlier = synchronized(lock) { buying.also { buying = promise } }
        earlier?.resolve(cancelled)
        activity.runOnUiThread {
          val result = client?.launchBillingFlow(activity, params)
          if (result != null && result.responseCode != BillingResponseCode.OK) {
            synchronized(lock) { if (buying === promise) buying = null }
            fail(promise, result)
          }
        }
      }
    }

    // Purchases the service has not acknowledged yet: they are handed over at each launch.
    AsyncFunction("unfinished") { promise: Promise ->
      purchases(promise) { found ->
        promise.resolve(found.filter { !it.isAcknowledged }.map(::describe))
      }
    }

    // Google Play always asks afresh, so there is nothing more to do for a restore.
    AsyncFunction("owned") { _: Boolean, promise: Promise ->
      purchases(promise) { found -> promise.resolve(found.map(::describe)) }
    }

    AsyncFunction("finish") { _: String -> }

    AsyncFunction("manage") {
      val sku = synchronized(lock) { products.keys.firstOrNull() }
      val url =
        if (sku == null) {
          "https://play.google.com/store/account/subscriptions"
        } else {
          "https://play.google.com/store/account/subscriptions?sku=$sku&package=${context.packageName}"
        }
      context.startActivity(
        Intent(Intent.ACTION_VIEW, Uri.parse(url)).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK),
      )
    }

    OnDestroy {
      synchronized(lock) { client.also { client = null } }?.endConnection()
    }
  }

  private val cancelled = mapOf("outcome" to "cancelled", "purchase" to null)

  private val listener = PurchasesUpdatedListener { result, purchases ->
    val waiting = synchronized(lock) { buying.also { buying = null } }
    val found = purchases.orEmpty()
    when {
      result.responseCode == BillingResponseCode.USER_CANCELED -> waiting?.resolve(cancelled)
      result.responseCode != BillingResponseCode.OK -> waiting?.let { fail(it, result) }
      waiting != null -> {
        val purchase = found.firstOrNull()
        waiting.resolve(
          when (purchase?.purchaseState) {
            null -> cancelled
            Purchase.PurchaseState.PURCHASED ->
              mapOf("outcome" to "purchased", "purchase" to describe(purchase))
            else -> mapOf("outcome" to "pending", "purchase" to null)
          },
        )
      }
      // A purchase that was waiting for its payment went through while nobody was buying.
      else -> found.filter { it.purchaseState == Purchase.PurchaseState.PURCHASED }
        .forEach { sendEvent("purchase", describe(it)) }
    }
  }

  /** Runs `then` with a connected client, or rejects the promise. Calls made while it connects wait. */
  private fun connected(promise: Promise, then: (BillingClient) -> Unit) {
    var start = false
    val billing = synchronized(lock) {
      val billing = client ?: BillingClient.newBuilder(context)
        .setListener(listener)
        .enablePendingPurchases(PendingPurchasesParams.newBuilder().enableOneTimeProducts().build())
        .enableAutoServiceReconnection()
        .build()
        .also { client = it }
      if (billing.isReady) return@synchronized billing
      val queue = connecting ?: mutableListOf<(BillingResult) -> Unit>().also {
        connecting = it
        start = true
      }
      queue.add { result ->
        if (result.responseCode == BillingResponseCode.OK) then(billing) else fail(promise, result)
      }
      null
    }
    if (billing != null) return then(billing)
    if (!start) return
    synchronized(lock) { client }?.startConnection(
      object : BillingClientStateListener {
        override fun onBillingSetupFinished(result: BillingResult) {
          synchronized(lock) {
            connecting.also { connecting = null }
          }.orEmpty().forEach { it(result) }
        }

        // Reconnecting is the library's job: it was built with enableAutoServiceReconnection.
        override fun onBillingServiceDisconnected() = Unit
      },
    )
  }

  private fun details(id: String, promise: Promise, then: (ProductDetails?) -> Unit) {
    connected(promise) { billing ->
      val product = QueryProductDetailsParams.Product.newBuilder()
        .setProductId(id)
        .setProductType(ProductType.SUBS)
        .build()
      billing.queryProductDetailsAsync(
        QueryProductDetailsParams.newBuilder().setProductList(listOf(product)).build(),
      ) { result, found ->
        if (result.responseCode !=
          BillingResponseCode.OK
        ) {
          return@queryProductDetailsAsync fail(promise, result)
        }
        val details = found.productDetailsList.firstOrNull { it.productId == id }
        if (details != null) synchronized(lock) { products[id] = details }
        then(details)
      }
    }
  }

  private fun purchases(promise: Promise, then: (List<Purchase>) -> Unit) {
    connected(promise) { billing ->
      billing.queryPurchasesAsync(
        QueryPurchasesParams.newBuilder().setProductType(ProductType.SUBS).build(),
      ) { result, found ->
        if (result.responseCode !=
          BillingResponseCode.OK
        ) {
          return@queryPurchasesAsync fail(promise, result)
        }
        then(found.filter { it.purchaseState == Purchase.PurchaseState.PURCHASED })
      }
    }
  }

  /** The plan without an offer: what is charged every period. */
  private fun basePlan(product: ProductDetails) =
    product.subscriptionOfferDetails?.firstOrNull { it.offerId == null }

  /** An offer whose first phase is free. Google lists it only to an account that may have it. */
  private fun freeTrial(product: ProductDetails) =
    product.subscriptionOfferDetails?.firstOrNull { offer ->
      offer.offerId != null &&
        offer.pricingPhases.pricingPhaseList.firstOrNull()?.priceAmountMicros == 0L
    }

  private fun fail(promise: Promise, result: BillingResult) {
    val code = when (result.responseCode) {
      BillingResponseCode.USER_CANCELED -> "user-cancelled"
      BillingResponseCode.NETWORK_ERROR,
      BillingResponseCode.SERVICE_UNAVAILABLE,
      BillingResponseCode.SERVICE_TIMEOUT,
      BillingResponseCode.SERVICE_DISCONNECTED -> "network-error"
      else -> "store-failed"
    }
    promise.reject(
      code,
      result.debugMessage.ifEmpty {
        "Google Play answered ${result.responseCode}."
      },
      null
    )
  }

  private fun describe(purchase: Purchase) = mapOf(
    "productId" to purchase.products.firstOrNull(),
    "purchaseState" to
      if (purchase.purchaseState == Purchase.PurchaseState.PURCHASED) "purchased" else "pending",
    // The token names the purchase to Google, so it is what the service is shown.
    "transactionId" to purchase.purchaseToken,
    "originalTransactionIdentifierIOS" to null,
  )
}
