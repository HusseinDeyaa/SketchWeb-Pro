package com.example.data

import java.io.ByteArrayInputStream
import java.io.ByteArrayOutputStream
import java.io.File
import java.math.BigInteger
import java.security.KeyPair
import java.security.KeyPairGenerator
import java.security.KeyStore
import java.security.PrivateKey
import java.security.SecureRandom
import java.security.Signature
import java.security.cert.CertificateFactory
import java.security.cert.X509Certificate
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale
import java.util.TimeZone

data class SigningCredentials(
    val privateKey: PrivateKey,
    val certificate: X509Certificate
)

/**
 * Generates and persists an on-device RSA-2048 X.509 v3 self-signed signing key
 * using pure standard Java Cryptography + minimal ASN.1 DER encoding (zero external dependencies).
 */
class SelfSignedKeyStoreManager(private val keyStoreFile: File) {

    private val storePassword = "sketchweb_signer_key".toCharArray()
    private val keyAlias = "sketchweb"

    fun getOrCreateSigningCredentials(): SigningCredentials {
        if (keyStoreFile.exists()) {
            val loaded = runCatching { loadExisting() }.getOrNull()
            if (loaded != null) return loaded
        }

        val keyPairGenerator = KeyPairGenerator.getInstance("RSA")
        keyPairGenerator.initialize(2048, SecureRandom())
        val keyPair = keyPairGenerator.generateKeyPair()
        val cert = generateSelfSignedX509(keyPair)

        runCatching {
            keyStoreFile.parentFile?.mkdirs()
            val ks = KeyStore.getInstance("PKCS12")
            ks.load(null, storePassword)
            ks.setKeyEntry(keyAlias, keyPair.private, storePassword, arrayOf(cert))
            keyStoreFile.outputStream().use { ks.store(it, storePassword) }
        }

        return SigningCredentials(keyPair.private, cert)
    }

    private fun loadExisting(): SigningCredentials {
        val ks = KeyStore.getInstance("PKCS12")
        keyStoreFile.inputStream().use { ks.load(it, storePassword) }
        val key = ks.getKey(keyAlias, storePassword) as PrivateKey
        val cert = ks.getCertificate(keyAlias) as X509Certificate
        return SigningCredentials(key, cert)
    }

    private fun generateSelfSignedX509(keyPair: KeyPair): X509Certificate {
        val now = System.currentTimeMillis() - 60_000L
        val notBefore = Date(now)
        val notAfter = Date(now + 25L * 365L * 24L * 60L * 60L * 1000L) // 25 years

        val serialBytes = ByteArray(16).apply { SecureRandom().nextBytes(this) }
        serialBytes[0] = (serialBytes[0].toInt() and 0x7F).toByte()
        if (serialBytes[0].toInt() == 0) serialBytes[0] = 1
        val serial = BigInteger(1, serialBytes)

        // OID 1.2.840.113549.1.1.11 = sha256WithRSAEncryption
        val sigAlgId = derSequence(
            derOid(intArrayOf(1, 2, 840, 113549, 1, 1, 11)),
            derNull()
        )

        val dn = buildDistinguishedName("SketchWeb Pro Builder", "SketchWeb")

        val validity = derSequence(
            derGeneralizedTime(notBefore),
            derGeneralizedTime(notAfter)
        )

        // SubjectPublicKeyInfo is already DER-encoded in keyPair.public.encoded
        val spki = keyPair.public.encoded

        // TBSCertificate (v3: [0] EXPLICIT INTEGER 2)
        val version = derContextExplicit(0, derInteger(BigInteger.valueOf(2)))
        val tbsCertificate = derSequence(
            version,
            derInteger(serial),
            sigAlgId,
            dn,
            validity,
            dn,
            spki
        )

        val signer = Signature.getInstance("SHA256withRSA")
        signer.initSign(keyPair.private)
        signer.update(tbsCertificate)
        val sigBytes = signer.sign()

        val fullCertDer = derSequence(
            tbsCertificate,
            sigAlgId,
            derBitString(sigBytes)
        )

        val cf = CertificateFactory.getInstance("X.509")
        return cf.generateCertificate(ByteArrayInputStream(fullCertDer)) as X509Certificate
    }

    private fun buildDistinguishedName(cn: String, org: String): ByteArray {
        val cnAttr = derSet(
            derSequence(
                derOid(intArrayOf(2, 5, 4, 3)), // commonName
                derUtf8String(cn)
            )
        )
        val oAttr = derSet(
            derSequence(
                derOid(intArrayOf(2, 5, 4, 10)), // organizationName
                derUtf8String(org)
            )
        )
        return derSequence(cnAttr, oAttr)
    }

    private fun derTag(tag: Int, content: ByteArray): ByteArray {
        val out = ByteArrayOutputStream()
        out.write(tag)
        writeDerLength(out, content.size)
        out.write(content)
        return out.toByteArray()
    }

    private fun writeDerLength(out: ByteArrayOutputStream, len: Int) {
        if (len < 128) {
            out.write(len)
        } else {
            val bytes = mutableListOf<Byte>()
            var rem = len
            while (rem > 0) {
                bytes.add(0, (rem and 0xFF).toByte())
                rem = rem ushr 8
            }
            out.write(0x80 or bytes.size)
            bytes.forEach { out.write(it.toInt() and 0xFF) }
        }
    }

    private fun derSequence(vararg elements: ByteArray): ByteArray {
        val body = ByteArrayOutputStream()
        elements.forEach { body.write(it) }
        return derTag(0x30, body.toByteArray())
    }

    private fun derSet(vararg elements: ByteArray): ByteArray {
        val body = ByteArrayOutputStream()
        elements.forEach { body.write(it) }
        return derTag(0x31, body.toByteArray())
    }

    private fun derContextExplicit(tagNum: Int, inner: ByteArray): ByteArray =
        derTag(0xA0 or tagNum, inner)

    private fun derInteger(value: BigInteger): ByteArray =
        derTag(0x02, value.toByteArray())

    private fun derBitString(bytes: ByteArray): ByteArray {
        val out = ByteArrayOutputStream(bytes.size + 1)
        out.write(0) // unused bits = 0
        out.write(bytes)
        return derTag(0x03, out.toByteArray())
    }

    private fun derNull(): ByteArray = byteArrayOf(0x05, 0x00)

    private fun derUtf8String(s: String): ByteArray =
        derTag(0x0C, s.toByteArray(Charsets.UTF_8))

    private fun derGeneralizedTime(date: Date): ByteArray {
        val fmt = SimpleDateFormat("yyyyMMddHHmmss'Z'", Locale.US).apply {
            timeZone = TimeZone.getTimeZone("UTC")
        }
        return derTag(0x18, fmt.format(date).toByteArray(Charsets.US_ASCII))
    }

    private fun derOid(arcs: IntArray): ByteArray {
        val out = ByteArrayOutputStream()
        out.write(arcs[0] * 40 + arcs[1])
        for (i in 2 until arcs.size) {
            var v = arcs[i]
            val stack = mutableListOf<Int>()
            stack.add(v and 0x7F)
            v = v ushr 7
            while (v > 0) {
                stack.add((v and 0x7F) or 0x80)
                v = v ushr 7
            }
            for (j in stack.size - 1 downTo 0) {
                out.write(stack[j])
            }
        }
        return derTag(0x06, out.toByteArray())
    }
}
