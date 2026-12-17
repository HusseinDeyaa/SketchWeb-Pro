package com.example.data

import java.io.ByteArrayOutputStream
import java.nio.ByteBuffer
import java.nio.ByteOrder

/**
 * Patches compiled AndroidManifest.xml in both:
 * 1) Binary AXML format (used inside .apk files)
 * 2) Protobuf aapt.pb.XmlNode format (used inside .aab files)
 *
 * Updates package name, application label, versionName, and versionCode safely
 * while preserving exact alignment, chunk headers, and protobuf length framing.
 */
object BinaryXmlManifestPatcher {

    const val TEMPLATE_PACKAGE = "com.sketchweb.templateapp"
    const val TEMPLATE_LABEL = "SketchWebTemplateApp"
    const val TEMPLATE_VERSION_NAME = "1.0.0"

    private const val RES_STRING_POOL_TYPE = 0x0001
    private const val RES_XML_TYPE = 0x0003
    private const val RES_XML_START_ELEMENT_TYPE = 0x0102
    private const val UTF8_FLAG = 1 shl 8
    private const val TYPE_INT_DEC = 0x10

    fun patchApkBinaryManifest(
        rawAxml: ByteArray,
        newPackageName: String,
        newAppLabel: String,
        newVersionName: String,
        newVersionCode: Int
    ): ByteArray {
        val buf = ByteBuffer.wrap(rawAxml).order(ByteOrder.LITTLE_ENDIAN)
        val rootType = buf.short.toInt() and 0xFFFF
        val rootHeaderSize = buf.short.toInt() and 0xFFFF
        val rootTotalSize = buf.int
        require(rootType == RES_XML_TYPE && rootTotalSize <= rawAxml.size) {
            "Invalid binary AXML header"
        }

        val replacements = mapOf(
            TEMPLATE_PACKAGE to newPackageName,
            TEMPLATE_LABEL to newAppLabel,
            TEMPLATE_VERSION_NAME to newVersionName
        )

        var pos = rootHeaderSize
        var versionCodeNameIdx = -1
        val outChunks = ByteArrayOutputStream()

        while (pos + 8 <= rootTotalSize) {
            val chunkType = readU16(rawAxml, pos)
            val chunkHeaderSize = readU16(rawAxml, pos + 2)
            val chunkSize = readI32(rawAxml, pos + 4)
            if (chunkSize <= 0 || pos + chunkSize > rootTotalSize) break

            val chunkBytes = rawAxml.copyOfRange(pos, pos + chunkSize)

            when (chunkType) {
                RES_STRING_POOL_TYPE -> {
                    val (rebuiltPool, strings) = rebuildStringPool(chunkBytes, replacements)
                    versionCodeNameIdx = strings.indexOf("versionCode")
                    outChunks.write(rebuiltPool)
                }

                RES_XML_START_ELEMENT_TYPE -> {
                    if (versionCodeNameIdx >= 0) {
                        patchStartElementVersionCode(chunkBytes, chunkHeaderSize, versionCodeNameIdx, newVersionCode)
                    }
                    outChunks.write(chunkBytes)
                }

                else -> outChunks.write(chunkBytes)
            }

            pos += chunkSize
        }

        val body = outChunks.toByteArray()
        val finalSize = rootHeaderSize + body.size
        val result = ByteArray(finalSize)
        System.arraycopy(rawAxml, 0, result, 0, rootHeaderSize)
        writeI32(result, 4, finalSize)
        System.arraycopy(body, 0, result, rootHeaderSize, body.size)
        return result
    }

    private fun rebuildStringPool(
        chunk: ByteArray,
        replacements: Map<String, String>
    ): Pair<ByteArray, List<String>> {
        val headerSize = readU16(chunk, 2)
        val stringCount = readI32(chunk, 8)
        val styleCount = readI32(chunk, 12)
        val flags = readI32(chunk, 16)
        val stringsStart = readI32(chunk, 20)
        val stylesStart = readI32(chunk, 24)
        val isUtf8 = (flags and UTF8_FLAG) != 0

        val offsetsBase = headerSize
        val decoded = ArrayList<String>(stringCount)

        for (i in 0 until stringCount) {
            val strRelOff = readI32(chunk, offsetsBase + i * 4)
            val strAbs = stringsStart + strRelOff
            val value = if (isUtf8) readUtf8PoolString(chunk, strAbs) else readUtf16PoolString(chunk, strAbs)
            decoded.add(replacements[value] ?: value)
        }

        val newOffsets = IntArray(stringCount)
        val stringDataOut = ByteArrayOutputStream()
        for (i in 0 until stringCount) {
            newOffsets[i] = stringDataOut.size()
            if (isUtf8) {
                writeUtf8PoolString(stringDataOut, decoded[i])
            } else {
                writeUtf16PoolString(stringDataOut, decoded[i])
            }
        }
        while (stringDataOut.size() % 4 != 0) {
            stringDataOut.write(0)
        }
        val stringDataBytes = stringDataOut.toByteArray()

        val styleOffsetsAndData = if (styleCount > 0 && stylesStart > 0 && stylesStart <= chunk.size) {
            val styleOffsetsBytes = chunk.copyOfRange(offsetsBase + stringCount * 4, offsetsBase + (stringCount + styleCount) * 4)
            val stylePayloadBytes = chunk.copyOfRange(stylesStart, chunk.size)
            styleOffsetsBytes to stylePayloadBytes
        } else {
            ByteArray(0) to ByteArray(0)
        }

        val newStringsStart = headerSize + (stringCount + styleCount) * 4
        val newStylesStart = if (styleCount > 0) newStringsStart + stringDataBytes.size else 0
        val newChunkSize = newStringsStart + stringDataBytes.size + styleOffsetsAndData.second.size

        val out = ByteArrayOutputStream(newChunkSize)
        val header = ByteBuffer.allocate(headerSize).order(ByteOrder.LITTLE_ENDIAN)
        header.putShort(RES_STRING_POOL_TYPE.toShort())
        header.putShort(headerSize.toShort())
        header.putInt(newChunkSize)
        header.putInt(stringCount)
        header.putInt(styleCount)
        header.putInt(flags)
        header.putInt(newStringsStart)
        header.putInt(newStylesStart)
        out.write(header.array())

        val offBuf = ByteBuffer.allocate(stringCount * 4).order(ByteOrder.LITTLE_ENDIAN)
        for (off in newOffsets) offBuf.putInt(off)
        out.write(offBuf.array())

        if (styleCount > 0) {
            out.write(styleOffsetsAndData.first)
        }
        out.write(stringDataBytes)
        if (styleCount > 0) {
            out.write(styleOffsetsAndData.second)
        }

        return out.toByteArray() to decoded
    }

    private fun patchStartElementVersionCode(
        chunk: ByteArray,
        headerSize: Int,
        versionCodeNameIdx: Int,
        newVersionCode: Int
    ) {
        if (headerSize + 20 > chunk.size) return
        val attrStart = readU16(chunk, headerSize + 8)
        val attrSize = readU16(chunk, headerSize + 10)
        val attrCount = readU16(chunk, headerSize + 12)
        if (attrSize < 20) return

        val base = headerSize + attrStart
        for (i in 0 until attrCount) {
            val off = base + i * attrSize
            if (off + 20 > chunk.size) break
            val nameIdx = readI32(chunk, off + 4)
            val dataType = chunk[off + 15].toInt() and 0xFF
            if (nameIdx == versionCodeNameIdx && dataType == TYPE_INT_DEC) {
                writeI32(chunk, off + 16, newVersionCode)
                return
            }
        }
    }

    private fun readUtf8PoolString(data: ByteArray, start: Int): String {
        var pos = start
        // UTF-16 char length
        val b0 = data[pos++].toInt() and 0xFF
        if ((b0 and 0x80) != 0) pos++
        // UTF-8 byte length
        var byteLen = data[pos++].toInt() and 0xFF
        if ((byteLen and 0x80) != 0) {
            byteLen = ((byteLen and 0x7F) shl 8) or (data[pos++].toInt() and 0xFF)
        }
        return String(data, pos, byteLen, Charsets.UTF_8)
    }

    private fun writeUtf8PoolString(out: ByteArrayOutputStream, str: String) {
        val charLen = str.length
        val utf8 = str.toByteArray(Charsets.UTF_8)
        val byteLen = utf8.size
        if (charLen > 0x7F) {
            out.write(((charLen shr 8) and 0x7F) or 0x80)
            out.write(charLen and 0xFF)
        } else {
            out.write(charLen)
        }
        if (byteLen > 0x7F) {
            out.write(((byteLen shr 8) and 0x7F) or 0x80)
            out.write(byteLen and 0xFF)
        } else {
            out.write(byteLen)
        }
        out.write(utf8)
        out.write(0)
    }

    private fun readUtf16PoolString(data: ByteArray, start: Int): String {
        var pos = start
        var charLen = readU16(data, pos)
        pos += 2
        if ((charLen and 0x8000) != 0) {
            val low = readU16(data, pos)
            pos += 2
            charLen = ((charLen and 0x7FFF) shl 16) or low
        }
        return String(data, pos, charLen * 2, Charsets.UTF_16LE)
    }

    private fun writeUtf16PoolString(out: ByteArrayOutputStream, str: String) {
        val len = str.length
        if (len > 0x7FFF) {
            val high = ((len ushr 16) and 0x7FFF) or 0x8000
            val low = len and 0xFFFF
            out.write(high and 0xFF)
            out.write((high ushr 8) and 0xFF)
            out.write(low and 0xFF)
            out.write((low ushr 8) and 0xFF)
        } else {
            out.write(len and 0xFF)
            out.write((len ushr 8) and 0xFF)
        }
        out.write(str.toByteArray(Charsets.UTF_16LE))
        out.write(0)
        out.write(0)
    }

    private fun readU16(b: ByteArray, off: Int): Int =
        (b[off].toInt() and 0xFF) or ((b[off + 1].toInt() and 0xFF) shl 8)

    private fun readI32(b: ByteArray, off: Int): Int =
        (b[off].toInt() and 0xFF) or
            ((b[off + 1].toInt() and 0xFF) shl 8) or
            ((b[off + 2].toInt() and 0xFF) shl 16) or
            ((b[off + 3].toInt() and 0xFF) shl 24)

    private fun writeI32(b: ByteArray, off: Int, value: Int) {
        b[off] = (value and 0xFF).toByte()
        b[off + 1] = ((value ushr 8) and 0xFF).toByte()
        b[off + 2] = ((value ushr 16) and 0xFF).toByte()
        b[off + 3] = ((value ushr 24) and 0xFF).toByte()
    }

    // ===== Protobuf XmlNode Manifest Patcher for .aab =====
    // Schema (AOSP Resources.proto):
    // XmlNode { XmlElement element = 1; string text = 2; SourcePosition source = 3; }
    // XmlElement { repeated XmlNamespace namespace_declaration = 1; string namespace_uri = 2; string name = 3; repeated XmlAttribute attribute = 4; repeated XmlNode child = 5; }
    // XmlAttribute { string namespace_uri = 1; string name = 2; string value = 3; SourcePosition source = 4; uint32 resource_id = 5; Item compiled_item = 6; }
    // Item { Primitive prim = 3; ... }
    // Primitive { int32 int_decimal_value = 4; ... }

    fun patchAabProtoManifest(
        rawProto: ByteArray,
        newPackageName: String,
        newAppLabel: String,
        newVersionName: String,
        newVersionCode: Int
    ): ByteArray {
        val replacements = mapOf(
            TEMPLATE_PACKAGE to newPackageName,
            TEMPLATE_LABEL to newAppLabel,
            TEMPLATE_VERSION_NAME to newVersionName
        )
        return rewriteXmlNode(rawProto, replacements, newVersionCode)
    }

    private fun rewriteXmlNode(
        bytes: ByteArray,
        replacements: Map<String, String>,
        newVersionCode: Int
    ): ByteArray {
        return transformProtoMessage(bytes) { fieldNum, wireType, rawPayload ->
            if (fieldNum == 1 && wireType == 2) {
                rewriteXmlElement(rawPayload, replacements, newVersionCode)
            } else {
                rawPayload
            }
        }
    }

    private fun rewriteXmlElement(
        bytes: ByteArray,
        replacements: Map<String, String>,
        newVersionCode: Int
    ): ByteArray {
        return transformProtoMessage(bytes) { fieldNum, wireType, rawPayload ->
            when {
                fieldNum == 4 && wireType == 2 -> rewriteXmlAttribute(rawPayload, replacements, newVersionCode)
                fieldNum == 5 && wireType == 2 -> rewriteXmlNode(rawPayload, replacements, newVersionCode)
                else -> rawPayload
            }
        }
    }

    private fun rewriteXmlAttribute(
        bytes: ByteArray,
        replacements: Map<String, String>,
        newVersionCode: Int
    ): ByteArray {
        var attrName = ""
        // First pass: identify attribute name (field 2, string)
        scanProtoFields(bytes) { fieldNum, wireType, payload ->
            if (fieldNum == 2 && wireType == 2) {
                attrName = String(payload, Charsets.UTF_8)
            }
        }

        return transformProtoMessage(bytes) { fieldNum, wireType, rawPayload ->
            when {
                fieldNum == 3 && wireType == 2 -> {
                    val str = String(rawPayload, Charsets.UTF_8)
                    val updated = when {
                        attrName == "versionCode" -> newVersionCode.toString()
                        replacements.containsKey(str) -> replacements.getValue(str)
                        else -> str
                    }
                    updated.toByteArray(Charsets.UTF_8)
                }

                fieldNum == 6 && wireType == 2 && attrName == "versionCode" -> {
                    rewriteItemForVersionCode(rawPayload, newVersionCode)
                }

                else -> rawPayload
            }
        }
    }

    private fun rewriteItemForVersionCode(itemBytes: ByteArray, newVersionCode: Int): ByteArray {
        return transformProtoMessage(itemBytes) { fieldNum, wireType, rawPayload ->
            if (fieldNum == 3 && wireType == 2) {
                // Primitive message: field 4 (int_decimal_value, varint)
                rewritePrimitiveIntDecimal(rawPayload, newVersionCode)
            } else {
                rawPayload
            }
        }
    }

    private fun rewritePrimitiveIntDecimal(primBytes: ByteArray, newVersionCode: Int): ByteArray {
        val out = ByteArrayOutputStream()
        var idx = 0
        while (idx < primBytes.size) {
            val (tag, nextIdx) = readVarint(primBytes, idx)
            idx = nextIdx
            val fieldNum = (tag ushr 3).toInt()
            val wireType = (tag and 0x7L).toInt()
            writeVarint(out, tag)
            when (wireType) {
                0 -> {
                    val (v, n2) = readVarint(primBytes, idx)
                    idx = n2
                    if (fieldNum == 4) {
                        writeVarint(out, newVersionCode.toLong() and 0xFFFFFFFFL)
                    } else {
                        writeVarint(out, v)
                    }
                }
                1 -> {
                    out.write(primBytes, idx, 8)
                    idx += 8
                }
                2 -> {
                    val (len, n2) = readVarint(primBytes, idx)
                    idx = n2
                    val lenInt = len.toInt()
                    writeVarint(out, len)
                    out.write(primBytes, idx, lenInt)
                    idx += lenInt
                }
                5 -> {
                    out.write(primBytes, idx, 4)
                    idx += 4
                }
                else -> throw IllegalArgumentException("Unsupported protobuf wireType: $wireType")
            }
        }
        return out.toByteArray()
    }

    private fun scanProtoFields(
        bytes: ByteArray,
        visitor: (fieldNum: Int, wireType: Int, payload: ByteArray) -> Unit
    ) {
        var idx = 0
        while (idx < bytes.size) {
            val (tag, n1) = readVarint(bytes, idx)
            idx = n1
            val fieldNum = (tag ushr 3).toInt()
            val wireType = (tag and 0x7L).toInt()
            when (wireType) {
                0 -> {
                    val (_, n2) = readVarint(bytes, idx)
                    idx = n2
                }
                1 -> idx += 8
                2 -> {
                    val (len, n2) = readVarint(bytes, idx)
                    idx = n2
                    val lenInt = len.toInt()
                    visitor(fieldNum, wireType, bytes.copyOfRange(idx, idx + lenInt))
                    idx += lenInt
                }
                5 -> idx += 4
                else -> return
            }
        }
    }

    private fun transformProtoMessage(
        bytes: ByteArray,
        onLengthDelimited: (fieldNum: Int, wireType: Int, payload: ByteArray) -> ByteArray
    ): ByteArray {
        val out = ByteArrayOutputStream()
        var idx = 0
        while (idx < bytes.size) {
            val (tag, n1) = readVarint(bytes, idx)
            idx = n1
            val fieldNum = (tag ushr 3).toInt()
            val wireType = (tag and 0x7L).toInt()
            writeVarint(out, tag)
            when (wireType) {
                0 -> {
                    val (v, n2) = readVarint(bytes, idx)
                    idx = n2
                    writeVarint(out, v)
                }
                1 -> {
                    out.write(bytes, idx, 8)
                    idx += 8
                }
                2 -> {
                    val (len, n2) = readVarint(bytes, idx)
                    idx = n2
                    val lenInt = len.toInt()
                    val payload = bytes.copyOfRange(idx, idx + lenInt)
                    idx += lenInt
                    val transformed = onLengthDelimited(fieldNum, wireType, payload)
                    writeVarint(out, transformed.size.toLong())
                    out.write(transformed)
                }
                5 -> {
                    out.write(bytes, idx, 4)
                    idx += 4
                }
                else -> throw IllegalArgumentException("Unsupported protobuf wireType: $wireType")
            }
        }
        return out.toByteArray()
    }

    private fun readVarint(bytes: ByteArray, start: Int): Pair<Long, Int> {
        var result = 0L
        var shift = 0
        var idx = start
        while (idx < bytes.size) {
            val b = bytes[idx++].toInt() and 0xFF
            result = result or ((b and 0x7F).toLong() shl shift)
            if ((b and 0x80) == 0) break
            shift += 7
        }
        return result to idx
    }

    private fun writeVarint(out: ByteArrayOutputStream, value: Long) {
        var v = value
        while (true) {
            if ((v and 0x7FL.inv()) == 0L) {
                out.write(v.toInt())
                return
            } else {
                out.write(((v and 0x7FL) or 0x80L).toInt())
                v = v ushr 7
            }
        }
    }
}
