package com.example.ui

import android.content.Context
import android.net.Uri
import androidx.lifecycle.ViewModel
import androidx.lifecycle.ViewModelProvider
import androidx.lifecycle.viewModelScope
import com.example.R
import com.example.data.AndroidProjectBuilder
import com.example.data.CloudProject
import com.example.data.FirebaseCloudRepository
import com.example.data.SwExportItem
import com.example.data.SwStorageManager
import com.google.firebase.firestore.FirebaseFirestoreException
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.catch
import kotlinx.coroutines.flow.map
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import org.json.JSONObject

enum class AppDestination {
    WORKSPACE,
    EXPORTS
}

sealed interface CloudProjectsUiState {
    data object Guest : CloudProjectsUiState
    data object Loading : CloudProjectsUiState
    data class Success(val projects: List<CloudProject>) : CloudProjectsUiState
    data class Error(val message: String) : CloudProjectsUiState
}

data class SketchWebUiState(
    val destination: AppDestination = AppDestination.WORKSPACE,
    val isFullscreenWorkspace: Boolean = false,
    val isInProjectEditor: Boolean = false,
    val webViewProgress: Int = 0,
    val exports: List<SwExportItem> = emptyList(),
    val isLoadingExports: Boolean = false,
    val isBuildingAndroid: Boolean = false,
    val swFolderPath: String = "",
    val snackbarMessage: String? = null
)

class SketchWebViewModel(
    private val appContext: Context,
    private val isSignedIn: Boolean,
    private val storageManager: SwStorageManager,
    private val androidProjectBuilder: AndroidProjectBuilder,
    private val cloudRepository: FirebaseCloudRepository
) : ViewModel() {

    private val _uiState = MutableStateFlow(
        SketchWebUiState(swFolderPath = storageManager.getSwBaseDir().absolutePath)
    )
    val uiState: StateFlow<SketchWebUiState> = _uiState.asStateFlow()

    val cloudProjectsState: StateFlow<CloudProjectsUiState> = if (!isSignedIn) {
        MutableStateFlow<CloudProjectsUiState>(CloudProjectsUiState.Guest).asStateFlow()
    } else {
        cloudRepository.observeCloudProjects()
            .map<List<CloudProject>, CloudProjectsUiState> { CloudProjectsUiState.Success(it) }
            .catch { error ->
                val firestoreError = generateSequence(error) { it.cause }
                    .filterIsInstance<FirebaseFirestoreException>()
                    .firstOrNull()
                if (firestoreError == null && error is CancellationException) throw error
                val rootError = firestoreError ?: error
                emit(CloudProjectsUiState.Error(rootError.message ?: "تعذر تحميل المشاريع السحابية"))
            }
            .stateIn(
                scope = viewModelScope,
                started = SharingStarted.WhileSubscribed(5000L),
                initialValue = CloudProjectsUiState.Loading
            )
    }

    init {
        refreshExports()
    }

    fun selectDestination(destination: AppDestination) {
        _uiState.update {
            it.copy(
                destination = destination,
                isFullscreenWorkspace = if (destination != AppDestination.WORKSPACE) false else it.isFullscreenWorkspace
            )
        }
        if (destination == AppDestination.EXPORTS) {
            refreshExports()
        }
    }

    fun setFullscreenWorkspace(enabled: Boolean) {
        _uiState.update { it.copy(isFullscreenWorkspace = enabled) }
    }

    fun setInProjectEditor(active: Boolean) {
        _uiState.update { it.copy(isInProjectEditor = active) }
    }

    fun updateWebViewProgress(progress: Int) {
        _uiState.update { it.copy(webViewProgress = progress) }
    }

    fun consumeSnackbar() {
        _uiState.update { it.copy(snackbarMessage = null) }
    }

    fun postMessage(message: String) {
        _uiState.update { it.copy(snackbarMessage = message) }
    }

    fun syncAndFetchAccountPayload(
        displayName: String,
        email: String,
        onPayloadReady: (String) -> Unit
    ) {
        if (!isSignedIn || email.isBlank()) return
        viewModelScope.launch {
            val safeName = displayName.trim().ifEmpty { email.substringBefore('@') }
            cloudRepository.upsertUserProfile(
                displayName = safeName,
                email = email
            )
            val profile = cloudRepository.fetchUserProfile().getOrNull()
            val provisionedFb = cloudRepository.getProvisionedFirebaseWebConfigJson()
            val payload = JSONObject().apply {
                put("email", email)
                put("name", profile?.displayName?.ifBlank { safeName } ?: safeName)
                put("adsensePubId", profile?.adsensePubId.orEmpty())
                put("autoAds", profile?.autoAds ?: false)
                put("savedFirebaseJson", profile?.firebaseConfigJson.orEmpty())
                put("provisionedFirebaseJson", provisionedFb)
            }.toString()
            onPayloadReady(payload)
        }
    }

    fun handleSaveAccountSettings(
        displayName: String,
        email: String,
        pubId: String,
        autoAds: Boolean,
        firebaseConfigJson: String
    ) {
        if (!isSignedIn || email.isBlank()) return
        viewModelScope.launch {
            cloudRepository.upsertUserProfile(
                displayName = displayName.ifBlank { email.substringBefore('@') },
                email = email,
                adsensePubId = pubId,
                autoAds = autoAds,
                firebaseConfigJson = firebaseConfigJson
            )
        }
    }

    fun refreshExports() {
        viewModelScope.launch {
            _uiState.update { it.copy(isLoadingExports = true) }
            val items = storageManager.listExportItems()
            _uiState.update {
                it.copy(
                    exports = items,
                    isLoadingExports = false,
                    swFolderPath = storageManager.getSwBaseDir().absolutePath
                )
            }
        }
    }

    fun handleSaveBackup(payloadJson: String) {
        viewModelScope.launch {
            storageManager.saveBackup(payloadJson)
                .onSuccess { refreshExports() }

            if (!isSignedIn) return@launch
            runCatching {
                val root = JSONObject(payloadJson)
                val projects = root.optJSONArray("projects")
                if (projects != null) {
                    val limit = minOf(projects.length(), 10)
                    for (i in 0 until limit) {
                        val projObj = projects.optJSONObject(i) ?: continue
                        cloudRepository.syncProjectBackup(projObj)
                    }
                }
                val acc = root.optJSONObject("account")
                val defaultFb = root.optJSONObject("defaultFirebase")
                val fbJsonStr = if (defaultFb != null && defaultFb.optString("apiKey").isNotBlank()) {
                    defaultFb.toString()
                } else null
                if (acc != null && acc.optString("email").isNotBlank()) {
                    cloudRepository.upsertUserProfile(
                        displayName = acc.optString("name", ""),
                        email = acc.optString("email", ""),
                        adsensePubId = acc.optString("pubId", "").takeIf { it.isNotBlank() },
                        autoAds = acc.optBoolean("autoAds", false),
                        firebaseConfigJson = fbJsonStr
                    )
                }
            }
        }
    }

    fun handleSaveProjectFolder(name: String, filesJson: String) {
        viewModelScope.launch {
            storageManager.saveProjectFolder(name, filesJson)
                .onSuccess { refreshExports() }
        }
    }

    fun handleSaveProjectAsset(projectName: String, assetPath: String, base64Data: String) {
        viewModelScope.launch {
            storageManager.saveProjectAsset(projectName, assetPath, base64Data)
        }
    }

    fun handleSaveZip(base64Data: String, zipName: String) {
        viewModelScope.launch {
            storageManager.saveZipFile(base64Data, zipName)
                .onSuccess { file ->
                    refreshExports()
                    postMessage("${appContext.getString(R.string.bridge_saved_zip)}: ${file.name}")
                }
        }
    }

    fun handleBuildAndroidApp(
        configJson: String,
        onCompleted: (Boolean, String, String) -> Unit
    ) {
        viewModelScope.launch {
            _uiState.update { it.copy(isBuildingAndroid = true) }
            androidProjectBuilder.buildAndroidOutput(configJson)
                .onSuccess { res ->
                    _uiState.update { it.copy(isBuildingAndroid = false) }
                    refreshExports()
                    val formatLabel = when (res.format) {
                        "apk" -> "APK"
                        "aab" -> "AAB"
                        "codeonthego" -> "Code on the Go"
                        else -> "Android Studio"
                    }
                    val msg = appContext.getString(
                        R.string.bridge_android_build_ready,
                        formatLabel,
                        res.outputFile.name
                    )
                    postMessage(msg)
                    onCompleted(true, res.outputFile.name, msg)
                }
                .onFailure { err ->
                    _uiState.update { it.copy(isBuildingAndroid = false) }
                    val errMsg = err.localizedMessage ?: appContext.getString(R.string.bridge_android_build_failed)
                    postMessage(errMsg)
                    onCompleted(false, "", errMsg)
                }
        }
    }

    fun handleDeleteProject(name: String, id: String = "") {
        viewModelScope.launch {
            storageManager.deleteProjectFolder(name)
                .onSuccess { refreshExports() }
            if (isSignedIn && id.isNotBlank()) {
                cloudRepository.deleteCloudProject(id)
            }
        }
    }

    fun deleteCloudProject(projectId: String) {
        if (!isSignedIn) return
        viewModelScope.launch {
            cloudRepository.deleteCloudProject(projectId)
                .onSuccess { postMessage(appContext.getString(R.string.bridge_deleted_cloud_project)) }
                .onFailure { err -> postMessage(err.localizedMessage ?: "تعذر حذف النسخة السحابية") }
        }
    }

    fun deleteExportItem(itemName: String) {
        viewModelScope.launch {
            storageManager.deleteExportItem(itemName)
                .onSuccess {
                    refreshExports()
                    postMessage(appContext.getString(R.string.bridge_deleted_project))
                }
        }
    }

    fun getShareUri(itemName: String): Uri? = storageManager.getShareUriForItem(itemName)

    companion object {
        fun provideFactory(context: Context, isSignedIn: Boolean): ViewModelProvider.Factory =
            object : ViewModelProvider.Factory {
                @Suppress("UNCHECKED_CAST")
                override fun <T : ViewModel> create(modelClass: Class<T>): T {
                    val appCtx = context.applicationContext
                    val storage = SwStorageManager(appCtx)
                    val builder = AndroidProjectBuilder(appCtx, storage)
                    val cloudRepo = FirebaseCloudRepository(appCtx)
                    return SketchWebViewModel(appCtx, isSignedIn, storage, builder, cloudRepo) as T
                }
            }
    }
}
