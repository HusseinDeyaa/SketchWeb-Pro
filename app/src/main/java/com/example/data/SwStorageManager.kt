package com.example.data

import android.content.ContentValues
import android.content.Context
import android.net.Uri
import android.os.Build
import android.os.Environment
import android.provider.MediaStore
import android.util.Base64
import androidx.core.content.FileProvider
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import org.json.JSONArray
import java.io.File

data class SwExportItem(
    val name: String,
    val absolutePath: String,
    val isDirectory: Boolean,
    val sizeBytes: Long,
    val lastModified: Long,
    val childFileCount: Int
)

class SwStorageManager(private val context: Context) {

    fun getSwBaseDir(): File {
        val externalDownloads = context.getExternalFilesDir(Environment.DIRECTORY_DOWNLOADS)
        val base = if (externalDownloads != null) {
            File(externalDownloads, "SW")
        } else {
            File(context.filesDir, "SW")
        }
        if (!base.exists()) {
            base.mkdirs()
        }
        return base
    }

    suspend fun saveBackup(payloadJson: String): Result<File> = withContext(Dispatchers.IO) {
        runCatching {
            val baseDir = getSwBaseDir()
            val backupFile = resolveContainedFile(baseDir, "sketchweb_backup.json")
            backupFile.writeText(payloadJson, Charsets.UTF_8)
            mirrorBytesToPublicDownloads(
                relativeSubDir = "SW",
                fileName = "sketchweb_backup.json",
                mimeType = "application/json",
                bytes = payloadJson.toByteArray(Charsets.UTF_8)
            )
            backupFile
        }
    }

    suspend fun saveProjectFolder(rawProjectName: String, filesJson: String): Result<File> =
        withContext(Dispatchers.IO) {
            runCatching {
                val safeFolderName = sanitizeSegment(rawProjectName).ifEmpty { "SketchWebProject" }
                val baseDir = getSwBaseDir()
                val projectDir = resolveContainedFile(baseDir, safeFolderName)
                if (!projectDir.exists()) projectDir.mkdirs()

                val array = JSONArray(filesJson)
                for (i in 0 until array.length()) {
                    val obj = array.optJSONObject(i) ?: continue
                    val rawPath = obj.optString("path", "").trim()
                    if (rawPath.isEmpty()) continue
                    val isBase64 = obj.optBoolean("isBase64", false)
                    val content = obj.optString("content", "")

                    val targetFile = resolveContainedFile(projectDir, rawPath)
                    targetFile.parentFile?.mkdirs()

                    if (isBase64) {
                        val decoded = Base64.decode(content, Base64.DEFAULT)
                        targetFile.writeBytes(decoded)
                    } else {
                        targetFile.writeText(content, Charsets.UTF_8)
                    }
                }
                projectDir
            }
        }

    suspend fun saveProjectAsset(
        rawProjectName: String,
        rawAssetPath: String,
        base64Data: String
    ): Result<File> = withContext(Dispatchers.IO) {
        runCatching {
            val safeFolderName = sanitizeSegment(rawProjectName).ifEmpty { "SketchWebProject" }
            val cleanPath = rawAssetPath.trim().trimStart('/')
            require(cleanPath.isNotEmpty()) { "Asset path is empty" }
            val baseDir = getSwBaseDir()
            val projectDir = resolveContainedFile(baseDir, safeFolderName)
            if (!projectDir.exists()) projectDir.mkdirs()
            val targetFile = resolveContainedFile(projectDir, cleanPath)
            targetFile.parentFile?.mkdirs()
            val decoded = Base64.decode(base64Data, Base64.DEFAULT)
            targetFile.writeBytes(decoded)
            targetFile
        }
    }

    suspend fun saveZipFile(base64Zip: String, rawZipName: String): Result<File> =
        withContext(Dispatchers.IO) {
            runCatching {
                val cleaned = sanitizeSegment(rawZipName).ifEmpty { "project.zip" }
                val finalName = if (cleaned.endsWith(".zip", ignoreCase = true)) cleaned else "$cleaned.zip"
                val bytes = Base64.decode(base64Zip, Base64.DEFAULT)

                val baseDir = getSwBaseDir()
                val localZip = resolveContainedFile(baseDir, finalName)
                localZip.writeBytes(bytes)

                mirrorBytesToPublicDownloads(
                    relativeSubDir = "SW",
                    fileName = finalName,
                    mimeType = "application/zip",
                    bytes = bytes
                )
                localZip
            }
        }

    suspend fun saveBinaryFile(
        bytes: ByteArray,
        rawFileName: String,
        mimeType: String
    ): Result<File> = withContext(Dispatchers.IO) {
        runCatching {
            val cleaned = sanitizeSegment(rawFileName).ifEmpty { "output.bin" }
            val baseDir = getSwBaseDir()
            val localFile = resolveContainedFile(baseDir, cleaned)
            localFile.writeBytes(bytes)

            mirrorBytesToPublicDownloads(
                relativeSubDir = "SW",
                fileName = cleaned,
                mimeType = mimeType,
                bytes = bytes
            )
            localFile
        }
    }

    suspend fun saveExportFolderFiles(
        rawFolderName: String,
        files: List<Pair<String, ByteArray>>
    ): Result<File> = withContext(Dispatchers.IO) {
        runCatching {
            val safeFolder = sanitizeSegment(rawFolderName).ifEmpty { "CodeOnTheGoProject" }
            val baseDir = getSwBaseDir()
            val targetDir = resolveContainedFile(baseDir, safeFolder)
            if (targetDir.exists()) targetDir.deleteRecursively()
            targetDir.mkdirs()

            for ((relPath, bytes) in files) {
                val cleanRel = relPath.replace('\\', '/').trim().trimStart('/')
                if (cleanRel.isEmpty()) continue
                val targetFile = resolveContainedFile(targetDir, cleanRel)
                targetFile.parentFile?.mkdirs()
                targetFile.writeBytes(bytes)

                val lastSlash = cleanRel.lastIndexOf('/')
                val subDir = if (lastSlash > 0) "SW/$safeFolder/${cleanRel.substring(0, lastSlash)}" else "SW/$safeFolder"
                val fileName = if (lastSlash >= 0) cleanRel.substring(lastSlash + 1) else cleanRel
                val mime = when {
                    fileName.endsWith(".kt", true) || fileName.endsWith(".kts", true) || fileName.endsWith(".xml", true) ||
                        fileName.endsWith(".properties", true) || fileName.endsWith(".html", true) ||
                        fileName.endsWith(".css", true) || fileName.endsWith(".js", true) || fileName.endsWith(".txt", true) -> "text/plain"
                    fileName.endsWith(".png", true) -> "image/png"
                    fileName.endsWith(".jpg", true) || fileName.endsWith(".jpeg", true) -> "image/jpeg"
                    else -> "application/octet-stream"
                }
                mirrorBytesToPublicDownloads(
                    relativeSubDir = subDir,
                    fileName = fileName,
                    mimeType = mime,
                    bytes = bytes
                )
            }
            targetDir
        }
    }

    suspend fun deleteProjectFolder(rawProjectName: String): Result<Boolean> =
        withContext(Dispatchers.IO) {
            runCatching {
                val safeName = sanitizeSegment(rawProjectName)
                if (safeName.isEmpty()) return@runCatching false
                val baseDir = getSwBaseDir()
                val target = resolveContainedFile(baseDir, safeName)
                val deletedDir = if (target.exists()) target.deleteRecursively() else false
                val zipTarget = resolveContainedFile(baseDir, "$safeName.zip")
                val deletedZip = if (zipTarget.exists()) zipTarget.delete() else false
                deletedDir || deletedZip
            }
        }

    suspend fun deleteExportItem(itemName: String): Result<Boolean> = withContext(Dispatchers.IO) {
        runCatching {
            val safeName = sanitizeSegment(itemName)
            if (safeName.isEmpty()) return@runCatching false
            val baseDir = getSwBaseDir()
            val target = resolveContainedFile(baseDir, safeName)
            if (!target.exists()) return@runCatching false
            if (target.isDirectory) target.deleteRecursively() else target.delete()
        }
    }

    suspend fun listExportItems(): List<SwExportItem> = withContext(Dispatchers.IO) {
        val baseDir = getSwBaseDir()
        val children = baseDir.listFiles()?.toList().orEmpty()
        children.sortedByDescending { it.lastModified() }.map { file ->
            val isDir = file.isDirectory
            val totalSize = if (isDir) computeDirectorySize(file) else file.length()
            val count = if (isDir) countDirectoryFiles(file) else 1
            SwExportItem(
                name = file.name,
                absolutePath = file.absolutePath,
                isDirectory = isDir,
                sizeBytes = totalSize,
                lastModified = file.lastModified(),
                childFileCount = count
            )
        }
    }

    fun getShareUriForItem(itemName: String): Uri? {
        return runCatching {
            val safeName = sanitizeSegment(itemName)
            if (safeName.isEmpty()) return null
            val baseDir = getSwBaseDir()
            val target = resolveContainedFile(baseDir, safeName)
            if (!target.exists() || target.isDirectory) return null
            FileProvider.getUriForFile(
                context,
                "${context.packageName}.fileprovider",
                target
            )
        }.getOrNull()
    }

    private fun mirrorBytesToPublicDownloads(
        relativeSubDir: String,
        fileName: String,
        mimeType: String,
        bytes: ByteArray
    ) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.Q) return
        runCatching {
            val resolver = context.contentResolver
            val relativePath = "${Environment.DIRECTORY_DOWNLOADS}/$relativeSubDir/"
            val selection =
                "${MediaStore.Downloads.DISPLAY_NAME} = ? AND ${MediaStore.Downloads.RELATIVE_PATH} = ?"
            val selectionArgs = arrayOf(fileName, relativePath)

            val existingUri = resolver.query(
                MediaStore.Downloads.EXTERNAL_CONTENT_URI,
                arrayOf(MediaStore.Downloads._ID),
                selection,
                selectionArgs,
                null
            )?.use { cursor ->
                if (cursor.moveToFirst()) {
                    val id = cursor.getLong(0)
                    Uri.withAppendedPath(MediaStore.Downloads.EXTERNAL_CONTENT_URI, id.toString())
                } else null
            }

            val targetUri = existingUri ?: resolver.insert(
                MediaStore.Downloads.EXTERNAL_CONTENT_URI,
                ContentValues().apply {
                    put(MediaStore.Downloads.DISPLAY_NAME, fileName)
                    put(MediaStore.Downloads.MIME_TYPE, mimeType)
                    put(MediaStore.Downloads.RELATIVE_PATH, relativePath)
                }
            )

            if (targetUri != null) {
                resolver.openOutputStream(targetUri, "wt")?.use { out ->
                    out.write(bytes)
                }
            }
        }
    }

    private fun computeDirectorySize(dir: File): Long {
        var total = 0L
        dir.walkTopDown().forEach { f ->
            if (f.isFile) total += f.length()
        }
        return total
    }

    private fun countDirectoryFiles(dir: File): Int =
        dir.walkTopDown().count { it.isFile }

    companion object {
        fun sanitizeSegment(raw: String): String {
            return raw
                .replace('\u0000', '_')
                .replace('\\', '_')
                .replace('/', '_')
                .replace("..", "_")
                .replace(Regex("""[:*?"<>|]"""), "_")
                .trim()
                .trimStart('.')
        }

        fun resolveContainedFile(baseDir: File, relativePath: String): File {
            val normalizedSegments = relativePath
                .replace('\\', '/')
                .split('/')
                .filter { it.isNotBlank() && it != "." && it != ".." }
                .map { sanitizeSegment(it) }
                .filter { it.isNotEmpty() }

            require(normalizedSegments.isNotEmpty()) { "Invalid relative path" }

            val candidate = normalizedSegments.fold(baseDir) { acc, seg -> File(acc, seg) }
            val canonicalBase = baseDir.canonicalFile
            val canonicalTarget = candidate.canonicalFile
            val basePrefix = canonicalBase.path.trimEnd(File.separatorChar) + File.separator

            require(canonicalTarget.path.startsWith(basePrefix)) {
                "Path traversal detected outside SW directory"
            }
            return canonicalTarget
        }
    }
}
