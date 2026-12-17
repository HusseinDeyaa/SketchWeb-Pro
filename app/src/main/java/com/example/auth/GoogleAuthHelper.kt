package com.example.auth

import android.app.Activity
import android.content.Context
import android.content.ContextWrapper
import android.content.Intent
import android.util.Log
import androidx.credentials.ClearCredentialStateRequest
import androidx.credentials.CredentialManager
import androidx.credentials.CustomCredential
import androidx.credentials.GetCredentialRequest
import androidx.credentials.exceptions.GetCredentialCancellationException
import com.example.R
import com.google.android.gms.auth.api.signin.GoogleSignIn
import com.google.android.gms.auth.api.signin.GoogleSignInOptions
import com.google.android.gms.common.api.ApiException
import com.google.android.libraries.identity.googleid.GetGoogleIdOption
import com.google.android.libraries.identity.googleid.GetSignInWithGoogleOption
import com.google.android.libraries.identity.googleid.GoogleIdTokenCredential
import com.google.android.libraries.identity.googleid.GoogleIdTokenCredential.Companion.TYPE_GOOGLE_ID_TOKEN_CREDENTIAL
import com.google.firebase.Firebase
import com.google.firebase.auth.FirebaseUser
import com.google.firebase.auth.GoogleAuthProvider
import com.google.firebase.auth.auth
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.NonCancellable
import kotlinx.coroutines.launch
import kotlinx.coroutines.tasks.await
import kotlinx.coroutines.withContext

tailrec fun Context?.findActivity(): Activity? = when (this) {
    is Activity -> this
    is ContextWrapper -> baseContext.findActivity()
    else -> null
}

private fun resolveWebClientId(context: Context): String? {
    return try {
        val id = context.getString(R.string.default_web_client_id).trim()
        id.takeIf { it.isNotEmpty() }
    } catch (_: Exception) {
        null
    }
}

@Suppress("DEPRECATION")
fun buildLegacyGoogleSignInIntent(context: Context): Intent? {
    val clientId = resolveWebClientId(context) ?: return null
    val gso = GoogleSignInOptions.Builder(GoogleSignInOptions.DEFAULT_SIGN_IN)
        .requestIdToken(clientId)
        .requestEmail()
        .build()
    return GoogleSignIn.getClient(context, gso).signInIntent
}

@Suppress("DEPRECATION")
fun handleLegacyGoogleSignInResult(
    data: Intent?,
    scope: CoroutineScope,
    onAuthSuccess: (FirebaseUser) -> Unit,
    onAuthError: (String) -> Unit,
    onAuthCancelled: () -> Unit = {}
) {
    scope.launch {
        try {
            val task = GoogleSignIn.getSignedInAccountFromIntent(data)
            val account = task.getResult(ApiException::class.java)
            val idToken = account?.idToken
            if (idToken.isNullOrBlank()) {
                onAuthError("لم يتم استلام رمز التحقق من Google (تأكد من ملف google-services.json)")
                return@launch
            }
            val result = Firebase.auth
                .signInWithCredential(GoogleAuthProvider.getCredential(idToken, null))
                .await()
            val user = result.user ?: Firebase.auth.currentUser
            if (user != null) {
                onAuthSuccess(user)
            } else {
                onAuthError("تعذر إكمال المصادقة بحساب Google")
            }
        } catch (e: ApiException) {
            Log.e("Auth", "Legacy Google Sign-In ApiException: code=${e.statusCode}", e)
            when (e.statusCode) {
                12501 -> onAuthCancelled()
                10 -> onAuthError("خطأ توقيع التطبيق (رمز 10): بصمة SHA-1 غير مطابقة مع Firebase")
                7 -> onAuthError("خطأ في الاتصال بالإنترنت أثناء تسجيل الدخول (رمز 7)")
                else -> onAuthError("فشل تسجيل الدخول عبر Google (رمز ${e.statusCode})")
            }
        } catch (e: CancellationException) {
            throw e
        } catch (e: Exception) {
            Log.e("Auth", "Legacy Google Sign-In failed", e)
            onAuthError(e.localizedMessage ?: "فشل تسجيل الدخول عبر Google")
        }
    }
}

fun attemptAutoSignIn(
    context: Context,
    credentialManager: CredentialManager,
    onAuthSuccess: (FirebaseUser) -> Unit,
    onUnauthenticated: () -> Unit,
    scope: CoroutineScope
) {
    val existing = Firebase.auth.currentUser
    if (existing != null) {
        onAuthSuccess(existing)
        return
    }
    val activity = context.findActivity() ?: run {
        onUnauthenticated()
        return
    }
    val clientId = resolveWebClientId(context) ?: run {
        onUnauthenticated()
        return
    }
    val googleIdOption = GetGoogleIdOption.Builder()
        .setFilterByAuthorizedAccounts(true)
        .setServerClientId(clientId)
        .setAutoSelectEnabled(true)
        .build()
    val request = GetCredentialRequest.Builder()
        .addCredentialOption(googleIdOption)
        .build()

    scope.launch {
        try {
            val cred = credentialManager.getCredential(activity, request).credential
            if (cred is CustomCredential && cred.type == TYPE_GOOGLE_ID_TOKEN_CREDENTIAL) {
                val token = GoogleIdTokenCredential.createFrom(cred.data).idToken
                val result = Firebase.auth
                    .signInWithCredential(GoogleAuthProvider.getCredential(token, null))
                    .await()
                val user = result.user ?: Firebase.auth.currentUser
                if (user != null) onAuthSuccess(user) else onUnauthenticated()
            } else {
                onUnauthenticated()
            }
        } catch (e: CancellationException) {
            throw e
        } catch (_: Exception) {
            onUnauthenticated()
        }
    }
}

fun onGoogleSignInClicked(
    context: Context,
    credentialManager: CredentialManager,
    onAuthSuccess: (FirebaseUser) -> Unit,
    onAuthError: (String) -> Unit,
    scope: CoroutineScope,
    onAuthCancelled: () -> Unit = {},
    onFallbackLegacySignIn: (() -> Unit)? = null
) {
    val activity = context.findActivity() ?: run {
        onAuthError("تعذر تشغيل تسجيل الدخول عبر Google بدون سياق نشط")
        return
    }
    val clientId = resolveWebClientId(context) ?: run {
        onAuthError("إعدادات Google Sign-In غير مكتملة (default_web_client_id)")
        return
    }
    val signInOption = GetSignInWithGoogleOption.Builder(serverClientId = clientId).build()
    val request = GetCredentialRequest.Builder()
        .addCredentialOption(signInOption)
        .build()

    scope.launch {
        try {
            val cred = credentialManager.getCredential(activity, request).credential
            if (cred is CustomCredential && cred.type == TYPE_GOOGLE_ID_TOKEN_CREDENTIAL) {
                val token = GoogleIdTokenCredential.createFrom(cred.data).idToken
                val result = Firebase.auth
                    .signInWithCredential(GoogleAuthProvider.getCredential(token, null))
                    .await()
                val user = result.user ?: Firebase.auth.currentUser
                if (user != null) {
                    onAuthSuccess(user)
                } else {
                    onAuthError("تعذر إكمال المصادقة بحساب Google")
                }
            } else {
                if (onFallbackLegacySignIn != null) {
                    onFallbackLegacySignIn()
                } else {
                    onAuthError("نوع بيانات الاعتماد غير متوقع")
                }
            }
        } catch (e: GetCredentialCancellationException) {
            Log.w("Auth", "Google Sign-In flow cancelled or blocked by OEM: ${e.message}", e)
            val msg = e.message.orEmpty()
            val isXiaomiOem = android.os.Build.MANUFACTURER.equals("xiaomi", ignoreCase = true) ||
                android.os.Build.BRAND.equals("redmi", ignoreCase = true) ||
                android.os.Build.BRAND.equals("poco", ignoreCase = true)
            if (onFallbackLegacySignIn != null && (isXiaomiOem || msg.contains("reauth", true) || msg.contains("16"))) {
                onFallbackLegacySignIn()
            } else {
                onAuthCancelled()
            }
        } catch (e: CancellationException) {
            throw e
        } catch (e: Exception) {
            Log.e("Auth", "Google Sign-In failed via CredentialManager, trying fallback", e)
            if (onFallbackLegacySignIn != null) {
                onFallbackLegacySignIn()
            } else {
                onAuthError(e.localizedMessage ?: "فشل تسجيل الدخول عبر Google")
            }
        }
    }
}

@Suppress("DEPRECATION")
fun signOutGoogle(
    context: Context,
    credentialManager: CredentialManager,
    scope: CoroutineScope,
    onSignOutComplete: () -> Unit = {}
) {
    scope.launch {
        withContext(NonCancellable) {
            try {
                credentialManager.clearCredentialState(ClearCredentialStateRequest())
            } catch (e: Exception) {
                Log.w("Auth", "Failed to clear credential state: ${e.message}")
            }
            try {
                val gso = GoogleSignInOptions.Builder(GoogleSignInOptions.DEFAULT_SIGN_IN).build()
                GoogleSignIn.getClient(context, gso).signOut().await()
            } catch (_: Exception) {
            }
            Firebase.auth.signOut()
            onSignOutComplete()
        }
    }
}
