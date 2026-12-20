package com.example.ads

import android.util.Log
import android.view.Gravity
import android.widget.FrameLayout
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.layout.wrapContentSize
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import androidx.compose.ui.viewinterop.AndroidView
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import com.example.auth.findActivity
import com.unity3d.services.banners.BannerErrorInfo
import com.unity3d.services.banners.BannerView
import com.unity3d.services.banners.UnityBannerSize

@Suppress("DEPRECATION")
@Composable
fun UnityBannerAd(
    modifier: Modifier = Modifier,
    placementId: String = UnityAdsManager.PLACEMENT_BANNER
) {
    val context = LocalContext.current
    val activity = remember(context) { context.findActivity() }
    val isInitialized by UnityAdsManager.isInitialized.collectAsStateWithLifecycle()
    val isAdsRemoved by UnityAdsManager.isAdsRemoved.collectAsStateWithLifecycle()
    var isLoaded by remember { mutableStateOf(false) }

    if (isAdsRemoved || !isInitialized || activity == null) return

    val bannerView = remember(activity, placementId) {
        BannerView(activity, placementId, UnityBannerSize(320, 50)).apply {
            layoutParams = FrameLayout.LayoutParams(
                FrameLayout.LayoutParams.WRAP_CONTENT,
                FrameLayout.LayoutParams.WRAP_CONTENT,
                Gravity.CENTER
            )
            listener = object : BannerView.Listener() {
                override fun onBannerLoaded(view: BannerView) {
                    isLoaded = true
                }

                override fun onBannerFailedToLoad(view: BannerView, errorInfo: BannerErrorInfo) {
                    isLoaded = false
                    Log.w("UnityBannerAd", "Banner failed ($placementId): ${errorInfo.errorMessage}")
                }

                override fun onBannerClick(view: BannerView) = Unit
                override fun onBannerLeftApplication(view: BannerView) = Unit
            }
            load()
        }
    }

    DisposableEffect(bannerView) {
        onDispose {
            runCatching { bannerView.destroy() }
        }
    }

    CompositionLocalProvider(LocalLayoutDirection provides LayoutDirection.Ltr) {
        Box(
            modifier = modifier
                .fillMaxWidth()
                .height(if (isLoaded) 50.dp else 0.dp)
                .testTag("unity_banner_ad"),
            contentAlignment = Alignment.BottomCenter
        ) {
            AndroidView(
                factory = { ctx ->
                    FrameLayout(ctx).apply {
                        setBackgroundColor(android.graphics.Color.TRANSPARENT)
                        addView(bannerView)
                    }
                },
                modifier = Modifier
                    .widthIn(max = 320.dp)
                    .wrapContentSize(Alignment.Center)
            )
        }
    }
}
