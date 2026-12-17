package com.example.data

import android.util.Base64
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import org.json.JSONArray
import org.json.JSONObject
import java.io.BufferedReader
import java.io.InputStreamReader
import java.net.HttpURLConnection
import java.net.URL
import java.net.URLEncoder

/**
 * Calls official Google REST APIs (Firebase Management API v1beta1 & AdSense Management API v2)
 * using an OAuth2 access token acquired through Google Play Services AuthorizationClient.
 */
object GoogleServicesApiClient {

    const val SCOPE_FIREBASE_READONLY = "https://www.googleapis.com/auth/firebase.readonly"
    const val SCOPE_ADSENSE_READONLY = "https://www.googleapis.com/auth/adsense.readonly"

    suspend fun fetchFirebaseProjects(accessToken: String): Result<String> = withContext(Dispatchers.IO) {
        runCatching {
            val response = httpGetJson(
                url = "https://firebase.googleapis.com/v1beta1/projects?pageSize=100",
                accessToken = accessToken
            )
            val results = response.optJSONArray("results") ?: JSONArray()
            val out = JSONArray()
            for (i in 0 until results.length()) {
                val item = results.optJSONObject(i) ?: continue
                val projectId = item.optString("projectId", "").trim()
                if (projectId.isEmpty()) continue
                val resources = item.optJSONObject("resources")
                val rtdb = resources?.optString("realtimeDatabaseInstance", "").orEmpty().trim()
                val storageBucket = resources?.optString("storageBucket", "").orEmpty().trim()
                    .ifEmpty { "$projectId.firebasestorage.app" }
                out.put(
                    JSONObject().apply {
                        put("projectId", projectId)
                        put("displayName", item.optString("displayName", projectId).ifBlank { projectId })
                        put("projectNumber", item.optString("projectNumber", ""))
                        put("authDomain", "$projectId.firebaseapp.com")
                        put("storageBucket", storageBucket)
                        put("databaseURL", if (rtdb.isNotEmpty()) "https://$rtdb.firebaseio.com" else "")
                        put("source", "google_firebase")
                    }
                )
            }
            out.toString()
        }
    }

    suspend fun fetchFirebaseProjectConfig(
        accessToken: String,
        projectId: String
    ): Result<String> = withContext(Dispatchers.IO) {
        runCatching {
            val encodedId = URLEncoder.encode(projectId.trim(), "UTF-8")

            // 1. Prefer Web App config (exact firebaseConfig for web apps)
            val webAppsResp = runCatching {
                httpGetJson(
                    url = "https://firebase.googleapis.com/v1beta1/projects/$encodedId/webApps?pageSize=20",
                    accessToken = accessToken
                )
            }.getOrNull()

            val webApps = webAppsResp?.optJSONArray("apps")
            if (webApps != null && webApps.length() > 0) {
                val firstApp = webApps.optJSONObject(0)
                val appName = firstApp?.optString("name", "").orEmpty()
                if (appName.isNotBlank()) {
                    val cfg = httpGetJson(
                        url = "https://firebase.googleapis.com/v1beta1/$appName/config",
                        accessToken = accessToken
                    )
                    return@runCatching JSONObject().apply {
                        put("enabled", true)
                        put("apiKey", cfg.optString("apiKey", ""))
                        put("projectId", cfg.optString("projectId", projectId).ifBlank { projectId })
                        put("authDomain", cfg.optString("authDomain", "$projectId.firebaseapp.com"))
                        put("databaseURL", cfg.optString("databaseURL", ""))
                        put("storageBucket", cfg.optString("storageBucket", "$projectId.firebasestorage.app"))
                        put("messagingSenderId", cfg.optString("messagingSenderId", ""))
                        put("appId", cfg.optString("appId", ""))
                    }.toString()
                }
            }

            // 2. Fallback: Android App config (base64 google-services.json)
            val androidAppsResp = runCatching {
                httpGetJson(
                    url = "https://firebase.googleapis.com/v1beta1/projects/$encodedId/androidApps?pageSize=20",
                    accessToken = accessToken
                )
            }.getOrNull()

            val androidApps = androidAppsResp?.optJSONArray("apps")
            if (androidApps != null && androidApps.length() > 0) {
                val firstApp = androidApps.optJSONObject(0)
                val appName = firstApp?.optString("name", "").orEmpty()
                if (appName.isNotBlank()) {
                    val cfgResp = httpGetJson(
                        url = "https://firebase.googleapis.com/v1beta1/$appName/config",
                        accessToken = accessToken
                    )
                    val b64 = cfgResp.optString("configFileContents", "")
                    if (b64.isNotBlank()) {
                        val decoded = String(Base64.decode(b64, Base64.DEFAULT), Charsets.UTF_8)
                        val gs = JSONObject(decoded)
                        val pi = gs.optJSONObject("project_info") ?: JSONObject()
                        val cl = gs.optJSONArray("client")?.optJSONObject(0) ?: JSONObject()
                        val apiKey = cl.optJSONArray("api_key")?.optJSONObject(0)?.optString("current_key", "").orEmpty()
                        val resolvedProjId = pi.optString("project_id", projectId).ifBlank { projectId }
                        val appId = cl.optJSONObject("client_info")?.optString("mobilesdk_app_id", "").orEmpty()
                        return@runCatching JSONObject().apply {
                            put("enabled", true)
                            put("apiKey", apiKey)
                            put("projectId", resolvedProjId)
                            put("authDomain", "$resolvedProjId.firebaseapp.com")
                            put("databaseURL", pi.optString("firebase_url", ""))
                            put("storageBucket", pi.optString("storage_bucket", "$resolvedProjId.firebasestorage.app"))
                            put("messagingSenderId", pi.optString("project_number", ""))
                            put("appId", appId)
                        }.toString()
                    }
                }
            }

            // 3. Project exists, return basic metadata if no Web/Android app registered yet
            val projectResp = httpGetJson(
                url = "https://firebase.googleapis.com/v1beta1/projects/$encodedId",
                accessToken = accessToken
            )
            val resources = projectResp.optJSONObject("resources")
            val rtdb = resources?.optString("realtimeDatabaseInstance", "").orEmpty()
            JSONObject().apply {
                put("enabled", true)
                put("apiKey", "")
                put("projectId", projectId)
                put("authDomain", "$projectId.firebaseapp.com")
                put("databaseURL", if (rtdb.isNotBlank()) "https://$rtdb.firebaseio.com" else "")
                put("storageBucket", resources?.optString("storageBucket", "").orEmpty().ifBlank { "$projectId.firebasestorage.app" })
                put("messagingSenderId", projectResp.optString("projectNumber", ""))
                put("appId", "")
                put("needsWebApp", true)
            }.toString()
        }
    }

    suspend fun fetchAdsenseAccountAndUnits(accessToken: String): Result<String> = withContext(Dispatchers.IO) {
        runCatching {
            val accResp = httpGetJson(
                url = "https://adsense.googleapis.com/v2/accounts",
                accessToken = accessToken
            )
            val accounts = accResp.optJSONArray("accounts") ?: JSONArray()
            if (accounts.length() == 0) {
                throw IllegalStateException("لم يتم العثور على حساب Google AdSense مرتبط بهذا البريد.")
            }

            val acc = accounts.optJSONObject(0) ?: throw IllegalStateException("بيانات حساب AdSense غير متوفرة.")
            val accountName = acc.optString("name", "") // e.g. accounts/pub-7215240692306003
            val rawPub = accountName.substringAfter("accounts/", "").trim()
            val normalizedPub = when {
                rawPub.startsWith("ca-pub-") -> rawPub
                rawPub.startsWith("pub-") -> "ca-$rawPub"
                else -> ""
            }

            val unitsOut = JSONArray()
            if (accountName.isNotBlank()) {
                val clientsResp = runCatching {
                    httpGetJson(
                        url = "https://adsense.googleapis.com/v2/$accountName/adclients",
                        accessToken = accessToken
                    )
                }.getOrNull()
                val clients = clientsResp?.optJSONArray("adClients") ?: JSONArray()
                for (i in 0 until clients.length()) {
                    val client = clients.optJSONObject(i) ?: continue
                    val clientName = client.optString("name", "")
                    if (clientName.isBlank()) continue
                    val unitsResp = runCatching {
                        httpGetJson(
                            url = "https://adsense.googleapis.com/v2/$clientName/adunits?pageSize=50",
                            accessToken = accessToken
                        )
                    }.getOrNull()
                    val units = unitsResp?.optJSONArray("adUnits") ?: JSONArray()
                    for (j in 0 until units.length()) {
                        val u = units.optJSONObject(j) ?: continue
                        if (u.optString("state", "ACTIVE") == "ARCHIVED") continue
                        val slotId = u.optString("reportingDimensionId", "")
                            .substringAfterLast(':', "")
                            .ifBlank { u.optString("name", "").substringAfterLast('/', "") }
                        val contentSettings = u.optJSONObject("contentAdsSettings")
                        val rawType = contentSettings?.optString("type", "DISPLAY")?.uppercase() ?: "DISPLAY"
                        val normalizedType = when {
                            rawType.contains("ARTICLE") -> "ARTICLE"
                            rawType.contains("FEED") -> "FEED"
                            rawType.contains("MATCHED") || rawType.contains("MULTIPLEX") -> "MATCHED_CONTENT"
                            else -> "DISPLAY"
                        }
                        unitsOut.put(
                            JSONObject().apply {
                                put("displayName", u.optString("displayName", "وحدة إعلانية"))
                                put("slotId", slotId)
                                put("type", normalizedType)
                                put("enabled", true)
                            }
                        )
                    }
                }
            }

            JSONObject().apply {
                put("publisherId", normalizedPub)
                put("displayName", acc.optString("displayName", ""))
                put("adUnits", unitsOut)
            }.toString()
        }
    }

    private fun httpGetJson(url: String, accessToken: String): JSONObject {
        val conn = (URL(url).openConnection() as HttpURLConnection).apply {
            requestMethod = "GET"
            connectTimeout = 15_000
            readTimeout = 20_000
            setRequestProperty("Authorization", "Bearer $accessToken")
            setRequestProperty("Accept", "application/json")
        }
        try {
            val code = conn.responseCode
            val stream = if (code in 200..299) conn.inputStream else conn.errorStream
            val body = stream?.use { s ->
                BufferedReader(InputStreamReader(s, Charsets.UTF_8)).readText()
            }.orEmpty()
            if (code !in 200..299) {
                val rawMsg = runCatching {
                    JSONObject(body).optJSONObject("error")?.optString("message")
                }.getOrNull()?.takeIf { it.isNotBlank() } ?: "HTTP $code"
                val friendlyMsg = when {
                    rawMsg.contains("adsense.googleapis.com", ignoreCase = true) ||
                        rawMsg.contains("AdSense Management API", ignoreCase = true) ||
                        (code == 403 && rawMsg.contains("disabled", ignoreCase = true)) ->
                        "واجهة AdSense Management API غير مفعّلة في مشروع Google Cloud (خطأ 403 SERVICE_DISABLED)، لذلك يمنع Google قراءة الوحدات برمجياً. يمكنك استخدام معرّف الناشر مباشرة أو لصق كود الوحدة بالأسفل والضغط على دمج فوري وسيتم دمج الإعلانات وإظهارها تلقائياً."
                    code == 401 ->
                        "انتهت صلاحية جلسة Google. أعد تسجيل الدخول ثم جرّب مرة أخرى."
                    code == 403 ->
                        "لم يتم منح صلاحية الوصول المطلوبة من Google أو أن الحساب لا يملك إذن القراءة."
                    else -> rawMsg
                }
                throw IllegalStateException(friendlyMsg)
            }
            return if (body.isBlank()) JSONObject() else JSONObject(body)
        } finally {
            conn.disconnect()
        }
    }
}
