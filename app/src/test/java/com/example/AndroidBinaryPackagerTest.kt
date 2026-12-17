package com.example

import com.example.data.AndroidBinaryPackager
import com.example.data.BinaryPackageSpec
import com.example.data.SelfSignedKeyStoreManager
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test
import java.io.File
import java.util.zip.ZipFile

class AndroidBinaryPackagerTest {

    @Test
    fun buildSignedApkAndAab_producesValidSignedArchivesWithPatchedMetadata() {
        val tempDir = File(System.getProperty("java.io.tmpdir"), "sw_packager_test_${System.currentTimeMillis()}")
        tempDir.mkdirs()
        try {
            val keystoreFile = File(tempDir, "test_signer.p12")
            val packager = AndroidBinaryPackager(
                keyStoreManager = SelfSignedKeyStoreManager(keystoreFile),
                tempDir = tempDir
            )

            val apkTemplate = File("src/main/assets/templates/template_base.apk").readBytes()
            val aabTemplate = File("src/main/assets/templates/template_base.aab").readBytes()

            val spec = BinaryPackageSpec(
                appName = "تطبيقي الذكي",
                packageName = "com.user.smartapp",
                versionName = "2.5.1",
                versionCode = 7,
                orientation = "portrait",
                fullscreen = true,
                indexHtml = "<!DOCTYPE html><html><body><h1>Hello SketchWeb</h1></body></html>",
                iconBytes = null,
                textFiles = listOf("styles.css" to "body{color:red}", "script.js" to "console.log(1);"),
                binaryAssets = listOf("assets/sample.bin" to byteArrayOf(1, 2, 3, 4))
            )

            val (apkBytes, apkCount) = packager.buildSignedApk(apkTemplate, spec)
            assertTrue("APK should have entries", apkCount >= 8)
            val apkOut = File(tempDir, "smartapp.apk").apply { writeBytes(apkBytes) }

            ZipFile(apkOut).use { zf ->
                assertTrue(zf.getEntry("AndroidManifest.xml") != null)
                assertTrue(zf.getEntry("classes.dex") != null)
                assertTrue(zf.getEntry("resources.arsc") != null)
                assertTrue(zf.getEntry("assets/www/index.html") != null)
                assertTrue(zf.getEntry("assets/www/styles.css") != null)
                assertTrue(zf.getEntry("assets/www/script.js") != null)
                assertTrue(zf.getEntry("assets/www/app_config.json") != null)
                assertTrue(zf.getEntry("assets/www/assets/sample.bin") != null)
                assertTrue(zf.getEntry("META-INF/MANIFEST.MF") != null)
                assertTrue(zf.getEntry("META-INF/SKETCHWB.SF") != null)
                assertTrue(zf.getEntry("META-INF/SKETCHWB.RSA") != null)
            }

            // Verify APK with official Android SDK aapt2 & apksigner when present in environment
            val sdkRoot = System.getenv("ANDROID_SDK_ROOT")
            if (!sdkRoot.isNullOrBlank()) {
                val btDir = File(sdkRoot, "build-tools/36.0.0")
                val aapt2 = File(btDir, "aapt2")
                val apksigner = File(btDir, "apksigner")
                if (aapt2.exists()) {
                    val p = ProcessBuilder(aapt2.absolutePath, "dump", "badging", apkOut.absolutePath)
                        .redirectErrorStream(true).start()
                    val output = p.inputStream.bufferedReader().readText()
                    assertEquals("aapt2 dump badging failed: $output", 0, p.waitFor())
                    assertTrue("Missing patched package: $output", output.contains("name='com.user.smartapp'"))
                    assertTrue("Missing patched versionCode: $output", output.contains("versionCode='7'"))
                    assertTrue("Missing patched versionName: $output", output.contains("versionName='2.5.1'"))
                    assertTrue("Missing patched Arabic label: $output", output.contains("application-label:'تطبيقي الذكي'"))
                }
                if (apksigner.exists()) {
                    val p = ProcessBuilder(apksigner.absolutePath, "verify", "--verbose", apkOut.absolutePath)
                        .redirectErrorStream(true).start()
                    val output = p.inputStream.bufferedReader().readText()
                    assertEquals("apksigner verify failed: $output", 0, p.waitFor())
                    assertTrue("Expected v2 verification: $output", output.contains("Verified using v2 scheme (APK Signature Scheme v2): true"))
                }
            }

            val (aabBytes, aabCount) = packager.buildSignedAab(aabTemplate, spec)
            assertTrue("AAB should have entries", aabCount >= 9)
            val aabOut = File(tempDir, "smartapp.aab").apply { writeBytes(aabBytes) }

            ZipFile(aabOut).use { zf ->
                assertTrue(zf.getEntry("BundleConfig.pb") != null)
                assertTrue(zf.getEntry("base/manifest/AndroidManifest.xml") != null)
                assertTrue(zf.getEntry("base/dex/classes.dex") != null)
                assertTrue(zf.getEntry("base/resources.pb") != null)
                assertTrue(zf.getEntry("base/assets/www/index.html") != null)
                assertTrue(zf.getEntry("base/assets/www/app_config.json") != null)
                assertTrue(zf.getEntry("META-INF/MANIFEST.MF") != null)
                assertTrue(zf.getEntry("META-INF/SKETCHWB.SF") != null)
                assertTrue(zf.getEntry("META-INF/SKETCHWB.RSA") != null)
                val protoManifest = zf.getInputStream(zf.getEntry("base/manifest/AndroidManifest.xml")).readBytes()
                val manifestText = String(protoManifest, Charsets.UTF_8)
                assertTrue("AAB manifest missing patched package", manifestText.contains("com.user.smartapp"))
                assertTrue("AAB manifest missing patched label", manifestText.contains("تطبيقي الذكي"))
                assertTrue("AAB manifest missing patched versionName", manifestText.contains("2.5.1"))
            }

            // Verify AAB with standard jarsigner -verify
            val jsProc = ProcessBuilder("jarsigner", "-verify", aabOut.absolutePath)
                .redirectErrorStream(true).start()
            val jsOut = jsProc.inputStream.bufferedReader().readText()
            assertEquals("jarsigner verify failed for AAB: $jsOut", 0, jsProc.waitFor())
            assertTrue("AAB should be jar verified: $jsOut", jsOut.contains("jar verified"))
        } finally {
            tempDir.deleteRecursively()
        }
    }
}
