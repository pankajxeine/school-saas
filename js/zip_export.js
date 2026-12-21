/* ==========================================================================
   Zero-Dependency Browser & Node PKZip (STORE) Archive Builder
   Uses CRC32 + UTF-8 filenames for universal extraction on macOS, Windows, Linux
   ========================================================================== */

(function (global) {
  'use strict';

  var CRC_TABLE = (function () {
    var table = new Uint32Array(256);
    for (var n = 0; n < 256; n++) {
      var c = n;
      for (var k = 0; k < 8; k++) {
        c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1);
      }
      table[n] = c >>> 0;
    }
    return table;
  })();

  function crc32(bytes) {
    var crc = 0xFFFFFFFF;
    for (var i = 0; i < bytes.length; i++) {
      crc = CRC_TABLE[(crc ^ bytes[i]) & 0xFF] ^ (crc >>> 8);
    }
    return (crc ^ 0xFFFFFFFF) >>> 0;
  }

  function encodeUtf8(str) {
    if (typeof TextEncoder !== 'undefined') {
      return new TextEncoder().encode(str);
    }
    var utf8 = unescape(encodeURIComponent(str));
    var out = new Uint8Array(utf8.length);
    for (var i = 0; i < utf8.length; i++) out[i] = utf8.charCodeAt(i);
    return out;
  }

  function dosDateTime(date) {
    var d = date || new Date();
    var year = Math.max(1980, d.getFullYear());
    var dosDate = ((year - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate();
    var dosTime = (d.getHours() << 11) | (d.getMinutes() << 5) | Math.floor(d.getSeconds() / 2);
    return { date: dosDate & 0xFFFF, time: dosTime & 0xFFFF };
  }

  var B64_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  function decodeBase64(b64) {
    var clean = b64.replace(/[\s=]+/g, '');
    if (typeof atob === 'function') {
      var bin = atob(b64);
      var outA = new Uint8Array(bin.length);
      for (var i = 0; i < bin.length; i++) outA[i] = bin.charCodeAt(i);
      return outA;
    }
    var len = clean.length;
    var byteLen = Math.floor((len * 3) / 4);
    var out = new Uint8Array(byteLen);
    var p = 0;
    for (var j = 0; j < len; j += 4) {
      var c0 = B64_CHARS.indexOf(clean.charAt(j));
      var c1 = B64_CHARS.indexOf(clean.charAt(j + 1));
      var c2 = j + 2 < len ? B64_CHARS.indexOf(clean.charAt(j + 2)) : -1;
      var c3 = j + 3 < len ? B64_CHARS.indexOf(clean.charAt(j + 3)) : -1;
      out[p++] = (c0 << 2) | (c1 >> 4);
      if (c2 >= 0) out[p++] = ((c1 & 15) << 4) | (c2 >> 2);
      if (c3 >= 0) out[p++] = ((c2 & 3) << 6) | c3;
    }
    return out;
  }

  /**
   * Build a valid binary .zip Uint8Array from [{ path: string, content: string, encoding?: 'base64' }].
   */
  function buildZipBytes(entries, opts) {
    var rootPrefix = (opts && opts.rootFolder) ? opts.rootFolder.replace(/\/+$/, '') + '/' : '';
    var dt = dosDateTime(opts && opts.date);
    var localChunks = [];
    var centralChunks = [];
    var offset = 0;
    var count = 0;

    entries.forEach(function (entry) {
      if (!entry || !entry.path) return;
      var cleanPath = rootPrefix + String(entry.path).replace(/^\/+/, '');
      var nameBytes = encodeUtf8(cleanPath);
      var dataBytes = (entry.encoding === 'base64')
        ? decodeBase64(String(entry.content || ''))
        : encodeUtf8(String(entry.content || ''));
      var crc = crc32(dataBytes);
      var size = dataBytes.length;

      /* Local File Header (30 bytes + filename + data) */
      var local = new Uint8Array(30 + nameBytes.length);
      var lv = new DataView(local.buffer);
      lv.setUint32(0, 0x04034B50, true); /* signature */
      lv.setUint16(4, 20, true);         /* version needed */
      lv.setUint16(6, 0x0800, true);     /* UTF-8 flag */
      lv.setUint16(8, 0, true);          /* method: STORE */
      lv.setUint16(10, dt.time, true);
      lv.setUint16(12, dt.date, true);
      lv.setUint32(14, crc, true);
      lv.setUint32(18, size, true);
      lv.setUint32(22, size, true);
      lv.setUint16(26, nameBytes.length, true);
      lv.setUint16(28, 0, true);
      local.set(nameBytes, 30);

      localChunks.push(local, dataBytes);

      /* Central Directory Header (46 bytes + filename) */
      var central = new Uint8Array(46 + nameBytes.length);
      var cv = new DataView(central.buffer);
      cv.setUint32(0, 0x02014B50, true); /* signature */
      cv.setUint16(4, 20, true);         /* version made by */
      cv.setUint16(6, 20, true);         /* version needed */
      cv.setUint16(8, 0x0800, true);     /* UTF-8 flag */
      cv.setUint16(10, 0, true);         /* method: STORE */
      cv.setUint16(12, dt.time, true);
      cv.setUint16(14, dt.date, true);
      cv.setUint32(16, crc, true);
      cv.setUint32(20, size, true);
      cv.setUint32(24, size, true);
      cv.setUint16(28, nameBytes.length, true);
      cv.setUint16(30, 0, true);         /* extra len */
      cv.setUint16(32, 0, true);         /* comment len */
      cv.setUint16(34, 0, true);         /* disk start */
      cv.setUint16(36, 0, true);         /* internal attr */
      cv.setUint32(38, 0, true);         /* external attr */
      cv.setUint32(42, offset, true);    /* local header offset */
      central.set(nameBytes, 46);

      centralChunks.push(central);
      offset += local.length + dataBytes.length;
      count++;
    });

    var centralSize = 0;
    centralChunks.forEach(function (c) { centralSize += c.length; });

    /* End of Central Directory Record (22 bytes) */
    var eocd = new Uint8Array(22);
    var ev = new DataView(eocd.buffer);
    ev.setUint32(0, 0x06054B50, true);
    ev.setUint16(4, 0, true);
    ev.setUint16(6, 0, true);
    ev.setUint16(8, count, true);
    ev.setUint16(10, count, true);
    ev.setUint32(12, centralSize, true);
    ev.setUint32(16, offset, true);
    ev.setUint16(20, 0, true);

    var totalLen = offset + centralSize + eocd.length;
    var out = new Uint8Array(totalLen);
    var cursor = 0;
    localChunks.forEach(function (chunk) { out.set(chunk, cursor); cursor += chunk.length; });
    centralChunks.forEach(function (chunk) { out.set(chunk, cursor); cursor += chunk.length; });
    out.set(eocd, cursor);
    return out;
  }

  function downloadZip(filename, entries, opts) {
    if (typeof document === 'undefined' || typeof Blob === 'undefined') return false;
    var bytes = buildZipBytes(entries, opts);
    var blob = new Blob([bytes], { type: 'application/zip' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = filename || 'saas_admin_flutter.zip';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
    return true;
  }

  global.ZipExport = {
    crc32: crc32,
    buildZipBytes: buildZipBytes,
    downloadZip: downloadZip
  };
})(typeof window !== 'undefined' ? window : globalThis);
