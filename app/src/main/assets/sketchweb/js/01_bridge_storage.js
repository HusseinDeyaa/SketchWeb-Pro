    const APP_VERSION = (function() {
      try {
        if (window.SketchWebBridge && typeof window.SketchWebBridge.getAppVersionName === 'function') {
          const v = String(window.SketchWebBridge.getAppVersionName() || '').trim();
          if (v) return v;
        }
      } catch (_) {}
      return '1.0';
    })();
    const STORE_OWNER_EMAIL = 'husseindeyaa7609@gmail.com';
    const STORE_LS_KEY = 'sw_pro_store_items_v1';
    const NOTIF_LS_KEY = 'sw_pro_notifications_v1';
    const ADMIN_SCRIPT_URL = 'https://script.google.com/macros/s/AKfycbyfcJ7bbnE2uOeteZHdKZCkmLueniVvWV_pW2LqoAoVocEBX-g_E25HoUlxP4Tzv0vAkg/exec';
    // ضع مستودع GitHub هنا بصيغة owner/repo للتحقق المباشر من التحديثات دون نافذة إدخال
    const GITHUB_UPDATE_REPO = '';
    let _forceUpdateLocked = false;

    function toAsciiDigits(str) {
      return String(str || '')
        .replace(/[٠-٩]/g, d => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)))
        .replace(/[۰-۹]/g, d => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)));
    }

    function normalizeAdsensePubId(raw) {
      const cleaned = toAsciiDigits(raw).trim();
      if (!cleaned) return '';
      const m = cleaned.match(/(?:ca-)?pub-(\d{15,20})/i);
      if (m) {
        const canonical = 'ca-pub-' + m[1];
        if (canonical === 'ca-pub-6819284729183921' || canonical === 'ca-pub-1234567890123456') return '';
        return canonical;
      }
      const digitsOnly = cleaned.replace(/\s+/g, '');
      if (/^\d{16}$/.test(digitsOnly)) {
        const canonical = 'ca-pub-' + digitsOnly;
        if (canonical === 'ca-pub-6819284729183921' || canonical === 'ca-pub-1234567890123456') return '';
        return canonical;
      }
      return '';
    }

    function extractAdsenseSlotId(raw) {
      const cleaned = toAsciiDigits(raw).trim();
      const m = cleaned.match(/data-ad-slot\s*=\s*["']?(\d{6,16})["']?/i);
      if (m) return m[1];
      if (/^\d{6,16}$/.test(cleaned)) return cleaned;
      return '';
    }

    function isValidAdsensePubId(id) {
      return Boolean(normalizeAdsensePubId(id));
    }

    function triggerBrowserFilePicker(purpose) {
      const inp = document.getElementById('fallbackNativePicker');
      inp.onchange = null; inp.value = '';
      inp.multiple = ['asset', 'image', 'audio', 'video'].includes(purpose);
      if (purpose === 'firebaseJson') inp.accept = '.json,application/json';
      else if (purpose === 'logo' || purpose === 'image') inp.accept = 'image/*';
      else if (purpose === 'audio') inp.accept = 'audio/*';
      else if (purpose === 'video') inp.accept = 'video/*';
      else if (purpose === 'project') inp.accept = '.zip,.html,.htm,.json';
      else if (purpose === 'webfile') inp.accept = '.html,.htm,.css,.js,.json,.txt,.svg';
      else inp.accept = '*/*';
      inp.onchange = async (ev) => {
        const files = Array.from((ev.target && ev.target.files) || inp.files || []);
        if (!files.length) return;
        const total = files.length;
        for (let i = 0; i < total; i++) {
          const file = files[i];
          await new Promise((resolve) => {
            const reader = new FileReader();
            reader.onload = async () => {
              const dataUrl = reader.result || '', b64 = dataUrl.includes(',') ? dataUrl.split(',')[1] : '';
              try {
                await window.onNativeFilePicked(purpose, file.name, file.type || guessMime(file.name), b64, i === total - 1, i + 1, total);
              } catch (_) {}
              resolve();
            };
            reader.onerror = () => { showToast('تعذر قراءة الملف المختار'); resolve(); };
            reader.readAsDataURL(file);
          });
        }
      };
      inp.click();
    }

    if (!window.SketchWebBridge) {
      const _swQ = []; let _swBusy = false;
      function _sendSw(cmd) {
        _swQ.push(cmd); if (_swBusy) return; _swBusy = true;
        const pump = () => { if (!_swQ.length) { _swBusy = false; return; } try { window.location.href = _swQ.shift(); } catch {} setTimeout(pump, 120); };
        pump();
      }
      window.SketchWebBridge = {
        pickFile: (purpose) => triggerBrowserFilePicker(purpose || 'asset'),
        pickGoogleAccount: () => _sendSw("swapp://pick_google"),
        exitApp: () => _sendSw("swapp://exit_app"),
        deleteProjectFromSW: (name, id) => _sendSw("swapp://delete_project?name=" + encodeURIComponent(name || '') + "&id=" + encodeURIComponent(id || '')),
        saveBackupToSW: (payload) => { window.__SW_PENDING_BACKUP__ = payload; _sendSw("swapp://save_backup"); },
        saveProjectFolderToSW: (name, filesJson) => { window.__SW_PENDING_FOLDER__ = filesJson; _sendSw("swapp://save_folder?name=" + encodeURIComponent(name)); },
        saveProjectAssetToSW: () => {},
        saveZipToDownloads: (b64, zipName) => { window.__SW_PENDING_ZIP__ = b64; _sendSw("swapp://save_zip?name=" + encodeURIComponent(zipName)); },
        buildAndroidApp: () => showToast('بناء حزمة الأندرويد متاح داخل تطبيق Android'),
        saveAccountSettings: () => {},
        openExportsTab: () => {},
        fetchGoogleFirebaseProjects: () => window.onNativeFirebaseProjectsFetched && window.onNativeFirebaseProjectsFetched(false, '[]', 'متاح داخل تطبيق Android'),
        fetchGoogleFirebaseProjectConfig: () => window.onNativeFirebaseConfigFetched && window.onNativeFirebaseConfigFetched(false, '{}', 'متاح داخل تطبيق Android'),
        fetchGoogleAdsenseUnits: () => window.onNativeAdsenseDataFetched && window.onNativeAdsenseDataFetched(false, '{}', 'متاح داخل تطبيق Android'),
        showUnityInterstitialAd: () => {},
        showUnityRewardedAd: () => showToast('إعلان الفيديو متاح داخل تطبيق Android'),
        showUnityInterstitialThenCallback: (id) => window.onNativeInterstitialActionComplete?.(id),
        showUnityRewardedThenCallback: (id) => window.onNativeRewardedActionComplete?.(id, false),
        setAppTheme: () => {},
        getAppVersionName: () => APP_VERSION,
        getAppVersionCode: () => 1
      };
    }

    const _swPendingInterstitialActions = {};
    const _swPendingRewardedActions = {};
    let _swAdActionSeq = 1;

    window.onNativeInterstitialActionComplete = function(actionId) {
      const fn = _swPendingInterstitialActions[actionId];
      if (!fn) return;
      delete _swPendingInterstitialActions[actionId];
      try { fn(); } catch (_) {}
    };

    window.onNativeRewardedActionComplete = function(actionId, rewarded) {
      const fn = _swPendingRewardedActions[actionId];
      if (!fn) return;
      delete _swPendingRewardedActions[actionId];
      try { fn(Boolean(rewarded)); } catch (_) {}
    };

    function runWithInterstitialAd(callback) {
      const run = typeof callback === 'function' ? callback : () => {};
      if (!window.SketchWebBridge || typeof window.SketchWebBridge.showUnityInterstitialThenCallback !== 'function') {
        run();
        return;
      }
      const id = 'int_' + (_swAdActionSeq++) + '_' + Date.now();
      _swPendingInterstitialActions[id] = run;
      try {
        window.SketchWebBridge.showUnityInterstitialThenCallback(id);
      } catch (_) {
        delete _swPendingInterstitialActions[id];
        run();
      }
    }

    function runWithRewardedVideoAd(callback) {
      const run = typeof callback === 'function' ? callback : () => {};
      if (!window.SketchWebBridge || typeof window.SketchWebBridge.showUnityRewardedThenCallback !== 'function') {
        run(false);
        return;
      }
      const id = 'rew_' + (_swAdActionSeq++) + '_' + Date.now();
      _swPendingRewardedActions[id] = run;
      try {
        window.SketchWebBridge.showUnityRewardedThenCallback(id);
      } catch (_) {
        delete _swPendingRewardedActions[id];
        run(false);
      }
    }

    const DB_NAME = 'SketchWebProDB_v6', STORE_NAME = 'projects', LS_PROJECTS_KEY = 'sw_pro_projects_v6', PREFS_KEY = 'sw_pro_prefs_v6';
    let dbInstance = null;
    let appPrefs = {
      lastOpenProjectId: null, showGuides: true, leftDrawerCollapsed: false, activeMainTab: 'view', theme: 'oled', seenNotifId: null,
      codeFontSize: 13, codeWordWrap: false, codeSyntaxHighlight: false,
      account: { loggedIn: false, name: '', email: '', pubId: '', autoAds: true, manualMode: false, adUnits: [] },
      defaultFirebase: { enabled: false, apiKey: '', authDomain: '', databaseURL: '', projectId: '', storageBucket: '', messagingSenderId: '', appId: '' },
      savedFirebaseProjects: [],
      imageCollection: [],
      githubRepo: ''
    };

    function loadAppPrefs() {
      try {
        const s = JSON.parse(localStorage.getItem(PREFS_KEY) || '{}'); appPrefs = { ...appPrefs, ...s };
        if (!appPrefs.account) appPrefs.account = { loggedIn: false, name: '', email: '', pubId: '', autoAds: true, manualMode: false, adUnits: [] };
        appPrefs.account.pubId = normalizeAdsensePubId(appPrefs.account.pubId);
        if (!Array.isArray(appPrefs.account.adUnits)) appPrefs.account.adUnits = [];
        if (typeof appPrefs.account.manualMode !== 'boolean') appPrefs.account.manualMode = false;
        if (!appPrefs.defaultFirebase) appPrefs.defaultFirebase = { enabled: false, apiKey: '', authDomain: '', databaseURL: '', projectId: '', storageBucket: '', messagingSenderId: '', appId: '' };
        if (!Array.isArray(appPrefs.savedFirebaseProjects)) appPrefs.savedFirebaseProjects = [];
        if (!Array.isArray(appPrefs.imageCollection)) appPrefs.imageCollection = [];
        if (typeof appPrefs.codeWordWrap !== 'boolean') appPrefs.codeWordWrap = !!appPrefs.codeWrap;
        if (typeof appPrefs.codeSyntaxHighlight !== 'boolean') appPrefs.codeSyntaxHighlight = false;
      } catch {}
    }
    function saveAppPrefs() { try { localStorage.setItem(PREFS_KEY, JSON.stringify(appPrefs)); } catch {} }
    function applyTheme() {
      const theme = ['warm', 'oled', 'emerald'].includes(appPrefs.theme) ? appPrefs.theme : 'oled';
      document.body.classList.remove('theme-oled', 'theme-emerald');
      if (theme === 'oled') document.body.classList.add('theme-oled');
      else if (theme === 'emerald') document.body.classList.add('theme-emerald');
      try {
        if (window.SketchWebBridge && typeof window.SketchWebBridge.setAppTheme === 'function') {
          window.SketchWebBridge.setAppTheme(theme);
        }
      } catch (_) {}
    }
    function stripHeavyAssetPayloads(proj) {
      if (!proj) return proj;
      return {
        ...proj,
        logo: (proj.logo && proj.logo.length > 32000) ? '' : (proj.logo || ''),
        assets: (proj.assets || []).map(a => ({
          id: a.id,
          name: a.name,
          path: a.path,
          mime: a.mime,
          dataUrl: (a.dataUrl && a.dataUrl.length <= 24000) ? a.dataUrl : ''
        }))
      };
    }
    function syncBackupToSWFolder() {
      if (!window.SketchWebBridge?.saveBackupToSW) return;
      try {
        const liteProjects = (projectsList || []).map(stripHeavyAssetPayloads);
        const payload = JSON.stringify({ projects: liteProjects, account: appPrefs.account, defaultFirebase: appPrefs.defaultFirebase });
        if (payload.length < 3500000) window.SketchWebBridge.saveBackupToSW(payload);
      } catch {}
    }
    function syncSingleProjectFolderToSW(proj) {
      if (!proj || !window.SketchWebBridge?.saveProjectFolderToSW) return;
      try {
        const safeName = proj.name.replace(/[\\/:*?"<>|]/g, '_');
        const liteProj = stripHeavyAssetPayloads(proj);
        const filesArr = [
          { path: 'index.html', content: generateFullHTML(false, proj), isBase64: false },
          { path: 'project.swproj.json', content: JSON.stringify(liteProj), isBase64: false }
        ];
        (proj.files || []).forEach(f => filesArr.push({ path: f.name, content: f.content || '', isBase64: false }));
        const payload = JSON.stringify(filesArr);
        if (payload.length < 3500000) {
          window.SketchWebBridge.saveProjectFolderToSW(safeName, payload);
        }
      } catch {}
    }

    function openDB() {
      return new Promise((resolve) => {
        if (!window.indexedDB) { resolve(null); return; }
        try {
          const req = indexedDB.open(DB_NAME, 1);
          req.onupgradeneeded = (e) => { const db = e.target.result; if (!db.objectStoreNames.contains(STORE_NAME)) db.createObjectStore(STORE_NAME, { keyPath: 'id' }); };
          req.onsuccess = (e) => { dbInstance = e.target.result; resolve(dbInstance); };
          req.onerror = () => resolve(null);
        } catch { resolve(null); }
      });
    }
    async function dbGetAllProjects() {
      if (!dbInstance) await openDB();
      let fromIdb = [];
      if (dbInstance) fromIdb = await new Promise((r) => { try { const tx = dbInstance.transaction(STORE_NAME, 'readonly'), req = tx.objectStore(STORE_NAME).getAll(); req.onsuccess = () => r(req.result || []); req.onerror = () => r([]); } catch { r([]); } });
      if (fromIdb.length > 0) return fromIdb;
      try { return JSON.parse(localStorage.getItem(LS_PROJECTS_KEY) || '[]'); } catch { return []; }
    }
    let _swBackupTimer = null;
    let _lsFallbackTimer = null;
    function scheduleSwFolderSync(proj) {
      clearTimeout(_swBackupTimer);
      _swBackupTimer = setTimeout(() => {
        try { syncBackupToSWFolder(); } catch (_) {}
        try { if (proj) syncSingleProjectFolderToSW(proj); } catch (_) {}
      }, 1800);
    }
    function scheduleLightweightLsSave() {
      clearTimeout(_lsFallbackTimer);
      _lsFallbackTimer = setTimeout(() => {
        try {
          // حفظ نسخة خفيفة بدون سلاسل Base64 الضخمة لمنع تجمّد الكيبورد أو امتلاء localStorage
          const lite = (projectsList || []).map(p => ({
            ...p,
            logo: (p.logo && p.logo.length > 32000) ? '' : p.logo,
            assets: (p.assets || []).map(a => ({
              ...a,
              dataUrl: (a.dataUrl && a.dataUrl.length > 24000) ? '' : a.dataUrl
            }))
          }));
          const raw = JSON.stringify(lite);
          if (raw.length < 1800000) localStorage.setItem(LS_PROJECTS_KEY, raw);
        } catch (_) {}
      }, 600);
    }
    async function dbSaveProject(proj, skipBackup = false) {
      if (!proj) return;
      proj.updatedAt = Date.now();
      if (!dbInstance) await openDB();
      if (dbInstance) {
        await new Promise((r) => {
          try {
            const tx = dbInstance.transaction(STORE_NAME, 'readwrite');
            tx.objectStore(STORE_NAME).put(proj);
            tx.oncomplete = () => r();
            tx.onerror = () => r();
          } catch { r(); }
        });
      }
      scheduleLightweightLsSave();
      if (!skipBackup) scheduleSwFolderSync(proj);
    }
    async function dbDeleteProject(id, projName = '') {
      try {
        localStorage.setItem(LS_PROJECTS_KEY, JSON.stringify(JSON.parse(localStorage.getItem(LS_PROJECTS_KEY) || '[]').filter(p => p.id !== id)));
        const draft = JSON.parse(localStorage.getItem('sw_draft') || 'null'); if (draft && draft.id === id) localStorage.removeItem('sw_draft');
      } catch {}
      if (!dbInstance) await openDB();
      if (dbInstance) await new Promise((r) => { try { const tx = dbInstance.transaction(STORE_NAME, 'readwrite'); tx.objectStore(STORE_NAME).delete(id); tx.oncomplete = () => r(); tx.onerror = () => r(); } catch { r(); } });
      if (window.SketchWebBridge?.deleteProjectFromSW) try { window.SketchWebBridge.deleteProjectFromSW(projName, id); } catch {}
      syncBackupToSWFolder();
    }

    const CRC_TABLE = (() => { const t = new Uint32Array(256); for (let i = 0; i < 256; i++) { let c = i; for (let k = 0; k < 8; k++) c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1); t[i] = c >>> 0; } return t; })();
    function crc32(bytes) { let c = 0xffffffff; for (let i = 0; i < bytes.length; i++) c = CRC_TABLE[(c ^ bytes[i]) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; }
    function createZipUint8(fileEntries) {
      const enc = new TextEncoder(), parts = [], centrals = []; let offset = 0;
      for (const entry of fileEntries) {
        const nameBytes = enc.encode(entry.path), data = entry.data, crc = crc32(data);
        const lh = new Uint8Array(30 + nameBytes.length), lv = new DataView(lh.buffer);
        lv.setUint32(0, 0x04034b50, true); lv.setUint16(4, 20, true); lv.setUint16(6, 0x0800, true); lv.setUint32(14, crc, true); lv.setUint32(18, data.length, true); lv.setUint32(22, data.length, true); lv.setUint16(26, nameBytes.length, true); lh.set(nameBytes, 30); parts.push(lh, data);
        const ch = new Uint8Array(46 + nameBytes.length), cv = new DataView(ch.buffer);
        cv.setUint32(0, 0x02014b50, true); cv.setUint16(4, 20, true); cv.setUint16(6, 20, true); cv.setUint16(8, 0x0800, true); cv.setUint32(16, crc, true); cv.setUint32(20, data.length, true); cv.setUint32(24, data.length, true); cv.setUint16(28, nameBytes.length, true); cv.setUint32(42, offset, true); ch.set(nameBytes, 46);
        centrals.push(ch); offset += lh.length + data.length;
      }
      const cSize = centrals.reduce((s, a) => s + a.length, 0), eocd = new Uint8Array(22), ev = new DataView(eocd.buffer);
      ev.setUint32(0, 0x06054b50, true); ev.setUint16(8, fileEntries.length, true); ev.setUint16(10, fileEntries.length, true); ev.setUint32(12, cSize, true); ev.setUint32(16, offset, true);
      const all = [...parts, ...centrals, eocd], out = new Uint8Array(all.reduce((s, a) => s + a.length, 0));
      let pos = 0; for (const a of all) { out.set(a, pos); pos += a.length; }
      return out;
    }
    async function readZipBuffer(arrayBuffer) {
      const bytes = new Uint8Array(arrayBuffer), dv = new DataView(arrayBuffer); let eocdOff = -1;
      for (let i = bytes.length - 22; i >= Math.max(0, bytes.length - 65557); i--) if (dv.getUint32(i, true) === 0x06054b50) { eocdOff = i; break; }
      if (eocdOff < 0) throw new Error('ملف ZIP غير صالح');
      const totalEntries = dv.getUint16(eocdOff + 10, true); let cdOff = dv.getUint32(eocdOff + 16, true);
      const dec = new TextDecoder('utf-8'), results = [];
      for (let i = 0; i < totalEntries; i++) {
        if (dv.getUint32(cdOff, true) !== 0x02014b50) break;
        const method = dv.getUint16(cdOff + 10, true), compSize = dv.getUint32(cdOff + 20, true), nameLen = dv.getUint16(cdOff + 28, true), extraLen = dv.getUint16(cdOff + 30, true), commentLen = dv.getUint16(cdOff + 32, true), localOff = dv.getUint32(cdOff + 42, true), name = dec.decode(bytes.slice(cdOff + 46, cdOff + 46 + nameLen));
        cdOff += 46 + nameLen + extraLen + commentLen; if (name.endsWith('/')) continue;
        const lNameLen = dv.getUint16(localOff + 26, true), lExtraLen = dv.getUint16(localOff + 28, true), dataStart = localOff + 30 + lNameLen + lExtraLen, rawSlice = bytes.slice(dataStart, dataStart + compSize);
        let fileData;
        if (method === 0) fileData = rawSlice;
        else if (method === 8 && typeof DecompressionStream !== 'undefined') { const ds = new DecompressionStream('deflate-raw'); fileData = new Uint8Array(await new Response(new Blob([rawSlice]).stream().pipeThrough(ds)).arrayBuffer()); }
        else continue;
        results.push({ path: name, data: fileData });
      }
      return results;
    }
    function base64ToUint8(b64) { const clean = String(b64 || '').replace(/\s+/g, ''); const bin = atob(clean), arr = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i); return arr; }
    function dataUrlToUint8(dataUrl) { return base64ToUint8(dataUrl.split(',')[1] || ''); }
    function uint8ToBase64(bytes) { let bin = ''; for (let i = 0; i < bytes.length; i += 8192) bin += String.fromCharCode(...bytes.subarray(i, i + 8192)); return btoa(bin); }
    function uint8ToDataUrl(bytes, mime = 'application/octet-stream') { return `data:${mime};base64,${uint8ToBase64(bytes)}`; }
    function guessMime(name) { const ext = (name || '').split('.').pop().toLowerCase(); return ({ png:'image/png', jpg:'image/jpeg', jpeg:'image/jpeg', gif:'image/gif', webp:'image/webp', svg:'image/svg+xml', mp3:'audio/mpeg', wav:'audio/wav', ogg:'audio/ogg', m4a:'audio/mp4', aac:'audio/aac', mp4:'video/mp4', webm:'video/webm', mkv:'video/x-matroska', mov:'video/quicktime', html:'text/html', htm:'text/html', css:'text/css', js:'application/javascript', java:'text/x-java-source', json:'application/json', txt:'text/plain' })[ext] || 'application/octet-stream'; }
    function isTextFileName(name) { return /\.(html|htm|css|js|java|txt|json|xml|md|svg|php|py|ts)$/i.test(name); }

    let projectsList = [], currentProject = null, projectOpenSnapshot = null, selectedId = null, historyStack = [], redoStack = [], idCounter = 1, currentCodeFile = 'index.html';
    const canvasHost = document.getElementById('canvasHost'), canvasShadow = canvasHost.attachShadow({ mode: 'open' });

    function toAsciiDigits(val) {
      return String(val ?? '')
        .replace(/[\u0660-\u0669]/g, ch => String(ch.charCodeAt(0) - 0x0660))
        .replace(/[\u06F0-\u06F9]/g, ch => String(ch.charCodeAt(0) - 0x06F0));
    }
    window.toAsciiDigits = toAsciiDigits;
    document.addEventListener('input', (ev) => {
      const el = ev.target;
      if (!el || el.tagName !== 'INPUT') return;
      const isNumField = el.hasAttribute('data-en-num') || el.type === 'number' ||
        el.inputMode === 'numeric' || el.inputMode === 'decimal';
      if (!isNumField) return;
      const raw = el.value;
      const clean = toAsciiDigits(raw);
      if (raw !== clean) {
        const start = el.selectionStart, end = el.selectionEnd;
        el.value = clean;
        try { if (start !== null) el.setSelectionRange(start, end); } catch (_) {}
      }
    }, true);

    function createEmptyProject(name, platform, dir, bgColor) {
      const normPub = normalizeAdsensePubId(appPrefs.account.pubId);
      const autoEnableAds = Boolean(normPub && appPrefs.account.autoAds && !appPrefs.account.manualMode);
      return {
        id: 'proj_' + Date.now().toString(36), name: name || 'مشروع جديد', version: '1.0', platform: platform || 'mobile', dir: dir || 'rtl',
        bgColor: bgColor || '#ffffff', padding: '0px', title: name || 'مشروع جديد',
        adsensePubId: normPub,
        adsEnabled: autoEnableAds,
        adsManualOnly: Boolean(appPrefs.account.manualMode),
        firebase: { ...appPrefs.defaultFirebase }, tree: [],
        pages: [{ id: 'main', name: 'index.html', title: 'MainView', tree: [], statusBar: true, toolbar: true, drawer: false, fab: false, orientation: 'portrait', keyboard: 'unspecified' }],
        customViews: [],
        assets: [], files: [{ name: 'styles.css', content: '' }, { name: 'script.js', content: '' }],
        eventBlocks: {}, variables: [], updatedAt: Date.now()
      };
    }
