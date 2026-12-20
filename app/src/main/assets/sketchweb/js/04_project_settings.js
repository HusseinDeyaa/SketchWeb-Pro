    function countTreeNodes(list) { let c = 0; list.forEach(n => { c++; if (n.children) c += countTreeNodes(n.children); }); return c; }
    function openNewProjectModal() {
      window._tempPickedLogoDataUrl = null;
      openModal('إنشاء مشروع جديد (SketchWeb)', `
        <div style="display:flex;flex-direction:column;gap:9px;font-size:0.84rem;">
          <label>اسم المشروع</label>
          <input id="npName" class="sw-input" value="MyWebApp">
          <label>رقم الإصدار</label>
          <input id="npVer" class="sw-input" value="1.0" style="direction:ltr;">
          <label>شعار المشروع</label>
          <div style="display:flex;align-items:center;gap:10px;">
            <img id="psLogoPreview" src="" style="width:44px;height:44px;border-radius:50%;object-fit:cover;background:var(--sw-bg);border:1px solid var(--sw-border);display:none;" alt="">
            <button type="button" class="sw-btn primary" style="flex:1;padding:9px;" onclick="window.SketchWebBridge.pickFile('logo')">🖼️ اختيار صورة للشعار</button>
          </div>
          <label>لون المشروع الأساسي</label>
          <input id="npThemeColor" type="color" value="#2563eb" style="width:100%;height:34px;border:none;">
          <label>لون الخلفية</label>
          <input id="npBg" type="color" value="#ffffff" style="width:100%;height:34px;border:none;">
          <label>المنصة</label>
          <select id="npPlatform" class="sw-select">
            <option value="mobile">📱 هاتف</option>
            <option value="desktop">💻 كمبيوتر</option>
            <option value="both">📱💻 كلاهما</option>
          </select>
          <label>اتجاه اللغة</label>
          <select id="npDir" class="sw-select">
            <option value="rtl">RTL</option>
            <option value="ltr">LTR</option>
          </select>
          <label style="display:flex;gap:8px;align-items:center;"><input type="checkbox" id="npAds"> تفعيل إعلانات AdSense</label>
          <label style="display:flex;gap:8px;align-items:center;"><input type="checkbox" id="npFb"> تفعيل Firebase</label>
          <div style="margin-top:8px;display:flex;justify-content:flex-end;gap:8px;">
            <button type="button" class="sw-btn" onclick="closeModal()">إلغاء</button>
            <button type="button" class="sw-btn primary" onclick="confirmCreateProject()">Create App ✨</button>
          </div>
        </div>
      `, true);
    }
    async function confirmCreateProject() {
      const g = k => document.getElementById(k);
      const nameVal = (g('npName')?.value || '').trim() || 'مشروع جديد';
      const proj = createEmptyProject(nameVal, g('npPlatform')?.value || 'mobile', g('npDir')?.value || 'rtl', g('npBg')?.value || '#ffffff');
      proj.version = (g('npVer')?.value || '').trim() || '1.0';
      proj.themeColor = g('npThemeColor')?.value || '#2563eb';
      if (window._tempPickedLogoDataUrl) proj.logo = window._tempPickedLogoDataUrl;
      const wantAds = !!g('npAds')?.checked;
      const wantFb = !!g('npFb')?.checked;
      const adsOk = isValidAdsensePubId(appPrefs.account && appPrefs.account.pubId);
      const fbOk = !!(proj.firebase && proj.firebase.apiKey && proj.firebase.projectId);
      if (adsOk) proj.adsensePubId = appPrefs.account.pubId;
      proj.adsEnabled = wantAds && adsOk;
      if (!proj.firebase) proj.firebase = {};
      proj.firebase.enabled = wantFb && fbOk;
      proj.updatedAt = Date.now();
      projectsList.push(proj);
      await dbSaveProject(proj);
      renderHomeProjects();
      if (wantAds && !adsOk) return chooseAdsAccount(proj);
      if (wantFb && !fbOk) return chooseFirebase(proj);
      closeModal();
      openProject(proj.id);
    }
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
      if (!restoringSession && typeof runWithInterstitialAd === 'function') {
        runWithInterstitialAd(() => openProjectImmediate(id, false));
        return;
      }
      openProjectImmediate(id, restoringSession);
    }

    function openProjectImmediate(id, restoringSession = false) {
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
      if (!Array.isArray(currentProject.customViews)) currentProject.customViews = [];
      if (!Array.isArray(currentProject.pages) || !currentProject.pages.length) {
        currentProject.pages = [{ id: 'main', name: 'index.html', title: currentProject.title || currentProject.name || 'Main', tree: Array.isArray(currentProject.tree) && !currentProject.activeIsCustomView ? currentProject.tree : [], isCustom: false }];
        currentProject.activePageId = currentProject.pages[0].id;
        currentProject.activeIsCustomView = false;
        currentProject.tree = currentProject.pages[0].tree;
      } else {
        const isCustomActive = Boolean(currentProject.activeIsCustomView);
        if (isCustomActive) {
          const cv = currentProject.customViews.find(x => x && x.id === currentProject.activePageId);
          if (cv) {
            if (!Array.isArray(cv.tree)) cv.tree = Array.isArray(currentProject.tree) ? currentProject.tree : [];
            currentProject.tree = cv.tree;
          } else {
            currentProject.activeIsCustomView = false;
            currentProject.activePageId = currentProject.pages[0].id;
            if (!Array.isArray(currentProject.pages[0].tree)) currentProject.pages[0].tree = [];
            currentProject.tree = currentProject.pages[0].tree;
          }
        } else {
          const activePage = currentProject.pages.find(pg => pg && pg.id === (currentProject.activePageId || 'main')) || currentProject.pages[0];
          if (activePage) {
            currentProject.activePageId = activePage.id;
            if (!Array.isArray(activePage.tree)) {
              activePage.tree = Array.isArray(currentProject.tree) ? currentProject.tree : [];
            } else if (!activePage.tree.length && Array.isArray(currentProject.tree) && currentProject.tree.length && activePage === currentProject.pages[0]) {
              // فقط للمشاريع القديمة التي لم تكن تحفظ داخل pages[0].tree
              activePage.tree = currentProject.tree;
            }
            currentProject.tree = activePage.tree;
          }
        }
      }
      if (typeof ensureProjectPages === 'function') ensureProjectPages(currentProject);
      if (typeof _buildTargetProjectId !== 'undefined') _buildTargetProjectId = currentProject.id;
      if (typeof ensureUniqueTreeIds === 'function') ensureUniqueTreeIds(currentProject);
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

    function openHomeDrawer() { if (typeof clearAllTouchGhosts === 'function') clearAllTouchGhosts(); updateAccountLabels(); document.getElementById('drawerBackdrop').classList.add('open'); document.getElementById('homeDrawer').classList.add('open'); }
    function openEditorRightDrawer() { if (typeof clearAllTouchGhosts === 'function') clearAllTouchGhosts(); document.getElementById('drawerBackdrop').classList.add('open'); document.getElementById('editorRightDrawer').classList.add('open'); renderEditorConfigMenu(); }
    function closeAllDrawers() { document.getElementById('drawerBackdrop').classList.remove('open'); document.getElementById('homeDrawer').classList.remove('open'); document.getElementById('editorRightDrawer').classList.remove('open'); }
    function openSettingsScreen() { if (typeof clearAllTouchGhosts === 'function') clearAllTouchGhosts(); updateAccountLabels(); document.getElementById('homeScreen').classList.remove('active'); document.getElementById('settingsScreen').classList.add('active'); }
    function closeSettingsScreen() { document.getElementById('settingsScreen').classList.remove('active'); document.getElementById('homeScreen').classList.add('active'); }
    function toggleProjectFirebase(checked) { if (!currentProject) return; const fb = currentProject.firebase || appPrefs.defaultFirebase; if (!fb || !fb.apiKey || !fb.projectId) { showToast('أضف بيانات Firebase أولاً'); closeAllDrawers(); openFirebaseModal(); return; } currentProject.firebase = { ...fb, enabled: checked }; autoSaveCurrent(); refreshCodeFileSelector(); renderEditorConfigMenu(); showToast(checked ? 'تم تفعيل Firebase 🔥✅' : 'تم إيقاف Firebase'); }

    function renderEditorConfigMenu() {
      if (!currentProject) return;
      const body = document.getElementById('editorDrawerContent'), acc = appPrefs.account, fb = (currentProject.firebase && currentProject.firebase.apiKey) ? currentProject.firebase : (appPrefs.defaultFirebase || {}), hasFbConfig = !!(fb.apiKey && fb.projectId), isFbEnabled = !!(currentProject.firebase && currentProject.firebase.enabled && hasFbConfig);
      const adsOk = isValidAdsensePubId(currentProject.adsensePubId || acc.pubId);
      const imgCount = (currentProject.assets || []).filter(a => (a.mime || '').startsWith('image/')).length;
      const sndCount = (currentProject.assets || []).filter(a => (a.mime || '').startsWith('audio/')).length;
      const fontCount = (currentProject.fonts || []).length;
      body.innerHTML = `<div class="drawer-sec-title">Configuration</div>
        <div class="sw-menu-row" onclick="closeAllDrawers(); openSwManager('library');"><div class="sw-menu-ico">📚</div><div class="sw-menu-txt"><strong>Library</strong><span>Firebase, AdSense</span></div><span class="sw-menu-arrow">‹</span></div>
        <div class="sw-menu-row" onclick="closeAllDrawers(); openSwManager('view');"><div class="sw-menu-ico">📱</div><div class="sw-menu-txt"><strong>View Manager</strong><span>View / Custom View • Edit Page (${(currentProject.pages||[]).length})</span></div><span class="sw-menu-arrow">‹</span></div>
        <div class="sw-menu-row" onclick="closeAllDrawers(); openImageManagerScreen();"><div class="sw-menu-ico">🖼️</div><div class="sw-menu-txt"><strong>Image Manager</strong><span>This project / My collection (${imgCount})</span></div><span class="sw-menu-arrow">‹</span></div>
        <div class="sw-menu-row" onclick="closeAllDrawers(); openSwManager('sound');"><div class="sw-menu-ico">🔊</div><div class="sw-menu-txt"><strong>Sound Manager</strong><span>ملفات الصوت والتأثيرات (${sndCount})</span></div><span class="sw-menu-arrow">‹</span></div>
        <div class="sw-menu-row" onclick="closeAllDrawers(); openSwManager('font');"><div class="sw-menu-ico">🔤</div><div class="sw-menu-txt"><strong>Font Manager</strong><span>خطوط .ttf المخصصة (${fontCount})</span></div><span class="sw-menu-arrow">‹</span></div>
        <div class="sw-menu-row" onclick="closeAllDrawers(); openSwManager('assets');"><div class="sw-menu-ico">🗂️</div><div class="sw-menu-txt"><strong>Assets Manager</strong><span>إدارة وإنشاء ملفات الأصول (${(currentProject.assets||[]).length})</span></div><span class="sw-menu-arrow">‹</span></div>
        <div class="sw-menu-row" onclick="closeAllDrawers(); openSwManager('resources_editor');"><div class="sw-menu-ico">🎨</div><div class="sw-menu-txt"><strong>Resources Editor</strong><span>strings.xml • colors.xml • styles.xml • themes.xml</span></div><span class="sw-menu-arrow">‹</span></div>
        <div class="sw-menu-row" onclick="closeAllDrawers(); openSwManager('resource_mgr');"><div class="sw-menu-ico">📁</div><div class="sw-menu-txt"><strong>Resource Manager</strong><span>anim, drawable, layout, menu, values</span></div><span class="sw-menu-arrow">‹</span></div>
        <div class="sw-menu-row" onclick="closeAllDrawers(); openSwManager('manifest');"><div class="sw-menu-ico">📜</div><div class="sw-menu-txt"><strong>AndroidManifest Manager</strong><span>Application, Permissions, Activities</span></div><span class="sw-menu-arrow">‹</span></div>
        <div class="drawer-sec-title">Services &amp; Project</div>
        <div class="sw-menu-row" onclick="closeAllDrawers(); openAdsenseAccountModal();"><div class="sw-menu-ico">📢</div><div class="sw-menu-txt"><strong>حساب Google وإعلانات AdSense</strong><span>${acc.loggedIn ? escapeHtml(acc.email) + (adsOk ? ' • مدمج ✅' : '') : (adsOk ? 'AdSense مفعّل ✅' : 'ربط ودمج تلقائي')}</span></div><span class="sw-menu-arrow">‹</span></div>
        <div class="sw-menu-row" onclick="closeAllDrawers(); openFirebaseModal();"><div class="sw-menu-ico">🔥</div><div class="sw-menu-txt"><strong>مدير خدمة Firebase</strong><span>${hasFbConfig ? (isFbEnabled ? 'متصل (' + escapeHtml(fb.projectId) + ') ✅' : 'جاهز للتفعيل') : 'ربط google-services.json'}</span></div>${hasFbConfig ? `<label class="sw-switch-toggle" onclick="event.stopPropagation()"><input type="checkbox" ${isFbEnabled ? 'checked' : ''} onchange="toggleProjectFirebase(this.checked)"><span class="sw-switch-slider"></span></label>` : `<span class="sw-menu-arrow">‹</span>`}</div>
        <div class="sw-menu-row" onclick="renderDrawerFilesView()"><div class="sw-menu-ico">📄</div><div class="sw-menu-txt"><strong>ملفات الويب والأكواد</strong><span>HTML, layout.xml, CSS, JS (${(currentProject.files||[]).length + 2})</span></div><span class="sw-menu-arrow">‹</span></div>
        <div class="sw-menu-row" onclick="closeAllDrawers(); openSwManager('project_settings');"><div class="sw-menu-ico">🛠️</div><div class="sw-menu-txt"><strong>Project Settings</strong><span>الاسم، الحزمة، الألوان، النسخة</span></div><span class="sw-menu-arrow">‹</span></div>
        <div class="sw-menu-row" onclick="closeAllDrawers(); openSwManager('build_config');"><div class="sw-menu-ico">⚙️</div><div class="sw-menu-txt"><strong>Build Config</strong><span>Min SDK, Target SDK, MaterialComponents</span></div><span class="sw-menu-arrow">‹</span></div>
        <div class="sw-menu-row" onclick="closeAllDrawers(); openSwManager('export');"><div class="sw-menu-ico">📦</div><div class="sw-menu-txt"><strong>Export Project</strong><span>Sign APK • Android Studio • Export AAB</span></div><span class="sw-menu-arrow">‹</span></div>
        <div class="sw-menu-row"><div class="sw-menu-ico">📐</div><div class="sw-menu-txt"><strong>إظهار حدود الحاويات</strong><span>الخطوط الإرشادية أثناء التصميم</span></div><label class="sw-switch-toggle" onclick="event.stopPropagation()"><input type="checkbox" ${appPrefs.showGuides ? 'checked' : ''} onchange="toggleGuides()"><span class="sw-switch-slider"></span></label></div>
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
      // دمج تلقائي فوري في المشروع المفتوح إذا لم يكن الوضع يدوياً
      const normNow = normalizeAdsensePubId(document.getElementById('accPubInput')?.value || appPrefs.account.pubId || '');
      if (currentProject && normNow && !document.getElementById('adsModeManual')?.checked) {
        const unitsNow = readAdUnitsFromModalInputs();
        const showOnCanvas = document.getElementById('adsInsertOnCanvasChk')?.checked !== false;
        mergeAdsenseIntoProject(currentProject, normNow, unitsNow, showOnCanvas);
        showToast(`تم استخراج ودمج ${def?.ar || detectedType} (${slot}) في المشروع فوراً ✅`);
      } else {
        showToast(`تمت إضافة ${def?.ar || detectedType} (${slot}) ✅`);
      }
    }

    function mapAdUnitTypeToNodeType(unitType) {
      const t = normalizeAdUnitType(unitType);
      if (t === 'FEED') return 'ad_infeed';
      if (t === 'ARTICLE') return 'ad_inarticle';
      if (t === 'MATCHED_CONTENT') return 'ad_multiplex';
      return 'ad_banner';
    }

    function findAdNodesInTree(list, out = []) {
      (list || []).forEach(n => {
        if (n && typeof n.type === 'string' && n.type.startsWith('ad_')) out.push(n);
        if (n && Array.isArray(n.children)) findAdNodesInTree(n.children, out);
      });
      return out;
    }

    function mergeAdsenseIntoProject(proj, normPub, units, insertVisibleOnCanvas = true) {
      if (!proj || !normPub) return 0;
      const clonedUnits = JSON.parse(JSON.stringify(Array.isArray(units) ? units : []));
      proj.adsensePubId = normPub;
      proj.adsEnabled = true;
      proj.adsManualOnly = false;
      proj.adUnits = clonedUnits;

      let insertedCount = 0;
      if (insertVisibleOnCanvas && typeof createNode === 'function') {
        proj.tree = Array.isArray(proj.tree) ? proj.tree : [];
        const existingAds = findAdNodesInTree(proj.tree);
        const enabledWithSlot = clonedUnits.filter(u => u && u.enabled !== false && String(u.slotId || '').trim());

        if (enabledWithSlot.length) {
          enabledWithSlot.forEach(u => {
            const nodeType = mapAdUnitTypeToNodeType(u.type);
            const cleanSlot = String(u.slotId).trim();
            const matchBySlot = existingAds.find(n => String(n.props?.slotId || '').trim() === cleanSlot);
            if (matchBySlot) {
              matchBySlot.props.slotId = cleanSlot;
              if (u.layoutKey) matchBySlot.props.layoutKey = u.layoutKey;
              return;
            }
            const matchEmptySameType = existingAds.find(n => n.type === nodeType && !String(n.props?.slotId || '').trim());
            if (matchEmptySameType) {
              matchEmptySameType.props.slotId = cleanSlot;
              if (u.layoutKey) matchEmptySameType.props.layoutKey = u.layoutKey;
              insertedCount++;
              return;
            }
            const newAd = createNode(nodeType);
            newAd.props.slotId = cleanSlot;
            if (u.layoutKey) newAd.props.layoutKey = u.layoutKey;
            if (u.displayName) newAd.name = u.displayName;
            proj.tree.push(newAd);
            existingAds.push(newAd);
            insertedCount++;
          });
        } else if (!existingAds.length) {
          // دمج وحدة AdSense تلقائية مرئية حتى عند إدخال معرّف الناشر فقط (Auto Ads)
          const autoNode = createNode('ad_banner');
          autoNode.name = 'AdSense Auto Ads';
          autoNode.props.slotId = '';
          proj.tree.push(autoNode);
          insertedCount++;
        }
      }

      if (currentProject && proj.id === currentProject.id) {
        currentProject.adsensePubId = proj.adsensePubId;
        currentProject.adsEnabled = true;
        currentProject.adsManualOnly = false;
        currentProject.adUnits = JSON.parse(JSON.stringify(clonedUnits));
        currentProject.tree = proj.tree;
        if (typeof syncActivePageToStore === 'function') syncActivePageToStore();
        autoSaveCurrent();
        if (typeof renderCanvas === 'function') renderCanvas();
        if (typeof syncBlocksToCodeFiles === 'function') syncBlocksToCodeFiles(currentProject);
        if (typeof refreshCodeFileSelector === 'function') refreshCodeFileSelector(true);
      } else {
        dbSaveProject(proj, true);
      }
      return insertedCount;
    }

    function instantMergeAdsenseToCurrentProject() {
      const raw = (document.getElementById('accPubInput')?.value || '').trim();
      const norm = normalizeAdsensePubId(raw);
      if (!norm) {
        showToast('⚠️ أدخل معرّف ناشر صالح أولاً (مثال: pub-7215240692306003)');
        return;
      }
      const units = readAdUnitsFromModalInputs();
      const showOnCanvas = document.getElementById('adsInsertOnCanvasChk')?.checked !== false;
      appPrefs.account.pubId = norm;
      appPrefs.account.autoAds = true;
      appPrefs.account.manualMode = false;
      appPrefs.account.adUnits = units;
      saveAppPrefs();
      const target = currentProject || (projectsList && projectsList[0]);
      if (!target) {
        showToast(`تم حفظ ${norm} وسيُدمج تلقائياً في أول مشروع تنشئه ✅`);
        return;
      }
      mergeAdsenseIntoProject(target, norm, units, showOnCanvas);
      renderHomeProjects();
      closeModal();
      showToast(`✅ تم دمج إعلانات ${norm} مباشرة في "${target.name}" وظهرت في التصميم والكود!`);
    }

    function openAdsenseAccountModal() {
      const acc = appPrefs.account || {};
      const normPub = normalizeAdsensePubId(acc.pubId || currentProject?.adsensePubId || '');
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
          <button type="button" class="sw-btn primary" style="flex:1; font-size:0.76rem; padding:8px;" onclick="fetchAdsenseFromGoogleAccount()">🔄 جلب ودمج من حساب AdSense</button>
          <a href="https://adsense.google.com/adsense/u/0/pub/ads/overview" target="_blank" class="sw-btn" style="text-decoration:none; font-size:0.75rem; padding:8px;">🌐 فتح وحدات AdSense</a>
        </div>
        <button type="button" class="sw-btn" style="width:100%; background:rgba(16,185,129,0.16); border-color:rgba(16,185,129,0.45); color:#6ee7b7; font-weight:700; padding:9px;" onclick="instantMergeAdsenseToCurrentProject()">⚡ دمج الإعلانات في المشروع وإظهارها الآن</button>
        <div id="adsApiStatusBox" style="font-size:0.73rem; color:var(--sw-accent); display:none; line-height:1.5; background:rgba(245,158,11,0.1); border:1px solid rgba(245,158,11,0.3); border-radius:8px; padding:8px;"></div>

        <div style="display:flex; flex-direction:column; gap:7px;">
          <div style="font-size:0.78rem; color:var(--sw-accent); font-weight:bold;">🎯 جميع الوحدات الإعلانية للدمج التلقائي (4 أنواع):</div>
          ${unitsFormHtml}
          <div class="sw-ad-unit-card" style="border-style:dashed;">
            <div style="font-size:0.72rem; color:var(--sw-muted);">📋 لصق سريع لكود &lt;ins&gt; من لوحة AdSense (يستخرج ويدمج تلقائياً):</div>
            <div style="display:flex; gap:6px;">
              <input id="adsPasteSnippetArea" class="sw-input" style="margin:0;direction:ltr;font-size:0.74rem;" placeholder='<ins class="adsbygoogle" data-ad-slot="...">'>
              <button type="button" class="sw-btn primary" style="white-space:nowrap;" onclick="parsePastedAdsenseUnitSnippet()">استخراج ودمج</button>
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
            سيتم دمج سكربت AdSense + جميع الوحدات المفعّلة أعلاه تلقائياً في شاشة التصميم وكود index.html.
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
          <label style="display:flex; align-items:center; gap:8px; font-size:0.78rem; cursor:pointer; color:#6ee7b7; border-top:1px solid var(--sw-border); padding-top:6px;">
            <input type="checkbox" id="adsInsertOnCanvasChk" checked>
            <span>👁️ إظهار وحدات الإعلانات مباشرة في شاشة التصميم والكود فور الدمج</span>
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
          ? `✅ جاهز للدمج الفوري: سكربت AdSense + ${activeCount} وحدة إعلانية (${units.filter(u => u.enabled && u.slotId).map(u => u.displayName).join(' • ')})`
          : 'سيتم دمج سكربت Auto Ads + عنصر إعلاني مرئي فور الضغط على زر الدمج، أو أضف أرقام الوحدات المحددة أعلاه.';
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
      if (box) { box.style.display = 'block'; box.style.color = 'var(--sw-accent)'; box.textContent = '⏳ جاري الاتصال بحساب Google AdSense لجلب المعرّف وجميع الوحدات ودمجها...'; }
      if (window.SketchWebBridge && typeof window.SketchWebBridge.fetchGoogleAdsenseUnits === 'function') {
        window.SketchWebBridge.fetchGoogleAdsenseUnits();
      } else {
        window.onNativeAdsenseDataFetched(false, '{}', 'متاح داخل تطبيق Android');
      }
    }

    window.onNativeAdsenseDataFetched = function(ok, dataJson, errMsg) {
      const box = document.getElementById('adsApiStatusBox');
      if (!ok) {
        const isApiDisabled = /adsense\.googleapis\.com|has not been used in project|SERVICE_DISABLED/i.test(String(errMsg || ''));
        const cleanErr = isApiDisabled
          ? 'سبب الرسالة: واجهة AdSense Management API غير مفعّلة في مشروع Google Cloud المرتبط بالتطبيق، لذلك يمنع Google قراءة الوحدات تلقائياً. الحل الفوري: معرّفك بالأسفل يعمل مباشرة لإعلانات Auto Ads — اضغط "⚡ دمج الإعلانات في المشروع وإظهارها الآن" أو الصق أي كود <ins> وسيُدمج فوراً ✅'
          : (errMsg || 'تعذر الجلب التلقائي من AdSense API — اضغط زر الدمج الفوري بالأسفل لدمج الإعلانات مباشرة في مشروعك.');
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
          appPrefs.account.autoAds = true;
          appPrefs.account.manualMode = false;
          appPrefs.account.adUnits = units.map(u => ({
            type: normalizeAdUnitType(u.type),
            displayName: u.displayName || 'وحدة إعلانية',
            slotId: String(u.slotId || ''),
            layoutKey: u.layoutKey || '',
            enabled: true
          }));
          appPrefs.account.adUnits.forEach(u => {
            const slotEl = document.getElementById('adUnitSlot_' + u.type);
            const chkEl = document.getElementById('adUnitChk_' + u.type);
            if (slotEl && u.slotId) slotEl.value = u.slotId;
            if (chkEl) chkEl.checked = true;
          });
          saveAppPrefs();
          updateAdsenseModalPreview();
          // دمج تلقائي فوري في المشروع المفتوح (أو جميع المشاريع المفعّلة) بمجرد جلب الأكواد!
          const showOnCanvas = document.getElementById('adsInsertOnCanvasChk')?.checked !== false;
          if (currentProject) {
            mergeAdsenseIntoProject(currentProject, norm, appPrefs.account.adUnits, showOnCanvas);
          } else {
            (projectsList || []).forEach(p => {
              if (!p.adsManualOnly) mergeAdsenseIntoProject(p, norm, appPrefs.account.adUnits, showOnCanvas);
            });
          }
          renderHomeProjects();
          if (box) { box.style.display = 'block'; box.style.color = '#6ee7b7'; box.textContent = `✅ تم جلب (${norm}) و ${units.length} وحدة إعلانية ودمجها تلقائياً في المشروع وظهرت مباشرة!`; }
          showToast(`تم جلب ودمج ${units.length} وحدة إعلانية مباشرة في المشروع ✅`);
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
      const showOnCanvas = document.getElementById('adsInsertOnCanvasChk')?.checked !== false;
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
        if (isManual) {
          p.adsensePubId = normPub;
          p.adUnits = JSON.parse(JSON.stringify(collectedUnits));
          p.adsEnabled = false;
          p.adsManualOnly = true;
          dbSaveProject(p, true);
        } else {
          const picked = hasCheckboxes ? selectedProjIds.has(p.id) : true;
          if (picked && normPub) {
            mergeAdsenseIntoProject(p, normPub, collectedUnits, showOnCanvas);
            mergedCount++;
          } else {
            p.adsensePubId = normPub;
            p.adUnits = JSON.parse(JSON.stringify(collectedUnits));
            p.adsEnabled = false;
            p.adsManualOnly = true;
            dbSaveProject(p, true);
          }
        }
      });

      if (currentProject) {
        const synced = (projectsList || []).find(p => p.id === currentProject.id);
        const shouldEnable = !isManual && Boolean(normPub) && (!hasCheckboxes || selectedProjIds.has(currentProject.id));
        if (shouldEnable) {
          mergeAdsenseIntoProject(currentProject, normPub, collectedUnits, showOnCanvas);
        } else {
          currentProject.adsensePubId = normPub;
          currentProject.adUnits = JSON.parse(JSON.stringify(collectedUnits));
          currentProject.adsEnabled = synced ? synced.adsEnabled : false;
          currentProject.adsManualOnly = true;
          autoSaveCurrent();
          renderCanvas();
          if (typeof refreshCodeFileSelector === 'function') refreshCodeFileSelector(true);
        }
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
        showToast(`تم دمج ${normPub} (${unitNote > 0 ? unitNote + ' وحدة' : 'Auto Ads'}) في ${mergedCount || 1} مشروع وظهرت مباشرة ✅`);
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

    // ===== Sketchware Pro Full-Screen Manager Views (#swManagerScreen) =====
    let _swMgrType = null;
    let _swMgrSubTab = 'default';
    let _swEditPageId = null;

    function ensureSwProjectMeta(proj = currentProject) {
      if (!proj) return;
      if (!Array.isArray(proj.fonts)) proj.fonts = [];
      if (!proj.libraries) {
        proj.libraries = { appcompat: true, material3: true, firebase: !!(proj.firebase && proj.firebase.enabled), admob: !!proj.adsEnabled, googlemap: false, localLib: false, nativeLib: false };
      }
      if (!proj.buildConfig) {
        proj.buildConfig = { minSdk: '24', targetSdk: '35', appClass: '.SketchApplication', viewBinding: false, materialComponents: true };
      }
      if (!proj.resourcesXml) {
        proj.resourcesXml = {
          'strings.xml': `<resources>\n    <string name="app_name">${escapeXmlSimple(proj.name || 'MyApp')}</string>\n</resources>`,
          'colors.xml': `<resources>\n    <color name="colorPrimary">${proj.themeColor || '#008DCD'}</color>\n    <color name="colorPrimaryDark">#006F9E</color>\n    <color name="colorAccent">#00B0FF</color>\n</resources>`,
          'styles.xml': `<resources>\n    <style name="AppTheme" parent="Theme.Material3.DayNight.NoActionBar">\n        <item name="colorPrimary">@color/colorPrimary</item>\n    </style>\n</resources>`,
          'themes.xml': `<resources>\n    <style name="AppTheme.FullScreen" parent="AppTheme">\n        <item name="android:windowFullscreen">true</item>\n    </style>\n</resources>`
        };
      }
      if (!proj.manifestConfig) {
        proj.manifestConfig = {
          permissions: ['android.permission.INTERNET', 'android.permission.ACCESS_NETWORK_STATE'],
          appAttrs: 'android:allowBackup="true"\nandroid:supportsRtl="true"\nandroid:usesCleartextTraffic="true"',
          launcherActivity: '.MainActivity',
          componentsXml: '<!-- Extra services / receivers -->'
        };
      }
      if (!proj.pageMeta) proj.pageMeta = {};
    }

    function escapeXmlSimple(s) {
      return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    }

    function openSwManager(type, subTab = null) {
      if (!currentProject) return showToast('افتح مشروعاً أولاً');
      ensureSwProjectMeta(currentProject);
      if (typeof syncActivePageToStore === 'function') syncActivePageToStore();
      _swMgrType = type;
      if (subTab) _swMgrSubTab = subTab;
      else if (type === 'view') _swMgrSubTab = 'view';
      else if (type === 'sound' || type === 'font') _swMgrSubTab = 'project';
      else if (type === 'resources_editor') _swMgrSubTab = 'strings.xml';
      else if (type === 'resource_mgr') _swMgrSubTab = 'drawable';
      else _swMgrSubTab = 'default';

      document.getElementById('editorScreen')?.classList.remove('active');
      document.getElementById('imageManagerScreen')?.classList.remove('active');
      document.getElementById('swManagerScreen')?.classList.add('active');
      renderSwManagerBody();
    }

    function closeSwManager() {
      if (_swMgrType === 'edit_page') {
        _swMgrType = 'view';
        renderSwManagerBody();
        return;
      }
      document.getElementById('swManagerScreen')?.classList.remove('active');
      if (currentProject) {
        document.getElementById('editorScreen')?.classList.add('active');
        if (typeof updateActiveViewPill === 'function') updateActiveViewPill();
        if (typeof updateEditorHeaderUI === 'function') updateEditorHeaderUI();
        if (typeof renderCanvas === 'function') renderCanvas();
      } else {
        document.getElementById('homeScreen')?.classList.add('active');
      }
    }

    function switchSwMgrTab(tab) {
      _swMgrSubTab = tab;
      renderSwManagerBody();
    }

    function setSwMgrFab(mode, label = '＋') {
      const fab = document.getElementById('swMgrFab');
      if (!fab) return;
      if (!mode) { fab.style.display = 'none'; return; }
      fab.style.display = 'inline-flex';
      fab.className = mode === 'pill' ? 'sw-mgr-fab-pill' : 'sw-mgr-fab-square';
      fab.innerHTML = label;
    }

    function renderSwManagerBody() {
      if (!currentProject) return;
      ensureSwProjectMeta(currentProject);
      const titleEl = document.getElementById('swMgrTitle');
      const actionsEl = document.getElementById('swMgrHeaderActions');
      const tabsEl = document.getElementById('swMgrTabs');
      const bodyEl = document.getElementById('swMgrBody');
      if (!titleEl || !bodyEl) return;

      actionsEl.innerHTML = '';
      tabsEl.style.display = 'none';
      tabsEl.innerHTML = '';
      setSwMgrFab(null);

      if (_swMgrType === 'view') {
        titleEl.textContent = 'View Manager';
        tabsEl.style.display = 'flex';
        tabsEl.innerHTML = `
          <button type="button" class="sw-mgr-tab${_swMgrSubTab === 'view' ? ' active' : ''}" onclick="switchSwMgrTab('view')">View</button>
          <button type="button" class="sw-mgr-tab${_swMgrSubTab === 'custom' ? ' active' : ''}" onclick="switchSwMgrTab('custom')">Custom View</button>
        `;
        const isCustom = _swMgrSubTab === 'custom';
        const list = isCustom ? (currentProject.customViews || []) : (currentProject.pages || []);
        setSwMgrFab('square', '＋');
        if (!list.length) {
          bodyEl.innerHTML = `<div class="sw-mgr-empty"><strong>No ${isCustom ? 'custom views' : 'views'} yet</strong><span>Tap ＋ below to add a new ${isCustom ? 'custom view' : 'page'}.</span></div>`;
        } else {
          bodyEl.innerHTML = list.map(pg => {
            const isActive = currentProject.activePageId === pg.id && Boolean(currentProject.activeIsCustomView) === isCustom;
            const meta = currentProject.pageMeta[pg.id] || { statusBar: true, toolbar: true, drawer: false, fab: false, orientation: 'portrait', keyboard: 'unspecified' };
            return `<div class="sw-mgr-card" style="${isActive ? 'border-color:var(--sw-accent);' : ''}">
              <div style="display:flex;align-items:center;gap:12px;">
                <div style="width:42px;height:60px;border:2px solid var(--sw-accent);border-radius:7px;background:#fff;display:flex;flex-direction:column;overflow:hidden;flex-shrink:0;">
                  ${meta.toolbar !== false ? '<div style="height:10px;background:var(--sw-accent);"></div>' : ''}
                  <div style="flex:1;padding:4px;display:flex;flex-direction:column;gap:3px;">
                    <div style="height:4px;background:#cbd5e1;border-radius:2px;"></div>
                    <div style="height:4px;width:70%;background:#e2e8f0;border-radius:2px;"></div>
                  </div>
                </div>
                <div style="flex:1;min-width:0;">
                  <div style="font-weight:700;font-size:0.95rem;">${escapeHtml(pg.name)} ${isActive ? '<span style="font-size:0.7rem;color:#059669;">(Active)</span>' : ''}</div>
                  <div style="font-size:0.75rem;color:var(--sw-muted);margin-top:2px;">${(pg.tree || []).length} widgets • ${escapeHtml(meta.orientation || 'portrait')}</div>
                </div>
                <div style="display:flex;gap:6px;">
                  <button type="button" class="sw-btn" onclick="openSwEditPage('${escapeJs(pg.id)}')">⚙️</button>
                  <button type="button" class="sw-btn primary" onclick="switchActivePage('${escapeJs(pg.id)}', ${isCustom}); closeSwManager();">فتح</button>
                </div>
              </div>
            </div>`;
          }).join('');
        }
        return;
      }

      if (_swMgrType === 'edit_page') {
        titleEl.textContent = 'Edit Page';
        const pg = (currentProject.pages || []).find(p => p.id === _swEditPageId) || (currentProject.customViews || []).find(p => p.id === _swEditPageId) || (currentProject.pages || [])[0];
        const pgId = pg ? pg.id : 'main';
        const meta = currentProject.pageMeta[pgId] || { statusBar: true, toolbar: true, drawer: false, fab: false, orientation: 'portrait', keyboard: 'unspecified' };
        currentProject.pageMeta[pgId] = meta;
        actionsEl.innerHTML = `<button type="button" class="sw-btn primary" onclick="saveSwEditPage('${escapeJs(pgId)}')">Save</button>`;
        bodyEl.innerHTML = `
          <div class="sw-mgr-card">
            <label style="font-size:0.78rem;color:var(--sw-muted);">Page Name (XML / HTML)</label>
            <input id="swEpName" class="sw-input" value="${escapeAttr(pg ? pg.name : 'main.xml')}" style="direction:ltr;">
            <label style="font-size:0.78rem;color:var(--sw-muted);display:block;margin-top:10px;">Page Title</label>
            <input id="swEpTitle" class="sw-input" value="${escapeAttr(pg ? (pg.title || pg.name) : 'Main')}">
          </div>
          <div class="sw-mgr-card">
            <div style="font-weight:700;font-size:0.86rem;margin-bottom:8px;">Page Components</div>
            ${[
              ['statusBar', 'StatusBar', 'إظهار شريط الحالة العلوي'],
              ['toolbar', 'Toolbar', 'إظهار شريط العنوان (AppBar)'],
              ['drawer', 'Drawer', 'تفعيل القائمة الجانبية (Navigation Drawer)'],
              ['fab', 'FAB', 'إظهار زر الإجراء العائم (Floating Action Button)']
            ].map(([k, lbl, desc]) => `
              <div style="display:flex;align-items:center;justify-content:space-between;padding:8px 0;border-bottom:1px solid var(--sw-border);">
                <div><div style="font-weight:600;font-size:0.86rem;">${lbl}</div><div style="font-size:0.72rem;color:var(--sw-muted);">${desc}</div></div>
                <label class="sw-switch-toggle"><input type="checkbox" id="swEp_${k}" ${meta[k] ? 'checked' : ''}><span class="sw-switch-slider"></span></label>
              </div>
            `).join('')}
          </div>
          <div class="sw-mgr-card">
            <div style="font-weight:700;font-size:0.86rem;margin-bottom:8px;">Screen orientation</div>
            <div class="sw-mgr-seg">
              ${[['portrait', 'Portrait'], ['landscape', 'Landscape'], ['both', 'Both']].map(([v, l]) =>
                `<button type="button" class="${(meta.orientation || 'portrait') === v ? 'active' : ''}" onclick="setSwEditPageMeta('${escapeJs(pgId)}','orientation','${v}')">${l}</button>`
              ).join('')}
            </div>
            <div style="font-weight:700;font-size:0.86rem;margin:14px 0 8px;">Keyboard settings</div>
            <select id="swEpKeyboard" class="sw-select">
              ${[['unspecified', 'Unspecified'], ['visible', 'Visible'], ['hidden', 'Hidden'], ['adjustResize', 'Adjust Resize'], ['adjustPan', 'Adjust Pan']].map(([v, l]) =>
                `<option value="${v}" ${(meta.keyboard || 'unspecified') === v ? 'selected' : ''}>${l}</option>`
              ).join('')}
            </select>
          </div>
        `;
        return;
      }

      if (_swMgrType === 'assets') {
        titleEl.textContent = 'Assets Manager';
        setSwMgrFab('pill', '＋ Create or import');
        const list = currentProject.assets || [];
        if (!list.length) {
          bodyEl.innerHTML = `<div class="sw-mgr-empty"><strong>No files here</strong><span>You don't have any files here yet, try creating one.</span></div>`;
        } else {
          bodyEl.innerHTML = list.map(a => {
            const isImg = (a.mime || '').startsWith('image/');
            const ico = isImg ? `<img src="${a.dataUrl}" style="width:42px;height:42px;object-fit:cover;border-radius:8px;border:1px solid var(--sw-border);">` : `<div style="width:42px;height:42px;border-radius:8px;background:var(--sw-surface-2);display:flex;align-items:center;justify-content:center;font-size:1.25rem;">${(a.mime||'').startsWith('audio/') ? '🎵' : (a.mime||'').startsWith('video/') ? '🎬' : '📄'}</div>`;
            return `<div class="sw-mgr-card" style="display:flex;align-items:center;gap:10px;">
              ${ico}
              <div style="flex:1;min-width:0;">
                <div style="font-weight:700;font-size:0.86rem;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escapeHtml(a.name)}</div>
                <div style="font-size:0.7rem;color:var(--sw-muted);direction:ltr;text-align:left;">${escapeHtml(a.path || '')}</div>
              </div>
              <button type="button" class="sw-btn" onclick="insertAssetToCanvas('${escapeJs(a.id)}'); closeSwManager();">إدراج</button>
              <button type="button" class="sw-btn danger" onclick="deleteAssetFromSwMgr('${escapeJs(a.id)}')">🗑️</button>
            </div>`;
          }).join('');
        }
        return;
      }

      if (_swMgrType === 'sound') {
        titleEl.textContent = 'Sound Manager';
        tabsEl.style.display = 'flex';
        tabsEl.innerHTML = `
          <button type="button" class="sw-mgr-tab${_swMgrSubTab === 'project' ? ' active' : ''}" onclick="switchSwMgrTab('project')">This project</button>
          <button type="button" class="sw-mgr-tab${_swMgrSubTab === 'collection' ? ' active' : ''}" onclick="switchSwMgrTab('collection')">My collection</button>
        `;
        setSwMgrFab('square', '＋');
        const list = (currentProject.assets || []).filter(a => (a.mime || '').startsWith('audio/') || /\.(mp3|wav|ogg|m4a)$/i.test(a.name || ''));
        if (!list.length) {
          bodyEl.innerHTML = `<div class="sw-mgr-empty"><strong>No sound files</strong><span>Add audio files (.mp3, .wav, .ogg) using ＋</span></div>`;
        } else {
          bodyEl.innerHTML = list.map(a => `<div class="sw-mgr-card" style="display:flex;flex-direction:column;gap:8px;">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
              <strong style="font-size:0.88rem;">🎵 ${escapeHtml(a.name)}</strong>
              <div style="display:flex;gap:6px;">
                <button type="button" class="sw-btn" onclick="insertAssetToCanvas('${escapeJs(a.id)}'); closeSwManager();">إدراج</button>
                <button type="button" class="sw-btn danger" onclick="deleteAssetFromSwMgr('${escapeJs(a.id)}')">🗑️</button>
              </div>
            </div>
            <audio controls src="${a.dataUrl}" style="width:100%;height:34px;"></audio>
          </div>`).join('');
        }
        return;
      }

      if (_swMgrType === 'font') {
        titleEl.textContent = 'Font Manager';
        tabsEl.style.display = 'flex';
        tabsEl.innerHTML = `
          <button type="button" class="sw-mgr-tab${_swMgrSubTab === 'project' ? ' active' : ''}" onclick="switchSwMgrTab('project')">This project</button>
          <button type="button" class="sw-mgr-tab${_swMgrSubTab === 'collection' ? ' active' : ''}" onclick="switchSwMgrTab('collection')">My collection</button>
        `;
        setSwMgrFab('square', '＋');
        const list = currentProject.fonts || [];
        if (!list.length) {
          bodyEl.innerHTML = `<div class="sw-mgr-empty"><span>Add font files with .ttf extension</span></div>`;
        } else {
          bodyEl.innerHTML = list.map(fn => `<div class="sw-mgr-card" style="display:flex;align-items:center;justify-content:space-between;gap:10px;">
            <div style="min-width:0;">
              <div style="font-weight:700;font-size:0.95rem;">${escapeHtml(fn.name)}</div>
              <div style="font-size:0.72rem;color:var(--sw-muted);direction:ltr;">${escapeHtml(fn.fileName || fn.path)}</div>
            </div>
            <button type="button" class="sw-btn danger" onclick="deleteFontFromSwMgr('${escapeJs(fn.id)}')">🗑️</button>
          </div>`).join('');
        }
        return;
      }

      if (_swMgrType === 'resources_editor') {
        titleEl.textContent = 'Resources Editor';
        const files = ['strings.xml', 'colors.xml', 'styles.xml', 'themes.xml'];
        if (!files.includes(_swMgrSubTab)) _swMgrSubTab = 'strings.xml';
        tabsEl.style.display = 'flex';
        tabsEl.innerHTML = files.map(f => `<button type="button" class="sw-mgr-tab${_swMgrSubTab === f ? ' active' : ''}" onclick="switchSwMgrTab('${f}')">${f}</button>`).join('');
        actionsEl.innerHTML = `<button type="button" class="sw-btn primary" onclick="saveSwResourceXml()">Save</button>`;
        const content = currentProject.resourcesXml[_swMgrSubTab] || '';
        bodyEl.innerHTML = `
          <div class="sw-mgr-card" style="height:calc(100% - 8px);display:flex;flex-direction:column;gap:8px;">
            <div style="font-size:0.75rem;color:var(--sw-muted);direction:ltr;">res/values/${escapeHtml(_swMgrSubTab)}</div>
            <textarea id="swResXmlArea" class="sw-textarea" style="flex:1;min-height:360px;direction:ltr;font-family:monospace;font-size:0.8rem;line-height:1.5;">${escapeHtml(content)}</textarea>
          </div>
        `;
        return;
      }

      if (_swMgrType === 'resource_mgr') {
        titleEl.textContent = 'Resource Manager';
        const folders = [
          ['anim', '🎞️', 'ملفات الحركة والانتقالات (XML)'],
          ['drawable', '🖼️', `الصور والرسوميات (${(currentProject.assets||[]).filter(a=>(a.mime||'').startsWith('image/')).length})`],
          ['layout', '📱', `واجهات المشروع (${(currentProject.pages||[]).length} + layout.xml)`],
          ['menu', '☰', 'قوائم الأدوات والتنقل'],
          ['values', '🎨', 'strings.xml, colors.xml, styles.xml, themes.xml']
        ];
        bodyEl.innerHTML = folders.map(([key, ico, desc]) => `
          <div class="sw-mgr-card" style="display:flex;align-items:center;gap:12px;cursor:pointer;" onclick="openSwResFolder('${key}')">
            <div style="font-size:1.5rem;">${ico}</div>
            <div style="flex:1;">
              <div style="font-weight:700;font-size:0.92rem;direction:ltr;text-align:left;">res/${key}</div>
              <div style="font-size:0.74rem;color:var(--sw-muted);">${desc}</div>
            </div>
            <span style="color:var(--sw-muted);font-size:1.1rem;">›</span>
          </div>
        `).join('');
        return;
      }

      if (_swMgrType === 'library') {
        titleEl.textContent = 'Library Manager';
        const libs = currentProject.libraries;
        const rows = [
          ['firebase', 'Firebase', 'Realtime Database, Auth, Firestore & Storage'],
          ['admob', 'Google AdSense', 'دمج الإعلانات التلقائية والوحدات الإعلانية']
        ];
        bodyEl.innerHTML = rows.map(([k, name, desc]) => `
          <div class="sw-mgr-card" style="display:flex;align-items:center;justify-content:space-between;gap:10px;">
            <div style="flex:1;min-width:0;">
              <div style="font-weight:700;font-size:0.9rem;">${name}</div>
              <div style="font-size:0.73rem;color:var(--sw-muted);margin-top:2px;">${desc}</div>
            </div>
            <div style="display:flex;align-items:center;gap:8px;flex-shrink:0;">
              ${k === 'admob' ? `<button type="button" class="sw-lib-edit-btn" title="إعدادات Google AdSense" onclick="event.stopPropagation(); openAdsenseAccountModal();">
                <svg width="17" height="17" viewBox="0 0 24 24" fill="none"><path d="M12 20h9M16.5 3.5a2.121 2.121 0 113 3L7 19l-4 1 1-4 12.5-12.5z" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>
              </button>` : ''}
              <label class="sw-switch-toggle">
                <input type="checkbox" ${libs[k] ? 'checked' : ''} onchange="toggleSwLibrary('${k}', this.checked)">
                <span class="sw-switch-slider"></span>
              </label>
            </div>
          </div>
        `).join('');
        return;
      }

      if (_swMgrType === 'manifest') {
        titleEl.textContent = 'AndroidManifest Manager';
        actionsEl.innerHTML = `<button type="button" class="sw-btn primary" onclick="saveSwManifestConfig()">Save</button>`;
        const mf = currentProject.manifestConfig;
        const allPerms = ['android.permission.INTERNET', 'android.permission.ACCESS_NETWORK_STATE', 'android.permission.CAMERA', 'android.permission.ACCESS_FINE_LOCATION', 'android.permission.RECORD_AUDIO', 'android.permission.VIBRATE', 'android.permission.POST_NOTIFICATIONS'];
        bodyEl.innerHTML = `
          <div class="sw-mgr-card">
            <div style="font-weight:700;font-size:0.88rem;margin-bottom:6px;">Launcher Activity</div>
            <input id="swMfLauncher" class="sw-input" style="direction:ltr;" value="${escapeAttr(mf.launcherActivity || '.MainActivity')}">
          </div>
          <div class="sw-mgr-card">
            <div style="font-weight:700;font-size:0.88rem;margin-bottom:8px;">Permissions</div>
            ${allPerms.map(perm => `<label style="display:flex;align-items:center;gap:8px;padding:5px 0;font-size:0.78rem;direction:ltr;cursor:pointer;">
              <input type="checkbox" class="sw-mf-perm" value="${perm}" ${(mf.permissions || []).includes(perm) ? 'checked' : ''}>
              <span>${perm}</span>
            </label>`).join('')}
          </div>
          <div class="sw-mgr-card">
            <div style="font-weight:700;font-size:0.88rem;margin-bottom:6px;">Application Attributes</div>
            <textarea id="swMfAttrs" class="sw-textarea" rows="3" style="direction:ltr;font-family:monospace;font-size:0.76rem;">${escapeHtml(mf.appAttrs || '')}</textarea>
          </div>
          <div class="sw-mgr-card">
            <div style="font-weight:700;font-size:0.88rem;margin-bottom:6px;">App Components (Services / Receivers)</div>
            <textarea id="swMfComps" class="sw-textarea" rows="3" style="direction:ltr;font-family:monospace;font-size:0.76rem;">${escapeHtml(mf.componentsXml || '')}</textarea>
          </div>
        `;
        return;
      }

      if (_swMgrType === 'project_settings') {
        titleEl.textContent = 'Project Settings';
        actionsEl.innerHTML = `<button type="button" class="sw-btn primary" onclick="saveSwProjectSettings()">Save</button>`;
        const pkg = currentProject.packageName || ('com.sketchweb.' + (typeof slugifyPackageSegment === 'function' ? slugifyPackageSegment(currentProject.name) : 'app'));
        const presets = [
          ['Material Blue', '#008DCD'],
          ['Material Purple', '#6750A4'],
          ['Material Green', '#1B873F'],
          ['Material Red', '#D32F2F'],
          ['Material Teal', '#00897B'],
          ['Material Amber', '#F57C00']
        ];
        bodyEl.innerHTML = `
          <div class="sw-mgr-card">
            <label style="font-size:0.78rem;color:var(--sw-muted);">App Name</label>
            <input id="swPsName" class="sw-input" value="${escapeAttr(currentProject.name || '')}">
            <label style="font-size:0.78rem;color:var(--sw-muted);display:block;margin-top:8px;">Package Name</label>
            <input id="swPsPkg" class="sw-input" style="direction:ltr;" value="${escapeAttr(pkg)}">
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:8px;">
              <div><label style="font-size:0.76rem;color:var(--sw-muted);">Version Code</label><input id="swPsVerCode" class="sw-input" value="${escapeAttr(currentProject.versionCode || '1')}" style="direction:ltr;"></div>
              <div><label style="font-size:0.76rem;color:var(--sw-muted);">Version Name</label><input id="swPsVerName" class="sw-input" value="${escapeAttr(currentProject.version || '1.0')}" style="direction:ltr;"></div>
            </div>
          </div>
          <div class="sw-mgr-card">
            <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:8px;">
              <strong style="font-size:0.88rem;">Theme Presets</strong>
              <button type="button" class="sw-btn" style="font-size:0.74rem;padding:5px 10px;" onclick="randomizeSwThemeColor()">🎲 Generate Random</button>
            </div>
            <div style="display:flex;align-items:center;gap:10px;margin-bottom:10px;">
              <input id="swPsThemeColor" type="color" value="${escapeAttr(currentProject.themeColor || '#008DCD')}" style="width:48px;height:38px;border:none;background:none;">
              <input id="swPsThemeHex" class="sw-input" value="${escapeAttr(currentProject.themeColor || '#008DCD')}" style="margin:0;direction:ltr;" oninput="document.getElementById('swPsThemeColor').value=this.value">
            </div>
            <div class="sw-theme-preset-grid">
              ${presets.map(([name, hex]) => `<button type="button" class="sw-theme-preset" onclick="pickSwThemePreset('${hex}')"><span class="sw-theme-dot" style="background:${hex};"></span><span>${name}</span></button>`).join('')}
            </div>
          </div>
        `;
        return;
      }

      if (_swMgrType === 'build_config') {
        titleEl.textContent = 'Build Config';
        actionsEl.innerHTML = `<button type="button" class="sw-btn primary" onclick="saveSwBuildConfig()">Save</button>`;
        const bc = currentProject.buildConfig;
        bodyEl.innerHTML = `
          <div class="sw-mgr-card">
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">
              <div><label style="font-size:0.78rem;color:var(--sw-muted);">Min SDK</label><input id="swBcMinSdk" class="sw-input" type="text" inputmode="numeric" lang="en" dir="ltr" data-en-num="1" value="${escapeAttr(toAsciiDigits(bc.minSdk || '24'))}" style="direction:ltr;"></div>
              <div><label style="font-size:0.78rem;color:var(--sw-muted);">Target SDK</label><input id="swBcTargetSdk" class="sw-input" type="text" inputmode="numeric" lang="en" dir="ltr" data-en-num="1" value="${escapeAttr(toAsciiDigits(bc.targetSdk || '35'))}" style="direction:ltr;"></div>
            </div>
            <label style="font-size:0.78rem;color:var(--sw-muted);display:block;margin-top:10px;">Application class</label>
            <input id="swBcAppClass" class="sw-input" value="${escapeAttr(bc.appClass || '.SketchApplication')}" style="direction:ltr;">
          </div>
          <div class="sw-mgr-card">
            <div style="display:flex;align-items:center;justify-content:space-between;padding:8px 0;border-bottom:1px solid var(--sw-border);">
              <div><strong>ViewBinding</strong><div style="font-size:0.72rem;color:var(--sw-muted);">تفعيل ربط العناصر تلقائياً</div></div>
              <label class="sw-switch-toggle"><input type="checkbox" id="swBcViewBinding" ${bc.viewBinding ? 'checked' : ''}><span class="sw-switch-slider"></span></label>
            </div>
            <div style="display:flex;align-items:center;justify-content:space-between;padding:8px 0;">
              <div><strong>MaterialComponents</strong><div style="font-size:0.72rem;color:var(--sw-muted);">استخدام ثيم Material Components في البناء</div></div>
              <label class="sw-switch-toggle"><input type="checkbox" id="swBcMaterial" ${bc.materialComponents !== false ? 'checked' : ''}><span class="sw-switch-slider"></span></label>
            </div>
          </div>
        `;
        return;
      }

      if (_swMgrType === 'export') {
        titleEl.textContent = 'Export Project';
        bodyEl.innerHTML = `
          <div class="sw-mgr-card" style="cursor:pointer;display:flex;align-items:center;gap:12px;" onclick="closeSwManager(); openBuildAndroidModal('APK', currentProject.id);">
            <div style="font-size:1.7rem;">🤖</div>
            <div style="flex:1;"><div style="font-weight:700;font-size:0.95rem;">Sign APK</div><div style="font-size:0.75rem;color:var(--sw-muted);">بناء وتوقيع ملف APK حقيقي جاهز للتثبيت على أندرويد</div></div>
            <span>›</span>
          </div>
          <div class="sw-mgr-card" style="cursor:pointer;display:flex;align-items:center;gap:12px;" onclick="closeSwManager(); openBuildAndroidModal('AAB', currentProject.id);">
            <div style="font-size:1.7rem;">🛍️</div>
            <div style="flex:1;"><div style="font-weight:700;font-size:0.95rem;">Export AAB</div><div style="font-size:0.75rem;color:var(--sw-muted);">بناء حزمة Android App Bundle لنشرها على Google Play</div></div>
            <span>›</span>
          </div>
          <div class="sw-mgr-card" style="cursor:pointer;display:flex;align-items:center;gap:12px;" onclick="closeSwManager(); openBuildAndroidModal('CODEONTHEGO', currentProject.id);">
            <div style="font-size:1.7rem;">🚀</div>
            <div style="flex:1;"><div style="font-weight:700;font-size:0.95rem;">Build &amp; Install with Code on the Go</div><div style="font-size:0.75rem;color:var(--sw-muted);">تجهيز مجلد Gradle مفكوك وجاهز للفتح والبناء مباشرة في Code on the Go</div></div>
            <span>›</span>
          </div>
          <div class="sw-mgr-card" style="cursor:pointer;display:flex;align-items:center;gap:12px;" onclick="closeSwManager(); exportAndroidStudioProject(currentProject.id);">
            <div style="font-size:1.7rem;">💻</div>
            <div style="flex:1;"><div style="font-weight:700;font-size:0.95rem;">Source Code for Android Studio</div><div style="font-size:0.75rem;color:var(--sw-muted);">تصدير مشروع Gradle / Kotlin كامل قابل للفتح في Android Studio</div></div>
            <span>›</span>
          </div>
          <div class="sw-mgr-card" style="cursor:pointer;display:flex;align-items:center;gap:12px;" onclick="closeSwManager(); openExportZipModal();">
            <div style="font-size:1.7rem;">📁</div>
            <div style="flex:1;"><div style="font-weight:700;font-size:0.95rem;">Export Web ZIP / SW Folder</div><div style="font-size:0.75rem;color:var(--sw-muted);">حفظ ملفات الموقع والأصول في مجلد /Download/SW/</div></div>
            <span>›</span>
          </div>
        `;
        return;
      }
    }

    function onSwManagerFabClick() {
      if (_swMgrType === 'view') {
        const isCustom = _swMgrSubTab === 'custom';
        swPrompt(isCustom ? 'اسم العرض المخصص (Custom View):' : 'اسم الصفحة الجديدة:', isCustom ? 'custom_item.xml' : 'page2.html', (name) => {
          if (!name || !name.trim()) return;
          const clean = name.trim();
          const item = { id: (isCustom ? 'cv_' : 'pg_') + Date.now().toString(36), name: clean, title: clean.replace(/\.[^.]+$/, ''), tree: [] };
          if (isCustom) { currentProject.customViews = currentProject.customViews || []; currentProject.customViews.push(item); }
          else { currentProject.pages = currentProject.pages || []; currentProject.pages.push(item); }
          autoSaveCurrent();
          renderSwManagerBody();
          showToast(`تم إنشاء ${clean} ✅`);
        });
      } else if (_swMgrType === 'assets') {
        openModal('Assets Manager', `<div style="display:flex;flex-direction:column;gap:8px;">
          <button type="button" class="sw-btn primary" style="padding:11px;" onclick="closeModal(); document.getElementById('swAssetAnyFileInput')?.click();">📥 استيراد ملفات من الجهاز</button>
          <button type="button" class="sw-btn" style="padding:11px;" onclick="closeModal(); createTextAssetInSwMgr();">📝 إنشاء ملف نصي / JSON جديد</button>
        </div>`);
      } else if (_swMgrType === 'sound') {
        if (window.SketchWebBridge?.pickFile) window.SketchWebBridge.pickFile('audio');
        else document.getElementById('swSoundFileInput')?.click();
      } else if (_swMgrType === 'font') {
        document.getElementById('swFontFileInput')?.click();
      }
    }

    function openSwEditPage(pgId) { _swEditPageId = pgId; _swMgrType = 'edit_page'; renderSwManagerBody(); }
    function setSwEditPageMeta(pgId, key, val) { ensureSwProjectMeta(); currentProject.pageMeta[pgId] = currentProject.pageMeta[pgId] || {}; currentProject.pageMeta[pgId][key] = val; renderSwManagerBody(); }
    function saveSwEditPage(pgId) {
      ensureSwProjectMeta();
      const pg = (currentProject.pages || []).find(p => p.id === pgId) || (currentProject.customViews || []).find(p => p.id === pgId);
      if (pg) {
        const n = document.getElementById('swEpName')?.value.trim();
        const t = document.getElementById('swEpTitle')?.value.trim();
        if (n) pg.name = n;
        if (t) pg.title = t;
      }
      const m = currentProject.pageMeta[pgId] || {};
      m.statusBar = !!document.getElementById('swEp_statusBar')?.checked;
      m.toolbar = !!document.getElementById('swEp_toolbar')?.checked;
      m.drawer = !!document.getElementById('swEp_drawer')?.checked;
      m.fab = !!document.getElementById('swEp_fab')?.checked;
      m.keyboard = document.getElementById('swEpKeyboard')?.value || 'unspecified';
      currentProject.pageMeta[pgId] = m;
      autoSaveCurrent();
      showToast('تم حفظ إعدادات الصفحة ✅');
      _swMgrType = 'view';
      renderSwManagerBody();
    }

    function createTextAssetInSwMgr() {
      swPrompt('اسم الملف الجديد (مثال data.json):', 'data.json', (name) => {
        if (!name || !name.trim()) return;
        const clean = name.trim();
        const dataUrl = 'data:text/plain;base64,' + btoa(unescape(encodeURIComponent('{}')));
        currentProject.assets = currentProject.assets || [];
        currentProject.assets.push({ id: 'as_' + Date.now(), name: clean, path: 'assets/' + clean, mime: 'text/plain', dataUrl });
        autoSaveCurrent();
        renderSwManagerBody();
        showToast(`تم إنشاء ${clean} ✅`);
      });
    }
    function deleteAssetFromSwMgr(assetId) {
      currentProject.assets = (currentProject.assets || []).filter(a => a.id !== assetId);
      autoSaveCurrent();
      renderSwManagerBody();
      showToast('تم حذف الملف 🗑️');
    }
    function deleteFontFromSwMgr(fontId) {
      currentProject.fonts = (currentProject.fonts || []).filter(f => f.id !== fontId);
      autoSaveCurrent();
      renderSwManagerBody();
      showToast('تم حذف الخط 🗑️');
    }

    async function handleDirectFontInput(inputEl) {
      const files = Array.from(inputEl.files || []);
      if (!files.length || !currentProject) return;
      currentProject.fonts = currentProject.fonts || [];
      for (const file of files) {
        await new Promise(res => {
          const r = new FileReader();
          r.onload = () => {
            const fname = file.name.replace(/\.[^.]+$/, '').replace(/[^a-zA-Z0-9_\-]/g, '_') || ('font_' + Date.now());
            const item = { id: 'fn_' + Date.now() + '_' + Math.random().toString(36).slice(2, 5), name: fname, fileName: file.name, path: 'fonts/' + file.name, dataUrl: r.result || '' };
            const ex = currentProject.fonts.findIndex(f => f.fileName === file.name);
            if (ex >= 0) currentProject.fonts[ex] = item; else currentProject.fonts.push(item);
            res();
          };
          r.onerror = () => res();
          r.readAsDataURL(file);
        });
      }
      await dbSaveProject(currentProject);
      renderSwManagerBody();
      showToast(`تم استيراد ${files.length} خط بنجاح ✅`);
      inputEl.value = '';
    }
    async function handleDirectSoundInput(inputEl) { await handleDirectAnyAssetInput(inputEl); }
    async function handleDirectAnyAssetInput(inputEl) {
      const files = Array.from(inputEl.files || []);
      if (!files.length || !currentProject) return;
      currentProject.assets = currentProject.assets || [];
      for (const file of files) {
        await new Promise(res => {
          const r = new FileReader();
          r.onload = () => {
            const item = { id: 'as_' + Date.now() + '_' + Math.random().toString(36).slice(2, 5), name: file.name, path: 'assets/' + file.name, mime: file.type || guessMime(file.name), dataUrl: r.result || '' };
            const ex = currentProject.assets.findIndex(a => a.name === file.name);
            if (ex >= 0) currentProject.assets[ex] = item; else currentProject.assets.push(item);
            res();
          };
          r.onerror = () => res();
          r.readAsDataURL(file);
        });
      }
      await dbSaveProject(currentProject);
      renderSwManagerBody();
      showToast(`تم استيراد ${files.length} ملف بنجاح ✅`);
      inputEl.value = '';
    }

    function saveSwResourceXml() {
      const val = document.getElementById('swResXmlArea')?.value || '';
      currentProject.resourcesXml[_swMgrSubTab] = val;
      autoSaveCurrent();
      showToast(`تم حفظ ${_swMgrSubTab} ✅`);
    }
    function openSwResFolder(folder) {
      if (folder === 'drawable') { closeSwManager(); openImageManagerScreen(); }
      else if (folder === 'values') { openSwManager('resources_editor', 'strings.xml'); }
      else if (folder === 'layout') { closeSwManager(); currentCodeFile = 'layout.xml'; switchMainTab('code', document.querySelector('.sw-tab-btn[data-mtab="code"]')); }
      else { showToast(`مجلد res/${folder} جاهز للاستخدام ✅`); }
    }
    function toggleSwLibrary(key, checked) {
      ensureSwProjectMeta();
      currentProject.libraries[key] = checked;
      if (key === 'firebase' && currentProject.firebase) currentProject.firebase.enabled = checked;
      if (key === 'admob') currentProject.adsEnabled = checked;
      autoSaveCurrent();
      showToast(`${key}: ${checked ? 'مفعّل ✅' : 'متوقف'}`);
    }
    function saveSwManifestConfig() {
      ensureSwProjectMeta();
      currentProject.manifestConfig.launcherActivity = (document.getElementById('swMfLauncher')?.value || '.MainActivity').trim();
      currentProject.manifestConfig.appAttrs = document.getElementById('swMfAttrs')?.value || '';
      currentProject.manifestConfig.componentsXml = document.getElementById('swMfComps')?.value || '';
      currentProject.manifestConfig.permissions = Array.from(document.querySelectorAll('.sw-mf-perm:checked')).map(el => el.value);
      autoSaveCurrent();
      showToast('تم حفظ AndroidManifest ✅');
    }
    function pickSwThemePreset(hex) {
      const c = document.getElementById('swPsThemeColor');
      const t = document.getElementById('swPsThemeHex');
      if (c) c.value = hex;
      if (t) t.value = hex;
    }
    function randomizeSwThemeColor() {
      const hex = '#' + Math.floor(Math.random() * 0xFFFFFF).toString(16).padStart(6, '0').toUpperCase();
      pickSwThemePreset(hex);
    }
    function saveSwProjectSettings() {
      const name = (document.getElementById('swPsName')?.value || '').trim();
      const pkg = (document.getElementById('swPsPkg')?.value || '').trim();
      const vc = (document.getElementById('swPsVerCode')?.value || '1').trim();
      const vn = (document.getElementById('swPsVerName')?.value || '1.0').trim();
      const col = (document.getElementById('swPsThemeHex')?.value || document.getElementById('swPsThemeColor')?.value || '#008DCD').trim();
      if (name) { currentProject.name = name; currentProject.title = name; }
      if (pkg) currentProject.packageName = pkg;
      currentProject.versionCode = vc;
      currentProject.version = vn;
      currentProject.themeColor = col;
      autoSaveCurrent();
      renderHomeProjects();
      showToast('تم حفظ إعدادات المشروع ✅');
    }
    function saveSwBuildConfig() {
      ensureSwProjectMeta();
      currentProject.buildConfig = {
        minSdk: (document.getElementById('swBcMinSdk')?.value || '24').trim(),
        targetSdk: (document.getElementById('swBcTargetSdk')?.value || '35').trim(),
        appClass: (document.getElementById('swBcAppClass')?.value || '.SketchApplication').trim(),
        viewBinding: !!document.getElementById('swBcViewBinding')?.checked,
        materialComponents: !!document.getElementById('swBcMaterial')?.checked
      };
      autoSaveCurrent();
      showToast('تم حفظ Build Config ✅');
    }

    window.onAndroidBack = function() {
      if (_forceUpdateLocked && document.getElementById('modalOverlay').classList.contains('open')) return;
      if (document.getElementById('swBuildProgressOverlay')?.classList.contains('open')) {
        if (typeof closeBuildProgressOverlay === 'function') closeBuildProgressOverlay();
        return;
      }
      if (document.getElementById('swViewEditScreen')?.classList.contains('active')) {
        if (typeof closeViewEditScreen === 'function') closeViewEditScreen();
        return;
      }
      if (document.getElementById('swViewsManagerScreen')?.classList.contains('active')) {
        if (typeof closeViewsManagerScreen === 'function') closeViewsManagerScreen();
        return;
      }
      if (document.getElementById('swCanvasDrawerPanel')?.classList.contains('open')) {
        if (typeof closeCanvasDrawerPreview === 'function') closeCanvasDrawerPreview();
        return;
      }
      if (document.getElementById('nodePickerPopover')?.classList.contains('open')) { if (typeof closeNodePickerPopover === 'function') closeNodePickerPopover(); return; }
      if (document.getElementById('modalOverlay').classList.contains('open')) { closeModal(); return; }
      if (document.getElementById('swManagerScreen')?.classList.contains('active')) { closeSwManager(); return; }
      if (document.getElementById('imageManagerScreen')?.classList.contains('active')) { closeImageManagerScreen(); return; }
      if (document.getElementById('homeDrawer').classList.contains('open') || document.getElementById('editorRightDrawer').classList.contains('open')) { closeAllDrawers(); return; }
      if (document.getElementById('storeScreen').classList.contains('active')) { closeStoreScreen(); return; }
      if (document.getElementById('settingsScreen').classList.contains('active')) { closeSettingsScreen(); return; }
      if (document.getElementById('editorScreen').classList.contains('active')) {
        if (document.getElementById('panelBlocks')?.classList.contains('active') && typeof blkViewMode !== 'undefined' && blkViewMode === 'editor') {
          blkViewMode = 'hub';
          if (typeof renderBlocksTab === 'function') renderBlocksTab();
          return;
        }
        if (document.getElementById('propBar')?.classList.contains('open') || selectedId) {
          if (typeof deselectNode === 'function') deselectNode();
          else { selectedId = null; document.getElementById('propBar')?.classList.remove('open'); }
          return;
        }
        promptExitProject();
        return;
      }
      window.SketchWebBridge.exitApp();
    };
    window.addEventListener('popstate', () => {
      if (document.getElementById('editorScreen').classList.contains('active')) {
        try { history.pushState({ swEditor: true }, ''); } catch {}
        if (document.getElementById('panelBlocks')?.classList.contains('active') && typeof blkViewMode !== 'undefined' && blkViewMode === 'editor') {
          blkViewMode = 'hub';
          if (typeof renderBlocksTab === 'function') renderBlocksTab();
          return;
        }
        if (document.getElementById('propBar')?.classList.contains('open') || selectedId) {
          if (typeof deselectNode === 'function') deselectNode();
          else { selectedId = null; document.getElementById('propBar')?.classList.remove('open'); }
          return;
        }
        promptExitProject();
      }
    });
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
    function finishExitToHome() { if (typeof clearAllTouchGhosts === 'function') clearAllTouchGhosts(); if (typeof closeNodePickerPopover === 'function') closeNodePickerPopover(); if (typeof closeCanvasDrawerPreview === 'function') closeCanvasDrawerPreview(); selectedId = null; if (typeof _buildTargetProjectId !== 'undefined') _buildTargetProjectId = null; if (typeof canvasShadow !== 'undefined' && canvasShadow) canvasShadow.innerHTML = ''; try { window.SketchWebBridge?.setEditorActive?.(false); } catch (_) {} try { localStorage.removeItem('sw_draft'); } catch {} currentProject = null; projectOpenSnapshot = null; appPrefs.lastOpenProjectId = null; saveAppPrefs(); document.getElementById('swViewEditScreen')?.classList.remove('active'); document.getElementById('swViewsManagerScreen')?.classList.remove('active'); document.getElementById('swManagerScreen')?.classList.remove('active'); document.getElementById('imageManagerScreen')?.classList.remove('active'); document.getElementById('editorScreen').classList.remove('active'); document.getElementById('homeScreen').classList.add('active'); renderHomeProjects(); try { window.SketchWebBridge?.showUnityInterstitialAd?.(); } catch (_) {} }
    let _autoSaveTimer = null;
    function autoSaveCurrent() {
      if (!currentProject) return;
      if (typeof syncActivePageToStore === 'function') syncActivePageToStore();
      const idx = projectsList.findIndex(p => p.id === currentProject.id);
      if (idx >= 0) projectsList[idx] = currentProject;
      clearTimeout(_autoSaveTimer);
      _autoSaveTimer = setTimeout(() => { if (currentProject) { if (typeof syncActivePageToStore === 'function') syncActivePageToStore(); dbSaveProject(currentProject); } }, 350);
    }
    function updateEditorHeaderUI() { if (!currentProject) return; document.getElementById('edProjectName').textContent = currentProject.name; const pTag = currentProject.platform === 'mobile' ? '📱 هاتف' : currentProject.platform === 'desktop' ? '💻 كمبيوتر' : '📱💻 كلاهما'; document.getElementById('edProjectSub').textContent = `index.html • ${pTag}`; }
    function saveHistory() { if (!currentProject) return; historyStack.push(JSON.stringify(currentProject.tree)); if (historyStack.length > 30) historyStack.shift(); redoStack = []; updateUndoRedoUI(); }
    function undo() { if (!historyStack.length || !currentProject) return; redoStack.push(JSON.stringify(currentProject.tree)); currentProject.tree = JSON.parse(historyStack.pop()); if (typeof syncActivePageToStore === 'function') syncActivePageToStore(); selectedId = null; updateUndoRedoUI(); renderCanvas(); }
    function redo() { if (!redoStack.length || !currentProject) return; historyStack.push(JSON.stringify(currentProject.tree)); currentProject.tree = JSON.parse(redoStack.pop()); if (typeof syncActivePageToStore === 'function') syncActivePageToStore(); selectedId = null; updateUndoRedoUI(); renderCanvas(); }
    function updateUndoRedoUI() { document.getElementById('btnUndo').disabled = historyStack.length === 0; document.getElementById('btnRedo').disabled = redoStack.length === 0; }
    function showToast(msg) { const t = document.getElementById('toastMsg'); t.textContent = msg; t.classList.add('show'); clearTimeout(t._tm); t._tm = setTimeout(() => t.classList.remove('show'), 2100); }
    function closeModal() {
      if (_forceUpdateLocked) return;
      if (typeof finalizeLiveEditOnClose === 'function') finalizeLiveEditOnClose();
      const ov = document.getElementById('modalOverlay');
      ov.classList.remove('open');
      ov.classList.remove('live-sheet');
      ov.classList.remove('sw-m3-dialog');
      ov.classList.remove('sw-ev-light-modal');
    }
