    async function initApp() {
      loadAppPrefs(); applyTheme(); await openDB();
      projectsList = await dbGetAllProjects();
      updateAccountLabels(); renderHomeProjects(); applySavedUiPrefs();
      fetchNotificationsInBackground();
      if (appPrefs.lastOpenProjectId) { const exists = projectsList.find(p => p.id === appPrefs.lastOpenProjectId); if (exists) promptRestoreSession(exists); }
    }

    function isNewerVersion(remoteVer, localVer) {
      const a = String(remoteVer || '0').split('.').map(n => parseInt(n, 10) || 0), b = String(localVer || '0').split('.').map(n => parseInt(n, 10) || 0);
      for (let i = 0; i < Math.max(a.length, b.length); i++) { if ((a[i] || 0) > (b[i] || 0)) return true; if ((a[i] || 0) < (b[i] || 0)) return false; }
      return false;
    }

    function showForceUpdateModal(upd) {
      if (!upd || !upd.version) return;
      _forceUpdateLocked = (upd.force !== false);
      const closeBtn = document.querySelector('#modalOverlay .modal-head button');
      if (closeBtn) closeBtn.style.display = _forceUpdateLocked ? 'none' : 'inline-flex';
      openModal('🚀 يتوفر تحديث جديد (v' + upd.version + ')', `
        <div style="font-size:0.9rem; line-height:1.7; text-align:center; padding:6px 4px;">
          <div style="font-size:2.2rem; margin-bottom:6px;">🔄</div>
          <div style="font-weight:bold; font-size:1rem; color:var(--sw-accent);">إصدار جديد متاح: v${escapeHtml(upd.version)}</div>
          <div style="font-size:0.78rem; color:var(--sw-muted); margin-bottom:10px;">إصدارك الحالي: v${APP_VERSION}</div>
          <div style="background:var(--sw-bg); border:1px solid var(--sw-border); border-radius:10px; padding:10px; margin-bottom:14px; white-space:pre-line; font-size:0.84rem;">${escapeHtml(upd.notes || 'يرجى التحديث إلى أحدث نسخة للمتابعة.')}</div>
          ${_forceUpdateLocked ? '<div style="color:#fca5a5; font-size:0.76rem; margin-bottom:10px;">⚠️ هذا التحديث إجباري ولا يمكن استخدام التطبيق قبل التحديث.</div>' : ''}
          <a href="${escapeAttr(upd.url || '#')}" target="_blank" download class="sw-btn primary" style="width:100%; padding:12px; font-size:0.92rem; text-decoration:none;">⬇️ تحديث الآن</a>
          ${!_forceUpdateLocked ? '<button class="sw-btn" style="width:100%; margin-top:8px;" onclick="closeModal()">لاحقاً</button>' : ''}
        </div>
      `);
    }

    function normalizeGithubRepo(raw) {
      const s = String(raw || '').trim()
        .replace(/^https?:\/\/github\.com\//i, '')
        .replace(/\.git$/i, '')
        .replace(/^\/+|\/+$/g, '');
      const m = s.match(/^([A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+)/);
      return m ? m[1] : '';
    }

    function openGithubUpdateModal() {
      const currentRepo = normalizeGithubRepo(appPrefs.githubRepo || '');
      openModal('🔄 تحديث التطبيق عبر GitHub', `
        <div style="font-size:0.82rem; line-height:1.7; color:var(--sw-muted); margin-bottom:10px;">
          أدخل رابط أو اسم مستودع GitHub الخاص بالتطبيق (مثال: <span style="direction:ltr; display:inline-block; color:var(--sw-accent);">username/SketchWeb-Pro</span>) ليتم فحص آخر إصدار (Releases) وتنزيل ملف APK مباشرة داخل التطبيق.
        </div>
        <label style="font-size:0.78rem; color:var(--sw-muted);">مستودع GitHub (owner/repo):</label>
        <input id="ghUpdateRepoIn" class="sw-input" style="direction:ltr;" value="${escapeAttr(currentRepo)}" placeholder="username/SketchWeb-Pro">
        <div style="font-size:0.74rem; color:var(--sw-muted); margin-top:8px;">الإصدار الحالي للتطبيق: <b>v${escapeHtml(APP_VERSION)}</b></div>
        <div style="display:flex; gap:8px; margin-top:14px;">
          <button type="button" class="sw-btn" onclick="closeModal()">إلغاء</button>
          <button type="button" class="sw-btn primary" style="flex:1;" onclick="saveGithubRepoAndCheck()">💾 حفظ والتحقق من التحديث</button>
        </div>
      `);
    }

    function saveGithubRepoAndCheck() {
      const raw = document.getElementById('ghUpdateRepoIn')?.value || '';
      const repo = normalizeGithubRepo(raw);
      if (!repo) {
        showToast('⚠️ أدخل مستودع GitHub صحيحاً (مثال: owner/repo)');
        return;
      }
      appPrefs.githubRepo = repo;
      saveAppPrefs();
      updateAccountLabels();
      closeModal();
      checkForAppUpdate(true);
    }

    async function fetchGithubLatestRelease(repo) {
      const res = await fetch(`https://api.github.com/repos/${repo}/releases/latest`, {
        headers: { 'Accept': 'application/vnd.github+json' }
      });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const rel = await res.json();
      const rawTag = String(rel.tag_name || rel.name || '').trim();
      const version = rawTag.replace(/^v/i, '');
      const assets = Array.isArray(rel.assets) ? rel.assets : [];
      const apkAsset = assets.find(a => String(a.name || '').toLowerCase().endsWith('.apk'));
      return {
        enabled: true,
        force: false,
        version,
        notes: rel.body || `يتوفر إصدار جديد (${rawTag}) على GitHub.`,
        url: (apkAsset && apkAsset.browser_download_url) || rel.html_url || `https://github.com/${repo}/releases/latest`,
        repo
      };
    }

    async function checkForAppUpdate(manual = false) {
      const repo = normalizeGithubRepo((typeof GITHUB_UPDATE_REPO === 'string' && GITHUB_UPDATE_REPO) ? GITHUB_UPDATE_REPO : (appPrefs.githubRepo || ''));
      if (manual) showToast('⏳ جاري التحقق من آخر تحديث...');
      if (repo) {
        try {
          const upd = await fetchGithubLatestRelease(repo);
          if (upd.version && isNewerVersion(upd.version, APP_VERSION)) {
            showForceUpdateModal(upd);
          } else if (manual) {
            openModal('✅ أنت على أحدث إصدار', `
              <div style="text-align:center; padding:8px 4px; font-size:0.88rem; line-height:1.7;">
                <div style="font-size:2rem; margin-bottom:6px;">🎉</div>
                <div>أنت تستخدم أحدث إصدار: <b>v${escapeHtml(APP_VERSION)}</b></div>
                <div style="margin-top:14px;">
                  <button type="button" class="sw-btn primary" style="width:100%;" onclick="closeModal()">حسناً</button>
                </div>
              </div>
            `);
          }
          return;
        } catch (_) {
          if (manual) showToast('تعذر الاتصال للتحقق من آخر تحديث');
          return;
        }
      }
      try {
        const res = await fetch(ADMIN_SCRIPT_URL + '?action=all&t=' + Date.now()), data = await res.json();
        const upd = data && data.config ? data.config.update : null;
        if (upd && upd.enabled && isNewerVersion(upd.version, APP_VERSION)) showForceUpdateModal(upd);
        else if (manual) showToast('أنت تستخدم أحدث إصدار (v' + APP_VERSION + ') ✅');
      } catch { if (manual) showToast('تعذر الاتصال للتحقق من التحديث'); }
    }

    function watchSupportRewardedVideoAd() {
      if (window.SketchWebBridge && typeof window.SketchWebBridge.showUnityRewardedAd === 'function') {
        window.SketchWebBridge.showUnityRewardedAd();
      } else {
        showToast('إعلان الفيديو متاح داخل تطبيق Android');
      }
    }

    const AD_FREE_PLANS = [
      { id: 'remove_ads_1d', title: 'يوم واحد فقط', price: '1$', sub: 'إزالة الإعلانات لمدة 24 ساعة', badge: '' },
      { id: 'remove_ads_7d', title: 'أسبوع كامل', price: '7$', sub: 'إزالة الإعلانات لمدة 7 أيام', badge: '' },
      { id: 'remove_ads_30d', title: 'شهر كامل', price: '15$', sub: 'إزالة الإعلانات لمدة 30 يوماً', badge: 'شائع' },
      { id: 'remove_ads_365d', title: 'سنة كاملة', price: '20$', sub: 'إزالة الإعلانات لمدة 365 يوماً', badge: 'الأفضل توفيراً', featured: true }
    ];
    let _selectedAdFreePlanId = 'remove_ads_365d';
    let _adFreeStatusState = { active: false, planId: '', expiresAtMs: 0 };

    function formatExpiryEn(ms) {
      if (!ms || ms <= 0) return '';
      try {
        const d = new Date(ms);
        return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      } catch (_) { return ''; }
    }

    function openRemoveAdsModal() {
      if (window.SketchWebBridge && typeof window.SketchWebBridge.getAdFreeStatus === 'function') {
        try { window.SketchWebBridge.getAdFreeStatus(); } catch (_) {}
      }
      renderRemoveAdsModalContent();
    }

    function renderRemoveAdsModalContent(statusNote = '') {
      const selPlan = AD_FREE_PLANS.find(p => p.id === _selectedAdFreePlanId) || AD_FREE_PLANS[3];
      const activeHtml = _adFreeStatusState.active
        ? `<div class="sw-pro-active-banner">✅ حسابك خالٍ من الإعلانات حالياً${_adFreeStatusState.expiresAtMs ? ` حتى ${formatExpiryEn(_adFreeStatusState.expiresAtMs)}` : ''}</div>`
        : '';
      const cardsHtml = AD_FREE_PLANS.map(p => `
        <button type="button" class="sw-pro-card${_selectedAdFreePlanId === p.id ? ' selected' : ''}${p.featured ? ' featured' : ''}" onclick="_selectedAdFreePlanId='${p.id}'; renderRemoveAdsModalContent();">
          ${p.badge ? `<span class="sw-pro-badge${p.featured ? ' gold' : ''}">${escapeHtml(p.badge)}</span>` : ''}
          <div class="sw-pro-price" dir="ltr">${escapeHtml(p.price)}</div>
          <div class="sw-pro-plan-title">${escapeHtml(p.title)}</div>
          <div class="sw-pro-plan-sub">${escapeHtml(p.sub)}</div>
        </button>
      `).join('');

      openModal('👑 إزالة الإعلانات — SketchWeb Pro', `
        <div class="sw-pro-wrap">
          <div class="sw-pro-hero">
            <div class="sw-pro-crown">👑</div>
            <div class="sw-pro-hero-title">اعمل بهدوء بدون أي إعلانات</div>
            <div class="sw-pro-hero-sub">أوقف إعلانات البانر، الإعلانات البينية، وإعلانات الفيديو عند البناء والاستخراج.</div>
          </div>
          ${activeHtml}
          <div class="sw-pro-perks">
            <div>✔ إخفاء شريط البانر في كل الشاشات</div>
            <div>✔ فتح وحفظ المشاريع بدون إعلانات بينية</div>
            <div>✔ بناء واستخراج فوري بدون إعلان فيديو</div>
          </div>
          <div class="sw-pro-grid">${cardsHtml}</div>
          <button type="button" class="sw-pro-buy-btn" onclick="requestPurchaseAdFreePlan('${selPlan.id}')">
            متابعة الشراء — ${escapeHtml(selPlan.title)} (${escapeHtml(selPlan.price)})
          </button>
          <div class="sw-pro-footer-row">
            <button type="button" class="sw-btn" style="flex:1;" onclick="requestRestoreAdFreePurchases()">🔄 استعادة المشتريات</button>
            <button type="button" class="sw-btn" onclick="closeModal()">لاحقاً</button>
          </div>
          <div class="sw-pro-note" id="swProBillingNote">${escapeHtml(statusNote || 'الدفع الرسمي يتم عبر Google Play Billing. سيتم تفعيل الشراء الفعلي بمجرد ربط معرّفات المنتجات (Product IDs) في Google Play Console.')}</div>
        </div>
      `);
    }

    function requestPurchaseAdFreePlan(productId) {
      if (window.SketchWebBridge && typeof window.SketchWebBridge.purchaseAdFreePlan === 'function') {
        window.SketchWebBridge.purchaseAdFreePlan(productId);
      } else {
        renderRemoveAdsModalContent('⚠️ نظام الدفع غير متاح في المعاينة المحلية؛ يتطلب تفعيل Google Play Billing داخل التطبيق.');
      }
    }

    function requestRestoreAdFreePurchases() {
      if (window.SketchWebBridge && typeof window.SketchWebBridge.restoreAdFreePurchases === 'function') {
        window.SketchWebBridge.restoreAdFreePurchases();
      } else {
        showToast('استعادة المشتريات متاحة داخل تطبيق Android');
      }
    }

    window.onBillingResult = function(success, message, activePlanId, expiresAtMs) {
      _adFreeStatusState = {
        active: Boolean(success && expiresAtMs > Date.now()),
        planId: activePlanId || '',
        expiresAtMs: Number(expiresAtMs) || 0
      };
      const proDesc = document.getElementById('setProDesc');
      if (proDesc) {
        proDesc.textContent = _adFreeStatusState.active
          ? `مفعّل بدون إعلانات حتى ${formatExpiryEn(_adFreeStatusState.expiresAtMs)}`
          : 'اشترك لإيقاف جميع الإعلانات — خطط مرنة من 1$';
      }
      const noteEl = document.getElementById('swProBillingNote');
      if (noteEl && message) noteEl.textContent = message;
      if (message) showToast(message);
    };

    async function fetchNotificationsInBackground() {
      try {
        const repo = normalizeGithubRepo((typeof GITHUB_UPDATE_REPO === 'string' && GITHUB_UPDATE_REPO) ? GITHUB_UPDATE_REPO : (appPrefs.githubRepo || ''));
        if (repo) {
          fetchGithubLatestRelease(repo).then(upd => {
            if (upd.version && isNewerVersion(upd.version, APP_VERSION)) showForceUpdateModal(upd);
          }).catch(() => {});
        }
        const res = await fetch(ADMIN_SCRIPT_URL + '?action=all&t=' + Date.now()), data = await res.json();
        if (data && Array.isArray(data.store)) saveStoreItems(data.store);
        const notifs = (data && data.config && Array.isArray(data.config.notifications)) ? data.config.notifications : [];
        localStorage.setItem(NOTIF_LS_KEY, JSON.stringify(notifs));
        const latest = notifs[0], dot = document.getElementById('notifDot');
        if (dot) dot.classList.toggle('show', !!(latest && latest.id !== appPrefs.seenNotifId));
        if (!repo) {
          const upd = data && data.config ? data.config.update : null;
          if (upd && upd.enabled && isNewerVersion(upd.version, APP_VERSION)) showForceUpdateModal(upd);
        }
      } catch {}
    }

    async function openNotificationsModal() {
      let notifs = []; try { notifs = JSON.parse(localStorage.getItem(NOTIF_LS_KEY) || '[]'); } catch {}
      if (!notifs.length) { await fetchNotificationsInBackground(); try { notifs = JSON.parse(localStorage.getItem(NOTIF_LS_KEY) || '[]'); } catch {} }
      const n = notifs[0];
      if (!n) { openModal('تنبيه', `<div style="text-align:center; padding:24px 10px; color:var(--sw-muted);">لا توجد إشعارات حالياً.</div><div style="text-align:left; margin-top:12px;"><button class="sw-btn primary" onclick="closeModal()">حسنا</button></div>`); return; }
      appPrefs.seenNotifId = n.id; saveAppPrefs();
      const dot = document.getElementById('notifDot'); if (dot) dot.classList.remove('show');
      const formattedBody = escapeHtml(n.body || '').replace(/(https?:\/\/[^\s<]+)/g, '<a href="$1" target="_blank" style="color:#38bdf8; text-decoration:underline; word-break:break-all; direction:ltr; display:inline-block;">$1</a>');
      openModal(n.title || 'تنبيه', `<div style="font-size:0.92rem; line-height:1.85; color:var(--sw-text); padding:6px 4px; white-space:pre-line; text-align:center;">${formattedBody}<div style="margin-top:18px; display:flex; justify-content:flex-start;"><button class="sw-btn" style="color:var(--sw-accent); background:transparent; border:none; font-size:0.95rem; font-weight:bold; padding:6px 12px;" onclick="closeModal()">حسنا</button></div></div>`);
    }

    function updateAccountLabels() {
      const acc = appPrefs.account, hd = document.getElementById('hdAccSub'), sd = document.getElementById('setAdDesc');
      const adsOk = isValidAdsensePubId(acc.pubId);
      if (hd) hd.textContent = acc.loggedIn ? `متصل: ${acc.email}` : 'تسجيل الدخول عبر Google';
      const updDesc = document.getElementById('setUpdateDesc');
      if (updDesc) {
        const ghRepo = normalizeGithubRepo((typeof GITHUB_UPDATE_REPO === 'string' && GITHUB_UPDATE_REPO) ? GITHUB_UPDATE_REPO : (appPrefs.githubRepo || ''));
        updDesc.textContent = ghRepo
          ? `GitHub: ${ghRepo} • الحالي v${APP_VERSION}`
          : `التحقق المباشر من آخر تحديث (الحالي v${APP_VERSION})`;
      }
      if (sd) sd.textContent = acc.loggedIn ? `${acc.email} • AdSense: ${adsOk ? (acc.autoAds ? 'مفعّل تلقائياً ✅' : 'جاهز ✅') : 'غير مضبوط'}` : 'تسجيل الدخول عبر Google وإعداد AdSense';
    }
    function applySavedUiPrefs() {
      const ld = document.getElementById('leftDrawer'), btl = document.getElementById('btnToggleLeft');
      if (ld) ld.classList.toggle('collapsed', !!appPrefs.leftDrawerCollapsed);
      if (btl) btl.classList.toggle('active-state', !appPrefs.leftDrawerCollapsed);
      const fs = appPrefs.codeFontSize || 13;
      document.documentElement.style.setProperty('--ed-fs', fs + 'px');
      document.documentElement.style.setProperty('--ed-lh', Math.round(fs * 1.62) + 'px');
      const shell = document.getElementById('proEditorShell');
      if (shell) shell.classList.toggle('wrap-on', !!appPrefs.codeWordWrap);
      const wrapBtn = document.getElementById('btnCodeWrap');
      if (wrapBtn) wrapBtn.classList.toggle('active-state', !!appPrefs.codeWordWrap);
    }

    function renderHomeProjects() {
      const grid = document.getElementById('projectGrid');
      if (!projectsList.length) { grid.innerHTML = `<div style="color:var(--sw-muted); text-align:center; padding:65px 18px; line-height:1.8;">لا توجد مشاريع محفوظة حالياً.<br>اضغط زر <b style="color:var(--sw-accent); font-size:1.1rem;">+</b> في الأسفل لإنشاء مشروع جديد!</div>`; return; }
      const colors = ['#2563eb', '#3b82f6', '#0ea5e9', '#6366f1', '#1d4ed8', '#0284c7'];
      grid.innerHTML = projectsList.sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0)).map((p, idx) => {
        const initial = (p.name || 'S').trim().charAt(0).toUpperCase(), bg = p.themeColor || colors[idx % colors.length];
        return `<div class="swp-proj-card" onclick="openProject('${p.id}')">${p.logo ? `<img src="${p.logo}" class="swp-proj-icon" alt="">` : `<div class="swp-proj-icon" style="background:${escapeAttr(bg)};">${escapeHtml(initial)}</div>`}<div class="swp-proj-info"><div class="swp-proj-title-row"><span class="swp-proj-title">${escapeHtml(p.name)}</span><span class="swp-proj-ver">v${escapeHtml(p.version || '1.0')}</span></div><div class="swp-proj-meta"><span>🧩 ${countTreeNodes(p.tree || [])} عنصر</span><span>•</span><span>🖼️ ${(p.assets || []).length} وسائط</span>${(p.firebase && p.firebase.enabled) ? '<span>• 🔥 Firebase</span>' : ''}${(p.adsEnabled && isValidAdsensePubId(p.adsensePubId)) ? '<span>• 📢 AdSense</span>' : ''}</div></div><div class="swp-proj-actions" onclick="event.stopPropagation()"><button class="sw-btn" onclick="openExtractDialog('${p.id}')" title="استخراج المشروع" style="padding:4px 8px; font-size:0.72rem; border-color:var(--sw-accent); color:var(--sw-accent);">📦 استخراج</button><button class="sw-icon-btn" onclick="openPublishProjectModal('${p.id}')" title="رفع للمتجر" style="color:var(--sw-accent); font-size:1.1rem;">☁️</button><button class="sw-icon-btn" onclick="openProjectActionSheet('${p.id}')" style="font-size:1.25rem; color:var(--sw-muted);">⋮</button></div></div>`;
      }).join('');
    }

    function openProjectActionSheet(id) {
      const p = projectsList.find(x => x.id === id); if (!p) return;
      openModal(p.name, `<div style="display:flex; flex-direction:column; gap:8px;"><button class="sw-btn primary" style="padding:11px; justify-content:flex-start;" onclick="closeModal(); openProject('${id}')">✏️ فتح في المحرر</button><button class="sw-btn primary" style="padding:11px; justify-content:flex-start;" onclick="closeModal(); openExtractDialog('${id}')">📦 استخراج (APK / AAB / Code on the Go / SW)</button><button class="sw-btn" style="padding:11px; justify-content:flex-start;" onclick="closeModal(); openPublishProjectModal('${id}')">☁️ رفع المشروع إلى المتجر (ZIP)</button><button class="sw-btn" style="padding:11px; justify-content:flex-start;" onclick="closeModal(); openProjectSettings('${id}')">⚙️ إعدادات المشروع</button><button class="sw-btn" style="padding:11px; justify-content:flex-start;" onclick="closeModal(); shareProject('${id}')">📤 مشاركة المشروع</button><button class="sw-btn" style="padding:11px; justify-content:flex-start;" onclick="duplicateProject('${id}')">📄 تكرار المشروع</button><button class="sw-btn danger" style="padding:11px; justify-content:flex-start;" onclick="closeModal(); deleteProjectConfirm('${id}')">🗑️ حذف المشروع</button></div>`);
    }

    let _cfCb = null;
    function swConfirm(msg, cb, okLabel = 'تأكيد') { _cfCb = cb; openModal('تأكيد', `<div style="font-size:0.9rem;line-height:1.7;margin-bottom:14px;">${escapeHtml(msg)}</div><div style="display:flex;gap:8px;justify-content:flex-end;"><button class="sw-btn" onclick="closeModal()">إلغاء</button><button class="sw-btn danger" onclick="closeModal(); const f=_cfCb; _cfCb=null; f && f();">${okLabel}</button></div>`); }
    function swPrompt(msg, def, cb) { _cfCb = cb; openModal('إدخال', `<label style="font-size:0.85rem;">${escapeHtml(msg)}</label><input id="swPromptIn" class="sw-input" value="${escapeAttr(def || '')}" style="direction:ltr;"><div style="margin-top:12px;display:flex;gap:8px;justify-content:flex-end;"><button class="sw-btn" onclick="closeModal()">إلغاء</button><button class="sw-btn primary" onclick="const v=document.getElementById('swPromptIn').value; closeModal(); const f=_cfCb; _cfCb=null; f && f(v);">موافق</button></div>`); }

    function openPrivacyModal() {
      openModal('🔒 سياسة الخصوصية — SketchWeb Pro', `
        <div style="font-size:0.83rem; line-height:1.85; color:var(--sw-text); display:flex; flex-direction:column; gap:10px;">
          <div style="background:var(--sw-bg); border:1px solid var(--sw-border); border-radius:10px; padding:10px;">
            <strong style="color:var(--sw-accent);">1. الحساب وتسجيل الدخول عبر Google</strong><br>
            يستخدم التطبيق تسجيل الدخول الرسمي عبر حساب Google (Firebase Authentication & Credential Manager) للتحقق من هويتك ومزامنة مشاريعك السحابية. لا نطلب ولا نصل إلى كلمة مرور حسابك مطلقاً، ونستخدم فقط الاسم والبريد الإلكتروني ومعرّف الحساب الخاص بك.
          </div>
          <div style="background:var(--sw-bg); border:1px solid var(--sw-border); border-radius:10px; padding:10px;">
            <strong style="color:var(--sw-accent);">2. حفظ المشاريع والملفات والوسائط</strong><br>
            تُحفظ مشاريعك والصور والصوت والفيديو المستوردة محلياً داخل جهازك وفي مجلد <b>Download/SW</b>. كما يتم حفظ نسخ احتياطية سحابية خاصة بك فقط داخل قاعدة بيانات Firestore المحمية بقواعد عزل تمنع أي مستخدم آخر من الوصول إليها.
          </div>
          <div style="background:var(--sw-bg); border:1px solid var(--sw-border); border-radius:10px; padding:10px;">
            <strong style="color:var(--sw-accent);">3. إعدادات AdSense و Firebase الخاصة بمشاريعك</strong><br>
            أي معرّف ناشر <b>Google AdSense</b> أو مفاتيح <b>Firebase</b> تقوم بإدخالها لمشاريعك تُستخدم فقط لتوليد أكواد مشروعك وتصديره، ولا تتم مشاركتها مع أي طرف ثالث.
          </div>
          <div style="background:var(--sw-bg); border:1px solid var(--sw-border); border-radius:10px; padding:10px;">
            <strong style="color:var(--sw-accent);">4. المتجر العام والمشاركة</strong><br>
            لا يتم رفع أي مشروع إلى المتجر إلا عندما تضغط بنفسك على خيار "رفع للمتجر". يمكنك عدم النشر وإبقاء جميع مشاريعك خاصة.
          </div>
          <div style="background:var(--sw-bg); border:1px solid var(--sw-border); border-radius:10px; padding:10px;">
            <strong style="color:var(--sw-accent);">5. الأذونات وحقوقك في حذف البيانات</strong><br>
            يعتمد التطبيق على منتقي ملفات النظام الرسمي بدون طلب أذونات وصول شامل للملفات. يمكنك حذف أي مشروع محلي أو سحابي أو تسجيل الخروج في أي وقت.
          </div>
          <div style="background:var(--sw-surface-2); border:1px solid var(--sw-border); border-radius:10px; padding:10px;">
            <strong style="color:var(--sw-accent);">6. التواصل والدعم</strong><br>
            لأي استفسار يتعلق بالخصوصية أو طلب حذف البيانات:<br>
            <a href="mailto:husseindeyaa7609@gmail.com" style="color:var(--sw-accent); direction:ltr; display:inline-block;">husseindeyaa7609@gmail.com</a>
          </div>
          <button class="sw-btn primary" style="width:100%; padding:10px;" onclick="closeModal()">فهمت وموافق</button>
        </div>
      `, true);
    }

    function startGoogleLogin() {
      if (window.SketchWebBridge && typeof window.SketchWebBridge.pickGoogleAccount === 'function') {
        showToast('جاري فتح تسجيل الدخول الرسمي عبر Google...');
        window.SketchWebBridge.pickGoogleAccount();
        return;
      }
      showToast('تسجيل الدخول عبر Google يعمل داخل تطبيق Android');
    }

    window.onNativeGoogleAuthSynced = function(email, name) {
      if (!email) return;
      appPrefs.account.loggedIn = true;
      appPrefs.account.verified = true;
      appPrefs.account.email = email;
      appPrefs.account.name = name || email.split('@')[0];
      saveAppPrefs();
      updateAccountLabels();
    };

    function upsertSavedFirebaseProject(cfg) {
      if (!cfg || !cfg.projectId) return;
      appPrefs.savedFirebaseProjects = Array.isArray(appPrefs.savedFirebaseProjects) ? appPrefs.savedFirebaseProjects : [];
      const clean = {
        enabled: cfg.enabled !== false,
        displayName: cfg.displayName || cfg.projectId,
        apiKey: cfg.apiKey || '',
        projectId: cfg.projectId || '',
        authDomain: cfg.authDomain || `${cfg.projectId}.firebaseapp.com`,
        databaseURL: cfg.databaseURL || '',
        storageBucket: cfg.storageBucket || `${cfg.projectId}.firebasestorage.app`,
        messagingSenderId: cfg.messagingSenderId || '',
        appId: cfg.appId || ''
      };
      const idx = appPrefs.savedFirebaseProjects.findIndex(x => x.projectId === clean.projectId);
      if (idx >= 0) {
        appPrefs.savedFirebaseProjects[idx] = { ...appPrefs.savedFirebaseProjects[idx], ...clean, apiKey: clean.apiKey || appPrefs.savedFirebaseProjects[idx].apiKey, appId: clean.appId || appPrefs.savedFirebaseProjects[idx].appId };
      } else {
        appPrefs.savedFirebaseProjects.unshift(clean);
        if (appPrefs.savedFirebaseProjects.length > 12) appPrefs.savedFirebaseProjects.length = 12;
      }
    }

    function serializeFirebaseLibraryForCloud() {
      const bundle = {
        active: appPrefs.defaultFirebase || {},
        list: (appPrefs.savedFirebaseProjects || []).slice(0, 8)
      };
      const s = JSON.stringify(bundle);
      if (s.length <= 3900) return s;
      return JSON.stringify(appPrefs.defaultFirebase || {});
    }

    window.onNativeAccountDataSynced = function(payloadJson) {
      try {
        const data = typeof payloadJson === 'string' ? JSON.parse(payloadJson) : payloadJson;
        if (!data || !data.email) return;
        appPrefs.account.loggedIn = true;
        appPrefs.account.verified = true;
        appPrefs.account.email = data.email;
        appPrefs.account.name = data.name || data.email.split('@')[0];

        const normPub = normalizeAdsensePubId(data.adsensePubId);
        if (normPub) {
          appPrefs.account.pubId = normPub;
          appPrefs.account.autoAds = Boolean(data.autoAds);
        }

        let provisionedFb = null;
        if (data.provisionedFirebaseJson) {
          try { provisionedFb = JSON.parse(data.provisionedFirebaseJson); } catch (_) {}
        }
        if (provisionedFb && provisionedFb.apiKey && provisionedFb.projectId) {
          window.__SW_PROVISIONED_FIREBASE__ = provisionedFb;
          upsertSavedFirebaseProject({ ...provisionedFb, displayName: provisionedFb.displayName || 'مشروع SketchWeb المتصل' });
        }

        let savedFb = null;
        if (data.savedFirebaseJson) {
          try {
            const parsed = JSON.parse(data.savedFirebaseJson);
            if (parsed && Array.isArray(parsed.list)) {
              parsed.list.forEach(item => upsertSavedFirebaseProject(item));
              savedFb = parsed.active || parsed.list[0] || null;
            } else {
              savedFb = parsed;
              if (savedFb && savedFb.projectId) upsertSavedFirebaseProject(savedFb);
            }
          } catch (_) {}
        }

        const effectiveFb = (savedFb && savedFb.apiKey && savedFb.projectId)
          ? savedFb
          : ((!appPrefs.defaultFirebase || !appPrefs.defaultFirebase.apiKey) ? provisionedFb : null);

        if (effectiveFb && effectiveFb.apiKey && effectiveFb.projectId) {
          appPrefs.defaultFirebase = {
            enabled: effectiveFb.enabled !== false,
            apiKey: effectiveFb.apiKey || '',
            authDomain: effectiveFb.authDomain || `${effectiveFb.projectId}.firebaseapp.com`,
            databaseURL: effectiveFb.databaseURL || '',
            projectId: effectiveFb.projectId || '',
            storageBucket: effectiveFb.storageBucket || `${effectiveFb.projectId}.firebasestorage.app`,
            messagingSenderId: effectiveFb.messagingSenderId || '',
            appId: effectiveFb.appId || ''
          };
        }

        saveAppPrefs();
        propagateSyncedAccountSettingsToProjects();
        updateAccountLabels();
        renderHomeProjects();
        if (currentProject) {
          if (typeof renderEditorConfigMenu === 'function') renderEditorConfigMenu();
          if (typeof renderCanvas === 'function') renderCanvas();
        }
      } catch (_) {}
    };

    function propagateSyncedAccountSettingsToProjects() {
      const hasDefaultFb = Boolean(appPrefs.defaultFirebase && appPrefs.defaultFirebase.apiKey && appPrefs.defaultFirebase.projectId);
      const normPub = normalizeAdsensePubId(appPrefs.account && appPrefs.account.pubId);
      const allowAutoAds = Boolean(normPub && appPrefs.account.autoAds && !appPrefs.account.manualMode);
      const applyTo = (proj) => {
        if (!proj) return false;
        let changed = false;
        if (hasDefaultFb && (!proj.firebase || !proj.firebase.apiKey || !proj.firebase.projectId)) {
          proj.firebase = { ...appPrefs.defaultFirebase };
          changed = true;
        }
        if (normPub && !isValidAdsensePubId(proj.adsensePubId)) {
          proj.adsensePubId = normPub;
          if (allowAutoAds && proj.adsManualOnly !== true) proj.adsEnabled = true;
          changed = true;
        }
        return changed;
      };
      (projectsList || []).forEach(p => {
        if (applyTo(p)) dbSaveProject(p, true);
      });
      if (currentProject && applyTo(currentProject)) {
        dbSaveProject(currentProject, true);
      }
    }

    function selectGoogleAccount(email, name) {
      if (!email) return;
      appPrefs.account.loggedIn = true;
      appPrefs.account.verified = true;
      appPrefs.account.email = email;
      appPrefs.account.name = name || email.split('@')[0];
      if (!isValidAdsensePubId(appPrefs.account.pubId)) {
        appPrefs.account.pubId = '';
      }
      saveAppPrefs();
      syncBackupToSWFolder();
      updateAccountLabels();
      closeModal();
      showToast('تم تسجيل الدخول بحساب Google ✅');
    }

    setInterval(() => { if (currentProject) try { localStorage.setItem('sw_draft', JSON.stringify(currentProject)); } catch {} }, 4000);
    function promptRestoreSession(p) { let draft = null; try { draft = JSON.parse(localStorage.getItem('sw_draft') || 'null'); } catch {} openModal('استعادة العمل', `<div style="font-size:0.9rem;line-height:1.7;margin-bottom:12px;">كنت تعمل على <b>${escapeHtml(p.name)}</b> عند إغلاق التطبيق. هل تريد استعادة التعديلات؟</div><div style="display:flex;flex-direction:column;gap:8px;"><button class="sw-btn primary" style="padding:11px;" onclick="restoreSession('${p.id}', true)">♻️ استعادة التعديلات</button><button class="sw-btn" style="padding:11px;" onclick="restoreSession('${p.id}', false)">البقاء بدونها</button></div>`); window._hasDraft = !!(draft && draft.id === p.id); window._draft = draft; }
    async function restoreSession(id, restore) { closeModal(); const idx = projectsList.findIndex(x => x.id === id); if (restore && window._hasDraft && idx >= 0) { projectsList[idx] = window._draft; await dbSaveProject(window._draft); openProject(id, true); showToast('تمت استعادة التعديلات'); } else { try { localStorage.removeItem('sw_draft'); } catch {} appPrefs.lastOpenProjectId = null; saveAppPrefs(); } }

    window._tempPickedLogoDataUrl = null;
    function openProjectSettings(id) {
      const p = projectsList.find(x => x.id === id); if (!p) return; window._tempPickedLogoDataUrl = p.logo || null;
      const ads = !!p.adsEnabled, fb = !!(p.firebase && p.firebase.enabled);
      openModal('⚙️ إعدادات: ' + p.name, `<div style="display:flex;flex-direction:column;gap:9px;font-size:0.84rem;"><label>اسم المشروع</label><input id="psN" class="sw-input" value="${escapeAttr(p.name)}"><label>رقم الإصدار</label><input id="psV" class="sw-input" value="${escapeAttr(p.version || '1.0')}" style="direction:ltr;"><label>شعار المشروع</label><div style="display:flex; align-items:center; gap:10px;"><img id="psLogoPreview" src="${window._tempPickedLogoDataUrl || ''}" style="width:44px; height:44px; border-radius:50%; object-fit:cover; background:var(--sw-bg); border:1px solid var(--sw-border); ${window._tempPickedLogoDataUrl ? '' : 'display:none;'}"><button type="button" class="sw-btn primary" style="flex:1; padding:9px;" onclick="window.SketchWebBridge.pickFile('logo')">🖼️ اختيار صورة للشعار</button></div><label>لون المشروع الأساسي</label><input id="psC" type="color" value="${p.themeColor || '#2563eb'}" style="width:100%;height:34px;border:none;"><label>لون الخلفية</label><input id="psB" type="color" value="${p.bgColor || '#ffffff'}" style="width:100%;height:34px;border:none;"><label>المنصة</label><select id="psP" class="sw-select"><option value="mobile" ${p.platform==='mobile'?'selected':''}>📱 هاتف</option><option value="desktop" ${p.platform==='desktop'?'selected':''}>💻 كمبيوتر</option><option value="both" ${p.platform==='both'?'selected':''}>📱💻 كلاهما</option></select><label>اتجاه اللغة</label><select id="psD" class="sw-select"><option value="rtl" ${p.dir==='rtl'?'selected':''}>RTL</option><option value="ltr" ${p.dir==='ltr'?'selected':''}>LTR</option></select><label style="display:flex;gap:8px;align-items:center;"><input type="checkbox" id="psA" ${ads?'checked':''}> تفعيل إعلانات AdSense</label><label style="display:flex;gap:8px;align-items:center;"><input type="checkbox" id="psF" ${fb?'checked':''}> تفعيل Firebase</label><button class="sw-btn primary" onclick="saveProjectSettings('${id}')">💾 حفظ</button></div>`, true);
    }
    async function saveProjectSettings(id) {
      const p = projectsList.find(x => x.id === id); if (!p) return; const g = k => document.getElementById(k);
      p.name = g('psN').value.trim() || p.name; p.version = g('psV').value.trim() || '1.0'; if (window._tempPickedLogoDataUrl) p.logo = window._tempPickedLogoDataUrl;
      p.themeColor = g('psC').value; p.bgColor = g('psB').value; p.platform = g('psP').value; p.dir = g('psD').value;
      const wantAds = g('psA').checked, wantFb = g('psF').checked; p.updatedAt = Date.now();
      const adsOk = isValidAdsensePubId(p.adsensePubId || appPrefs.account.pubId), fbOk = !!(p.firebase && p.firebase.apiKey && p.firebase.projectId);
      if (adsOk && !isValidAdsensePubId(p.adsensePubId)) p.adsensePubId = appPrefs.account.pubId;
      p.adsEnabled = wantAds && adsOk; if (!p.firebase) p.firebase = {}; p.firebase.enabled = wantFb && fbOk;
      await dbSaveProject(p); renderHomeProjects();
      if (wantAds && !adsOk) return chooseAdsAccount(p); if (wantFb && !fbOk) return chooseFirebase(p);
      closeModal(); showToast('تم الحفظ ✅');
    }
    function chooseFirebase(p) {
      openFirebaseProjectsPickerModal(p.id);
    }
    function useAutoFbForProject(id) {
      openFirebaseProjectsPickerModal(id);
    }
    function _applyFb(id, cfg) {
      const p = projectsList.find(x => x.id === id);
      if (!p || !cfg || !cfg.apiKey || !cfg.projectId) return showToast('أدخل apiKey و projectId');
      p.firebase = { ...(p.firebase || {}), ...cfg, enabled: true };
      upsertSavedFirebaseProject(p.firebase);
      appPrefs.defaultFirebase = { ...p.firebase };
      saveAppPrefs();
      if (window.SketchWebBridge && window.SketchWebBridge.saveAccountSettings) {
        window.SketchWebBridge.saveAccountSettings(appPrefs.account.pubId || '', !!appPrefs.account.autoAds, serializeFirebaseLibraryForCloud());
      }
      dbSaveProject(p);
      if (currentProject && currentProject.id === p.id) {
        currentProject.firebase = { ...p.firebase };
        if (typeof refreshCodeFileSelector === 'function') refreshCodeFileSelector();
      }
      closeModal();
      renderHomeProjects();
      showToast(`تم ربط Firebase (${cfg.projectId}) بمشروع "${p.name}" ✅`);
    }
    function useFbManual(id) { const parsed = parseFirebaseConfigText(document.getElementById('fbManual').value); if (!parsed) return showToast('صيغة JSON غير صحيحة'); _applyFb(id, parsed); }
    function chooseAdsAccount(p) {
      const prefill = p.adsensePubId || appPrefs.account.pubId || '';
      openModal('إعلانات Google AdSense', `<div style="font-size:0.84rem;display:flex;flex-direction:column;gap:8px;">
        <label>معرّف الناشر (يقبل <code>pub-...</code> أو <code>ca-pub-...</code> أو كود AdSense):</label>
        <input id="adPub" class="sw-input" value="${escapeAttr(prefill)}" placeholder="pub-7215240692306003" style="direction:ltr;">
        <a href="https://www.google.com/adsense/new/u/0/pub/account-information" target="_blank" class="sw-btn" style="text-decoration:none;">🌐 فتح حساب AdSense لنسخ معرّف الناشر</a>
        <div style="font-size:0.72rem;color:var(--sw-muted);line-height:1.5;">سيتم تحويله تلقائياً إلى <code>ca-pub-...</code> ودمج كود الإعلانات في المشروع <b>${escapeHtml(p.name)}</b> وحفظه في حسابك.</div>
        <button class="sw-btn primary" onclick="saveProjectAdsensePub('${p.id}')">حفظ وتفعيل الإعلانات</button>
      </div>`);
    }
    function saveProjectAdsensePub(id) {
      const p = projectsList.find(x => x.id === id);
      const raw = (document.getElementById('adPub')?.value || '').trim();
      const norm = normalizeAdsensePubId(raw);
      if (!norm) { showToast('⚠️ أدخل معرّف ناشر صالح مثل pub-7215240692306003 أو ca-pub-...'); return; }
      if (p) {
        p.adsensePubId = norm;
        p.adsEnabled = true;
        p.adsManualOnly = false;
        dbSaveProject(p);
        if (currentProject && currentProject.id === p.id) {
          currentProject.adsensePubId = norm;
          currentProject.adsEnabled = true;
          currentProject.adsManualOnly = false;
          if (typeof refreshCodeFileSelector === 'function') refreshCodeFileSelector();
        }
      }
      appPrefs.account.pubId = norm;
      appPrefs.account.autoAds = true;
      appPrefs.account.manualMode = false;
      saveAppPrefs();
      if (window.SketchWebBridge && window.SketchWebBridge.saveAccountSettings) {
        window.SketchWebBridge.saveAccountSettings(norm, true, serializeFirebaseLibraryForCloud());
      }
      updateAccountLabels();
      closeModal();
      renderHomeProjects();
      showToast(`تم تفعيل ودمج AdSense (${norm}) في المشروع ✅`);
    }
    async function duplicateProject(id) { const p = projectsList.find(x => x.id === id); const c = JSON.parse(JSON.stringify(p)); c.id = 'proj_' + Date.now().toString(36); c.name += ' (نسخة)'; c.updatedAt = Date.now(); projectsList.push(c); await dbSaveProject(c); renderHomeProjects(); closeModal(); showToast('تم التكرار'); }
    async function shareProject(id) { const p = projectsList.find(x => x.id === id); if (!p) return; try { const zip = createZipUint8(getZipEntriesForProject(p).entries); const file = new File([zip], p.name + '.zip', { type: 'application/zip' }); if (navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], title: p.name }); return; } if (navigator.share) { await navigator.share({ title: p.name, text: generateFullHTML(false, p) }); return; } } catch (e) { if (e && e.name === 'AbortError') return; } openExportZipModalFor(id); }

    let storeCategory = 'الكل';
    function getStoreItems() { try { return JSON.parse(localStorage.getItem(STORE_LS_KEY) || '[]'); } catch { return []; } }
    function saveStoreItems(items) { try { localStorage.setItem(STORE_LS_KEY, JSON.stringify(items)); } catch {} }
    function showProgressModal(title, initialText) { openModal(title, `<div id="swProgText" style="font-size:0.84rem; color:var(--sw-text); margin-bottom:10px;">${escapeHtml(initialText)}</div><div style="width:100%; height:10px; background:var(--sw-bg); border-radius:99px; overflow:hidden; border:1px solid var(--sw-border);"><div id="swProgFill" style="width:10%; height:100%; background:var(--sw-accent); transition:width 0.25s ease;"></div></div><div id="swProgPct" style="font-size:0.76rem; color:var(--sw-accent); text-align:left; margin-top:6px; font-weight:bold;">10%</div>`); }
    function updateProgressModal(pct, text) { const f = document.getElementById('swProgFill'), t = document.getElementById('swProgText'), p = document.getElementById('swProgPct'); if (f) f.style.width = pct + '%'; if (t && text) t.textContent = text; if (p) p.textContent = pct + '%'; }

    function openPublishProjectModal(id) { const p = projectsList.find(x => x.id === id); if (!p) return; openModal('☁️ رفع المشروع إلى المتجر', `<div style="display:flex; flex-direction:column; gap:8px; font-size:0.84rem;"><div>المشروع: <b>${escapeHtml(p.name)}</b></div><label>التصنيف:</label><select id="pubCat" class="sw-select"><option value="تطبيقات">تطبيقات</option><option value="أدوات">أدوات</option><option value="قوالب">قوالب</option><option value="ألعاب">ألعاب</option><option value="تعليمي">تعليمي</option></select><label>وصف قصير للمشروع:</label><textarea id="pubDesc" class="sw-textarea" rows="3" placeholder="اكتب وصفاً..."></textarea><button class="sw-btn primary" style="padding:10px; margin-top:6px;" onclick="publishProjectToStore('${p.id}')">🚀 نشر الآن (ZIP)</button></div>`); }
    async function publishProjectToStore(id) {
      const p = projectsList.find(x => x.id === id); if (!p) return;
      const cat = document.getElementById('pubCat').value, desc = (document.getElementById('pubDesc').value || '').trim() || 'مشروع سكتش ويب احترافي', author = (appPrefs.account && appPrefs.account.loggedIn) ? appPrefs.account.email : STORE_OWNER_EMAIL;
      showProgressModal('☁️ جاري رفع المشروع...', 'جاري ضغط المشروع إلى ZIP...'); await new Promise(r => setTimeout(r, 80));
      const { folder, entries } = getZipEntriesForProject(p), zipBytes = createZipUint8(entries), zipName = folder + '.zip', zipBase64 = uint8ToBase64(zipBytes);
      updateProgressModal(45, 'جاري الرفع إلى المتجر...');
      const storeItem = { action: 'publish', storeId: 'st_' + p.id, name: p.name, zipName, version: p.version || '1.0', category: cat, description: desc, author, logo: p.logo || '', themeColor: p.themeColor || '#2563eb', publishedAt: Date.now(), projectData: JSON.parse(JSON.stringify(p)), zipBase64 };
      try {
        updateProgressModal(75, 'جاري الحفظ...');
        const res = await fetch(ADMIN_SCRIPT_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(storeItem) });
        const data = await res.json();
        if (data && data.error === 'NO_SPACE') { closeModal(); alert('⚠️ لا توجد مساحة كافية في المتجر! تم إيقاف النشر.'); return; }
        if (data && data.ok) { delete storeItem.zipBase64; delete storeItem.action; const items = getStoreItems().filter(x => x.storeId !== storeItem.storeId); items.unshift(storeItem); saveStoreItems(items); updateProgressModal(100, 'تم الرفع بنجاح ✅'); setTimeout(() => { closeModal(); showToast('تم رفع المشروع كـ ZIP ✅'); }, 450); }
        else { closeModal(); showToast('فشل الرفع'); }
      } catch (err) { closeModal(); showToast('تعذر الاتصال بالإنترنت: ' + err.message); }
    }

    async function syncStoreFromDrive(manual = false) {
      const bar = document.getElementById('storeLoadingBar'), fill = document.getElementById('storeLoadingFill');
      if (bar) { bar.style.display = 'block'; if (fill) fill.style.width = '40%'; }
      try {
        const res = await fetch(ADMIN_SCRIPT_URL + '?action=all&t=' + Date.now()); if (fill) fill.style.width = '85%';
        const data = await res.json(); const arr = Array.isArray(data) ? data : (data && Array.isArray(data.store) ? data.store : null);
        if (arr) { saveStoreItems(arr); if (fill) fill.style.width = '100%'; if (manual) showToast('تم تحديث المتجر ✅'); }
      } catch { if (manual) showToast('تعذر الاتصال بالإنترنت'); }
      if (bar) setTimeout(() => { bar.style.display = 'none'; }, 250);
      renderStoreProjects();
    }
    function setStoreCat(cat, el) { storeCategory = cat; document.querySelectorAll('#storeCatTabs .project-badge').forEach(b => b.classList.remove('active')); if (el) el.classList.add('active'); renderStoreProjects(); }
    function renderStoreProjects() {
      const grid = document.getElementById('storeGrid'), q = (document.getElementById('storeSearchInput')?.value || '').trim().toLowerCase();
      let items = getStoreItems(); if (storeCategory !== 'الكل') items = items.filter(x => x.category === storeCategory);
      if (q) items = items.filter(x => (x.name || '').toLowerCase().includes(q) || (x.description || '').toLowerCase().includes(q));
      if (!items.length) { grid.innerHTML = `<div style="grid-column:1/-1; text-align:center; color:var(--sw-muted); font-size:0.82rem; padding:34px 12px; line-height:1.8;">لا توجد مشاريع منشورة في هذا القسم حالياً.</div>`; return; }
      grid.innerHTML = items.map(it => `<div class="swp-proj-card" style="flex-direction:column; align-items:stretch; padding:10px; gap:7px;"><div style="height:76px; border-radius:10px; background:${escapeAttr(it.themeColor || 'var(--sw-surface-2)')}; display:flex; align-items:center; justify-content:center; overflow:hidden;">${it.logo ? `<img src="${it.logo}" style="width:100%; height:100%; object-fit:cover;">` : `<span style="font-size:1.8rem; color:#fff; font-weight:800;">${escapeHtml((it.name||'S').charAt(0).toUpperCase())}</span>`}</div><strong style="font-size:0.86rem; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${escapeHtml(it.name)}</strong><span style="font-size:0.7rem; color:var(--sw-muted);">${escapeHtml(it.category || 'تطبيقات')} • v${escapeHtml(it.version || '1.0')}</span><div style="font-size:0.7rem; color:var(--sw-muted); height:28px; overflow:hidden;">${escapeHtml(it.description || '')}</div><button class="sw-btn primary" style="padding:7px;" onclick="downloadStoreProject('${escapeAttr(it.storeId)}')">⬇️ تنزيل وإضافة</button></div>`).join('');
    }
    async function downloadStoreProject(storeId) {
      const item = getStoreItems().find(x => x.storeId === storeId); if (!item || !item.projectData) return;
      showProgressModal('⬇️ جاري التنزيل...', 'جاري تحميل المشروع...'); await new Promise(r => setTimeout(r, 150)); updateProgressModal(55, 'جاري حفظ المشروع...');
      const newProj = JSON.parse(JSON.stringify(item.projectData)); newProj.id = 'proj_' + Date.now().toString(36); newProj.updatedAt = Date.now();
      projectsList.push(newProj); await dbSaveProject(newProj); updateProgressModal(100, 'تمت الإضافة لمشاريعك ✅');
      setTimeout(() => { closeModal(); renderHomeProjects(); closeStoreScreen(); showToast(`تم تنزيل "${newProj.name}" بنجاح ✅`); }, 400);
    }
    function openStoreScreen() { document.getElementById('homeScreen').classList.remove('active'); document.getElementById('storeScreen').classList.add('active'); syncStoreFromDrive(false); }
    function closeStoreScreen() { document.getElementById('storeScreen').classList.remove('active'); document.getElementById('homeScreen').classList.add('active'); renderHomeProjects(); }

    function swOverTrash(x, y) { const b = document.getElementById('btnTrash'); if (!b) return false; const r = b.getBoundingClientRect(); return x >= r.left - 12 && x <= r.right + 12 && y >= r.top - 12 && y <= r.bottom + 12; }
    function swTrashHot(x, y) { const b = document.getElementById('btnTrash'); if (!b) return; const hot = x >= 0 && swOverTrash(x, y); b.style.background = hot ? 'var(--sw-danger)' : ''; b.style.transform = hot ? 'scale(1.3)' : ''; }
    function swAfterAdd() { return; }
    function swSetOrientation(id, dir) {
      const f = findNodeAndParent(id); if (!f) return; const st = f.node.style; saveHistory();
      if (f.node.type === 'grid2') { st.display = 'grid'; st.gridTemplateColumns = (dir === 'row') ? '1fr 1fr' : '1fr'; }
      else { st.display = 'flex'; st.flexDirection = dir; if (f.node.type.startsWith('scroll')) { if (dir === 'row') { st.overflowX = 'auto'; st.overflowY = 'visible'; delete st.maxHeight; } else { st.overflowY = 'auto'; st.overflowX = 'visible'; st.maxHeight = '220px'; } } }
      closeModal(); renderCanvas();
    }
    function getSwWidgetMiniIcon(type) {
      if (type === 'linear_h') return '▭';
      if (type === 'linear_v') return '▯';
      if (type === 'scroll_h') return '⇆';
      if (type === 'scroll_v') return '⇅';
      if (type === 'card') return '🃏';
      if (type === 'textview' || type === 'heading') return 'T';
      if (type === 'button' || type === 'outline_btn') return '⬒';
      if (type === 'imageview' || type === 'avatar') return '🖼️';
      if (type === 'edittext' || type === 'textarea' || type === 'autocomplete') return '✎';
      if (type === 'checkbox') return '☑';
      if (type === 'switch') return '🔘';
      if (type === 'webview') return '🌐';
      if (type === 'progressbar') return '⏳';
      if (type === 'seekbar') return '🎚️';
      if (type === 'listview' || type === 'recyclerview' || type === 'spinner') return '☰';
      if (type && type.startsWith('ad_')) return '📢';
      return '◫';
    }
    function closeNodePickerPopover() {
      const pop = document.getElementById('nodePickerPopover');
      const bd = document.getElementById('nodePickerBackdrop');
      if (pop) pop.classList.remove('open');
      if (bd) bd.classList.remove('open');
    }
    function openNodePicker() {
      if (!currentProject) return;
      const pop = document.getElementById('nodePickerPopover');
      const bd = document.getElementById('nodePickerBackdrop');
      if (!pop) return;
      if (pop.classList.contains('open')) { closeNodePickerPopover(); return; }
      const rows = [];
      (function walk(list, d) {
        (list || []).forEach(n => {
          rows.push([n, d]);
          if (n.children && n.children.length) walk(n.children, d + 1);
        });
      })(currentProject.tree, 0);
      if (!rows.length) return showToast('لا توجد عناصر في الشاشة بعد');
      pop.innerHTML = rows.map(([n, d]) => {
        const isSel = n.id === selectedId;
        const padLeft = 12 + Math.min(d, 6) * 16;
        return `<div class="sw-np-row${isSel ? ' active' : ''}" style="padding-left:${padLeft}px;" onclick="selectedId='${escapeJs(n.id)}'; closeNodePickerPopover(); renderCanvas();">
          <span class="sw-np-ico">${getSwWidgetMiniIcon(n.type)}</span>
          <span class="sw-np-id">${escapeHtml(n.id)}</span>
          ${isSel ? '<span class="sw-np-check">✓</span>' : ''}
        </div>`;
      }).join('');
      if (bd) bd.classList.add('open');
      pop.classList.add('open');
    }
    canvasShadow.addEventListener('click', () => { closeNodePickerPopover(); if (selectedId) deselectNode(); });
    canvasHost.addEventListener('contextmenu', e => e.preventDefault());
    (function () { const w = document.querySelector('.sw-canvas-wrap'); if (w) w.addEventListener('click', e => { if (e.target === w) { closeNodePickerPopover(); if (selectedId) deselectNode(); } }); })();
