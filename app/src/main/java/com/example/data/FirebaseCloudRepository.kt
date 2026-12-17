package com.example.data

import android.content.Context
import android.util.Log
import androidx.annotation.Keep
import com.example.R
import com.google.firebase.Firebase
import com.google.firebase.FirebaseApp
import com.google.firebase.Timestamp
import com.google.firebase.auth.FirebaseAuth
import com.google.firebase.auth.auth
import com.google.firebase.firestore.DocumentId
import com.google.firebase.firestore.DocumentSnapshot
import com.google.firebase.firestore.FieldValue
import com.google.firebase.firestore.FirebaseFirestore
import com.google.firebase.firestore.FirebaseFirestoreException
import com.google.firebase.firestore.IgnoreExtraProperties
import com.google.firebase.firestore.ServerTimestamp
import com.google.firebase.firestore.snapshots
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.catch
import kotlinx.coroutines.flow.emitAll
import kotlinx.coroutines.flow.flow
import kotlinx.coroutines.flow.map
import kotlinx.coroutines.tasks.await
import org.json.JSONArray
import org.json.JSONObject

enum class OperationType(val value: String) {
    CREATE("create"),
    UPDATE("update"),
    DELETE("delete"),
    LIST("list"),
    GET("get"),
    WRITE("write")
}

fun handleFirestoreError(
    exception: Throwable,
    operationType: OperationType,
    path: String?
): String {
    val causes = generateSequence(exception) { it.cause }
    val rootError = causes.firstOrNull { it is FirebaseFirestoreException }
        ?: causes.firstOrNull { it !is CancellationException }
        ?: exception

    val auth = FirebaseAuth.getInstance()
    val currentUser = auth.currentUser

    val providerInfoList = currentUser?.providerData?.map { provider ->
        JSONObject().apply {
            put("providerId", provider.providerId)
            put("email", provider.email)
        }
    } ?: emptyList()

    val authInfoJson = JSONObject().apply {
        put("userId", currentUser?.uid)
        put("email", currentUser?.email)
        put("emailVerified", currentUser?.isEmailVerified)
        put("tenantId", currentUser?.tenantId)
        put("providerInfo", JSONArray(providerInfoList))
    }

    val errorInfoJson = JSONObject().apply {
        put("error", rootError.message ?: rootError.toString())
        put("operationType", operationType.value)
        put("path", path)
        put("authInfo", authInfoJson)
    }

    val jsonString = errorInfoJson.toString()
    Log.e("FirestoreError", "Firestore Error: $jsonString")
    return jsonString
}

@Keep
@IgnoreExtraProperties
data class UserProfile(
    @DocumentId val id: String = "",
    val userId: String = "",
    val displayName: String = "",
    val email: String = "",
    val adsensePubId: String = "",
    val firebaseConfigJson: String = "",
    val autoAds: Boolean = false,
    @ServerTimestamp val createdAt: Timestamp? = null,
    @ServerTimestamp val updatedAt: Timestamp? = null
)

@Keep
@IgnoreExtraProperties
data class CloudProject(
    @DocumentId val id: String = "",
    val userId: String = "",
    val name: String = "",
    val version: String = "1.0",
    val platform: String = "mobile",
    val dir: String = "rtl",
    val nodeCount: Long = 0L,
    val projectPayload: String = "",
    @ServerTimestamp val createdAt: Timestamp? = null,
    @ServerTimestamp val updatedAt: Timestamp? = null
)

class FirebaseCloudRepository(private val db: FirebaseFirestore) {

    constructor(context: Context) : this(
        FirebaseFirestore.getInstance(
            context.applicationContext.getString(R.string.firestore_database_id)
        )
    )

    private val auth = Firebase.auth

    private fun requireUserId(): String {
        return auth.currentUser?.uid?.takeIf { it.isNotBlank() }
            ?: throw IllegalStateException("User must be signed in with Google before accessing Firestore.")
    }

    private fun sanitizeDocId(raw: String): String {
        val cleaned = raw.replace(Regex("""[^a-zA-Z0-9_\-]"""), "_").take(120)
        return cleaned.ifEmpty { "proj_${System.currentTimeMillis()}" }
    }

    fun observeCloudProjects(): Flow<List<CloudProject>> = flow {
        val uid = requireUserId()
        val path = "users/$uid/projects"
        emitAll(
            db.collection("users")
                .document(uid)
                .collection("projects")
                .snapshots()
                .map { snapshot ->
                    snapshot.toObjects(
                        CloudProject::class.java,
                        DocumentSnapshot.ServerTimestampBehavior.ESTIMATE
                    ).sortedByDescending { it.updatedAt?.seconds ?: 0L }
                }
                .catch { error ->
                    val firestoreError = generateSequence(error) { it.cause }
                        .filterIsInstance<FirebaseFirestoreException>()
                        .firstOrNull()
                    if (firestoreError == null && error is CancellationException) throw error
                    val exceptionToLog = firestoreError ?: (error as? Exception)
                    if (exceptionToLog != null && auth.currentUser?.uid == uid) {
                        handleFirestoreError(exceptionToLog, OperationType.LIST, path)
                    }
                    throw error
                }
        )
    }

    fun getProvisionedFirebaseWebConfigJson(): String {
        return runCatching {
            val opts = FirebaseApp.getInstance().options
            val apiKey = opts.apiKey.orEmpty().trim()
            val projectId = opts.projectId.orEmpty().trim()
            if (apiKey.isEmpty() || projectId.isEmpty()) return ""
            JSONObject().apply {
                put("enabled", true)
                put("apiKey", apiKey)
                put("projectId", projectId)
                put("authDomain", "$projectId.firebaseapp.com")
                put("databaseURL", opts.databaseUrl.orEmpty().trim())
                put("storageBucket", opts.storageBucket.orEmpty().trim().ifEmpty { "$projectId.firebasestorage.app" })
                put("messagingSenderId", opts.gcmSenderId.orEmpty().trim())
                put("appId", opts.applicationId.orEmpty().trim())
            }.toString()
        }.getOrDefault("")
    }

    suspend fun fetchUserProfile(): Result<UserProfile?> {
        var docPath = "users/${auth.currentUser?.uid ?: "unauthenticated"}"
        return try {
            val uid = requireUserId()
            val docRef = db.collection("users").document(uid)
            docPath = docRef.path
            val snap = docRef.get().await()
            if (!snap.exists()) return Result.success(null)
            val profile = snap.toObject(
                UserProfile::class.java,
                DocumentSnapshot.ServerTimestampBehavior.ESTIMATE
            )
            Result.success(profile)
        } catch (e: CancellationException) {
            throw e
        } catch (e: Exception) {
            handleFirestoreError(e, OperationType.GET, docPath)
            Result.failure(e)
        }
    }

    suspend fun upsertUserProfile(
        displayName: String,
        email: String,
        adsensePubId: String? = null,
        autoAds: Boolean? = null,
        firebaseConfigJson: String? = null
    ): Result<Unit> {
        var docPath = "users/${auth.currentUser?.uid ?: "unauthenticated"}"
        return try {
            val uid = requireUserId()
            val docRef = db.collection("users").document(uid)
            docPath = docRef.path
            val safeName = displayName.trim().ifEmpty { email.substringBefore('@') }.take(100)
            val safeEmail = email.trim().take(200)
            val safePubId = adsensePubId?.trim()?.take(64)
            val safeFbJson = firebaseConfigJson?.trim()?.take(4000)
            if (safeEmail.length < 3) return Result.failure(IllegalArgumentException("Invalid email"))

            val snap = docRef.get().await()
            if (snap.exists()) {
                val updateMap = mutableMapOf<String, Any>(
                    "displayName" to safeName,
                    "email" to safeEmail,
                    "updatedAt" to FieldValue.serverTimestamp()
                )
                if (autoAds != null) {
                    updateMap["autoAds"] = autoAds
                }
                if (safePubId != null) {
                    updateMap["adsensePubId"] = safePubId
                }
                if (safeFbJson != null) {
                    updateMap["firebaseConfigJson"] = safeFbJson
                }
                docRef.update(updateMap).await()
            } else {
                val createMap = mutableMapOf<String, Any>(
                    "userId" to uid,
                    "displayName" to safeName,
                    "email" to safeEmail,
                    "autoAds" to (autoAds ?: false),
                    "createdAt" to FieldValue.serverTimestamp(),
                    "updatedAt" to FieldValue.serverTimestamp()
                )
                if (!safePubId.isNullOrEmpty()) {
                    createMap["adsensePubId"] = safePubId
                }
                if (!safeFbJson.isNullOrEmpty()) {
                    createMap["firebaseConfigJson"] = safeFbJson
                }
                docRef.set(createMap).await()
            }
            Result.success(Unit)
        } catch (e: CancellationException) {
            throw e
        } catch (e: Exception) {
            handleFirestoreError(e, OperationType.WRITE, docPath)
            Result.failure(e)
        }
    }

    suspend fun syncProjectBackup(projectJson: JSONObject): Result<Unit> {
        var docPath = "users/${auth.currentUser?.uid ?: "unauthenticated"}/projects"
        return try {
            val uid = requireUserId()
            val rawId = projectJson.optString("id", "")
            val docId = sanitizeDocId(rawId)
            val name = projectJson.optString("name", "مشروع").trim().ifEmpty { "مشروع" }.take(120)
            val version = projectJson.optString("version", "1.0").trim().ifEmpty { "1.0" }.take(32)
            val platform = projectJson.optString("platform", "mobile").let {
                if (it in setOf("mobile", "desktop", "both")) it else "mobile"
            }
            val dir = projectJson.optString("dir", "rtl").let {
                if (it in setOf("rtl", "ltr")) it else "rtl"
            }

            // Strip heavy binary base64 assets before cloud snapshot if payload exceeds safe Firestore size
            val lightweight = JSONObject(projectJson.toString())
            if (lightweight.toString().length > 650_000) {
                lightweight.put("assets", JSONArray())
            }
            val payloadStr = lightweight.toString().take(740_000)
            val nodeCount = countJsonNodes(projectJson.optJSONArray("tree")).coerceIn(0, 10000)

            val docRef = db.collection("users").document(uid)
                .collection("projects").document(docId)
            docPath = docRef.path

            val snap = docRef.get().await()
            if (snap.exists()) {
                docRef.update(
                    mapOf(
                        "name" to name,
                        "version" to version,
                        "platform" to platform,
                        "dir" to dir,
                        "nodeCount" to nodeCount,
                        "projectPayload" to payloadStr,
                        "updatedAt" to FieldValue.serverTimestamp()
                    )
                ).await()
            } else {
                docRef.set(
                    mapOf(
                        "userId" to uid,
                        "name" to name,
                        "version" to version,
                        "platform" to platform,
                        "dir" to dir,
                        "nodeCount" to nodeCount,
                        "projectPayload" to payloadStr,
                        "createdAt" to FieldValue.serverTimestamp(),
                        "updatedAt" to FieldValue.serverTimestamp()
                    )
                ).await()
            }
            Result.success(Unit)
        } catch (e: CancellationException) {
            throw e
        } catch (e: Exception) {
            handleFirestoreError(e, OperationType.WRITE, docPath)
            Result.failure(e)
        }
    }

    suspend fun deleteCloudProject(projectId: String): Result<Unit> {
        var docPath = "users/${auth.currentUser?.uid ?: "unauthenticated"}/projects/$projectId"
        return try {
            val uid = requireUserId()
            val safeId = sanitizeDocId(projectId)
            val docRef = db.collection("users").document(uid)
                .collection("projects").document(safeId)
            docPath = docRef.path
            docRef.delete().await()
            Result.success(Unit)
        } catch (e: CancellationException) {
            throw e
        } catch (e: Exception) {
            handleFirestoreError(e, OperationType.DELETE, docPath)
            Result.failure(e)
        }
    }

    private fun countJsonNodes(arr: JSONArray?): Int {
        if (arr == null) return 0
        var count = 0
        for (i in 0 until arr.length()) {
            val obj = arr.optJSONObject(i) ?: continue
            count++
            count += countJsonNodes(obj.optJSONArray("children"))
        }
        return count
    }
}
