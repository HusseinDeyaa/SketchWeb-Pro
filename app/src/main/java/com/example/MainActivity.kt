package com.example

import android.content.Context
import android.graphics.drawable.ColorDrawable
import android.os.Bundle
import android.webkit.WebView
import androidx.activity.ComponentActivity
import androidx.activity.SystemBarStyle
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.ime
import androidx.compose.foundation.layout.imePadding
import androidx.compose.foundation.layout.navigationBars
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.statusBars
import androidx.compose.foundation.layout.windowInsetsPadding
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.Code
import androidx.compose.material.icons.outlined.Folder
import androidx.compose.material.icons.rounded.Code
import androidx.compose.material.icons.rounded.Folder
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.NavigationBar
import androidx.compose.material3.NavigationBarItem
import androidx.compose.material3.NavigationRail
import androidx.compose.material3.NavigationRailItem
import androidx.compose.material3.Scaffold
import androidx.compose.material3.SnackbarHost
import androidx.compose.material3.SnackbarHostState
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.key
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import android.widget.Toast
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.credentials.CredentialManager
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.lifecycle.viewmodel.compose.viewModel
import com.example.ads.UnityAdsManager
import com.example.ads.UnityBannerAd
import com.example.auth.buildLegacyGoogleSignInIntent
import com.example.auth.findActivity
import com.example.auth.handleLegacyGoogleSignInResult
import com.example.auth.onGoogleSignInClicked
import com.example.auth.signOutGoogle
import com.example.bridge.SketchWebJsBridge
import com.example.ui.AppDestination
import com.example.ui.AuthScreen
import com.example.ui.ExportsScreen
import com.example.ui.SketchWebViewModel
import com.example.ui.SplashScreen
import com.example.ui.WorkspaceWebViewHost
import com.example.ui.splashPaletteForTheme
import com.example.ui.theme.SketchWebTheme
import com.google.firebase.Firebase
import com.google.firebase.auth.FirebaseAuth
import com.google.firebase.auth.FirebaseUser
import com.google.firebase.auth.auth

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        UnityAdsManager.initialize(applicationContext)
        val prefs = getSharedPreferences("sketchweb_prefs", Context.MODE_PRIVATE)
        val savedTheme = prefs.getString("app_theme", "oled") ?: "oled"
        val initialBarColor = splashPaletteForTheme(savedTheme).backgroundInt
        window.setBackgroundDrawable(ColorDrawable(initialBarColor))
        enableEdgeToEdge(
            statusBarStyle = SystemBarStyle.dark(initialBarColor),
            navigationBarStyle = SystemBarStyle.dark(initialBarColor)
        )
        setContent {
            var appTheme by remember { mutableStateOf(savedTheme) }
            var showSplash by remember { mutableStateOf(true) }

            LaunchedEffect(appTheme) {
                val barColor = splashPaletteForTheme(appTheme).backgroundInt
                window.setBackgroundDrawable(ColorDrawable(barColor))
                enableEdgeToEdge(
                    statusBarStyle = SystemBarStyle.dark(barColor),
                    navigationBarStyle = SystemBarStyle.dark(barColor)
                )
            }

            SketchWebTheme(darkTheme = true) {
                Box(modifier = Modifier.fillMaxSize()) {
                    SketchWebAuthGate(
                        appTheme = appTheme,
                        showAuthPromptAllowed = !showSplash,
                        onAppThemeChanged = { newTheme ->
                            if (newTheme != appTheme) {
                                appTheme = newTheme
                            }
                            prefs.edit().putString("app_theme", newTheme).apply()
                        },
                        onExitApp = { finish() }
                    )

                    if (showSplash) {
                        SplashScreen(
                            themeKey = appTheme,
                            onFinished = { showSplash = false }
                        )
                    }
                }
            }
        }
    }
}

private data class NavTabSpec(
    val destination: AppDestination,
    val labelRes: Int,
    val selectedIcon: ImageVector,
    val unselectedIcon: ImageVector,
    val testTag: String
)

private val appNavTabs = listOf(
    NavTabSpec(
        destination = AppDestination.WORKSPACE,
        labelRes = R.string.nav_workspace,
        selectedIcon = Icons.Rounded.Code,
        unselectedIcon = Icons.Outlined.Code,
        testTag = "nav_tab_workspace"
    ),
    NavTabSpec(
        destination = AppDestination.EXPORTS,
        labelRes = R.string.nav_exports,
        selectedIcon = Icons.Rounded.Folder,
        unselectedIcon = Icons.Outlined.Folder,
        testTag = "nav_tab_exports"
    )
)

@Composable
fun SketchWebAuthGate(
    appTheme: String,
    showAuthPromptAllowed: Boolean,
    onAppThemeChanged: (String) -> Unit,
    onExitApp: () -> Unit
) {
    val context = LocalContext.current
    val prefs = remember(context) {
        context.applicationContext.getSharedPreferences("sketchweb_prefs", Context.MODE_PRIVATE)
    }

    var currentUser by remember { mutableStateOf(Firebase.auth.currentUser) }
    var showFirstLaunchAuthDialog by remember {
        mutableStateOf(
            Firebase.auth.currentUser == null && !prefs.getBoolean("auth_prompt_shown", false)
        )
    }

    DisposableEffect(Unit) {
        val listener = FirebaseAuth.AuthStateListener { auth ->
            currentUser = auth.currentUser
            if (auth.currentUser != null) {
                prefs.edit().putBoolean("auth_prompt_shown", true).apply()
                showFirstLaunchAuthDialog = false
            }
        }
        Firebase.auth.addAuthStateListener(listener)
        onDispose { Firebase.auth.removeAuthStateListener(listener) }
    }

    val sessionKey = currentUser?.uid ?: "guest"
    key(sessionKey) {
        SketchWebMainApp(
            user = currentUser,
            appTheme = appTheme,
            onAppThemeChanged = onAppThemeChanged,
            onExitApp = onExitApp
        )
    }

    if (showAuthPromptAllowed && showFirstLaunchAuthDialog && currentUser == null) {
        AuthScreen(
            onAuthSuccess = { user ->
                prefs.edit().putBoolean("auth_prompt_shown", true).apply()
                showFirstLaunchAuthDialog = false
                currentUser = user
            },
            onDismissGuest = {
                prefs.edit().putBoolean("auth_prompt_shown", true).apply()
                showFirstLaunchAuthDialog = false
            }
        )
    }
}

@Composable
private fun SketchWebMainApp(
    user: FirebaseUser?,
    appTheme: String,
    onAppThemeChanged: (String) -> Unit,
    onExitApp: () -> Unit
) {
    val context = LocalContext.current
    val scope = rememberCoroutineScope()
    val credentialManager = remember(context) { CredentialManager.create(context) }
    val isSignedIn = user != null
    val sessionKey = user?.uid ?: "guest"

    val viewModel: SketchWebViewModel = viewModel(
        key = sessionKey,
        factory = remember(context, isSignedIn) {
            SketchWebViewModel.provideFactory(context, isSignedIn)
        }
    )

    val uiState by viewModel.uiState.collectAsStateWithLifecycle()
    val cloudProjectsState by viewModel.cloudProjectsState.collectAsStateWithLifecycle()
    val isRewardedAdReady by UnityAdsManager.isRewardedReady.collectAsStateWithLifecycle()
    val snackbarHostState = remember { SnackbarHostState() }
    var webViewInstance by remember { mutableStateOf<WebView?>(null) }
    val fileErrorText = stringResource(R.string.bridge_file_error)
    val rewardThanksText = stringResource(R.string.unity_ad_reward_thanks)
    val adNotReadyText = stringResource(R.string.unity_ad_not_ready)

    val legacySignInLauncher = rememberLauncherForActivityResult(
        contract = ActivityResultContracts.StartActivityForResult()
    ) { result ->
        handleLegacyGoogleSignInResult(
            data = result.data,
            scope = scope,
            onAuthSuccess = { authedUser ->
                val email = authedUser.email.orEmpty()
                if (email.isNotBlank()) {
                    SketchWebJsBridge.dispatchGoogleAccountToWebView(webViewInstance, email)
                }
            },
            onAuthError = { err ->
                Toast.makeText(context, err, Toast.LENGTH_LONG).show()
                viewModel.postMessage(err)
            }
        )
    }

    val launchGoogleSignIn: () -> Unit = {
        onGoogleSignInClicked(
            context = context,
            credentialManager = credentialManager,
            onAuthSuccess = { authedUser ->
                val email = authedUser.email.orEmpty()
                if (email.isNotBlank()) {
                    SketchWebJsBridge.dispatchGoogleAccountToWebView(webViewInstance, email)
                }
            },
            onAuthError = { err ->
                Toast.makeText(context, err, Toast.LENGTH_LONG).show()
                viewModel.postMessage(err)
            },
            scope = scope,
            onFallbackLegacySignIn = {
                val intent = buildLegacyGoogleSignInIntent(context)
                if (intent != null) {
                    legacySignInLauncher.launch(intent)
                } else {
                    val msg = "إعدادات Google Sign-In غير مكتملة"
                    Toast.makeText(context, msg, Toast.LENGTH_LONG).show()
                    viewModel.postMessage(msg)
                }
            }
        )
    }

    var isWebViewLoaded by remember { mutableStateOf(false) }

    LaunchedEffect(user?.uid, user?.email, user?.displayName, webViewInstance, isWebViewLoaded) {
        val email = user?.email.orEmpty()
        if (user != null && email.isNotBlank()) {
            viewModel.syncAndFetchAccountPayload(
                displayName = user.displayName.orEmpty().ifBlank { email.substringBefore('@') },
                email = email
            ) { payloadJson ->
                SketchWebJsBridge.dispatchAccountDataToWebView(webViewInstance, payloadJson)
            }
        }
    }

    LaunchedEffect(uiState.snackbarMessage) {
        val message = uiState.snackbarMessage
        if (!message.isNullOrBlank()) {
            snackbarHostState.showSnackbar(message)
            viewModel.consumeSnackbar()
        }
    }

    BoxWithConstraints(
        modifier = Modifier
            .fillMaxSize()
            .background(MaterialTheme.colorScheme.background)
    ) {
        val isExpandedWidth = maxWidth >= 600.dp
        val showChrome = !uiState.isFullscreenWorkspace &&
            !(uiState.destination == AppDestination.WORKSPACE && uiState.isInProjectEditor)

        Scaffold(
            modifier = Modifier.fillMaxSize(),
            containerColor = MaterialTheme.colorScheme.background,
            contentWindowInsets = WindowInsets.statusBars,
            snackbarHost = { SnackbarHost(hostState = snackbarHostState) },
            bottomBar = {
                if (!isExpandedWidth && showChrome) {
                    CompositionLocalProvider(LocalLayoutDirection provides LayoutDirection.Rtl) {
                        NavigationBar(
                            containerColor = MaterialTheme.colorScheme.surface,
                            tonalElevation = 2.dp,
                            windowInsets = WindowInsets.navigationBars
                        ) {
                            appNavTabs.forEach { tab ->
                                val selected = uiState.destination == tab.destination
                                NavigationBarItem(
                                    selected = selected,
                                    onClick = { viewModel.selectDestination(tab.destination) },
                                    icon = {
                                        Icon(
                                            imageVector = if (selected) tab.selectedIcon else tab.unselectedIcon,
                                            contentDescription = stringResource(tab.labelRes)
                                        )
                                    },
                                    label = { Text(stringResource(tab.labelRes)) },
                                    modifier = Modifier.testTag(tab.testTag)
                                )
                            }
                        }
                    }
                }
            }
        ) { innerPadding ->
            val contentNavBarPadding = if (isExpandedWidth || !showChrome) {
                Modifier.windowInsetsPadding(WindowInsets.navigationBars)
            } else {
                Modifier
            }

            Row(
                modifier = Modifier
                    .fillMaxSize()
                    .padding(innerPadding)
                    .then(contentNavBarPadding)
                    .imePadding()
            ) {
                if (isExpandedWidth && showChrome) {
                    NavigationRail(
                        containerColor = MaterialTheme.colorScheme.surface,
                        modifier = Modifier.fillMaxHeight()
                    ) {
                        appNavTabs.forEach { tab ->
                            val selected = uiState.destination == tab.destination
                            NavigationRailItem(
                                selected = selected,
                                onClick = { viewModel.selectDestination(tab.destination) },
                                icon = {
                                    Icon(
                                        imageVector = if (selected) tab.selectedIcon else tab.unselectedIcon,
                                        contentDescription = stringResource(tab.labelRes)
                                    )
                                },
                                label = { Text(stringResource(tab.labelRes)) },
                                modifier = Modifier.testTag(tab.testTag)
                            )
                        }
                    }
                }

                Box(modifier = Modifier.weight(1f).fillMaxHeight()) {
                    WorkspaceWebViewHost(
                        isActive = uiState.destination == AppDestination.WORKSPACE,
                        isFullscreen = uiState.isFullscreenWorkspace,
                        progress = uiState.webViewProgress,
                        signedInEmail = user?.email.orEmpty(),
                        signedInName = user?.displayName.orEmpty(),
                        onProgressChanged = viewModel::updateWebViewProgress,
                        onRequestExitFullscreen = { viewModel.setFullscreenWorkspace(false) },
                        onRequestGoogleAccount = launchGoogleSignIn,
                        onSaveBackup = viewModel::handleSaveBackup,
                        onSaveProjectFolder = viewModel::handleSaveProjectFolder,
                        onSaveProjectAsset = viewModel::handleSaveProjectAsset,
                        onSaveZip = viewModel::handleSaveZip,
                        onBuildAndroidApp = { cfgJson ->
                            viewModel.handleBuildAndroidApp(cfgJson) { ok, fileName, message ->
                                SketchWebJsBridge.dispatchAndroidBuildResultToWebView(
                                    webViewInstance,
                                    ok,
                                    fileName,
                                    message
                                )
                            }
                        },
                        onSaveAccountSettings = { pubId, autoAds, fbJson ->
                            val email = user?.email.orEmpty()
                            if (email.isNotBlank()) {
                                viewModel.handleSaveAccountSettings(
                                    displayName = user?.displayName.orEmpty(),
                                    email = email,
                                    pubId = pubId,
                                    autoAds = autoAds,
                                    firebaseConfigJson = fbJson
                                )
                            }
                        },
                        onDeleteProject = viewModel::handleDeleteProject,
                        onOpenExportsTab = { viewModel.selectDestination(AppDestination.EXPORTS) },
                        onFileError = { viewModel.postMessage(fileErrorText) },
                        onExitApp = onExitApp,
                        onEditorActiveChanged = viewModel::setInProjectEditor,
                        onWebViewCreated = { webViewInstance = it },
                        onWebViewPageFinished = { view ->
                            webViewInstance = view
                            isWebViewLoaded = true
                            val email = user?.email.orEmpty()
                            if (user != null && email.isNotBlank()) {
                                viewModel.syncAndFetchAccountPayload(
                                    displayName = user.displayName.orEmpty().ifBlank { email.substringBefore('@') },
                                    email = email
                                ) { payloadJson ->
                                    SketchWebJsBridge.dispatchAccountDataToWebView(view, payloadJson)
                                }
                            }
                        },
                        appTheme = appTheme,
                        onAppThemeChanged = onAppThemeChanged,
                        modifier = Modifier.fillMaxSize()
                    )

                    if (uiState.destination == AppDestination.EXPORTS) {
                        ExportsScreen(
                            exports = uiState.exports,
                            cloudProjectsState = cloudProjectsState,
                            userEmail = user?.email.orEmpty(),
                            swFolderPath = uiState.swFolderPath,
                            onRefresh = viewModel::refreshExports,
                            onDeleteItem = viewModel::deleteExportItem,
                            onDeleteCloudProject = viewModel::deleteCloudProject,
                            onGetShareUri = viewModel::getShareUri,
                            onSignIn = launchGoogleSignIn,
                            onSignOut = {
                                signOutGoogle(context, credentialManager, scope)
                            },
                            onBackToWorkspace = { viewModel.selectDestination(AppDestination.WORKSPACE) },
                            isRewardedAdReady = isRewardedAdReady,
                            onWatchRewardedAd = {
                                val activity = context.findActivity()
                                if (activity != null) {
                                    UnityAdsManager.showRewarded(
                                        activity = activity,
                                        onRewarded = { viewModel.postMessage(rewardThanksText) },
                                        onUnavailable = { viewModel.postMessage(adNotReadyText) }
                                    )
                                }
                            },
                            modifier = Modifier
                                .fillMaxSize()
                                .background(MaterialTheme.colorScheme.background)
                        )
                    }

                    if (!uiState.isFullscreenWorkspace) {
                        val isInProjectEditor = uiState.destination == AppDestination.WORKSPACE && uiState.isInProjectEditor
                        UnityBannerAd(
                            modifier = Modifier
                                .align(Alignment.BottomCenter)
                                .padding(bottom = if (isInProjectEditor) 50.dp else 0.dp)
                        )
                    }
                }
            }
        }
    }
}
