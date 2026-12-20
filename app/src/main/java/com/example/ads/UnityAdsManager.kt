package com.example.ads

import android.app.Activity
import android.content.Context
import android.os.Handler
import android.os.Looper
import android.util.Log
import com.unity3d.ads.IUnityAdsInitializationListener
import com.unity3d.ads.IUnityAdsLoadListener
import com.unity3d.ads.IUnityAdsShowListener
import com.unity3d.ads.UnityAds
import com.unity3d.ads.UnityAdsShowOptions
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow

object UnityAdsManager {
    private const val TAG = "UnityAdsManager"

    const val GAME_ID = "800459262"
    const val PLACEMENT_BANNER = "BP_Banner_Android"
    const val PLACEMENT_INTERSTITIAL = "BP_Interstitial_Android"
    const val PLACEMENT_REWARDED = "BP_Rewarded_Android"

    // غيّر القيمة إلى false لإيقاف وضع الاختبار وعرض إعلانات حقيقية، أو true لتفعيل إعلانات الاختبار (Test Mode)
    const val TEST_MODE = false

    private const val INTERSTITIAL_COOLDOWN_MS = 5_000L
    private const val RETRY_DELAY_MS = 20_000L

    private val mainHandler = Handler(Looper.getMainLooper())

    private val _isInitialized = MutableStateFlow(false)
    val isInitialized: StateFlow<Boolean> = _isInitialized.asStateFlow()

    private val _isInterstitialReady = MutableStateFlow(false)
    val isInterstitialReady: StateFlow<Boolean> = _isInterstitialReady.asStateFlow()

    private val _isRewardedReady = MutableStateFlow(false)
    val isRewardedReady: StateFlow<Boolean> = _isRewardedReady.asStateFlow()

    private const val PREFS_NAME = "sketchweb_ad_free_prefs"
    private const val KEY_AD_FREE_PLAN = "ad_free_plan_id"
    private const val KEY_AD_FREE_EXPIRES_AT = "ad_free_expires_at_ms"

    private val _isAdsRemoved = MutableStateFlow(false)
    val isAdsRemoved: StateFlow<Boolean> = _isAdsRemoved.asStateFlow()

    private val _adFreePlanId = MutableStateFlow("")
    val adFreePlanId: StateFlow<String> = _adFreePlanId.asStateFlow()

    private val _adFreeExpiresAtMs = MutableStateFlow(0L)
    val adFreeExpiresAtMs: StateFlow<Long> = _adFreeExpiresAtMs.asStateFlow()

    fun refreshEntitlement(context: Context) {
        val prefs = context.applicationContext.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
        val expires = prefs.getLong(KEY_AD_FREE_EXPIRES_AT, 0L)
        val plan = prefs.getString(KEY_AD_FREE_PLAN, "").orEmpty()
        val active = expires > System.currentTimeMillis()
        _isAdsRemoved.value = active
        _adFreePlanId.value = if (active) plan else ""
        _adFreeExpiresAtMs.value = if (active) expires else 0L
    }

    @Volatile
    private var isInitializing = false

    @Volatile
    private var isLoadingInterstitial = false

    @Volatile
    private var isLoadingRewarded = false

    @Volatile
    private var lastInterstitialShownAt = 0L

    fun initialize(context: Context) {
        val appContext = context.applicationContext
        refreshEntitlement(appContext)
        if (_isInitialized.value || UnityAds.isInitialized) {
            if (!_isInitialized.value) {
                _isInitialized.value = true
                preloadAds()
            }
            return
        }
        if (isInitializing) return
        isInitializing = true

        runCatching {
            UnityAds.initialize(
                appContext,
                GAME_ID,
                TEST_MODE,
                object : IUnityAdsInitializationListener {
                    override fun onInitializationComplete() {
                        isInitializing = false
                        _isInitialized.value = true
                        Log.d(TAG, "Unity Ads initialized (gameId=$GAME_ID, testMode=$TEST_MODE)")
                        mainHandler.post { preloadAds() }
                    }

                    override fun onInitializationFailed(
                        error: UnityAds.UnityAdsInitializationError?,
                        message: String?
                    ) {
                        isInitializing = false
                        Log.w(TAG, "Unity Ads init failed: $error - $message")
                    }
                }
            )
        }.onFailure { err ->
            isInitializing = false
            Log.e(TAG, "Unity Ads init exception", err)
        }
    }

    private fun preloadAds() {
        loadInterstitial()
        loadRewarded()
    }

    fun loadInterstitial() {
        if (!_isInitialized.value || _isInterstitialReady.value || isLoadingInterstitial) return
        isLoadingInterstitial = true
        runCatching {
            UnityAds.load(
                PLACEMENT_INTERSTITIAL,
                object : IUnityAdsLoadListener {
                    override fun onUnityAdsAdLoaded(placementId: String) {
                        isLoadingInterstitial = false
                        _isInterstitialReady.value = true
                        Log.d(TAG, "Interstitial loaded: $placementId")
                    }

                    override fun onUnityAdsFailedToLoad(
                        placementId: String,
                        error: UnityAds.UnityAdsLoadError,
                        message: String
                    ) {
                        isLoadingInterstitial = false
                        _isInterstitialReady.value = false
                        Log.w(TAG, "Interstitial failed to load ($placementId): $error - $message")
                        mainHandler.postDelayed({ loadInterstitial() }, RETRY_DELAY_MS)
                    }
                }
            )
        }.onFailure {
            isLoadingInterstitial = false
        }
    }

    fun loadRewarded() {
        if (!_isInitialized.value || _isRewardedReady.value || isLoadingRewarded) return
        isLoadingRewarded = true
        runCatching {
            UnityAds.load(
                PLACEMENT_REWARDED,
                object : IUnityAdsLoadListener {
                    override fun onUnityAdsAdLoaded(placementId: String) {
                        isLoadingRewarded = false
                        _isRewardedReady.value = true
                        Log.d(TAG, "Rewarded loaded: $placementId")
                    }

                    override fun onUnityAdsFailedToLoad(
                        placementId: String,
                        error: UnityAds.UnityAdsLoadError,
                        message: String
                    ) {
                        isLoadingRewarded = false
                        _isRewardedReady.value = false
                        Log.w(TAG, "Rewarded failed to load ($placementId): $error - $message")
                        mainHandler.postDelayed({ loadRewarded() }, RETRY_DELAY_MS)
                    }
                }
            )
        }.onFailure {
            isLoadingRewarded = false
        }
    }

    fun showInterstitial(
        activity: Activity,
        force: Boolean = false,
        onClosed: () -> Unit = {}
    ) {
        refreshEntitlement(activity)
        if (_isAdsRemoved.value || !_isInitialized.value || activity.isFinishing || activity.isDestroyed) {
            onClosed()
            return
        }
        val now = System.currentTimeMillis()
        if (!force && lastInterstitialShownAt > 0L && now - lastInterstitialShownAt < INTERSTITIAL_COOLDOWN_MS) {
            onClosed()
            return
        }
        if (!_isInterstitialReady.value) {
            loadInterstitial()
            onClosed()
            return
        }

        _isInterstitialReady.value = false
        lastInterstitialShownAt = now

        runCatching {
            UnityAds.show(
                activity,
                PLACEMENT_INTERSTITIAL,
                UnityAdsShowOptions(),
                object : IUnityAdsShowListener {
                    override fun onUnityAdsShowFailure(
                        placementId: String,
                        error: UnityAds.UnityAdsShowError,
                        message: String
                    ) {
                        Log.w(TAG, "Interstitial show failed ($placementId): $error - $message")
                        mainHandler.post {
                            loadInterstitial()
                            onClosed()
                        }
                    }

                    override fun onUnityAdsShowStart(placementId: String) {
                        Log.d(TAG, "Interstitial started: $placementId")
                    }

                    override fun onUnityAdsShowClick(placementId: String) = Unit

                    override fun onUnityAdsShowComplete(
                        placementId: String,
                        state: UnityAds.UnityAdsShowCompletionState
                    ) {
                        Log.d(TAG, "Interstitial completed: $placementId ($state)")
                        mainHandler.post {
                            loadInterstitial()
                            onClosed()
                        }
                    }
                }
            )
        }.onFailure {
            loadInterstitial()
            onClosed()
        }
    }

    fun showRewarded(
        activity: Activity,
        onRewarded: () -> Unit,
        onUnavailable: () -> Unit = {},
        onClosed: () -> Unit = {}
    ) {
        refreshEntitlement(activity)
        if (_isAdsRemoved.value) {
            onRewarded()
            onClosed()
            return
        }
        if (!_isInitialized.value || activity.isFinishing || activity.isDestroyed || !_isRewardedReady.value) {
            loadRewarded()
            onUnavailable()
            return
        }

        _isRewardedReady.value = false

        runCatching {
            UnityAds.show(
                activity,
                PLACEMENT_REWARDED,
                UnityAdsShowOptions(),
                object : IUnityAdsShowListener {
                    override fun onUnityAdsShowFailure(
                        placementId: String,
                        error: UnityAds.UnityAdsShowError,
                        message: String
                    ) {
                        Log.w(TAG, "Rewarded show failed ($placementId): $error - $message")
                        mainHandler.post {
                            loadRewarded()
                            onUnavailable()
                            onClosed()
                        }
                    }

                    override fun onUnityAdsShowStart(placementId: String) {
                        Log.d(TAG, "Rewarded started: $placementId")
                    }

                    override fun onUnityAdsShowClick(placementId: String) = Unit

                    override fun onUnityAdsShowComplete(
                        placementId: String,
                        state: UnityAds.UnityAdsShowCompletionState
                    ) {
                        Log.d(TAG, "Rewarded completed: $placementId ($state)")
                        mainHandler.post {
                            if (state == UnityAds.UnityAdsShowCompletionState.COMPLETED) {
                                onRewarded()
                            }
                            loadRewarded()
                            onClosed()
                        }
                    }
                }
            )
        }.onFailure {
            loadRewarded()
            onUnavailable()
            onClosed()
        }
    }

    fun showRewardedThenContinue(
        activity: Activity,
        onRewarded: () -> Unit = {},
        onUnavailable: () -> Unit = {},
        onContinue: (rewarded: Boolean) -> Unit
    ) {
        var continued = false
        var earned = false
        val continueOnce: () -> Unit = {
            if (!continued) {
                continued = true
                onContinue(earned)
            }
        }
        showRewarded(
            activity = activity,
            onRewarded = {
                earned = true
                onRewarded()
            },
            onUnavailable = {
                onUnavailable()
                continueOnce()
            },
            onClosed = {
                continueOnce()
            }
        )
    }
}
