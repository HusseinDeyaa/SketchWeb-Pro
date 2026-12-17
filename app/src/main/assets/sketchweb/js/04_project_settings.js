    function countTreeNodes(list) { let c = 0; list.forEach(n => { c++; if (n.children) c += countTreeNodes(n.children); }); return c; }
    function openNewProjectModal() { openModal('إنشاء مشروع جديد (SketchWeb)', `<label style="font-size:0.8rem; color:var(--sw-muted);">اسم التطبيق / الموقع</label><input id="npName" class="sw-input" value="MyWebApp"><label style="font-size:0.8rem; color:var(--sw-muted); display:block; margin-top:9px;">لمن تصمم هذا الموقع؟</label><select id="npPlatform" class="sw-select"><option value="mobile">📱 للهاتف فقط</option><option value="both">📱💻 للهاتف وسطح المكتب معاً</option><option value="desktop">💻 لسطح المكتب فقط</option></select><label style="font-size:0.8rem; color:var(--sw-muted); display:block; margin-top:9px;">اتجاه اللغة</label><select id="npDir" class="sw-select"><option value="rtl">عربي (من اليمين لليسار)</option><option value="ltr">إنجليزي (من اليسار لليمين)</option></select><label style="font-size:0.8rem; color:var(--sw-muted); display:block; margin-top:9px;">لون خلفية الصفحة</label><input id="npBg" type="color" value="#ffffff" style="width:100%; height:36px; margin-top:4px; border:none;"><div style="margin-top:14px; display:flex; justify-content:flex-end; gap:8px;"><button class="sw-btn" onclick="closeModal()">إلغاء</button><button class="sw-btn primary" onclick="confirmCreateProject()">Create App ✨</button></div>`); }
    async function confirmCreateProject() { const nameVal = document.getElementById('npName').value.trim() || 'مشروع جديد'; const proj = createEmptyProject(nameVal, document.getElementById('npPlatform').value, document.getElementById('npDir').value, document.getElementById('npBg').value); projectsList.push(proj); await dbSaveProject(proj); closeModal(); openProject(proj.id); }
    function deleteProjectConfirm(id) { const p = projectsList.find(x => x.id === id); if (!p) return; swConfirm(`حذف المشروع "${p.name}" نهائياً من التطبيق والحافظة؟`, async () => { projectsList = projectsList.filter(x => x.id !== id); await dbDeleteProject(id, p.name); if (appPrefs.lastOpenProjectId === id) { appPrefs.lastOpenProjectId = null; saveAppPrefs(); } renderHomeProjects(); showToast('تم حذف المشروع نهائياً 🗑️'); }, 'حذف'); }

    function cloneProjectMemorySafe(proj) {
      if (!proj) return null;
      const assetsCopy = Array.isArray(proj.assets) ? [...proj.assets] : [];
      const lite = { ...proj, assets: [] };
      const cloned = JSON.parse(JSON.stringify(lite));
      cloned.assets = assetsCopy;
      return cloned;
    }

    function openProject(id, restoringSession = false) {
      const found = projectsList.find(p => p.id === id); if (!found) return;
      const openAssetsSnapshot = Array.isArray(found.assets) ? [...found.assets] : [];
      const metaJson = JSON.stringify({ ...found, assets: [] });
      projectOpenSnapshot = { metaJson, assetsSnapshot: openAssetsSnapshot };
      currentProject = JSON.parse(metaJson);
      currentProject.assets = [...openAssetsSnapshot];
      if (!currentProject.firebase) currentProject.firebase = { ...appPrefs.defaultFirebase };
      if (!currentProject.eventBlocks) currentProject.eventBlocks = {};
      if (!currentProject.variables) currentProject.variables = [];
      if (!currentProject.files || !currentProject.files.length) currentProject.files = [{ name: 'styles.css', content: '' }, { name: 'script.js', content: '' }];
      if (!Array.isArray(currentProject.pages) || !currentProject.pages.length) {
        currentProject.pages = [{ id: 'index.html', name: 'index.html', title: currentProject.title || currentProject.name || 'Main', tree: currentProject.tree || [], isCustom: false }];
      } else {
        const mainPage = currentProject.pages.find(pg => pg.id === (currentProject.activePageId || 'index.html')) || currentProject.pages[0];
        if (mainPage) { mainPage.tree = currentProject.tree || mainPage.tree || []; currentProject.tree = mainPage.tree; }
      }
      currentProject.activePageId = currentProject.activePageId || currentProject.pages[0].id;
      if (!Array.isArray(currentProject.customViews)) currentProject.customViews = [];
      selectedId = null; historyStack = []; redoStack = []; currentCodeFile = 'index.html'; codeHistoryMap = {};
      if (!restoringSession) appPrefs.activeMainTab = 'view'; appPrefs.lastOpenProjectId = id; saveAppPrefs();
      try { history.pushState({ swEditor: true }, ''); } catch {}
      document.getElementById('homeScreen').classList.remove('active'); document.getElementById('settingsScreen').classList.remove('active'); document.getElementById('editorScreen').classList.add('active');
      try { window.SketchWebBridge?.setEditorActive?.(true); } catch (_) {}
      applySavedUiPrefs(); switchMainTab(appPrefs.activeMainTab, document.querySelector(`.sw-tab-btn[data-mtab="${appPrefs.activeMainTab}"]`), true);
      if (typeof renderCustomWidgetsPalette === 'function') renderCustomWidgetsPalette();
      if (typeof updateActiveViewPill === 'function') updateActiveViewPill();
      updateEditorHeaderUI(); updateUndoRedoUI(); renderCanvas();
    }

    function openHomeDrawer() { updateAccountLabels(); document.getElementById('drawerBackdrop').classList.add('open'); document.getElementById('homeDrawer').classList.add('open'); }
    function openEditorRightDrawer() { document.getElementById('drawerBackdrop').classList.add('open'); document.getElementById('editorRightDrawer').classList.add('open'); renderEditorConfigMenu(); }
    function closeAllDrawers() { document.getElementById('drawerBackdrop').classList.remove('open'); document.getElementById('homeDrawer').classList.remove('open'); document.getElementById('editorRightDrawer').classList.remove('open'); }
    function openSettingsScreen() { if (typeof clearAllTouchGhosts === 'function') clearAllTouchGhosts(); updateAccountLabels(); document.getElementById('homeScreen').classList.remove('active'); document.getElementById('settingsScreen').classList.add('active'); }
    function closeSettingsScreen() { document.getElementById('settingsScreen').classList.remove('active'); document.getElementById('homeScreen').classList.add('active'); }
    function toggleProjectFirebase(checked) { if (!currentProject) return; const fb = currentProject.firebase || appPrefs.defaultFirebase; if (!fb || !fb.apiKey || !fb.projectId) { showToast('أضف بيانات Firebase أولاً'); closeAllDrawers(); openFirebaseModal(); return; } currentProject.firebase = { ...fb, enabled: checked }; autoSaveCurrent(); refreshCodeFileSelector(); renderEditorConfigMenu(); showToast(checked ? 'تم تفعيل Firebase 🔥✅' : 'تم إيقاف Firebase'); }

    function renderEditorConfigMenu() {
      if (!currentProject) return;
      const body = document.getElementById('editorDrawerContent'), acc = appPrefs.account, fb = (currentProject.firebase && currentProject.firebase.apiKey) ? currentProject.firebase : (appPrefs.defaultFirebase || {}), hasFbConfig = !!(fb.apiKey && fb.projectId), isFbEnabled = !!(currentProject.firebase && currentProject.firebase.enabled && hasFbConfig);
      const adsOk = isValidAdsensePubId(currentProject.adsensePubId || acc.pubId);
      body.innerHTML = `<div class="drawer-sec-title">مدراء المشروع</div>
        <div class="sw-menu-row" onclick="closeAllDrawers(); openExtractDialog(currentProject.id);"><div class="sw-menu-ico">📦</div><div class="sw-menu-txt"><strong>استخراج المشروع</strong><span>Android Studio • APK • AAB</span></div><span class="sw-menu-arrow">‹</span></div>
        <div class="sw-menu-row" onclick="closeAllDrawers(); openImageManagerScreen();"><div class="sw-menu-ico">🖼️</div><div class="sw-menu-txt"><strong>Image Manager • مدير الصور والوسائط</strong><span>استيراد وعرض الصور والوسائط (${(currentProject.assets||[]).length})</span></div><span class="sw-menu-arrow">‹</span></div>
        <div class="sw-menu-row" onclick="renderDrawerFilesView()"><div class="sw-menu-ico">📄</div><div class="sw-menu-txt"><strong>مدير ملفات الويب والأكواد</strong><span>HTML, CSS, JS (${(currentProject.files||[]).length + 1})</span></div><span class="sw-menu-arrow">‹</span></div>
        <div class="sw-menu-row" onclick="closeAllDrawers(); openAdsenseAccountModal();"><div class="sw-menu-ico">📢</div><div class="sw-menu-txt"><strong>حساب Google والإعلانات</strong><span>${acc.loggedIn ? escapeHtml(acc.email) + (adsOk ? ' • AdSense ✅' : '') : 'تسجيل الدخول'}</span></div><span class="sw-menu-arrow">‹</span></div>
        <div class="sw-menu-row" onclick="closeAllDrawers(); openFirebaseModal();"><div class="sw-menu-ico">🔥</div><div class="sw-menu-txt"><strong>مدير خدمة Firebase</strong><span>${hasFbConfig ? (isFbEnabled ? 'متصل (' + escapeHtml(fb.projectId) + ') ✅' : 'جاهز للتفعيل') : 'ربط google-services.json'}</span></div>${hasFbConfig ? `<label class="sw-switch-toggle" onclick="event.stopPropagation()"><input type="checkbox" ${isFbEnabled ? 'checked' : ''} onchange="toggleProjectFirebase(this.checked)"><span class="sw-switch-slider"></span></label>` : `<span class="sw-menu-arrow">‹</span>`}</div>
        <div class="sw-menu-row"><div class="sw-menu-ico">📐</div><div class="sw-menu-txt"><strong>إظهار حدود الحاويات</strong><span>الخطوط الإرشادية أثناء التصميم</span></div><label class="sw-switch-toggle" onclick="event.stopPropagation()"><input type="checkbox" ${appPrefs.showGuides ? 'checked' : ''} onchange="toggleGuides()"><span class="sw-switch-slider"></span></label></div>
        <div class="sw-menu-row" onclick="closeAllDrawers(); openPageSettingsModal();"><div class="sw-menu-ico">⚙️</div><div class="sw-menu-txt"><strong>إعدادات الصفحة الحالية</strong><span>العنوان، الخلفية، الحواف</span></div><span class="sw-menu-arrow">‹</span></div>
        <div class="sw-menu-row" onclick="closeAllDrawers(); openBuildAndroidModal('APK');"><div class="sw-menu-ico">🔨</div><div class="sw-menu-txt"><strong>بناء تطبيق أندرويد (APK / AAB)</strong><span>إنشاء ملف APK أو AAB حقيقي وموقّع</span></div><span class="sw-menu-arrow">‹</span></div>
        <div class="sw-menu-row" onclick="closeAllDrawers(); openExportZipModal();"><div class="sw-menu-ico">📁</div><div class="sw-menu-txt"><strong>حفظ وتصدير إلى مجلد SW</strong><span>/Download/SW/ أو ZIP</span></div><span class="sw-menu-arrow">‹</span></div>
        <div class="sw-menu-row" onclick="closeAllDrawers(); clearCanvas();"><div class="sw-menu-ico" style="color:var(--sw-danger);">🗑️</div><div class="sw-menu-txt"><strong style="color:#fca5a5;">مسح جميع عناصر الصفحة</strong><span>تفريغ التصميم الحالي</span></div><span class="sw-menu-arrow">‹</span></div>`;
    }

    async function handleDirectAssetsInput(inputEl) {
      const files = Array.from(inputEl.files || []); if (!files.length || !currentProject) return;
      currentProject.assets = currentProject.assets || [];
      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        await new Promise((resolve) => {
          const reader = new FileReader();
          reader.onload = () => {
            const dataUrl = reader.result || '', mime = file.type || guessMime(file.name), item = { id: 'as_' + Date.now() + '_' + Math.random().toString(36).slice(2, 5), name: file.name, path: 'assets/' + file.name, mime, dataUrl };
            const ex = currentProject.assets.findIndex(a => a.name === file.name); if (ex >= 0) currentProject.assets[ex] = item; else currentProject.assets.push(item);
            resolve();
          };
          reader.onerror = () => resolve();
          reader.readAsDataURL(file);
        });
      }
      await dbSaveProject(currentProject);
      renderImageManagerGrid();
      showToast('تم استيراد ' + files.length + ' ملف بنجاح ✅');
      inputEl.value = '';
    }

    function formatAssetShortName(name) {
      const base = String(name || 'image').split('/').pop().replace(/\.[^.]+$/, '');
      return base || 'image';
    }

    let _imActiveTab = 'project';
    let _imDeleteMode = false;
    let _imSelectedIds = new Set();

    function openImageManagerScreen() {
      if (!currentProject) return;
      _imDeleteMode = false;
      _imSelectedIds = new Set();
      document.getElementById('editorScreen').classList.remove('active');
      document.getElementById('imageManagerScreen').classList.add('active');
      switchImageManagerTab('project');
    }

    function closeImageManagerScreen() {
      _imDeleteMode = false;
      _imSelectedIds = new Set();
      document.getElementById('imageManagerScreen').classList.remove('active');
      if (currentProject) document.getElementById('editorScreen').classList.add('active');
      else document.getElementById('homeScreen').classList.add('active');
    }

    function switchImageManagerTab(tab) {
      _imActiveTab = tab === 'collection' ? 'collection' : 'project';
      _imDeleteMode = false;
      _imSelectedIds = new Set();
      document.querySelectorAll('#imageManagerScreen .sw-im-tab').forEach(b => {
        b.classList.toggle('active', b.dataset.imtab === _imActiveTab);
      });
      renderImageManagerGrid();
    }

    function toggleImageManagerDeleteMode(force) {
      _imDeleteMode = typeof force === 'boolean' ? force : !_imDeleteMode;
      if (!_imDeleteMode) _imSelectedIds = new Set();
      renderImageManagerGrid();
    }

    function openImageManagerImportAction() {
      openModal('استيراد وسائط إلى المشروع', `
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:10px;">
          <button type="button" class="sw-btn primary" style="padding:11px;" onclick="closeModal(); window.SketchWebBridge.pickFile('image')">🖼️ صور متعددة</button>
          <button type="button" class="sw-btn primary" style="padding:11px;" onclick="closeModal(); window.SketchWebBridge.pickFile('audio')">🎵 صوتيات</button>
          <button type="button" class="sw-btn primary" style="padding:11px;" onclick="closeModal(); window.SketchWebBridge.pickFile('video')">🎬 فيديو</button>
          <button type="button" class="sw-btn" style="padding:11px;" onclick="closeModal(); window.SketchWebBridge.pickFile('asset')">📂 أي ملفات</button>
        </div>
        <button type="button" class="sw-btn" style="width:100%;" onclick="closeModal(); addAssetByUrlModal()">🔗 إضافة عبر رابط URL</button>
      `, false, true);
    }

    function renderImageManagerGrid() {
      const grid = document.getElementById('imgMgrGrid');
      const delBar = document.getElementById('imDeleteBar');
      const delBtn = document.getElementById('imDeleteToggleBtn');
      const delCnt = document.getElementById('imDeleteCount');
      if (!grid) return;

      if (delBar) delBar.classList.toggle('open', _imDeleteMode);
      if (delBtn) delBtn.classList.toggle('active-state', _imDeleteMode);
      if (delCnt) delCnt.textContent = _imSelectedIds.size ? `تم تحديد ${_imSelectedIds.size} عنصر للحذف` : 'اضغط على الصور لتحديدها للحذف';

      const list = _imActiveTab === 'collection'
        ? (appPrefs.imageCollection || [])
        : (currentProject?.assets || []);

      if (!list.length) {
        grid.innerHTML = `<div style="grid-column:1/-1;text-align:center;color:var(--sw-muted);padding:48px 18px;font-size:0.88rem;line-height:1.7;">
          ${_imActiveTab === 'collection'
            ? 'مجموعتك فارغة حالياً ✨<br>اضغط على أي صورة في تبويب This project لحفظها في My collection'
            : 'لا توجد صور في هذا المشروع بعد 🖼️<br>اضغط زر ＋ بالأسفل لاستيراد الصور'}
        </div>`;
        return;
      }

      grid.innerHTML = list.map(a => {
        const isImg = (a.mime || '').startsWith('image/');
        const isAud = (a.mime || '').startsWith('audio/');
        const isVid = (a.mime || '').startsWith('video/');
        const shortName = formatAssetShortName(a.name);
        const isSel = _imDeleteMode && _imSelectedIds.has(a.id);
        const mediaHtml = isImg
          ? `<img src="${a.dataUrl}" class="sw-im-card-img" loading="lazy" decoding="async" alt="${escapeAttr(shortName)}">`
          : `<div class="sw-im-card-fallback">${isVid ? '🎬' : isAud ? '🎵' : (a.name.endsWith('.json') ? '🌀' : '📄')}</div>`;
        return `<div class="sw-im-card${isSel ? ' del-selected' : ''}" onclick="handleImageManagerCardClick('${escapeJs(a.id)}', ${_imActiveTab === 'collection'})">
          ${mediaHtml}
          <div class="sw-im-card-name">${escapeHtml(shortName)}</div>
          ${_imDeleteMode ? `<span class="sw-im-check-badge">${isSel ? '✓' : ''}</span>` : ''}
        </div>`;
      }).join('');
    }

    function handleImageManagerCardClick(assetId, isCollection) {
      if (_imDeleteMode) {
        if (_imSelectedIds.has(assetId)) _imSelectedIds.delete(assetId);
        else _imSelectedIds.add(assetId);
        renderImageManagerGrid();
        return;
      }
      const list = isCollection ? (appPrefs.imageCollection || []) : (currentProject?.assets || []);
      const asset = list.find(x => x.id === assetId);
      if (!asset) return;
      const shortName = formatAssetShortName(asset.name);
      const isImg = (asset.mime || '').startsWith('image/');
      openModal(shortName, `
        ${isImg ? `<div style="text-align:center;margin-bottom:12px;"><img src="${asset.dataUrl}" style="max-width:100%;max-height:220px;border-radius:12px;object-fit:contain;background:#000;" alt="${escapeAttr(shortName)}"></div>` : ''}
        <div style="font-size:0.78rem;color:var(--sw-muted);margin-bottom:12px;direction:ltr;text-align:center;">${escapeHtml(asset.path || asset.name)}</div>
        <div style="display:flex;flex-direction:column;gap:8px;">
          ${isCollection
            ? `<button type="button" class="sw-btn primary" style="padding:10px;" onclick="copyCollectionAssetToProject('${escapeJs(asset.id)}')">➕ إضافة إلى هذا المشروع</button>`
            : `<button type="button" class="sw-btn primary" style="padding:10px;" onclick="closeModal(); closeImageManagerScreen(); insertAssetToCanvas('${escapeJs(asset.id)}')">🖼️ إدراج في شاشة التصميم</button>
               <button type="button" class="sw-btn" style="padding:10px;" onclick="saveAssetToMyCollection('${escapeJs(asset.id)}')">⭐ حفظ في My collection</button>`}
          <button type="button" class="sw-btn danger" style="padding:10px;" onclick="deleteSingleManagerAsset('${escapeJs(asset.id)}', ${isCollection})">🗑️ حذف</button>
        </div>
      `, false, true);
    }

    function saveAssetToMyCollection(assetId) {
      const a = (currentProject?.assets || []).find(x => x.id === assetId);
      if (!a) return;
      appPrefs.imageCollection = Array.isArray(appPrefs.imageCollection) ? appPrefs.imageCollection : [];
      if (appPrefs.imageCollection.length >= 40) {
        showToast('المجموعة ممتلئة (الحد 40 صورة)');
        return;
      }
      if (!appPrefs.imageCollection.some(x => x.name === a.name)) {
        appPrefs.imageCollection.push({ ...a, id: 'col_' + Date.now() + '_' + Math.random().toString(36).slice(2, 5) });
        saveAppPrefs();
      }
      closeModal();
      showToast('تم الحفظ في My collection ⭐');
    }

    function copyCollectionAssetToProject(colId) {
      if (!currentProject) return;
      const a = (appPrefs.imageCollection || []).find(x => x.id === colId);
      if (!a) return;
      currentProject.assets = currentProject.assets || [];
      const item = { ...a, id: 'as_' + Date.now() + '_' + Math.random().toString(36).slice(2, 5), path: 'assets/' + a.name };
      const ex = currentProject.assets.findIndex(x => x.name === a.name);
      if (ex >= 0) currentProject.assets[ex] = item; else currentProject.assets.push(item);
      autoSaveCurrent();
      closeModal();
      switchImageManagerTab('project');
      showToast(`تمت إضافة "${formatAssetShortName(a.name)}" للمشروع ✅`);
    }

    function deleteSingleManagerAsset(assetId, isCollection) {
      if (isCollection) {
        appPrefs.imageCollection = (appPrefs.imageCollection || []).filter(x => x.id !== assetId);
        saveAppPrefs();
      } else if (currentProject) {
        currentProject.assets = (currentProject.assets || []).filter(x => x.id !== assetId);
        autoSaveCurrent();
      }
      closeModal();
      renderImageManagerGrid();
      showToast('تم الحذف 🗑️');
    }

    function confirmDeleteSelectedImages() {
      if (!_imSelectedIds.size) { toggleImageManagerDeleteMode(false); return; }
      const ids = new Set(_imSelectedIds);
      if (_imActiveTab === 'collection') {
        appPrefs.imageCollection = (appPrefs.imageCollection || []).filter(x => !ids.has(x.id));
        saveAppPrefs();
      } else if (currentProject) {
        currentProject.assets = (currentProject.assets || []).filter(x => !ids.has(x.id));
        autoSaveCurrent();
      }
      _imDeleteMode = false;
      _imSelectedIds = new Set();
      renderImageManagerGrid();
      showToast(`تم حذف ${ids.size} عنصر 🗑️`);
    }

    function renderDrawerAssetsView() {
      closeAllDrawers();
      openImageManagerScreen();
    }

    function renderDrawerFilesView() {
      const body = document.getElementById('editorDrawerContent'), files = currentProject.files || [];
      body.innerHTML = `<button class="sw-btn" style="width:100%; margin-bottom:10px; justify-content:flex-start;" onclick="renderEditorConfigMenu()">→ رجوع لقائمة الإعدادات</button><div style="display:flex; gap:6px; margin-bottom:10px;"><button class="sw-btn primary" style="flex:1;" onclick="createNewProjectFile()">➕ ملف جديد</button><button class="sw-btn" style="flex:1;" onclick="window.SketchWebBridge.pickFile('webfile')">📥 استيراد ملف</button></div><div style="display:flex; flex-direction:column; gap:6px;"><div class="file-row"><span>📄 index.html (الرئيسية)</span><button class="sw-btn" onclick="openFileInCodeTab('index.html')">تعديل</button></div>${files.map((f, i) => `<div class="file-row"><span style="overflow:hidden;text-overflow:ellipsis;">📄 ${escapeHtml(f.name)}</span><div style="display:flex;gap:4px;"><button class="sw-btn" onclick="openFileInCodeTab('${escapeAttr(f.name)}')">تعديل</button><button class="sw-btn danger" onclick="deleteProjectFile(${i})">🗑️</button></div></div>`).join('')}</div>`;
    }

    const ADSENSE_UNIT_TYPES = [
      { type: 'DISPLAY', ar: 'إعلان صوري (Display)', ico: '🖼️', placeholder: 'مثال: 6416328860' },
      { type: 'FEED', ar: 'إعلان ضمن الخلاصة (In-feed)', ico: '📰', placeholder: 'مثال: 8425534209' },
      { type: 'ARTICLE', ar: 'إعلان داخل المقالة (In-article)', ico: '📄', placeholder: 'مثال: 5090804759' },
      { type: 'MATCHED_CONTENT', ar: 'إعلانات متعددة (Multiplex)', ico: '💠', placeholder: 'مثال: 4249476316' }
    ];

    function normalizeAdUnitType(raw) {
      const t = String(raw || '').toUpperCase();
      if (t.includes('ARTICLE')) return 'ARTICLE';
      if (t.includes('FEED')) return 'FEED';
      if (t.includes('MATCHED') || t.includes('MULTIPLEX') || t.includes('AUTORELAXED')) return 'MATCHED_CONTENT';
      return 'DISPLAY';
    }

    function buildAdsenseAutoScript(pubId) {
      const norm = normalizeAdsensePubId(pubId);
      if (!norm) return '';
      return `<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${norm}" crossorigin="anonymous"><\/script>`;
    }

    function buildSingleAdUnitSnippet(pubId, unit) {
      const norm = normalizeAdsensePubId(pubId);
      const slot = extractAdsenseSlotId(unit?.slotId || '') || String(unit?.slotId || '').trim();
      if (!norm || !slot) return '';
      const type = normalizeAdUnitType(unit?.type);
      const label = unit?.displayName || (ADSENSE_UNIT_TYPES.find(x => x.type === type)?.ar || type);
      if (type === 'ARTICLE') {
        return `<!-- ${label} -->\n<ins class="adsbygoogle" style="display:block; text-align:center;" data-ad-layout="in-article" data-ad-format="fluid" data-ad-client="${norm}" data-ad-slot="${slot}"></ins>\n<script>(adsbygoogle = window.adsbygoogle || []).push({});<\/script>`;
      }
      if (type === 'FEED') {
        const lKey = (unit?.layoutKey || '').trim();
        return `<!-- ${label} -->\n<ins class="adsbygoogle" style="display:block" data-ad-format="fluid"${lKey ? ` data-ad-layout-key="${lKey}"` : ''} data-ad-client="${norm}" data-ad-slot="${slot}"></ins>\n<script>(adsbygoogle = window.adsbygoogle || []).push({});<\/script>`;
      }
      if (type === 'MATCHED_CONTENT') {
        return `<!-- ${label} -->\n<ins class="adsbygoogle" style="display:block" data-ad-format="autorelaxed" data-ad-client="${norm}" data-ad-slot="${slot}"></ins>\n<script>(adsbygoogle = window.adsbygoogle || []).push({});<\/script>`;
      }
      return `<!-- ${label} -->\n<ins class="adsbygoogle" style="display:block" data-ad-client="${norm}" data-ad-slot="${slot}" data-ad-format="auto" data-full-width-responsive="true"></ins>\n<script>(adsbygoogle = window.adsbygoogle || []).push({});<\/script>`;
    }

    function buildAllAdsenseCombinedCode(pubId, units) {
      const head = buildAdsenseAutoScript(pubId);
      if (!head) return '';
      const activeUnits = (units || []).filter(u => u && u.enabled !== false && String(u.slotId || '').trim());
      if (!activeUnits.length) return head;
      return [head, ...activeUnits.map(u => buildSingleAdUnitSnippet(pubId, u)).filter(Boolean)].join('\n\n');
    }

    function getNormalizedAccountAdUnits() {
      const saved = Array.isArray(appPrefs.account?.adUnits) ? appPrefs.account.adUnits : [];
      const byType = {};
      saved.forEach(u => {
        if (!u) return;
        const tp = normalizeAdUnitType(u.type);
        if (!byType[tp]) byType[tp] = { ...u, type: tp, enabled: u.enabled !== false };
      });
      return ADSENSE_UNIT_TYPES.map(def => {
        const ex = byType[def.type];
        return {
          type: def.type,
          displayName: ex?.displayName || def.ar,
          slotId: ex?.slotId || '',
          layoutKey: ex?.layoutKey || '',
          enabled: ex ? ex.enabled !== false : true
        };
      });
    }

    function readAdUnitsFromModalInputs() {
      return ADSENSE_UNIT_TYPES.map(def => {
        const slotEl = document.getElementById('adUnitSlot_' + def.type);
        const chkEl = document.getElementById('adUnitChk_' + def.type);
        const keyEl = document.getElementById('adUnitKey_' + def.type);
        const rawSlot = (slotEl?.value || '').trim();
        const slotId = extractAdsenseSlotId(rawSlot) || rawSlot;
        return {
          type: def.type,
          displayName: def.ar,
          slotId,
          layoutKey: (keyEl?.value || '').trim(),
          enabled: chkEl ? !!chkEl.checked : true
        };
      });
    }

    function parsePastedAdsenseUnitSnippet() {
      const box = document.getElementById('adsPasteSnippetArea');
      const raw = (box?.value || '').trim();
      if (!raw) return showToast('الصق كود وحدة AdSense أو الرقم التعريفي أولاً');
      const pub = normalizeAdsensePubId(raw);
      const slot = extractAdsenseSlotId(raw);
      if (pub) {
        const pubInp = document.getElementById('accPubInput');
        if (pubInp) pubInp.value = pub;
      }
      if (!slot) {
        updateAdsenseModalPreview();
        return showToast(pub ? 'تم استخراج معرّف الناشر ✅' : '⚠️ لم يتم العثور على data-ad-slot داخل الكود');
      }
      let detectedType = 'DISPLAY';
      if (/in-article/i.test(raw)) detectedType = 'ARTICLE';
      else if (/autorelaxed/i.test(raw)) detectedType = 'MATCHED_CONTENT';
      else if (/layout-key|fluid/i.test(raw)) detectedType = 'FEED';
      const layoutKeyMatch = raw.match(/data-ad-layout-key\s*=\s*["']([^"']+)["']/i);
      const slotEl = document.getElementById('adUnitSlot_' + detectedType);
      const chkEl = document.getElementById('adUnitChk_' + detectedType);
      const keyEl = document.getElementById('adUnitKey_' + detectedType);
      if (slotEl) slotEl.value = slot;
      if (chkEl) chkEl.checked = true;
      if (keyEl && layoutKeyMatch) keyEl.value = layoutKeyMatch[1];
      if (box) box.value = '';
      updateAdsenseModalPreview();
      const def = ADSENSE_UNIT_TYPES.find(x => x.type === detectedType);
      showToast(`تمت إضافة ${def?.ar || detectedType} (${slot}) ✅`);
    }

    function openAdsenseAccountModal() {
      const acc = appPrefs.account || {};
      const normPub = normalizeAdsensePubId(acc.pubId);
      const validPub = Boolean(normPub);
      const isManual = Boolean(acc.manualMode);
      const units = getNormalizedAccountAdUnits();
      const projList = (projectsList || []);
      const projectsPickerHtml = projList.length
        ? `<div id="adsProjPickerWrap" style="background:var(--sw-bg); border:1px solid var(--sw-border); border-radius:10px; padding:8px; display:${isManual ? 'none' : 'flex'}; flex-direction:column; gap:6px;">
            <div style="font-size:0.76rem; color:var(--sw-accent); font-weight:bold;">المشاريع المراد دمج جميع الإعلانات فيها تلقائياً:</div>
            ${projList.map(p => {
              const checked = currentProject ? (p.id === currentProject.id || p.adsEnabled) : (p.adsEnabled || !p.adsManualOnly);
              return `<label style="display:flex; align-items:center; gap:8px; font-size:0.8rem; cursor:pointer; padding:4px 2px;">
                <input type="checkbox" class="ads-target-proj-chk" value="${escapeAttr(p.id)}" ${checked ? 'checked' : ''}>
                <span style="flex:1; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">${escapeHtml(p.name)}</span>
                <span style="font-size:0.68rem; color:var(--sw-muted);">${p.adsEnabled ? 'مفعّل ✅' : 'غير مفعّل'}</span>
              </label>`;
            }).join('')}
          </div>`
        : `<div style="font-size:0.74rem; color:var(--sw-muted);">سيتم تطبيق جميع الإعلانات تلقائياً على أي مشروع جديد تنشئه.</div>`;

      const unitsFormHtml = units.map(u => {
        const def = ADSENSE_UNIT_TYPES.find(x => x.type === u.type) || ADSENSE_UNIT_TYPES[0];
        return `<div class="sw-ad-unit-card">
          <div class="sw-ad-unit-head">
            <label style="display:flex;align-items:center;gap:6px;cursor:pointer;font-weight:700;color:var(--sw-text);">
              <input type="checkbox" id="adUnitChk_${def.type}" ${u.enabled !== false ? 'checked' : ''} onchange="updateAdsenseModalPreview()">
              <span>${def.ico} ${def.ar}</span>
            </label>
            <span style="font-size:0.66rem;color:var(--sw-muted);">${u.slotId ? 'مربوط ✅' : 'اختياري'}</span>
          </div>
          <input id="adUnitSlot_${def.type}" class="sw-input" style="margin:0;direction:ltr;font-size:0.78rem;" value="${escapeAttr(u.slotId || '')}" placeholder="${def.placeholder}" oninput="updateAdsenseModalPreview()">
          ${def.type === 'FEED' ? `<input id="adUnitKey_FEED" class="sw-input" style="margin:0;direction:ltr;font-size:0.72rem;" value="${escapeAttr(u.layoutKey || '')}" placeholder="data-ad-layout-key (اختياري مثال: -fb+5w+4e-db+86)" oninput="updateAdsenseModalPreview()">` : ''}
        </div>`;
      }).join('');

      openModal('حساب Google وإعلانات AdSense', `<div style="display:flex; flex-direction:column; gap:10px; padding-bottom:6px;">
        ${acc.loggedIn ? `<div style="background:var(--sw-surface-2); border:1px solid var(--sw-accent); border-radius:10px; padding:10px; font-size:0.84rem;">✅ مسجل الدخول فعلياً بحساب Google:<br><b>${escapeHtml(acc.email)}</b></div>` : `<div style="background:var(--sw-bg); border:1px solid var(--sw-border); border-radius:10px; padding:10px; font-size:0.8rem; color:var(--sw-muted);">سجّل دخولك بحساب Google الرسمي لمزامنة مشاريعك وبيانات Firebase و AdSense.</div>`}
        <button class="google-btn" onclick="startGoogleLogin()"><span style="font-size:1.1rem; font-weight:900; color:#4285f4;">G</span><span>${acc.loggedIn ? 'تبديل حساب Google' : 'تسجيل الدخول باستخدام Google'}</span></button>
        <div style="border-top:1px solid var(--sw-border); margin:2px 0;"></div>

        <div style="display:flex; justify-content:space-between; align-items:center;">
          <label style="font-size:0.78rem; color:var(--sw-muted);">معرّف ناشر Google AdSense:</label>
          <span id="accPubBadge" style="font-size:0.7rem; padding:2px 8px; border-radius:99px; background:${validPub ? 'rgba(16,185,129,0.2);color:#6ee7b7;' : 'rgba(245,158,11,0.18);color:#fcd34d;'}">${validPub ? 'صالح ومفعّل ✅' : 'غير مضبوط'}</span>
        </div>
        <input id="accPubInput" class="sw-input" value="${escapeAttr(normPub || acc.pubId || '')}" placeholder="pub-7215240692306003 أو ca-pub-..." style="direction:ltr;" oninput="updateAdsenseModalPreview()">
        <div id="accPubHint" style="font-size:0.71rem; color:var(--sw-muted); line-height:1.45;">
          يقبل جميع الصيغ: <code dir="ltr">pub-7215240692306003</code> أو <code dir="ltr">ca-pub-...</code> أو الأرقام فقط.
        </div>

        <div style="display:flex; gap:6px; flex-wrap:wrap;">
          <button type="button" class="sw-btn primary" style="flex:1; font-size:0.76rem; padding:8px;" onclick="fetchAdsenseFromGoogleAccount()">🔄 جلب من حساب AdSense</button>
          <a href="https://adsense.google.com/adsense/u/0/pub/ads/overview" target="_blank" class="sw-btn" style="text-decoration:none; font-size:0.75rem; padding:8px;">🌐 فتح وحدات AdSense</a>
        </div>
        <div id="adsApiStatusBox" style="font-size:0.73rem; color:var(--sw-accent); display:none; line-height:1.5; background:rgba(245,158,11,0.1); border:1px solid rgba(245,158,11,0.3); border-radius:8px; padding:8px;"></div>

        <div style="display:flex; flex-direction:column; gap:7px;">
          <div style="font-size:0.78rem; color:var(--sw-accent); font-weight:bold;">🎯 جميع الوحدات الإعلانية للدمج التلقائي (4 أنواع):</div>
          ${unitsFormHtml}
          <div class="sw-ad-unit-card" style="border-style:dashed;">
            <div style="font-size:0.72rem; color:var(--sw-muted);">📋 لصق سريع لكود &lt;ins&gt; من لوحة AdSense (يكتشف النوع والرقم تلقائياً):</div>
            <div style="display:flex; gap:6px;">
              <input id="adsPasteSnippetArea" class="sw-input" style="margin:0;direction:ltr;font-size:0.74rem;" placeholder='<ins class="adsbygoogle" data-ad-slot="...">'>
              <button type="button" class="sw-btn primary" style="white-space:nowrap;" onclick="parsePastedAdsenseUnitSnippet()">استخراج</button>
            </div>
          </div>
        </div>

        <div id="adsGeneratedPreviewWrap" style="display:${validPub ? 'flex' : 'none'}; flex-direction:column; gap:6px; background:#0d1117; border:1px solid var(--sw-border); border-radius:10px; padding:9px;">
          <div style="display:flex; justify-content:space-between; align-items:center;">
            <span style="font-size:0.74rem; color:#6ee7b7; font-weight:bold;">⚡ جميع أكواد الإعلانات الجاهزة للدمج:</span>
            <button type="button" class="sw-btn" style="padding:3px 8px; font-size:0.7rem;" onclick="copyGeneratedAdsenseCode()">📋 نسخ الكل</button>
          </div>
          <pre id="adsGeneratedCodePre" style="margin:0; font-family:monospace; font-size:0.66rem; color:#93c5fd; white-space:pre-wrap; word-break:break-all; direction:ltr; background:#11161f; padding:7px; border-radius:6px; max-height:160px; overflow-y:auto;">${escapeHtml(buildAllAdsenseCombinedCode(normPub, units))}</pre>
          <div id="adsUnitsSummary" style="font-size:0.71rem; color:var(--sw-muted);">
            سيتم دمج سكربت AdSense + جميع الوحدات المفعّلة أعلاه (صورية، ضمن الخلاصة، داخل المقالة، متعددة) تلقائياً في مشاريعك.
          </div>
        </div>

        <div style="background:var(--sw-bg); border:1px solid var(--sw-border); border-radius:10px; padding:9px; display:flex; flex-direction:column; gap:7px;">
          <div style="font-size:0.76rem; color:var(--sw-accent); font-weight:bold;">طريقة دمج أكواد الإعلانات:</div>
          <label style="display:flex; align-items:center; gap:8px; font-size:0.8rem; cursor:pointer;">
            <input type="radio" name="adsMergeMode" id="adsModeAuto" value="auto" ${!isManual ? 'checked' : ''} onchange="onAdsMergeModeChanged()">
            <span>⚡ دمج تلقائي لجميع الإعلانات في المشاريع المحددة</span>
          </label>
          <label style="display:flex; align-items:center; gap:8px; font-size:0.8rem; cursor:pointer;">
            <input type="radio" name="adsMergeMode" id="adsModeManual" value="manual" ${isManual ? 'checked' : ''} onchange="onAdsMergeModeChanged()">
            <span>✋ إضافة يدوية فقط (عدم الدمج تلقائياً)</span>
          </label>
        </div>

        ${projectsPickerHtml}

        <div style="display:flex; gap:8px; margin-top:6px; padding-bottom:8px;">
          <button type="button" class="sw-btn primary" style="flex:1; padding:11px;" onclick="saveAdsensePrefs()">💾 حفظ ودمج جميع الإعلانات</button>
          ${acc.loggedIn ? `<button type="button" class="sw-btn danger" style="padding:11px 12px;" onclick="logoutAccount()">فصل الحساب</button>` : ''}
        </div>
      </div>`, true);
    }

    function onAdsMergeModeChanged() {
      const isManual = !!document.getElementById('adsModeManual')?.checked;
      const wrap = document.getElementById('adsProjPickerWrap');
      if (wrap) wrap.style.display = isManual ? 'none' : 'flex';
    }

    function updateAdsenseModalPreview() {
      const raw = document.getElementById('accPubInput')?.value || '';
      const norm = normalizeAdsensePubId(raw);
      const badge = document.getElementById('accPubBadge');
      const hint = document.getElementById('accPubHint');
      const wrap = document.getElementById('adsGeneratedPreviewWrap');
      const pre = document.getElementById('adsGeneratedCodePre');
      const sumEl = document.getElementById('adsUnitsSummary');
      const units = readAdUnitsFromModalInputs();
      const activeCount = units.filter(u => u.enabled && u.slotId).length;
      if (badge) {
        badge.textContent = norm ? 'صالح ومفعّل ✅' : (raw.trim() ? 'تحقق من الصيغة ⚠️' : 'غير مضبوط');
        badge.style.background = norm ? 'rgba(16,185,129,0.2)' : 'rgba(245,158,11,0.18)';
        badge.style.color = norm ? '#6ee7b7' : '#fcd34d';
      }
      if (hint) {
        hint.innerHTML = norm
          ? `✅ المعرّف المعتمد: <b dir="ltr" style="color:#6ee7b7;">${escapeHtml(norm)}</b>`
          : `يقبل جميع الصيغ: <code dir="ltr">pub-7215240692306003</code> أو <code dir="ltr">ca-pub-...</code> أو الأرقام فقط.`;
      }
      if (wrap && pre) {
        if (norm) {
          wrap.style.display = 'flex';
          pre.textContent = buildAllAdsenseCombinedCode(norm, units);
        } else {
          wrap.style.display = 'none';
        }
      }
      if (sumEl) {
        sumEl.textContent = activeCount > 0
          ? `✅ جاهز للدمج التلقائي: سكربت AdSense + ${activeCount} وحدة إعلانية (${units.filter(u => u.enabled && u.slotId).map(u => u.displayName).join(' • ')})`
          : 'أضف أرقام الوحدات الإعلانية أعلاه (صورية، ضمن الخلاصة، داخل المقالة، متعددة) لدمجها جميعاً تلقائياً.';
      }
    }

    function copyGeneratedAdsenseCode() {
      const raw = document.getElementById('accPubInput')?.value || appPrefs.account.pubId || '';
      const units = readAdUnitsFromModalInputs();
      const code = buildAllAdsenseCombinedCode(raw, units);
      if (!code) return showToast('أدخل معرّف ناشر صالح أولاً');
      if (navigator.clipboard) navigator.clipboard.writeText(code).then(() => showToast('تم نسخ جميع أكواد AdSense 📋'));
      else showToast(code);
    }

    function fetchAdsenseFromGoogleAccount() {
      const box = document.getElementById('adsApiStatusBox');
      if (box) { box.style.display = 'block'; box.style.color = 'var(--sw-accent)'; box.textContent = '⏳ جاري الاتصال بحساب Google AdSense لجلب المعرّف وجميع الوحدات الإعلانية...'; }
      if (window.SketchWebBridge && typeof window.SketchWebBridge.fetchGoogleAdsenseUnits === 'function') {
        window.SketchWebBridge.fetchGoogleAdsenseUnits();
      } else {
        window.onNativeAdsenseDataFetched(false, '{}', 'متاح داخل تطبيق Android');
      }
    }

    window.onNativeAdsenseDataFetched = function(ok, dataJson, errMsg) {
      const box = document.getElementById('adsApiStatusBox');
      if (!ok) {
        const cleanErr = /adsense\.googleapis\.com|has not been used in project|SERVICE_DISABLED/i.test(String(errMsg || ''))
          ? 'خدمة AdSense API غير مفعّلة في خادم Google Cloud. أدخل أرقام وحداتك الإعلانية (صورية، ضمن الخلاصة، داخل المقالة، متعددة) في الخانات بالأسفل أو الصق كودها، وسيتم دمجها جميعاً تلقائياً في مشاريعك ✅'
          : (errMsg || 'تعذر الجلب التلقائي من AdSense API — يمكنك إدخال الوحدات الإعلانية مباشرة بالأسفل وسيتم دمجها تلقائياً.');
        if (box) {
          box.style.display = 'block';
          box.style.color = '#fcd34d';
          box.textContent = 'ℹ️ ' + cleanErr;
        }
        return;
      }
      try {
        const parsed = JSON.parse(dataJson || '{}');
        const norm = normalizeAdsensePubId(parsed.publisherId || '');
        const units = Array.isArray(parsed.adUnits) ? parsed.adUnits : [];
        if (norm) {
          const inp = document.getElementById('accPubInput');
          if (inp) inp.value = norm;
          appPrefs.account.pubId = norm;
          appPrefs.account.adUnits = units.map(u => ({
            type: normalizeAdUnitType(u.type),
            displayName: u.displayName || 'وحدة إعلانية',
            slotId: String(u.slotId || ''),
            layoutKey: u.layoutKey || '',
            enabled: true
          }));
          // تعبئة حقول الوحدات الأربعة مباشرة في الديالوك
          appPrefs.account.adUnits.forEach(u => {
            const slotEl = document.getElementById('adUnitSlot_' + u.type);
            const chkEl = document.getElementById('adUnitChk_' + u.type);
            if (slotEl && u.slotId) slotEl.value = u.slotId;
            if (chkEl) chkEl.checked = true;
          });
          saveAppPrefs();
          updateAdsenseModalPreview();
          if (box) { box.style.display = 'block'; box.style.color = '#6ee7b7'; box.textContent = `✅ تم جلب معرّف الناشر (${norm}) و ${units.length} وحدة إعلانية من حسابك وتعبئتها تلقائياً!`; }
          showToast(`تم جلب ${units.length} وحدة إعلانية من AdSense ✅`);
        } else {
          if (box) { box.style.display = 'block'; box.style.color = '#fcd34d'; box.textContent = 'لم يتم العثور على معرّف ناشر نشط في هذا الحساب.'; }
        }
      } catch (_) {}
    };

    window.onGoogleAccountPicked = function(email) { if (email) selectGoogleAccount(email, email.split('@')[0]); };
    function saveAdsensePrefs() {
      const rawInput = (document.getElementById('accPubInput')?.value || '').trim();
      const normPub = normalizeAdsensePubId(rawInput);
      const extractedSlot = extractAdsenseSlotId(rawInput);
      const isManual = !!document.getElementById('adsModeManual')?.checked;
      const autoAds = !isManual && Boolean(normPub);

      if (rawInput && !normPub) {
        showToast('⚠️ معرّف الناشر غير صالح — أدخل صيغة pub- متبوعاً بـ 16 رقماً أو ca-pub-...');
        return;
      }
      if (!isManual && !normPub) {
        showToast('⚠️ أدخل معرّف ناشر AdSense أولاً (مثال: pub-7215240692306003)');
        return;
      }

      const collectedUnits = readAdUnitsFromModalInputs();
      if (extractedSlot && !collectedUnits.some(u => u.slotId === extractedSlot)) {
        const disp = collectedUnits.find(u => u.type === 'DISPLAY');
        if (disp && !disp.slotId) disp.slotId = extractedSlot;
      }
      const activeUnits = collectedUnits.filter(u => u.slotId);

      appPrefs.account.pubId = normPub;
      appPrefs.account.autoAds = autoAds;
      appPrefs.account.manualMode = isManual;
      appPrefs.account.adUnits = collectedUnits;

      const selectedProjIds = new Set(
        Array.from(document.querySelectorAll('.ads-target-proj-chk:checked')).map(el => el.value)
      );
      const hasCheckboxes = document.querySelectorAll('.ads-target-proj-chk').length > 0;

      let mergedCount = 0;
      (projectsList || []).forEach(p => {
        p.adsensePubId = normPub;
        p.adUnits = JSON.parse(JSON.stringify(collectedUnits));
        if (isManual) {
          p.adsEnabled = false;
          p.adsManualOnly = true;
        } else if (hasCheckboxes) {
          const picked = selectedProjIds.has(p.id);
          p.adsEnabled = picked && Boolean(normPub);
          p.adsManualOnly = !picked;
          if (p.adsEnabled) mergedCount++;
        } else {
          p.adsEnabled = Boolean(normPub);
          p.adsManualOnly = false;
          if (p.adsEnabled) mergedCount++;
        }
        dbSaveProject(p, true);
      });

      if (currentProject) {
        const synced = (projectsList || []).find(p => p.id === currentProject.id);
        currentProject.adsensePubId = normPub;
        currentProject.adUnits = JSON.parse(JSON.stringify(collectedUnits));
        if (synced) {
          currentProject.adsEnabled = synced.adsEnabled;
          currentProject.adsManualOnly = synced.adsManualOnly;
        } else {
          currentProject.adsEnabled = !isManual && Boolean(normPub);
          currentProject.adsManualOnly = isManual;
        }
        autoSaveCurrent();
        renderCanvas();
        if (typeof refreshCodeFileSelector === 'function') refreshCodeFileSelector();
      }

      saveAppPrefs();
      if (window.SketchWebBridge && window.SketchWebBridge.saveAccountSettings) {
        window.SketchWebBridge.saveAccountSettings(normPub, autoAds, serializeFirebaseLibraryForCloud());
      }
      syncBackupToSWFolder();
      updateAccountLabels();
      renderHomeProjects();
      closeModal();
      const unitNote = activeUnits.filter(u => u.enabled).length;
      if (isManual) {
        showToast(`تم حفظ ${normPub} (${unitNote} وحدة) بوضع الإضافة اليدوية ✅`);
      } else {
        showToast(`تم دمج ${normPub} مع ${unitNote} وحدة إعلانية في ${mergedCount} مشروع ✅`);
      }
    }
    function logoutAccount() { appPrefs.account = { loggedIn: false, name: '', email: '', pubId: '', autoAds: false, manualMode: false, adUnits: [] }; saveAppPrefs(); syncBackupToSWFolder(); updateAccountLabels(); closeModal(); showToast('تم فصل الحساب محلياً'); }

    function parseFirebaseConfigText(rawText) {
      try {
        const cleaned = String(rawText || '').trim();
        let json;
        try { json = JSON.parse(cleaned); }
        catch {
          const match = cleaned.match(/\{[\s\S]*\}/);
          if (!match) return null;
          const jsonLike = match[0]
            .replace(/([{,]\s*)([a-zA-Z0-9_]+)\s*:/g, '$1"$2":')
            .replace(/'/g, '"')
            .replace(/,\s*}/g, '}');
          json = JSON.parse(jsonLike);
        }
        if (json.project_info && Array.isArray(json.client)) {
          const pi = json.project_info, cl = json.client[0] || {};
          const apiKey = (cl.api_key && cl.api_key[0]) ? cl.api_key[0].current_key : '';
          const projId = pi.project_id || '';
          return {
            enabled: true,
            displayName: projId,
            apiKey,
            projectId: projId,
            databaseURL: pi.firebase_url || (projId ? `https://${projId}-default-rtdb.firebaseio.com` : ''),
            authDomain: projId ? `${projId}.firebaseapp.com` : '',
            storageBucket: pi.storage_bucket || (projId ? `${projId}.firebasestorage.app` : ''),
            messagingSenderId: pi.project_number || '',
            appId: cl.client_info ? (cl.client_info.mobilesdk_app_id || '') : ''
          };
        }
        if (json.apiKey || json.projectId) {
          return {
            enabled: true,
            displayName: json.displayName || json.projectId || '',
            apiKey: json.apiKey || '',
            authDomain: json.authDomain || (json.projectId ? `${json.projectId}.firebaseapp.com` : ''),
            databaseURL: json.databaseURL || '',
            projectId: json.projectId || '',
            storageBucket: json.storageBucket || '',
            messagingSenderId: json.messagingSenderId || '',
            appId: json.appId || ''
          };
        }
        return null;
      } catch { return null; }
    }

    let _fbTargetProjectId = null;
    let _fbRemoteProjectsCache = [];

    function getFirebaseTargetProject() {
      if (_fbTargetProjectId) {
        const found = (projectsList || []).find(p => p.id === _fbTargetProjectId);
        if (found) return found;
      }
      return currentProject || null;
    }

    function openFirebaseModal(targetProjectId = null) {
      _fbTargetProjectId = targetProjectId || (currentProject ? currentProject.id : null);
      const targetProj = getFirebaseTargetProject();
      const fb = (targetProj && targetProj.firebase && (targetProj.firebase.apiKey || targetProj.firebase.projectId))
        ? targetProj.firebase
        : (appPrefs.defaultFirebase || {});
      const isReady = !!(fb.enabled && fb.apiKey && fb.projectId);
      const scopeLabel = targetProj
        ? `المشروع المخصص: <b style="color:var(--sw-accent);">${escapeHtml(targetProj.name)}</b>`
        : 'الإعداد الافتراضي للمشاريع الجديدة';

      openModal('🔥 مدير خدمة وربط Firebase', `<div style="display:flex; flex-direction:column; gap:8px;">
        <div style="display:flex; justify-content:space-between; align-items:center; font-size:0.78rem; gap:6px;">
          <span style="color:var(--sw-muted);">${scopeLabel}</span>
          <span style="padding:2px 8px; border-radius:99px; white-space:nowrap; background:${isReady ? 'rgba(16,185,129,0.2);color:#6ee7b7;' : 'rgba(245,158,11,0.18);color:#fcd34d;'}">${isReady ? 'متصل ومدمج ✅' : 'غير مفعّل'}</span>
        </div>
        <button type="button" class="sw-btn primary" style="width:100%; padding:11px; font-size:0.82rem;" onclick="openFirebaseProjectsPickerModal(_fbTargetProjectId)">⚡ جلب وربط بيانات Firebase المتصل بحسابك</button>
        <button class="sw-btn" style="width:100%; padding:10px;" onclick="window.SketchWebBridge.pickFile('firebaseJson')">📂 استيراد ملف google-services.json</button>
        <label style="display:flex; align-items:center; gap:8px; font-size:0.82rem; background:var(--sw-bg); padding:8px; border-radius:8px;"><input type="checkbox" id="fbEnabled" ${fb.enabled ? 'checked' : ''}><span>تفعيل Firebase (Auth + Realtime DB + Firestore) في الكود تلقائياً</span></label>
        <input id="fbApiKey" class="sw-input" placeholder="apiKey" value="${escapeAttr(fb.apiKey || '')}" style="direction:ltr;">
        <input id="fbProjId" class="sw-input" placeholder="projectId" value="${escapeAttr(fb.projectId || '')}" style="direction:ltr;">
        <input id="fbAuthDomain" class="sw-input" placeholder="authDomain (projectId.firebaseapp.com)" value="${escapeAttr(fb.authDomain || '')}" style="direction:ltr;">
        <input id="fbDbUrl" class="sw-input" placeholder="databaseURL (اختياري لـ Realtime DB)" value="${escapeAttr(fb.databaseURL || '')}" style="direction:ltr;">
        <input id="fbBucket" class="sw-input" placeholder="storageBucket (اختياري)" value="${escapeAttr(fb.storageBucket || '')}" style="direction:ltr;">
        <input id="fbSenderId" class="sw-input" placeholder="messagingSenderId (اختياري)" value="${escapeAttr(fb.messagingSenderId || '')}" style="direction:ltr;">
        <input id="fbAppId" class="sw-input" placeholder="appId" value="${escapeAttr(fb.appId || '')}" style="direction:ltr;">
        <div style="display:flex; gap:6px; margin-top:4px;">
          <button class="sw-btn primary" style="flex:1;" onclick="saveFirebaseSettings()">💾 حفظ وربط لهذا المشروع</button>
          <button class="sw-btn" onclick="testFirebaseConnection()">🔌 فحص الاتصال</button>
        </div>
        <div id="fbStatusBox" style="font-size:0.76rem; color:var(--sw-muted); line-height:1.5;"></div>
      </div>`, true);
    }

    function getAllKnownFirebaseProjects() {
      const map = new Map();
      const addItem = (item, source) => {
        if (!item || !item.projectId) return;
        const pid = item.projectId.trim();
        if (!pid) return;
        const prev = map.get(pid) || {};
        map.set(pid, {
          ...prev,
          ...item,
          projectId: pid,
          displayName: item.displayName || prev.displayName || pid,
          apiKey: item.apiKey || prev.apiKey || '',
          appId: item.appId || prev.appId || '',
          source: prev.source === 'google_firebase' ? 'google_firebase' : (item.source || source || prev.source || 'saved')
        });
      };
      (_fbRemoteProjectsCache || []).forEach(p => addItem(p, 'google_firebase'));
      (appPrefs.savedFirebaseProjects || []).forEach(p => addItem(p, 'saved'));
      (projectsList || []).forEach(p => { if (p.firebase && p.firebase.projectId) addItem(p.firebase, 'project'); });
      if (appPrefs.defaultFirebase && appPrefs.defaultFirebase.projectId) addItem(appPrefs.defaultFirebase, 'saved');
      if (window.__SW_PROVISIONED_FIREBASE__ && window.__SW_PROVISIONED_FIREBASE__.projectId) {
        addItem({ ...window.__SW_PROVISIONED_FIREBASE__, displayName: window.__SW_PROVISIONED_FIREBASE__.displayName || 'مشروع SketchWeb السحابي' }, 'provisioned');
      }
      return Array.from(map.values());
    }

    function openFirebaseProjectsPickerModal(targetProjectId = null) {
      _fbTargetProjectId = targetProjectId || _fbTargetProjectId || (currentProject ? currentProject.id : null);
      const targetProj = getFirebaseTargetProject();
      const targetLabel = targetProj ? `تخصيص Firebase لمشروع: <b>${escapeHtml(targetProj.name)}</b>` : 'اختيار مشروع Firebase الافتراضي';
      openModal('🔥 مشاريع Firebase الخاصة بحسابك', `
        <div style="display:flex; flex-direction:column; gap:10px;">
          <div style="font-size:0.8rem; color:var(--sw-muted);">${targetLabel}</div>
          <div id="fbPickerStatus" style="padding:9px 10px; border-radius:9px; background:var(--sw-surface-2); border:1px solid var(--sw-border); font-size:0.78rem; color:var(--sw-accent);">
            ⏳ جاري جلب جميع مشاريع Firebase المرتبطة بحساب Google الخاص بك...
          </div>
          <div id="fbPickerList" style="display:flex; flex-direction:column; gap:8px;"></div>
          <div style="display:flex; gap:6px; flex-wrap:wrap; margin-top:4px;">
            <button type="button" class="sw-btn primary" style="flex:1;" onclick="triggerFetchGoogleFirebaseProjects()">🔄 تحديث من حساب Google</button>
            <button type="button" class="sw-btn" style="flex:1;" onclick="window.SketchWebBridge.pickFile('firebaseJson')">📂 إضافة عبر google-services.json</button>
          </div>
          <button type="button" class="sw-btn" onclick="openFirebaseModal(_fbTargetProjectId)">← رجوع لتفاصيل المفاتيح اليدوية</button>
        </div>
      `, true);
      renderFirebaseProjectsPickerList();
      triggerFetchGoogleFirebaseProjects();
    }

    function triggerFetchGoogleFirebaseProjects() {
      const st = document.getElementById('fbPickerStatus');
      if (st) { st.style.color = 'var(--sw-accent)'; st.textContent = '⏳ جاري الاتصال بحساب Google لجلب قائمة مشاريع Firebase...'; }
      if (window.SketchWebBridge && typeof window.SketchWebBridge.fetchGoogleFirebaseProjects === 'function') {
        window.SketchWebBridge.fetchGoogleFirebaseProjects();
      } else {
        window.onNativeFirebaseProjectsFetched(false, '[]', 'متاح داخل تطبيق Android');
      }
    }

    function renderFirebaseProjectsPickerList() {
      const listEl = document.getElementById('fbPickerList');
      if (!listEl) return;
      const items = getAllKnownFirebaseProjects();
      const targetProj = getFirebaseTargetProject();
      const activePid = targetProj && targetProj.firebase ? targetProj.firebase.projectId : '';
      if (!items.length) {
        listEl.innerHTML = `<div style="text-align:center; padding:18px; border:1px dashed var(--sw-border); border-radius:10px; font-size:0.8rem; color:var(--sw-muted);">
          لا توجد مشاريع Firebase محفوظة حالياً.<br>اضغط <b>تحديث من حساب Google</b> أو استورد ملف <b>google-services.json</b> لأي مشروع.
        </div>`;
        return;
      }
      listEl.innerHTML = items.map(item => {
        const isCurrent = item.projectId === activePid;
        const badge = item.source === 'google_firebase'
          ? '<span style="font-size:0.66rem; background:rgba(16,185,129,0.18); color:#6ee7b7; padding:2px 7px; border-radius:99px;">حساب Google ☁️</span>'
          : item.source === 'provisioned'
            ? '<span style="font-size:0.66rem; background:rgba(96,165,250,0.18); color:#93c5fd; padding:2px 7px; border-radius:99px;">متصل بالتطبيق ⚡</span>'
            : '<span style="font-size:0.66rem; background:rgba(245,158,11,0.18); color:#fcd34d; padding:2px 7px; border-radius:99px;">محفوظ 🔥</span>';
        return `<div class="sw-menu-row" style="background:var(--sw-bg); border:1px solid ${isCurrent ? 'var(--sw-accent)' : 'var(--sw-border)'}; border-radius:12px; padding:11px 12px;" onclick="selectFirebaseProjectFromPicker('${escapeJs(item.projectId)}')">
          <div class="sw-menu-ico">🔥</div>
          <div class="sw-menu-txt">
            <strong style="display:flex; align-items:center; gap:6px; flex-wrap:wrap;">
              <span>${escapeHtml(item.displayName || item.projectId)}</span>
              ${badge}
              ${isCurrent ? '<span style="font-size:0.66rem; color:var(--sw-accent);">✓ مرتبط حالياً</span>' : ''}
            </strong>
            <span dir="ltr" style="text-align:right; font-family:monospace; font-size:0.72rem;">${escapeHtml(item.projectId)}</span>
          </div>
          <span class="sw-menu-arrow">‹</span>
        </div>`;
      }).join('');
    }

    window.onNativeFirebaseProjectsFetched = function(ok, projectsJson, errMsg) {
      const st = document.getElementById('fbPickerStatus');
      if (ok) {
        try {
          const arr = JSON.parse(projectsJson || '[]');
          if (Array.isArray(arr)) _fbRemoteProjectsCache = arr;
          if (st) {
            st.style.color = '#6ee7b7';
            st.textContent = arr.length
              ? `✅ تم العثور على ${arr.length} مشروع Firebase في حسابك — اضغط على أي مشروع لربطه تلقائياً:`
              : 'لم يتم العثور على مشاريع Firebase في هذا الحساب بعد. يمكنك اختيار مشروع محفوظ أدناه أو استيراد google-services.json.';
          }
        } catch (_) {}
      } else if (st) {
        st.style.color = '#fcd34d';
        st.textContent = `ℹ️ تعذر الجلب المباشر من Google (${errMsg || 'لم يتم منح الإذن'}). يمكنك الاختيار من مشاريع Firebase المحفوظة أدناه أو استيراد google-services.json لكل مشروع.`;
      }
      renderFirebaseProjectsPickerList();
    };

    function selectFirebaseProjectFromPicker(projectId) {
      const all = getAllKnownFirebaseProjects();
      const found = all.find(x => x.projectId === projectId);
      if (!found) return;
      if (found.apiKey) {
        applySelectedFirebaseConfig(found);
        return;
      }
      const st = document.getElementById('fbPickerStatus');
      if (st) { st.style.color = 'var(--sw-accent)'; st.textContent = `⏳ جاري جلب مفاتيح وبيانات المشروع (${projectId}) تلقائياً...`; }
      if (window.SketchWebBridge && typeof window.SketchWebBridge.fetchGoogleFirebaseProjectConfig === 'function') {
        window.SketchWebBridge.fetchGoogleFirebaseProjectConfig(projectId);
      } else {
        applySelectedFirebaseConfig(found);
      }
    }

    window.onNativeFirebaseConfigFetched = function(ok, configJson, errMsg) {
      if (!ok) {
        const st = document.getElementById('fbPickerStatus');
        if (st) { st.style.color = '#fca5a5'; st.textContent = '⚠️ ' + (errMsg || 'تعذر جلب مفاتيح المشروع'); }
        showToast('تعذر جلب إعدادات المشروع ⚠️');
        return;
      }
      try {
        const cfg = JSON.parse(configJson || '{}');
        if (!cfg || !cfg.projectId) return showToast('بيانات المشروع غير مكتملة');
        applySelectedFirebaseConfig(cfg);
      } catch (_) {
        showToast('تعذر قراءة بيانات Firebase');
      }
    };

    function applySelectedFirebaseConfig(cfg) {
      const normalized = {
        enabled: true,
        displayName: cfg.displayName || cfg.projectId,
        apiKey: cfg.apiKey || '',
        projectId: cfg.projectId || '',
        authDomain: cfg.authDomain || (cfg.projectId ? `${cfg.projectId}.firebaseapp.com` : ''),
        databaseURL: cfg.databaseURL || '',
        storageBucket: cfg.storageBucket || (cfg.projectId ? `${cfg.projectId}.firebasestorage.app` : ''),
        messagingSenderId: cfg.messagingSenderId || '',
        appId: cfg.appId || ''
      };
      upsertSavedFirebaseProject(normalized);
      const targetProj = getFirebaseTargetProject();
      if (targetProj) {
        targetProj.firebase = { ...normalized };
        if (currentProject && currentProject.id === targetProj.id) {
          currentProject.firebase = { ...normalized };
          autoSaveCurrent();
          if (typeof refreshCodeFileSelector === 'function') refreshCodeFileSelector();
          if (typeof renderEditorConfigMenu === 'function') renderEditorConfigMenu();
        } else {
          dbSaveProject(targetProj);
        }
      } else {
        appPrefs.defaultFirebase = { ...normalized };
      }
      saveAppPrefs();
      if (window.SketchWebBridge && window.SketchWebBridge.saveAccountSettings) {
        window.SketchWebBridge.saveAccountSettings(appPrefs.account.pubId || '', !!appPrefs.account.autoAds, serializeFirebaseLibraryForCloud());
      }
      syncBackupToSWFolder();
      renderHomeProjects();
      openFirebaseModal(_fbTargetProjectId);
      if (cfg.needsWebApp) {
        showToast(`تم اختيار ${normalized.projectId} — أنشئ Web App في Firebase Console للحصول على apiKey`);
      } else {
        showToast(`تم ربط Firebase (${normalized.projectId}) تلقائياً ✅`);
      }
    }

    function applyProvisionedFirebaseNow() {
      openFirebaseProjectsPickerModal(_fbTargetProjectId);
    }

    function applyFirebaseFileContent(text) {
      const cfg = parseFirebaseConfigText(text);
      if (!cfg) return showToast('صيغة ملف Firebase غير صالحة');
      applySelectedFirebaseConfig(cfg);
      showToast('تم استخراج وربط إعدادات Firebase ✅');
    }

    function saveFirebaseSettings() {
      const getVal = id => (document.getElementById(id)?.value || '').trim();
      const projId = getVal('fbProjId');
      const cfg = {
        enabled: !!document.getElementById('fbEnabled')?.checked,
        displayName: projId,
        apiKey: getVal('fbApiKey'),
        projectId: projId,
        authDomain: getVal('fbAuthDomain') || (projId ? `${projId}.firebaseapp.com` : ''),
        databaseURL: getVal('fbDbUrl'),
        storageBucket: getVal('fbBucket') || (projId ? `${projId}.firebasestorage.app` : ''),
        messagingSenderId: getVal('fbSenderId'),
        appId: getVal('fbAppId')
      };
      if (cfg.projectId) upsertSavedFirebaseProject(cfg);
      const targetProj = getFirebaseTargetProject();
      if (targetProj) {
        targetProj.firebase = { ...cfg };
        if (currentProject && currentProject.id === targetProj.id) {
          currentProject.firebase = { ...cfg };
          autoSaveCurrent();
          refreshCodeFileSelector();
        } else {
          dbSaveProject(targetProj);
        }
      } else {
        appPrefs.defaultFirebase = { ...cfg };
      }
      saveAppPrefs();
      if (window.SketchWebBridge && window.SketchWebBridge.saveAccountSettings) {
        window.SketchWebBridge.saveAccountSettings(appPrefs.account.pubId || '', !!appPrefs.account.autoAds, serializeFirebaseLibraryForCloud());
      }
      syncBackupToSWFolder();
      renderHomeProjects();
      showToast(targetProj ? `تم حفظ Firebase لمشروع "${targetProj.name}" ✅` : 'تم حفظ ومزامنة إعدادات Firebase ✅');
    }

    async function testFirebaseConnection() {
      saveFirebaseSettings();
      const box = document.getElementById('fbStatusBox');
      const fb = (currentProject ? currentProject.firebase : null) || appPrefs.defaultFirebase;
      if (!fb.apiKey || !fb.projectId) {
        box.innerHTML = '<span style="color:#ef5350;">❌ أدخل apiKey و projectId أولاً</span>';
        return;
      }
      box.innerHTML = '⏳ جاري التحقق من مفاتيح Firebase عبر خوادم Google...';
      try {
        // Real verification against Firebase Identity Toolkit API using the user's apiKey
        const authCheck = await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:createAuthUri?key=${encodeURIComponent(fb.apiKey)}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ identifier: 'test@example.com', continueUri: 'http://localhost' })
        });
        const authData = await authCheck.json();
        if (authData.error && /API key not valid/i.test(authData.error.message || '')) {
          box.innerHTML = '<span style="color:#ef5350;">❌ مفتاح apiKey غير صالح في Firebase!</span>';
          return;
        }
        let dbNote = '';
        if (fb.databaseURL) {
          const cleanUrl = fb.databaseURL.replace(/\/+$/, '');
          const rtdbRes = await fetch(`${cleanUrl}/.json?shallow=true`).catch(() => null);
          if (rtdbRes && (rtdbRes.status === 200 || rtdbRes.status === 401)) {
            dbNote = ' • Realtime DB متاحة ✅';
          } else {
            dbNote = ' • تحقق من رابط Realtime DB';
          }
        }
        box.innerHTML = `<span style="color:#6ee7b7;font-weight:bold;">✅ مفتاح Firebase صالح والمشروع (${escapeHtml(fb.projectId)}) جاهز للعمل${dbNote}</span>`;
      } catch (err) {
        box.innerHTML = '<span style="color:#ef5350;">❌ تعذر الاتصال بالإنترنت: ' + escapeHtml(err.message) + '</span>';
      }
    }

    function openThemeModal() { openModal('المظهر والألوان', `<div style="display:flex; flex-direction:column; gap:8px;"><button class="sw-btn ${appPrefs.theme==='oled'?'primary':''}" style="padding:12px;" onclick="setTheme('oled')">💙 المظهر الليلي الأزرق</button><button class="sw-btn ${appPrefs.theme==='warm'?'primary':''}" style="padding:12px;" onclick="setTheme('warm')">🤎 المظهر الدافئ (Sketchware Pro)</button><button class="sw-btn ${appPrefs.theme==='emerald'?'primary':''}" style="padding:12px;" onclick="setTheme('emerald')">💚 المظهر الزمردي الداكن</button></div>`); }
    function setTheme(t) { appPrefs.theme = t; saveAppPrefs(); applyTheme(); closeModal(); showToast('تم تغيير المظهر 🎨'); }
    function openGeneralPrefsModal() { openModal('إعدادات التطبيق العامة', `<label style="display:flex; align-items:center; gap:8px; font-size:0.86rem; padding:8px 0;"><input type="checkbox" id="gpGuides" ${appPrefs.showGuides?'checked':''}><span>إظهار الخطوط الإرشادية للحاويات</span></label><div style="margin-top:14px; display:flex; justify-content:flex-end;"><button class="sw-btn primary" onclick="appPrefs.showGuides=document.getElementById('gpGuides').checked; saveAppPrefs(); applySavedUiPrefs(); if(currentProject) renderCanvas(); closeModal(); showToast('تم الحفظ ✅');">حفظ</button></div>`); }
    function openComponentsInfoModal() { openModal('مدير المكونات', `<div style="font-size:0.86rem; line-height:1.7;">يحتوي البرنامج على أكثر من <b>55 مكوناً</b> احترافياً لبناء المواقع والتطبيقات، تشمل: التخطيطات، إعلانات AdSense، النماذج، الساعات، الخرائط، أنميشن Lottie، ومشغلات الفيديو والصوت مع توليد كامل للأكواد وربط تلقائي بالبلوكات.</div>`); }
    function openAboutModal() { openModal('حول التطبيق', `<div style="font-size:0.95rem; line-height:2; direction:ltr; text-align:left;">Developer : Hussein Deyaa<br>Gmail : husseindeyaa7609@gmail.com<br>Version : ${APP_VERSION}</div>`); }
    function manualBackupAllToSW() { syncBackupToSWFolder(); projectsList.forEach(p => syncSingleProjectFolderToSW(p)); showToast('تم حفظ جميع المشاريع في /Download/SW/ ✅'); }
    function manualRestoreFromSW() { openImportModal('newProject'); }
    function promptExitProject() { if (!currentProject) return; openModal('الخروج من المشروع', `<div style="font-size:0.9rem; line-height:1.6; margin-bottom:14px;">هل تريد الخروج من المشروع <b>"${escapeHtml(currentProject.name)}"</b>؟</div><div style="display:flex; flex-direction:column; gap:8px;"><button class="sw-btn primary" style="padding:11px;" onclick="exitAndSave()">💾 خروج + حفظ التعديل</button><button class="sw-btn danger" style="padding:11px;" onclick="exitWithoutSave()">🚪 خروج بدون حفظ</button><button class="sw-btn" style="padding:10px;" onclick="closeModal()">إلغاء</button></div>`); }

    window.onAndroidBack = function() {
      if (_forceUpdateLocked && document.getElementById('modalOverlay').classList.contains('open')) return;
      if (document.getElementById('modalOverlay').classList.contains('open')) { closeModal(); return; }
      if (document.getElementById('imageManagerScreen')?.classList.contains('active')) { closeImageManagerScreen(); return; }
      if (document.getElementById('homeDrawer').classList.contains('open') || document.getElementById('editorRightDrawer').classList.contains('open')) { closeAllDrawers(); return; }
      if (document.getElementById('storeScreen').classList.contains('active')) { closeStoreScreen(); return; }
      if (document.getElementById('settingsScreen').classList.contains('active')) { closeSettingsScreen(); return; }
      if (document.getElementById('editorScreen').classList.contains('active')) { promptExitProject(); return; }
      window.SketchWebBridge.exitApp();
    };
    window.addEventListener('popstate', () => { if (document.getElementById('editorScreen').classList.contains('active')) { try { history.pushState({ swEditor: true }, ''); } catch {} promptExitProject(); } });
    async function exitAndSave() { closeModal(); if (currentProject) { const idx = projectsList.findIndex(p => p.id === currentProject.id); if (idx >= 0) projectsList[idx] = currentProject; await dbSaveProject(currentProject); } finishExitToHome(); showToast('تم الحفظ والخروج 💾'); }
    async function exitWithoutSave() {
      closeModal();
      if (currentProject && projectOpenSnapshot) {
        const original = typeof projectOpenSnapshot === 'string'
          ? JSON.parse(projectOpenSnapshot)
          : { ...JSON.parse(projectOpenSnapshot.metaJson), assets: [...(projectOpenSnapshot.assetsSnapshot || [])] };
        const idx = projectsList.findIndex(p => p.id === original.id);
        if (idx >= 0) projectsList[idx] = original;
        await dbSaveProject(original);
      }
      finishExitToHome();
      showToast('تم الخروج بدون حفظ');
    }
    function finishExitToHome() { if (typeof clearAllTouchGhosts === 'function') clearAllTouchGhosts(); try { window.SketchWebBridge?.setEditorActive?.(false); } catch (_) {} try { localStorage.removeItem('sw_draft'); } catch {} currentProject = null; projectOpenSnapshot = null; appPrefs.lastOpenProjectId = null; saveAppPrefs(); document.getElementById('imageManagerScreen')?.classList.remove('active'); document.getElementById('editorScreen').classList.remove('active'); document.getElementById('homeScreen').classList.add('active'); renderHomeProjects(); }
    let _autoSaveTimer = null;
    function autoSaveCurrent() {
      if (!currentProject) return;
      const idx = projectsList.findIndex(p => p.id === currentProject.id);
      if (idx >= 0) projectsList[idx] = currentProject;
      clearTimeout(_autoSaveTimer);
      _autoSaveTimer = setTimeout(() => { if (currentProject) dbSaveProject(currentProject); }, 350);
    }
    function updateEditorHeaderUI() { if (!currentProject) return; document.getElementById('edProjectName').textContent = currentProject.name; const pTag = currentProject.platform === 'mobile' ? '📱 هاتف' : currentProject.platform === 'desktop' ? '💻 كمبيوتر' : '📱💻 كلاهما'; document.getElementById('edProjectSub').textContent = `index.html • ${pTag}`; }
    function saveHistory() { if (!currentProject) return; historyStack.push(JSON.stringify(currentProject.tree)); if (historyStack.length > 30) historyStack.shift(); redoStack = []; updateUndoRedoUI(); }
    function undo() { if (!historyStack.length || !currentProject) return; redoStack.push(JSON.stringify(currentProject.tree)); currentProject.tree = JSON.parse(historyStack.pop()); selectedId = null; updateUndoRedoUI(); renderCanvas(); }
    function redo() { if (!redoStack.length || !currentProject) return; historyStack.push(JSON.stringify(currentProject.tree)); currentProject.tree = JSON.parse(redoStack.pop()); selectedId = null; updateUndoRedoUI(); renderCanvas(); }
    function updateUndoRedoUI() { document.getElementById('btnUndo').disabled = historyStack.length === 0; document.getElementById('btnRedo').disabled = redoStack.length === 0; }
    function showToast(msg) { const t = document.getElementById('toastMsg'); t.textContent = msg; t.classList.add('show'); clearTimeout(t._tm); t._tm = setTimeout(() => t.classList.remove('show'), 2100); }
    function closeModal() {
      if (_forceUpdateLocked) return;
      if (typeof finalizeLiveEditOnClose === 'function') finalizeLiveEditOnClose();
      const ov = document.getElementById('modalOverlay');
      ov.classList.remove('open');
      ov.classList.remove('live-sheet');
      ov.classList.remove('sw-m3-dialog');
    }
