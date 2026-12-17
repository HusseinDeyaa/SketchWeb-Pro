package com.example.data

import android.graphics.Bitmap
import android.graphics.BitmapFactory
import com.android.apksig.ApkSigner
import java.io.ByteArrayInputStream
import java.io.ByteArrayOutputStream
import java.io.File
import java.io.FilterOutputStream
import java.io.OutputStream
import java.util.zip.CRC32
import java.util.zip.ZipEntry
import java.util.zip.ZipInputStream
import java.util.zip.ZipOutputStream

data class BinaryPackageSpec(
    val appName: String,
    val packageName: String,
    val versionName: String,
    val versionCode: Int,
    val orientation: String,
    val fullscreen: Boolean,
    val indexHtml: String,
    val iconBytes: ByteArray?,
    val textFiles: List<Pair<String, String>>,
    val binaryAssets: List<Pair<String, ByteArray>>
)

/**
 * Packages genuine, signed Android .apk (4-byte aligned, v1+v2+v3 signed)
 * and .aab (proto manifest + JAR-signed App Bundle) archives on-device.
 */
class AndroidBinaryPackager(
    private val keyStoreManager: SelfSignedKeyStoreManager,
    private val tempDir: File
) {

    fun buildSignedApk(templateApkBytes: ByteArray, spec: BinaryPackageSpec): Pair<ByteArray, Int> {
        val pngIcon = spec.iconBytes?.let { ensurePngBytes(it) }
        val appConfigJson = buildAppConfigJson(spec)
        val unsignedFile = File.createTempFile("sw_unsigned_", ".apk", tempDir)
        val signedFile = File.createTempFile("sw_signed_", ".apk", tempDir)
        var entryCount = 0

        try {
            val writtenNames = LinkedHashSet<String>()
            CountingOutputStream(unsignedFile.outputStream().buffered()).use { cos ->
                ZipOutputStream(cos).use { zos ->
                    // 1. Copy template entries, patching AndroidManifest.xml and optional custom icon
                    ZipInputStream(ByteArrayInputStream(templateApkBytes)).use { zis ->
                        var entry = zis.nextEntry
                        while (entry != null) {
                            val name = entry.name
                            val rawBytes = zis.readBytes()
                            zis.closeEntry()

                            val skip = name.startsWith("META-INF/") ||
                                name.startsWith("assets/www/")
                            if (!skip && writtenNames.add(name)) {
                                val finalBytes = when (name) {
                                    "AndroidManifest.xml" -> BinaryXmlManifestPatcher.patchApkBinaryManifest(
                                        rawAxml = rawBytes,
                                        newPackageName = spec.packageName,
                                        newAppLabel = spec.appName,
                                        newVersionName = spec.versionName,
                                        newVersionCode = spec.versionCode
                                    )
                                    ICON_RES_PATH -> pngIcon ?: rawBytes
                                    else -> rawBytes
                                }
                                if (name == "resources.arsc") {
                                    writeStoredAlignedEntry(zos, cos, name, finalBytes, alignment = 4)
                                } else {
                                    writeDeflatedEntry(zos, name, finalBytes)
                                }
                                entryCount++
                            }
                            entry = zis.nextEntry
                        }
                    }

                    // 2. Inject user web application assets under assets/www/
                    fun addAsset(relPath: String, data: ByteArray) {
                        val full = "assets/www/$relPath"
                        if (writtenNames.add(full)) {
                            writeDeflatedEntry(zos, full, data)
                            entryCount++
                        }
                    }

                    addAsset("app_config.json", appConfigJson.toByteArray(Charsets.UTF_8))
                    addAsset("index.html", spec.indexHtml.toByteArray(Charsets.UTF_8))
                    for ((rel, content) in spec.textFiles) {
                        addAsset(rel, content.toByteArray(Charsets.UTF_8))
                    }
                    for ((rel, data) in spec.binaryAssets) {
                        addAsset(rel, data)
                    }
                }
            }

            // 3. Sign APK with official Google apksig (v1 + v2 + v3 signatures for Android 7–16)
            val creds = keyStoreManager.getOrCreateSigningCredentials()
            val signerConfig = ApkSigner.SignerConfig.Builder(
                "SKETCHWB",
                creds.privateKey,
                listOf(creds.certificate)
            ).build()

            ApkSigner.Builder(listOf(signerConfig))
                .setInputApk(unsignedFile)
                .setOutputApk(signedFile)
                .setMinSdkVersion(24)
                .setV1SigningEnabled(true)
                .setV2SigningEnabled(true)
                .setV3SigningEnabled(true)
                .setV4SigningEnabled(false)
                .build()
                .sign()

            return signedFile.readBytes() to entryCount
        } finally {
            unsignedFile.delete()
            signedFile.delete()
        }
    }

    fun buildSignedAab(templateAabBytes: ByteArray, spec: BinaryPackageSpec): Pair<ByteArray, Int> {
        val pngIcon = spec.iconBytes?.let { ensurePngBytes(it) }
        val appConfigJson = buildAppConfigJson(spec)
        val unsignedFile = File.createTempFile("sw_unsigned_", ".aab", tempDir)
        val signedFile = File.createTempFile("sw_signed_", ".aab", tempDir)
        var entryCount = 0

        try {
            val writtenNames = LinkedHashSet<String>()
            ZipOutputStream(unsignedFile.outputStream().buffered()).use { zos ->
                // 1. Copy template AAB entries, patching proto base/manifest/AndroidManifest.xml & icon
                ZipInputStream(ByteArrayInputStream(templateAabBytes)).use { zis ->
                    var entry = zis.nextEntry
                    while (entry != null) {
                        val name = entry.name
                        val rawBytes = zis.readBytes()
                        zis.closeEntry()

                        val skip = name.startsWith("META-INF/") ||
                            name.startsWith("base/assets/www/")
                        if (!skip && writtenNames.add(name)) {
                            val finalBytes = when (name) {
                                "base/manifest/AndroidManifest.xml" -> BinaryXmlManifestPatcher.patchAabProtoManifest(
                                    rawProto = rawBytes,
                                    newPackageName = spec.packageName,
                                    newAppLabel = spec.appName,
                                    newVersionName = spec.versionName,
                                    newVersionCode = spec.versionCode
                                )
                                "base/$ICON_RES_PATH" -> pngIcon ?: rawBytes
                                else -> rawBytes
                            }
                            writeDeflatedEntry(zos, name, finalBytes)
                            entryCount++
                        }
                        entry = zis.nextEntry
                    }
                }

                // 2. Inject user web application assets under base/assets/www/
                fun addBaseAsset(relPath: String, data: ByteArray) {
                    val full = "base/assets/www/$relPath"
                    if (writtenNames.add(full)) {
                        writeDeflatedEntry(zos, full, data)
                        entryCount++
                    }
                }

                addBaseAsset("app_config.json", appConfigJson.toByteArray(Charsets.UTF_8))
                addBaseAsset("index.html", spec.indexHtml.toByteArray(Charsets.UTF_8))
                for ((rel, content) in spec.textFiles) {
                    addBaseAsset(rel, content.toByteArray(Charsets.UTF_8))
                }
                for ((rel, data) in spec.binaryAssets) {
                    addBaseAsset(rel, data)
                }
            }

            // 3. Sign AAB with standard JAR PKCS#7 signature (v1 only — standard Google Play AAB format)
            val creds = keyStoreManager.getOrCreateSigningCredentials()
            val signerConfig = ApkSigner.SignerConfig.Builder(
                "SKETCHWB",
                creds.privateKey,
                listOf(creds.certificate)
            ).build()

            ApkSigner.Builder(listOf(signerConfig))
                .setInputApk(unsignedFile)
                .setOutputApk(signedFile)
                .setMinSdkVersion(24)
                .setV1SigningEnabled(true)
                .setV2SigningEnabled(false)
                .setV3SigningEnabled(false)
                .setV4SigningEnabled(false)
                .build()
                .sign()

            return signedFile.readBytes() to entryCount
        } finally {
            unsignedFile.delete()
            signedFile.delete()
        }
    }

    private fun buildAppConfigJson(spec: BinaryPackageSpec): String = buildString {
        append('{')
        append("\"appName\":\"").append(escapeJson(spec.appName)).append("\",")
        append("\"packageName\":\"").append(escapeJson(spec.packageName)).append("\",")
        append("\"versionName\":\"").append(escapeJson(spec.versionName)).append("\",")
        append("\"versionCode\":").append(spec.versionCode).append(',')
        append("\"orientation\":\"").append(escapeJson(spec.orientation)).append("\",")
        append("\"fullscreen\":").append(spec.fullscreen)
        append('}')
    }

    private fun escapeJson(value: String): String = buildString(value.length + 8) {
        for (ch in value) {
            when (ch) {
                '\\' -> append("\\\\")
                '"' -> append("\\\"")
                '\n' -> append("\\n")
                '\r' -> append("\\r")
                '\t' -> append("\\t")
                else -> if (ch.code < 0x20) append("\\u%04x".format(ch.code)) else append(ch)
            }
        }
    }

    private fun ensurePngBytes(raw: ByteArray): ByteArray? {
        if (raw.isEmpty()) return null
        // Already PNG header: 89 50 4E 47 0D 0A 1A 0A
        if (raw.size >= 8 &&
            raw[0] == 0x89.toByte() &&
            raw[1] == 0x50.toByte() &&
            raw[2] == 0x4E.toByte() &&
            raw[3] == 0x47.toByte()
        ) {
            return raw
        }
        return runCatching {
            val bmp = BitmapFactory.decodeByteArray(raw, 0, raw.size) ?: return null
            val out = ByteArrayOutputStream()
            bmp.compress(Bitmap.CompressFormat.PNG, 100, out)
            bmp.recycle()
            out.toByteArray()
        }.getOrNull()
    }

    private fun writeDeflatedEntry(zos: ZipOutputStream, name: String, data: ByteArray) {
        val entry = ZipEntry(name).apply {
            method = ZipEntry.DEFLATED
            time = FIXED_ZIP_TIME_MS
        }
        zos.putNextEntry(entry)
        zos.write(data)
        zos.closeEntry()
    }

    private fun writeStoredAlignedEntry(
        zos: ZipOutputStream,
        cos: CountingOutputStream,
        name: String,
        data: ByteArray,
        alignment: Int
    ) {
        zos.flush()
        val nameBytesLen = name.toByteArray(Charsets.UTF_8).size
        val dataStartWithoutExtra = cos.bytesWritten + 30L + nameBytesLen
        val rem = (dataStartWithoutExtra % alignment).toInt()
        val pad = if (rem == 0) 0 else alignment - rem

        val crc = CRC32().apply { update(data) }.value
        val entry = ZipEntry(name).apply {
            method = ZipEntry.STORED
            size = data.size.toLong()
            compressedSize = data.size.toLong()
            this.crc = crc
            time = FIXED_ZIP_TIME_MS
            if (pad > 0) extra = ByteArray(pad)
        }
        zos.putNextEntry(entry)
        zos.write(data)
        zos.closeEntry()
    }

    private class CountingOutputStream(out: OutputStream) : FilterOutputStream(out) {
        var bytesWritten: Long = 0L
            private set

        override fun write(b: Int) {
            out.write(b)
            bytesWritten++
        }

        override fun write(b: ByteArray, off: Int, len: Int) {
            out.write(b, off, len)
            bytesWritten += len
        }
    }

    companion object {
        const val ICON_RES_PATH = "res/drawable-nodpi-v4/ic_app_icon.png"
        const val TEMPLATE_APK_ASSET = "templates/template_base.apk"
        const val TEMPLATE_AAB_ASSET = "templates/template_base.aab"
        private const val FIXED_ZIP_TIME_MS = 1704067200000L // 2024-01-01 UTC
    }
}
