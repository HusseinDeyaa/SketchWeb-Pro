package com.example.ui

import android.annotation.SuppressLint
import android.app.AlertDialog
import android.content.Intent
import android.net.Uri
import android.view.ViewGroup
import android.webkit.DownloadListener
import android.webkit.JsPromptResult
import android.webkit.JsResult
import android.webkit.RenderProcessGoneDetail
import android.webkit.ValueCallback
import android.webkit.WebChromeClient
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import android.app.Activity
import android.widget.EditText
import androidx.activity.compose.BackHandler
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.IntentSenderRequest
import androidx.activity.result.contract.ActivityResultContracts
import com.example.data.GoogleServicesApiClient
import com.example.data.SwStorageManager
import android.os.Build
import android.provider.Settings
import com.google.android.gms.auth.api.identity.AuthorizationRequest
import com.google.android.gms.auth.api.identity.Identity
import com.google.android.gms.common.api.Scope
import kotlinx.coroutines.launch
import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.FullscreenExit
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.LinearProgressIndicator
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.rememberUpdatedState
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.unit.dp
import androidx.compose.ui.viewinterop.AndroidView
import com.example.R
import com.example.ads.UnityAdsManager
import com.example.auth.findActivity
import com.example.bridge.SketchWebBridgeCallbacks
import com.example.bridge.SketchWebJsBridge
import com.example.data.SketchWebAssetReader
import org.json.JSONObject

@SuppressLint("SetJavaScriptEnabled")
@Composable
fun WorkspaceWebViewHost(
    isActive: Boolean,
    isFullscreen: Boolean,
    progress: Int,
    signedInEmail: String,
    signedInName: String,
    onProgressChanged: (Int) -> Unit,
    onRequestExitFullscreen: () -> Unit,
    onRequestGoogleAccount: () -> Unit,
    onSaveBackup: (String) -> Unit,
    onSaveProjectFolder: (String, String) -> Unit,
    onSaveProjectAsset: (String, String, String) -> Unit,
    onSaveZip: (String, String) -> Unit,
    onBuildAndroidApp: (String) -> Unit,
    onSaveAccountSettings: (String, Boolean, String) -> Unit,
    onDeleteProject: (String, String) -> Unit,
    onOpenExportsTab: () -> Unit,
    onFileError: () -> Unit,
    onExitApp: () -> Unit,
    onEditorActiveChanged: (Boolean) -> Unit,
    onWebViewCreated: (WebView) -> Unit,
    onWebViewPageFinished: (WebView) -> Unit,
    appTheme: String = "oled",
    onAppThemeChanged: (String) -> Unit = {},
    modifier: Modifier = Modifier
) {
    val context = LocalContext.current
    val scope = rememberCoroutineScope()
    val currentOnAppThemeChanged by rememberUpdatedState(onAppThemeChanged)

    var webViewRef by remember { mutableStateOf<WebView?>(null) }
    var pendingBridgePurpose by remember { mutableStateOf<String?>(null) }
    var pendingFileChooserCallback by remember { mutableStateOf<ValueCallback<Array<Uri>>?>(null) }

    val singleBridgeFilePicker = rememberLauncherForActivityResult(
        contract = ActivityResultContracts.OpenDocument()
    ) { uri: Uri? ->
        val purpose = pendingBridgePurpose ?: "asset"
        pendingBridgePurpose = null
        if (uri != null) {
            SketchWebJsBridge.dispatchPickedFileToWebView(
                context = context,
                webView = webViewRef,
                scope = scope,
                purpose = purpose,
                uri = uri,
                onError = onFileError
            )
        }
    }

    val multiBridgeFilePicker = rememberLauncherForActivityResult(
        contract = ActivityResultContracts.OpenMultipleDocuments()
    ) { uris: List<Uri> ->
        val purpose = pendingBridgePurpose ?: "asset"
        pendingBridgePurpose = null
        if (uris.isNotEmpty()) {
            SketchWebJsBridge.dispatchPickedFilesSequentially(
                context = context,
                webView = webViewRef,
                scope = scope,
                purpose = purpose,
                uris = uris,
                onError = onFileError
            )
        }
    }

    val singleWebFileChooser = rememberLauncherForActivityResult(
        contract = ActivityResultContracts.OpenDocument()
    ) { uri: Uri? ->
        val cb = pendingFileChooserCallback
        pendingFileChooserCallback = null
        cb?.onReceiveValue(if (uri != null) arrayOf(uri) else null)
    }

    val multiWebFileChooser = rememberLauncherForActivityResult(
        contract = ActivityResultContracts.OpenMultipleDocuments()
    ) { uris: List<Uri> ->
        val cb = pendingFileChooserCallback
        pendingFileChooserCallback = null
        cb?.onReceiveValue(if (uris.isNotEmpty()) uris.toTypedArray() else null)
    }

    var cachedFirebaseToken by remember { mutableStateOf<String?>(null) }
    var cachedAdsenseToken by remember { mutableStateOf<String?>(null) }
    var pendingOAuthAction by remember { mutableStateOf<Pair<String, String?>?>(null) }

    fun executeWithOAuthToken(action: String, arg: String?, accessToken: String) {
        scope.launch {
            when (action) {
                "firebase_projects" -> {
                    cachedFirebaseToken = accessToken
                    GoogleServicesApiClient.fetchFirebaseProjects(accessToken)
                        .onSuccess { json ->
                            SketchWebJsBridge.dispatchFirebaseProjectsToWebView(webViewRef, true, json, "")
                        }
                        .onFailure { err ->
                            cachedFirebaseToken = null
                            SketchWebJsBridge.dispatchFirebaseProjectsToWebView(
                                webViewRef,
                                false,
                                "[]",
                                err.localizedMessage ?: "تعذر جلب مشاريع Firebase"
                            )
                        }
                }
                "firebase_config" -> {
                    cachedFirebaseToken = accessToken
                    val pid = arg.orEmpty()
                    GoogleServicesApiClient.fetchFirebaseProjectConfig(accessToken, pid)
                        .onSuccess { json ->
                            SketchWebJsBridge.dispatchFirebaseConfigToWebView(webViewRef, true, json, "")
                        }
                        .onFailure { err ->
                            SketchWebJsBridge.dispatchFirebaseConfigToWebView(
                                webViewRef,
                                false,
                                "{}",
                                err.localizedMessage ?: "تعذر جلب إعدادات المشروع"
                            )
                        }
                }
                "adsense_units" -> {
                    cachedAdsenseToken = accessToken
                    GoogleServicesApiClient.fetchAdsenseAccountAndUnits(accessToken)
                        .onSuccess { json ->
                            SketchWebJsBridge.dispatchAdsenseDataToWebView(webViewRef, true, json, "")
                        }
                        .onFailure { err ->
                            cachedAdsenseToken = null
                            SketchWebJsBridge.dispatchAdsenseDataToWebView(
                                webViewRef,
                                false,
                                "{}",
                                err.localizedMessage ?: "تعذر جلب بيانات AdSense"
                            )
                        }
                }
            }
        }
    }

    val googleOAuthResolutionLauncher = rememberLauncherForActivityResult(
        contract = ActivityResultContracts.StartIntentSenderForResult()
    ) { result ->
        val pending = pendingOAuthAction
        pendingOAuthAction = null
        if (pending == null) return@rememberLauncherForActivityResult
        val (action, arg) = pending
        if (result.resultCode == Activity.RESULT_OK && result.data != null) {
            runCatching {
                val authRes = Identity.getAuthorizationClient(context)
                    .getAuthorizationResultFromIntent(result.data)
                val token = authRes.accessToken
                if (!token.isNullOrBlank()) {
                    executeWithOAuthToken(action, arg, token)
                } else {
                    throw IllegalStateException("لم يتم استلام رمز الصلاحية من Google")
                }
            }.onFailure { err ->
                val msg = err.localizedMessage ?: "تعذر إتمام صلاحية Google"
                when (action) {
                    "firebase_projects" -> SketchWebJsBridge.dispatchFirebaseProjectsToWebView(webViewRef, false, "[]", msg)
                    "firebase_config" -> SketchWebJsBridge.dispatchFirebaseConfigToWebView(webViewRef, false, "{}", msg)
                    "adsense_units" -> SketchWebJsBridge.dispatchAdsenseDataToWebView(webViewRef, false, "{}", msg)
                }
            }
        } else {
            val cancelMsg = "تم إلغاء إذن الوصول إلى حساب Google"
            when (action) {
                "firebase_projects" -> SketchWebJsBridge.dispatchFirebaseProjectsToWebView(webViewRef, false, "[]", cancelMsg)
                "firebase_config" -> SketchWebJsBridge.dispatchFirebaseConfigToWebView(webViewRef, false, "{}", cancelMsg)
                "adsense_units" -> SketchWebJsBridge.dispatchAdsenseDataToWebView(webViewRef, false, "{}", cancelMsg)
            }
        }
    }

    fun requestGoogleScopeAndRun(scopeUrl: String, action: String, arg: String? = null) {
        val cached = if (scopeUrl == GoogleServicesApiClient.SCOPE_FIREBASE_READONLY) {
            cachedFirebaseToken
        } else {
            cachedAdsenseToken
        }
        if (!cached.isNullOrBlank()) {
            executeWithOAuthToken(action, arg, cached)
            return
        }
        val req = AuthorizationRequest.builder()
            .setRequestedScopes(listOf(Scope(scopeUrl)))
            .build()
        Identity.getAuthorizationClient(context)
            .authorize(req)
            .addOnSuccessListener { authResult ->
                if (authResult.hasResolution()) {
                    val intentSender = authResult.pendingIntent?.intentSender
                    if (intentSender != null) {
                        pendingOAuthAction = action to arg
                        googleOAuthResolutionLauncher.launch(
                            IntentSenderRequest.Builder(intentSender).build()
                        )
                    } else {
                        val msg = "تعذر فتح نافذة صلاحيات Google"
                        when (action) {
                            "firebase_projects" -> SketchWebJsBridge.dispatchFirebaseProjectsToWebView(webViewRef, false, "[]", msg)
                            "firebase_config" -> SketchWebJsBridge.dispatchFirebaseConfigToWebView(webViewRef, false, "{}", msg)
                            "adsense_units" -> SketchWebJsBridge.dispatchAdsenseDataToWebView(webViewRef, false, "{}", msg)
                        }
                    }
                } else {
                    val token = authResult.accessToken
                    if (!token.isNullOrBlank()) {
                        executeWithOAuthToken(action, arg, token)
                    } else {
                        val msg = "لم يتم منح رمز الوصول من Google"
                        when (action) {
                            "firebase_projects" -> SketchWebJsBridge.dispatchFirebaseProjectsToWebView(webViewRef, false, "[]", msg)
                            "firebase_config" -> SketchWebJsBridge.dispatchFirebaseConfigToWebView(webViewRef, false, "{}", msg)
                            "adsense_units" -> SketchWebJsBridge.dispatchAdsenseDataToWebView(webViewRef, false, "{}", msg)
                        }
                    }
                }
            }
            .addOnFailureListener { err ->
                val msg = err.localizedMessage ?: "تعذر الاتصال بخدمة صلاحيات Google"
                when (action) {
                    "firebase_projects" -> SketchWebJsBridge.dispatchFirebaseProjectsToWebView(webViewRef, false, "[]", msg)
                    "firebase_config" -> SketchWebJsBridge.dispatchFirebaseConfigToWebView(webViewRef, false, "{}", msg)
                    "adsense_units" -> SketchWebJsBridge.dispatchAdsenseDataToWebView(webViewRef, false, "{}", msg)
                }
            }
    }

    val bridge = remember(scope) {
        SketchWebJsBridge(
            scope = scope,
            callbacks = object : SketchWebBridgeCallbacks {
                override fun onPickFileRequested(purpose: String) {
                    pendingBridgePurpose = purpose
                    val mimes = SketchWebJsBridge.mimeTypesForPurpose(purpose)
                    if (purpose in setOf("asset", "image", "audio", "video")) {
                        multiBridgeFilePicker.launch(mimes)
                    } else {
                        singleBridgeFilePicker.launch(mimes)
                    }
                }

                override fun onPickGoogleAccountRequested() {
                    onRequestGoogleAccount()
                }

                override fun onSaveBackup(payloadJson: String) {
                    onSaveBackup(payloadJson)
                }

                override fun onSaveProjectFolder(name: String, filesJson: String) {
                    onSaveProjectFolder(name, filesJson)
                }

                override fun onSaveProjectAsset(
                    projectName: String,
                    assetPath: String,
                    base64Data: String
                ) {
                    onSaveProjectAsset(projectName, assetPath, base64Data)
                }

                override fun onSaveZip(base64Data: String, zipName: String) {
                    onSaveZip(base64Data, zipName)
                }

                override fun onBuildAndroidApp(configJson: String) {
                    onBuildAndroidApp(configJson)
                }

                override fun onSaveAccountSettings(
                    pubId: String,
                    autoAds: Boolean,
                    firebaseConfigJson: String
                ) {
                    onSaveAccountSettings(pubId, autoAds, firebaseConfigJson)
                }

                override fun onDeleteProject(name: String, id: String) {
                    onDeleteProject(name, id)
                }

                override fun onOpenExportsTab() {
                    onOpenExportsTab()
                }

                override fun onExitApp() {
                    onExitApp()
                }

                override fun onEditorActiveChanged(active: Boolean) {
                    onEditorActiveChanged(active)
                }

                override fun onFetchGoogleFirebaseProjects() {
                    requestGoogleScopeAndRun(
                        scopeUrl = GoogleServicesApiClient.SCOPE_FIREBASE_READONLY,
                        action = "firebase_projects"
                    )
                }

                override fun onFetchGoogleFirebaseProjectConfig(projectId: String) {
                    requestGoogleScopeAndRun(
                        scopeUrl = GoogleServicesApiClient.SCOPE_FIREBASE_READONLY,
                        action = "firebase_config",
                        arg = projectId
                    )
                }

                override fun onFetchGoogleAdsenseUnits() {
                    requestGoogleScopeAndRun(
                        scopeUrl = GoogleServicesApiClient.SCOPE_ADSENSE_READONLY,
                        action = "adsense_units"
                    )
                }

                override fun onLaunchCodeOnTheGo(folderName: String) {
                    val pm = context.packageManager
                    val launchIntent = pm.getLaunchIntentForPackage("org.appdevforall.codeonthego")
                        ?: pm.getLaunchIntentForPackage("com.itsaky.androidide")
                    if (launchIntent != null) {
                        launchIntent.addFlags(android.content.Intent.FLAG_ACTIVITY_NEW_TASK)
                        runCatching { context.startActivity(launchIntent) }
                    } else {
                        val pathHint = if (folderName.isNotBlank()) "Download/SW/$folderName" else "Download/SW"
                        android.widget.Toast.makeText(
                            context,
                            "ثبّت تطبيق Code on the Go ثم افتح المجلد: $pathHint",
                            android.widget.Toast.LENGTH_LONG
                        ).show()
                    }
                }

                override fun onShowInterstitialAd() {
                    val activity = context.findActivity() ?: return
                    UnityAdsManager.showInterstitial(activity, force = true)
                }

                override fun onShowRewardedAd() {
                    val activity = context.findActivity() ?: return
                    UnityAdsManager.showRewarded(
                        activity = activity,
                        onRewarded = {
                            android.widget.Toast.makeText(
                                context,
                                context.getString(R.string.unity_ad_reward_thanks),
                                android.widget.Toast.LENGTH_SHORT
                            ).show()
                        },
                        onUnavailable = {
                            android.widget.Toast.makeText(
                                context,
                                context.getString(R.string.unity_ad_not_ready),
                                android.widget.Toast.LENGTH_SHORT
                            ).show()
                        }
                    )
                }

                override fun onShowInterstitialThenCallback(actionId: String) {
                    val activity = context.findActivity()
                    if (activity == null) {
                        SketchWebJsBridge.dispatchInterstitialActionCallback(webViewRef, actionId)
                        return
                    }
                    UnityAdsManager.showInterstitial(
                        activity = activity,
                        force = true,
                        onClosed = {
                            SketchWebJsBridge.dispatchInterstitialActionCallback(webViewRef, actionId)
                        }
                    )
                }

                override fun onShowRewardedThenCallback(actionId: String) {
                    val activity = context.findActivity()
                    if (activity == null) {
                        SketchWebJsBridge.dispatchRewardedActionCallback(webViewRef, actionId, false)
                        return
                    }
                    UnityAdsManager.showRewardedThenContinue(
                        activity = activity,
                        onRewarded = {
                            android.widget.Toast.makeText(
                                context,
                                context.getString(R.string.unity_ad_reward_thanks),
                                android.widget.Toast.LENGTH_SHORT
                            ).show()
                        },
                        onContinue = { rewarded ->
                            SketchWebJsBridge.dispatchRewardedActionCallback(webViewRef, actionId, rewarded)
                        }
                    )
                }

                override fun onInstallApk(fileName: String) {
                    val safeName = fileName.substringAfterLast('/').substringAfterLast('\\')
                    if (!safeName.lowercase().endsWith(".apk")) return
                    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O &&
                        !context.packageManager.canRequestPackageInstalls()
                    ) {
                        android.widget.Toast.makeText(
                            context,
                            "اسمح بتثبيت التطبيقات من هذا المصدر ثم اضغط تثبيت مرة أخرى",
                            android.widget.Toast.LENGTH_LONG
                        ).show()
                        runCatching {
                            val permIntent = Intent(
                                Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES,
                                Uri.parse("package:${context.packageName}")
                            ).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                            context.startActivity(permIntent)
                        }
                        return
                    }
                    val apkUri = SwStorageManager(context).getShareUriForItem(safeName)
                    if (apkUri == null) {
                        android.widget.Toast.makeText(
                            context,
                            "تعذر العثور على ملف APK داخل مجلد SW: $safeName",
                            android.widget.Toast.LENGTH_LONG
                        ).show()
                        return
                    }
                    runCatching {
                        val installIntent = Intent(Intent.ACTION_VIEW).apply {
                            setDataAndType(apkUri, "application/vnd.android.package-archive")
                            addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
                            addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                        }
                        context.startActivity(installIntent)
                    }.onFailure {
                        android.widget.Toast.makeText(
                            context,
                            "تعذر فتح مثبّت التطبيقات تلقائياً؛ افتح مجلد SW وثبّت الملف يدوياً",
                            android.widget.Toast.LENGTH_LONG
                        ).show()
                    }
                }

                override fun onPurchaseAdFreePlan(productId: String) {
                    UnityAdsManager.refreshEntitlement(context)
                    if (UnityAdsManager.isAdsRemoved.value) {
                        SketchWebJsBridge.dispatchBillingResultToWebView(
                            webViewRef,
                            true,
                            "اشتراك إزالة الإعلانات مفعّل بالفعل على هذا الجهاز.",
                            UnityAdsManager.adFreePlanId.value,
                            UnityAdsManager.adFreeExpiresAtMs.value
                        )
                        return
                    }
                    val msg = "تم تجهيز الخطة ($productId) بانتظار ربط Google Play Billing ومعرّفات المنتجات من Google Play Console لتفعيل الدفع الحقيقي."
                    SketchWebJsBridge.dispatchBillingResultToWebView(webViewRef, false, msg, "", 0L)
                }

                override fun onRestoreAdFreePurchases() {
                    UnityAdsManager.refreshEntitlement(context)
                    val active = UnityAdsManager.isAdsRemoved.value
                    val msg = if (active) {
                        "تمت استعادة اشتراك إزالة الإعلانات بنجاح."
                    } else {
                        "لا توجد مشتريات نشطة مسجّلة حالياً (يتطلب ربط Google Play Console للاستعادة من المتجر)."
                    }
                    SketchWebJsBridge.dispatchBillingResultToWebView(
                        webViewRef,
                        active,
                        msg,
                        UnityAdsManager.adFreePlanId.value,
                        UnityAdsManager.adFreeExpiresAtMs.value
                    )
                }

                override fun onGetAdFreeStatus() {
                    UnityAdsManager.refreshEntitlement(context)
                    SketchWebJsBridge.dispatchBillingResultToWebView(
                        webViewRef,
                        UnityAdsManager.isAdsRemoved.value,
                        "",
                        UnityAdsManager.adFreePlanId.value,
                        UnityAdsManager.adFreeExpiresAtMs.value
                    )
                }

                override fun onAppThemeChanged(theme: String) {
                    currentOnAppThemeChanged(theme)
                }
            }
        )
    }

    val retainedWebView = remember(context) {
        WebView(context).apply {
            layoutParams = ViewGroup.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                ViewGroup.LayoutParams.MATCH_PARENT
            )
            isFocusable = true
            isFocusableInTouchMode = true
            setBackgroundColor(splashPaletteForTheme(appTheme).backgroundInt)
            overScrollMode = WebView.OVER_SCROLL_NEVER

            settings.apply {
                javaScriptEnabled = true
                domStorageEnabled = true
                databaseEnabled = true
                mediaPlaybackRequiresUserGesture = false
                cacheMode = WebSettings.LOAD_DEFAULT
                useWideViewPort = true
                loadWithOverviewMode = true
                builtInZoomControls = false
                displayZoomControls = false
                allowFileAccess = false
                allowContentAccess = false
                @Suppress("DEPRECATION")
                allowFileAccessFromFileURLs = false
                @Suppress("DEPRECATION")
                allowUniversalAccessFromFileURLs = false
            }

            addJavascriptInterface(bridge, SketchWebJsBridge.INTERFACE_NAME)

            webViewClient = object : WebViewClient() {
                override fun onPageFinished(view: WebView?, url: String?) {
                    super.onPageFinished(view, url)
                    if (signedInEmail.isNotBlank()) {
                        val js = "if (typeof window.onNativeGoogleAuthSynced === 'function') { window.onNativeGoogleAuthSynced(${JSONObject.quote(signedInEmail)}, ${JSONObject.quote(signedInName)}); }"
                        view?.evaluateJavascript(js, null)
                    }
                    if (view != null) {
                        onWebViewPageFinished(view)
                    }
                }

                override fun onRenderProcessGone(
                    view: WebView?,
                    detail: RenderProcessGoneDetail?
                ): Boolean {
                    runCatching {
                        view?.reload()
                    }
                    onFileError()
                    return true
                }

                override fun shouldInterceptRequest(
                    view: WebView?,
                    request: WebResourceRequest?
                ): WebResourceResponse? {
                    val uri = request?.url ?: return null
                    if (uri.scheme.equals("https", ignoreCase = true) &&
                        uri.host.equals(SketchWebAssetReader.VIRTUAL_HOST, ignoreCase = true)
                    ) {
                        return serveLocalSketchWebAsset(context, uri.path.orEmpty())
                    }
                    return null
                }

                override fun shouldOverrideUrlLoading(
                    view: WebView?,
                    request: WebResourceRequest?
                ): Boolean {
                    val uri = request?.url ?: return false
                    return handleCustomOrExternalUri(uri, view)
                }

                @Deprecated("Deprecated in Java")
                override fun shouldOverrideUrlLoading(view: WebView?, url: String?): Boolean {
                    val uri = url?.let { runCatching { Uri.parse(it) }.getOrNull() } ?: return false
                    return handleCustomOrExternalUri(uri, view)
                }

                private fun handleCustomOrExternalUri(uri: Uri, view: WebView?): Boolean {
                    val scheme = uri.scheme?.lowercase().orEmpty()
                    if (scheme == "swapp") {
                        handleSwAppScheme(uri, view)
                        return true
                    }
                    if (scheme == "https" && uri.host.equals(SketchWebAssetReader.VIRTUAL_HOST, ignoreCase = true)) {
                        return false
                    }
                    if (scheme == "http" || scheme == "https" || scheme == "mailto") {
                        runCatching {
                            context.startActivity(Intent(Intent.ACTION_VIEW, uri))
                        }
                        return true
                    }
                    return true
                }

                private fun handleSwAppScheme(uri: Uri, view: WebView?) {
                    when (uri.host?.lowercase()) {
                        "pick_google" -> onRequestGoogleAccount()
                        "exit_app" -> onExitApp()
                        "delete_project" -> onDeleteProject(
                            uri.getQueryParameter("name").orEmpty(),
                            uri.getQueryParameter("id").orEmpty()
                        )
                        "save_backup" -> view?.evaluateJavascript("window.__SW_PENDING_BACKUP__ || ''") { raw ->
                            val decoded = unquoteJsString(raw)
                            if (decoded.isNotBlank()) onSaveBackup(decoded)
                        }
                        "save_folder" -> {
                            val name = uri.getQueryParameter("name").orEmpty()
                            view?.evaluateJavascript("window.__SW_PENDING_FOLDER__ || ''") { raw ->
                                val decoded = unquoteJsString(raw)
                                if (name.isNotBlank() && decoded.isNotBlank()) {
                                    onSaveProjectFolder(name, decoded)
                                }
                            }
                        }
                        "save_zip" -> {
                            val zipName = uri.getQueryParameter("name").orEmpty().ifBlank { "project.zip" }
                            view?.evaluateJavascript("window.__SW_PENDING_ZIP__ || ''") { raw ->
                                val decoded = unquoteJsString(raw)
                                if (decoded.isNotBlank()) onSaveZip(decoded, zipName)
                            }
                        }
                    }
                }
            }

            webChromeClient = object : WebChromeClient() {
                override fun onProgressChanged(view: WebView?, newProgress: Int) {
                    onProgressChanged(newProgress)
                }

                override fun onShowFileChooser(
                    webView: WebView?,
                    filePathCallback: ValueCallback<Array<Uri>>?,
                    fileChooserParams: FileChooserParams?
                ): Boolean {
                    pendingFileChooserCallback?.onReceiveValue(null)
                    pendingFileChooserCallback = filePathCallback

                    val mimeTypes = fileChooserParams?.acceptTypes
                        ?.filter { !it.isNullOrBlank() }
                        ?.map { type -> if (type.startsWith(".")) "*/*" else type }
                        ?.distinct()
                        ?.toTypedArray()
                        ?.takeIf { it.isNotEmpty() }
                        ?: arrayOf("*/*")

                    return runCatching {
                        if (fileChooserParams?.mode == FileChooserParams.MODE_OPEN_MULTIPLE) {
                            multiWebFileChooser.launch(mimeTypes)
                        } else {
                            singleWebFileChooser.launch(mimeTypes)
                        }
                        true
                    }.getOrElse {
                        pendingFileChooserCallback?.onReceiveValue(null)
                        pendingFileChooserCallback = null
                        false
                    }
                }

                override fun onJsAlert(
                    view: WebView?,
                    url: String?,
                    message: String?,
                    result: JsResult?
                ): Boolean {
                    AlertDialog.Builder(context)
                        .setMessage(message.orEmpty())
                        .setPositiveButton(R.string.dialog_ok) { _, _ -> result?.confirm() }
                        .setOnCancelListener { result?.cancel() }
                        .show()
                    return true
                }

                override fun onJsConfirm(
                    view: WebView?,
                    url: String?,
                    message: String?,
                    result: JsResult?
                ): Boolean {
                    AlertDialog.Builder(context)
                        .setMessage(message.orEmpty())
                        .setPositiveButton(R.string.dialog_ok) { _, _ -> result?.confirm() }
                        .setNegativeButton(R.string.dialog_cancel) { _, _ -> result?.cancel() }
                        .setOnCancelListener { result?.cancel() }
                        .show()
                    return true
                }

                override fun onJsPrompt(
                    view: WebView?,
                    url: String?,
                    message: String?,
                    defaultValue: String?,
                    result: JsPromptResult?
                ): Boolean {
                    val input = EditText(context).apply {
                        setText(defaultValue.orEmpty())
                    }
                    AlertDialog.Builder(context)
                        .setMessage(message.orEmpty())
                        .setView(input)
                        .setPositiveButton(R.string.dialog_ok) { _, _ ->
                            result?.confirm(input.text?.toString().orEmpty())
                        }
                        .setNegativeButton(R.string.dialog_cancel) { _, _ -> result?.cancel() }
                        .setOnCancelListener { result?.cancel() }
                        .show()
                    return true
                }
            }

            setDownloadListener(DownloadListener { url, _, contentDisposition, _, _ ->
                if (url.startsWith("blob:")) {
                    val suggestedName = Regex("""filename="?([^";]+)"?""")
                        .find(contentDisposition.orEmpty())?.groupValues?.getOrNull(1)
                        ?: "sketchweb_export.zip"
                    val js = """
                        (function() {
                          fetch(${JSONObject.quote(url)})
                            .then(function(r){ return r.blob(); })
                            .then(function(b){
                              var fr = new FileReader();
                              fr.onloadend = function() {
                                var res = fr.result || '';
                                var b64 = res.indexOf(',') >= 0 ? res.split(',')[1] : res;
                                if (window.SketchWebBridge && window.SketchWebBridge.saveZipToDownloads) {
                                  window.SketchWebBridge.saveZipToDownloads(b64, ${JSONObject.quote(suggestedName)});
                                }
                              };
                              fr.readAsDataURL(b);
                            }).catch(function(){});
                        })();
                    """.trimIndent()
                    evaluateJavascript(js, null)
                } else if (url.startsWith("http://") || url.startsWith("https://")) {
                    runCatching {
                        context.startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(url)))
                    }
                }
            })

            loadUrl(SketchWebAssetReader.ENTRY_URL)
        }.also {
            webViewRef = it
            onWebViewCreated(it)
        }
    }

    DisposableEffect(Unit) {
        onDispose {
            pendingFileChooserCallback?.onReceiveValue(null)
            pendingFileChooserCallback = null
            retainedWebView.removeJavascriptInterface(SketchWebJsBridge.INTERFACE_NAME)
            retainedWebView.stopLoading()
            retainedWebView.destroy()
        }
    }

    BackHandler(enabled = isActive) {
        SketchWebJsBridge.dispatchAndroidBackToWebView(webViewRef)
    }

    Box(modifier = modifier.fillMaxSize()) {
        AndroidView(
            factory = { retainedWebView },
            update = { view ->
                view.visibility = if (isActive) android.view.View.VISIBLE else android.view.View.GONE
                view.setBackgroundColor(splashPaletteForTheme(appTheme).backgroundInt)
            },
            modifier = Modifier
                .fillMaxSize()
                .testTag("sketchweb_webview")
        )

        AnimatedVisibility(
            visible = progress in 1..99,
            enter = fadeIn(),
            exit = fadeOut(),
            modifier = Modifier.align(Alignment.TopCenter)
        ) {
            LinearProgressIndicator(
                progress = { progress / 100f },
                modifier = Modifier
                    .fillMaxWidth()
                    .height(3.dp),
                color = MaterialTheme.colorScheme.primary,
                trackColor = MaterialTheme.colorScheme.surface
            )
        }

        AnimatedVisibility(
            visible = isFullscreen,
            enter = fadeIn(),
            exit = fadeOut(),
            modifier = Modifier
                .align(Alignment.BottomEnd)
                .padding(end = 14.dp, bottom = 60.dp)
        ) {
            Surface(
                shape = RoundedCornerShape(14.dp),
                color = MaterialTheme.colorScheme.surfaceContainerHigh.copy(alpha = 0.92f),
                tonalElevation = 6.dp
            ) {
                IconButton(
                    onClick = onRequestExitFullscreen,
                    modifier = Modifier.testTag("exit_fullscreen_button")
                ) {
                    Icon(
                        imageVector = Icons.Rounded.FullscreenExit,
                        contentDescription = stringResource(R.string.workspace_fullscreen_exit),
                        tint = MaterialTheme.colorScheme.primary
                    )
                }
            }
        }
    }
}

private fun serveLocalSketchWebAsset(
    context: android.content.Context,
    rawPath: String
): WebResourceResponse? {
    val cleanedPath = rawPath.trimStart('/').ifBlank { "index.html" }
    val segments = cleanedPath.split('/')
    if (segments.any { it.isBlank() || it == "." || it == ".." || it.contains('\\') || it.contains('\u0000') }) {
        return null
    }
    val assetPath = "${SketchWebAssetReader.ASSET_ROOT_DIR}/$cleanedPath"
    val mimeType = when {
        cleanedPath.endsWith(".html", ignoreCase = true) -> "text/html"
        cleanedPath.endsWith(".css", ignoreCase = true) -> "text/css"
        cleanedPath.endsWith(".js", ignoreCase = true) -> "application/javascript"
        cleanedPath.endsWith(".json", ignoreCase = true) -> "application/json"
        cleanedPath.endsWith(".svg", ignoreCase = true) -> "image/svg+xml"
        else -> "application/octet-stream"
    }
    return runCatching {
        val stream = context.assets.open(assetPath)
        WebResourceResponse(mimeType, "UTF-8", stream)
    }.getOrNull()
}

private fun unquoteJsString(raw: String?): String {
    if (raw.isNullOrBlank() || raw == "null") return ""
    return runCatching {
        JSONObject("{\"v\":$raw}").optString("v", "")
    }.getOrDefault("")
}
