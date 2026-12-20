    // ===== قسم المكونات (HTML/JS Components) المطابق لـ Sketchware Pro =====
    // يضم فقط المكونات التي تعمل فعلياً داخل HTML/CSS/JS و WebView بدون أي مكونات شكلية.

    const SW_HTML_COMPONENTS = [
      {
        type: 'intent',
        title: 'Intent',
        prefix: 'intent',
        desc: 'فتح صفحات داخلية، روابط، بريد، اتصال ومشاركة',
        events: [],
        icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="6" cy="6" r="2.5"/><circle cx="18" cy="18" r="2.5"/><path d="M8.5 6h5a3 3 0 0 1 0 6h-3a3 3 0 0 0 0 6h5"/></svg>'
      },
      {
        type: 'sharedpref',
        title: 'SharedPreferences',
        prefix: 'sp',
        desc: 'تخزين واسترجاع البيانات محلياً عبر localStorage',
        events: [],
        icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/><polyline points="17 21 17 13 7 13 7 21"/><polyline points="7 3 7 8 15 8"/></svg>'
      },
      {
        type: 'filepicker',
        title: 'FilePicker',
        prefix: 'fp',
        desc: 'اختيار ملفات وصور من الجهاز عبر input type=file',
        events: [{ key: 'onFilesPicked', label: 'onFilesPicked', hat: 'On files picked', sub: 'تم اختيار ملفات' }],
        icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="8" y1="13" x2="16" y2="13"/><line x1="8" y1="17" x2="13" y2="17"/></svg>'
      },
      {
        type: 'calendar',
        title: 'Calendar',
        prefix: 'cal',
        desc: 'قراءة وتنسيق التاريخ والوقت والحسابات الزمنية',
        events: [],
        icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>'
      },
      {
        type: 'timer',
        title: 'Timer',
        prefix: 'timer',
        desc: 'مؤقت وتنفيذ دوري أو مؤجل عبر setInterval/setTimeout',
        events: [{ key: 'onTick', label: 'onTimerTick', hat: 'On timer tick', sub: 'عند كل نبضة للمؤقت' }],
        icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="13" r="8"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="9" y1="2" x2="15" y2="2"/><line x1="12" y1="2" x2="12" y2="5"/></svg>'
      },
      {
        type: 'dialog',
        title: 'Dialog',
        prefix: 'dlg',
        desc: 'نافذة حوار HTML تفاعلية بزرّي تأكيد وإلغاء',
        events: [
          { key: 'onOk', label: 'onOkClicked', hat: 'On dialog OK', sub: 'عند الضغط على موافق' },
          { key: 'onCancel', label: 'onCancelClicked', hat: 'On dialog Cancel', sub: 'عند الضغط على إلغاء' }
        ],
        icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="3"/><rect x="9.5" y="9.5" width="5" height="5" fill="currentColor" stroke="none"/></svg>'
      },
      {
        type: 'mediaplayer',
        title: 'MediaPlayer',
        prefix: 'mp',
        desc: 'مشغل ملفات صوتية حقيقي HTMLAudioElement',
        events: [{ key: 'onComplete', label: 'onComplete', hat: 'On media complete', sub: 'عند انتهاء التشغيل' }],
        icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="2"/><line x1="3" y1="10" x2="21" y2="10"/><line x1="9" y1="5" x2="7" y2="10"/><line x1="15" y1="5" x2="13" y2="10"/></svg>'
      },
      {
        type: 'soundpool',
        title: 'SoundPool',
        prefix: 'sp_sfx',
        desc: 'مؤثرات صوتية فورية عبر Web Audio / Audio Pool',
        events: [],
        icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M18.8 5.2a9.5 9.5 0 0 1 0 13.6"/></svg>'
      },
      {
        type: 'objectanimator',
        title: 'ObjectAnimator',
        prefix: 'anim',
        desc: 'تحريك العناصر عبر Web Animations (شفافية، تحجيم، تدوير، إزاحة)',
        events: [],
        icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="9" cy="14" r="5"/><circle cx="15" cy="10" r="5" opacity="0.55"/></svg>'
      },
      {
        type: 'requestnetwork',
        title: 'RequestNetwork',
        prefix: 'req',
        desc: 'طلبات HTTP/API حقيقية عبر fetch (GET / POST)',
        events: [
          { key: 'onResponse', label: 'onResponse', hat: 'On response', sub: 'عند نجاح الطلب واستلام الرد' },
          { key: 'onError', label: 'onErrorResponse', hat: 'On error response', sub: 'عند فشل الطلب' }
        ],
        icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5a11 11 0 0 1 14 0"/><path d="M8.5 16a6 6 0 0 1 7 0"/><circle cx="12" cy="19.5" r="1.2" fill="currentColor" stroke="none"/></svg>'
      },
      {
        type: 'progressdialog',
        title: 'ProgressDialog',
        prefix: 'pd',
        desc: 'نافذة تحميل HTML مع رسالة قابلة للإظهار والإخفاء',
        events: [],
        icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="12" cy="8" r="1" fill="currentColor"/><circle cx="15.5" cy="9.5" r="1" fill="currentColor"/><circle cx="16" cy="13" r="1" fill="currentColor"/><circle cx="13.5" cy="16" r="1" fill="currentColor"/><circle cx="9.5" cy="15.5" r="1" fill="currentColor"/><circle cx="8" cy="12" r="1" fill="currentColor"/></svg>'
      },
      {
        type: 'datepickerdialog',
        title: 'DatePickerDialog',
        prefix: 'dpd',
        desc: 'منتقي تاريخ HTML5 تفاعلي',
        events: [{ key: 'onDatePicked', label: 'onDatePicked', hat: 'On date picked', sub: 'عند اختيار تاريخ' }],
        icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="16" height="16" rx="2"/><line x1="7" y1="2" x2="7" y2="6"/><line x1="15" y1="2" x2="15" y2="6"/><line x1="3" y1="9" x2="19" y2="9"/><line x1="19" y1="15" x2="19" y2="21"/><line x1="16" y1="18" x2="22" y2="18"/></svg>'
      },
      {
        type: 'timepickerdialog',
        title: 'TimePickerDialog',
        prefix: 'tpd',
        desc: 'منتقي وقت HTML5 تفاعلي',
        events: [{ key: 'onTimePicked', label: 'onTimePicked', hat: 'On time picked', sub: 'عند اختيار وقت' }],
        icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><polyline points="12 7 12 12 15.5 14"/></svg>'
      },
      {
        type: 'firebasedb',
        title: 'FirebaseDB',
        prefix: 'fbdb',
        desc: 'قاعدة بيانات Firebase Realtime (تحتاج إعداد Library Manager)',
        requiresFirebase: true,
        events: [{ key: 'onChildAdded', label: 'onChildAdded', hat: 'On child added', sub: 'عند إضافة بيانات جديدة' }],
        icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3c2.8 4 6 6.8 6 11a6 6 0 0 1-12 0c0-2.6 1.2-4.7 2.8-6.4.3 1.4 1.2 2.4 2.2 2.9-.3-2.6.2-5 1-7.5z"/><circle cx="17.5" cy="17.5" r="3" fill="#e6eee8"/></svg>'
      },
      {
        type: 'firebaseauth',
        title: 'FirebaseAuth',
        prefix: 'fbauth',
        desc: 'تسجيل الدخول عبر Firebase Web SDK',
        requiresFirebase: true,
        events: [{ key: 'onAuthChanged', label: 'onAuthChanged', hat: 'On auth state changed', sub: 'عند تغير حالة تسجيل الدخول' }],
        icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3c2.8 4 6 6.8 6 11a6 6 0 0 1-12 0c0-2.6 1.2-4.7 2.8-6.4.3 1.4 1.2 2.4 2.2 2.9-.3-2.6.2-5 1-7.5z"/><circle cx="17.5" cy="17" r="2.2" fill="#e6eee8"/></svg>'
      },
      {
        type: 'firebasestorage',
        title: 'FirebaseStorage',
        prefix: 'fbst',
        desc: 'رفع واسترجاع ملفات Firebase Storage Web SDK',
        requiresFirebase: true,
        events: [{ key: 'onUploaded', label: 'onUploadComplete', hat: 'On upload complete', sub: 'عند اكتمال رفع الملف' }],
        icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3c2.8 4 6 6.8 6 11a6 6 0 0 1-12 0c0-2.6 1.2-4.7 2.8-6.4.3 1.4 1.2 2.4 2.2 2.9-.3-2.6.2-5 1-7.5z"/><rect x="14.5" y="14.5" width="6" height="5.5" rx="1" fill="#e6eee8"/></svg>'
      },
      {
        type: 'asynctask',
        title: 'AsyncTask',
        prefix: 'task',
        desc: 'مهام غير متزامنة async/await مع تأخير وحدث بعد التنفيذ',
        events: [{ key: 'onPostExecute', label: 'onPostExecute', hat: 'On post execute', sub: 'بعد اكتمال المهمة' }],
        icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="4" width="16" height="16" rx="2.5"/><path d="M8.5 10.5l2-2 2 2"/><path d="M10.5 8.5v7"/><path d="M15.5 13.5l-2 2-2-2"/><path d="M13.5 15.5v-7"/></svg>'
      }
    ];

    function getSwComponentDef(type) {
      return SW_HTML_COMPONENTS.find(c => c.type === type) || null;
    }

    function ensureProjectComponents(proj = currentProject) {
      if (!proj) return [];
      if (!Array.isArray(proj.components)) proj.components = [];
      return proj.components;
    }

    function updateComponentsTabBadge() {
      const badge = document.getElementById('componentsCountBadge');
      if (!badge || !currentProject) return;
      const count = ensureProjectComponents(currentProject).length;
      badge.textContent = count > 0 ? String(count) : '';
      badge.style.display = count > 0 ? 'inline-flex' : 'none';
    }

    function suggestComponentName(type, proj = currentProject) {
      const def = getSwComponentDef(type);
      const base = def ? def.prefix : 'comp';
      const used = new Set(ensureProjectComponents(proj).map(c => c.name));
      if (!used.has(base)) return base;
      let i = 1;
      while (used.has(base + i)) i++;
      return base + i;
    }

    function getDynamicComponentEvents(proj = currentProject) {
      const out = [];
      ensureProjectComponents(proj).forEach(comp => {
        const def = getSwComponentDef(comp.type);
        if (!def || !Array.isArray(def.events)) return;
        def.events.forEach(ev => {
          out.push({
            id: `comp:${comp.name}:${ev.key}`,
            compName: comp.name,
            compType: comp.type,
            title: `${comp.name}: ${ev.label}`,
            hat: `${comp.name} • ${ev.hat}`,
            subtitle: `${def.title} • ${ev.sub}`
          });
        });
      });
      return out;
    }

    function renderComponentsTab() {
      const panel = document.getElementById('panelComponents');
      if (!panel || !currentProject) return;
      const comps = ensureProjectComponents(currentProject);
      updateComponentsTabBadge();

      const cardsHtml = comps.map((c, idx) => {
        const def = getSwComponentDef(c.type) || { title: c.type, desc: '', events: [], icon: '' };
        const evBadges = (def.events || []).map(ev => {
          const evId = `comp:${c.name}:${ev.key}`;
          const cnt = (currentProject.eventBlocks?.[evId] || []).length;
          return `<button type="button" class="swc-ev-pill${cnt ? ' has-blk' : ''}" onclick="event.stopPropagation(); openComponentEventInBlocks('${escapeJs(evId)}')">${escapeHtml(ev.label)}${cnt ? ` (${cnt})` : ''}</button>`;
        }).join('');
        const fbWarn = def.requiresFirebase && !(currentProject.firebase && currentProject.firebase.enabled && currentProject.firebase.apiKey)
          ? `<div class="swc-warn">يتطلب ضبط Firebase في Library Manager</div>`
          : '';
        return `<div class="swc-card" onclick="openComponentDetailsModal(${idx})">
          <div class="swc-card-ico">${def.icon}</div>
          <div class="swc-card-body">
            <div class="swc-card-title"><strong>${escapeHtml(c.name)}</strong><span class="swc-type-chip">${escapeHtml(def.title)}</span></div>
            <div class="swc-card-desc">${escapeHtml(def.desc)}</div>
            ${fbWarn}
            ${evBadges ? `<div class="swc-ev-row">${evBadges}</div>` : ''}
          </div>
          <button type="button" class="swc-del-btn" title="حذف" onclick="event.stopPropagation(); deleteProjectComponent(${idx})">🗑️</button>
        </div>`;
      }).join('');

      panel.innerHTML = `<div class="swc-root">
        <div class="swc-content">
          ${comps.length ? cardsHtml : `<div class="swc-empty">لا توجد مكونات مضافة بعد<br><small>اضغط زر <b>+</b> بالأسفل لإضافة مكونات HTML/JS</small></div>`}
        </div>
        <button type="button" class="swe-hub-fab" title="Add component" onclick="openAddComponentModal()">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
        </button>
      </div>`;
    }

    function openAddComponentModal() {
      if (!currentProject) return;
      const gridHtml = SW_HTML_COMPONENTS.map(c => `
        <button type="button" class="swc-pick-tile" onclick="promptNewComponentName('${c.type}')">
          <span class="swc-pick-ico">${c.icon}</span>
          <span class="swc-pick-lbl">${escapeHtml(c.title)}</span>
        </button>
      `).join('');

      openModal('', `
        <div class="swc-sheet">
          <div class="swc-sheet-handle"></div>
          <div class="swc-sheet-title">Add component</div>
          <div class="swc-sheet-sub">مكونات تعمل مباشرة مع HTML / JavaScript فقط</div>
          <div class="swc-pick-grid">${gridHtml}</div>
        </div>
      `, false, false);
      document.getElementById('modalOverlay')?.classList.add('sw-ev-light-modal');
    }

    function promptNewComponentName(type) {
      const def = getSwComponentDef(type);
      if (!def || !currentProject) return;
      const suggested = suggestComponentName(type);
      openModal('', `
        <div class="swc-sheet" style="padding:18px 20px 20px;">
          <div style="display:flex;align-items:center;gap:12px;margin-bottom:12px;">
            <span class="swc-pick-ico" style="width:46px;height:46px;border-radius:14px;">${def.icon}</span>
            <div style="flex:1;min-width:0;">
              <div style="font-size:1.05rem;font-weight:700;color:#1b201b;">${escapeHtml(def.title)}</div>
              <div style="font-size:0.75rem;color:#4f5a52;margin-top:2px;">${escapeHtml(def.desc)}</div>
            </div>
          </div>
          <label style="display:block;font-size:0.78rem;font-weight:600;color:#206043;margin-bottom:6px;">اسم المكوّن (ID بالإنجليزية)</label>
          <input id="swcNameInput" class="sw-input" style="background:#fff;color:#111827;border:1.5px solid #c7d4c9;direction:ltr;" value="${escapeAttr(suggested)}" placeholder="${escapeAttr(suggested)}" maxlength="32">
          ${def.requiresFirebase ? `<div class="swc-warn" style="margin-top:8px;">ملاحظة: تأكد من تفعيل Firebase ووضع إعداداته في Library Manager ليعمل في المشروع المُصدَّر.</div>` : ''}
          <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:16px;">
            <button type="button" class="sw-ev-pill-btn cancel" onclick="openAddComponentModal()">رجوع</button>
            <button type="button" class="sw-ev-pill-btn add" onclick="confirmAddComponent('${def.type}')">إضافة</button>
          </div>
        </div>
      `, false, false);
      document.getElementById('modalOverlay')?.classList.add('sw-ev-light-modal');
      setTimeout(() => document.getElementById('swcNameInput')?.focus(), 80);
    }

    function confirmAddComponent(type) {
      const def = getSwComponentDef(type);
      if (!def || !currentProject) return;
      const inp = document.getElementById('swcNameInput');
      const rawName = String(inp?.value || '').trim().replace(/[^a-zA-Z0-9_]/g, '_');
      if (!rawName || /^[0-9]/.test(rawName)) {
        showToast('اكتب اسماً إنجليزياً يبدأ بحرف (مثل: intent1)');
        return;
      }
      const comps = ensureProjectComponents(currentProject);
      if (comps.some(c => c.name === rawName)) {
        showToast('هذا الاسم مستخدم بالفعل!');
        return;
      }
      comps.push({
        id: 'comp_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
        type: def.type,
        name: rawName,
        createdAt: Date.now()
      });
      if (typeof ensureAddedEventsList === 'function') ensureAddedEventsList(currentProject);
      (def.events || []).forEach(ev => {
        const evId = `comp:${rawName}:${ev.key}`;
        if (!currentProject.addedEvents.includes(evId)) currentProject.addedEvents.push(evId);
      });
      if (typeof syncBlocksToCodeFiles === 'function') syncBlocksToCodeFiles(currentProject);
      autoSaveCurrent();
      document.getElementById('modalOverlay')?.classList.remove('sw-ev-light-modal');
      closeModal();
      renderComponentsTab();
      showToast(`تمت إضافة ${rawName} (${def.title}) ✅`);
    }

    function deleteProjectComponent(idx) {
      if (!currentProject) return;
      const comps = ensureProjectComponents(currentProject);
      const comp = comps[idx];
      if (!comp) return;
      openModal('حذف المكوّن', `
        <div style="font-size:0.86rem;line-height:1.6;">هل تريد حذف المكوّن <b>${escapeHtml(comp.name)}</b>؟<br><span style="color:var(--sw-muted);font-size:0.78rem;">سيتم إزالة أحداثه من قائمة Component.</span></div>
        <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:14px;">
          <button type="button" class="sw-btn" onclick="closeModal()">إلغاء</button>
          <button type="button" class="sw-btn danger" onclick="confirmDeleteProjectComponent(${idx})">حذف</button>
        </div>
      `);
    }

    function confirmDeleteProjectComponent(idx) {
      const comps = ensureProjectComponents(currentProject);
      const comp = comps[idx];
      if (comp) {
        const prefix = `comp:${comp.name}:`;
        if (Array.isArray(currentProject.addedEvents)) {
          currentProject.addedEvents = currentProject.addedEvents.filter(e => !e.startsWith(prefix));
        }
        comps.splice(idx, 1);
        if (typeof syncBlocksToCodeFiles === 'function') syncBlocksToCodeFiles(currentProject);
        autoSaveCurrent();
      }
      closeModal();
      renderComponentsTab();
      showToast('تم حذف المكوّن');
    }

    function openComponentEventInBlocks(evId) {
      if (!currentProject) return;
      if (typeof ensureAddedEventsList === 'function') ensureAddedEventsList(currentProject);
      if (!currentProject.addedEvents.includes(evId)) currentProject.addedEvents.push(evId);
      blkHubCategory = 'component';
      blkEventName = evId;
      blkViewMode = 'editor';
      blkInsertIdx = null;
      autoSaveCurrent();
      switchMainTab('blocks', document.querySelector('.sw-tab-btn[data-mtab="blocks"]'));
    }

    function openComponentDetailsModal(idx) {
      const comp = ensureProjectComponents(currentProject)[idx];
      if (!comp) return;
      const def = getSwComponentDef(comp.type);
      if (!def) return;
      const evBtns = (def.events || []).map(ev => {
        const evId = `comp:${comp.name}:${ev.key}`;
        const cnt = (currentProject.eventBlocks?.[evId] || []).length;
        return `<button type="button" class="sw-btn primary" style="justify-content:space-between;width:100%;" onclick="closeModal(); openComponentEventInBlocks('${escapeJs(evId)}')"><span>⚡ ${escapeHtml(comp.name)}: ${escapeHtml(ev.label)}</span><span>${cnt ? cnt + ' بلوك' : 'فتح'}</span></button>`;
      }).join('');
      const sampleCode = getComponentSampleSnippet(comp);
      openModal(`${def.title}: ${comp.name}`, `
        <div style="font-size:0.82rem;color:var(--sw-muted);margin-bottom:10px;">${escapeHtml(def.desc)}</div>
        ${evBtns ? `<div style="display:flex;flex-direction:column;gap:6px;margin-bottom:12px;">${evBtns}</div>` : ''}
        <div style="font-size:0.74rem;color:var(--sw-accent);margin-bottom:4px;font-weight:700;">مثال سريع للاستخدام في script.js:</div>
        <pre style="direction:ltr;text-align:left;background:var(--sw-bg);border:1px solid var(--sw-border);border-radius:10px;padding:10px;font-size:0.72rem;overflow-x:auto;color:var(--sw-text);margin:0;">${escapeHtml(sampleCode)}</pre>
        ${def.requiresFirebase ? `<button type="button" class="sw-btn" style="width:100%;margin-top:10px;" onclick="closeModal(); openFirebaseSettingsModal();">⚙️ فتح إعدادات Firebase</button>` : ''}
        <div style="display:flex;justify-content:space-between;gap:8px;margin-top:14px;">
          <button type="button" class="sw-btn danger" onclick="closeModal(); deleteProjectComponent(${idx});">حذف</button>
          <button type="button" class="sw-btn" onclick="closeModal();">إغلاق</button>
        </div>
      `);
    }

    function getComponentSampleSnippet(comp) {
      const n = comp.name;
      switch (comp.type) {
        case 'intent': return `window.__swComp.${n}.openUrl("https://example.com");\nwindow.__swComp.${n}.openPage("page2.html");`;
        case 'sharedpref': return `window.__swComp.${n}.set("name", "Ali");\nconst v = window.__swComp.${n}.get("name");`;
        case 'filepicker': return `window.__swComp.${n}.pick("image/*");\n// النتيجة في حدث onFilesPicked`;
        case 'calendar': return `const today = window.__swComp.${n}.format("YYYY-MM-DD");`;
        case 'timer': return `window.__swComp.${n}.start(1000);\nwindow.__swComp.${n}.stop();`;
        case 'dialog': return `window.__swComp.${n}.show("تنبيه", "هل أنت متأكد؟");`;
        case 'progressdialog': return `window.__swComp.${n}.show("جاري التحميل...");\nwindow.__swComp.${n}.hide();`;
        case 'datepickerdialog': return `window.__swComp.${n}.show();`;
        case 'timepickerdialog': return `window.__swComp.${n}.show();`;
        case 'objectanimator': return `window.__swComp.${n}.animate("button1", "alpha", 0, 1, 500);`;
        case 'mediaplayer': return `window.__swComp.${n}.play("https://.../audio.mp3");`;
        case 'soundpool': return `window.__swComp.${n}.beep(880, 120);`;
        case 'requestnetwork': return `window.__swComp.${n}.request("GET", "https://api.example.com");`;
        case 'asynctask': return `window.__swComp.${n}.runAfter(1500);`;
        case 'firebasedb': return `window.__swComp.${n}.set("msg", "hello");`;
        case 'firebaseauth': return `window.__swComp.${n}.signIn("a@b.com", "123456");`;
        case 'firebasestorage': return `window.__swComp.${n}.upload("uploads/file.png", fileObj);`;
        default: return `window.__swComp.${n}`;
      }
    }

    // ===== مولّد كود التشغيل الحقيقي للمكونات داخل ملف HTML المُصدَّر والمعاينة =====
    function buildComponentsRuntimeJS(proj = currentProject) {
      const comps = ensureProjectComponents(proj);
      if (!comps.length) return '';
      const projPrefix = String(proj.id || 'sw').replace(/[^a-zA-Z0-9_]/g, '_');
      const spec = comps.map(c => ({ name: c.name, type: c.type }));
      return `(function(){
  var C = window.__swComp = window.__swComp || {};
  var E = window.__swBlockEvents = window.__swBlockEvents || {};
  function emit(name, key, arg){
    var fn = E['comp:' + name + ':' + key];
    if (typeof fn === 'function') { try { fn(arg); } catch(e) { console.error(e); } }
    if (key === 'onTick' && typeof E['comp:timer'] === 'function') { try { E['comp:timer'](arg); } catch(e) {} }
    if (key === 'onResponse' && typeof E['comp:request'] === 'function') { try { E['comp:request'](arg); } catch(e) {} }
    if (key === 'onOk' && typeof E['comp:dialog'] === 'function') { try { E['comp:dialog'](arg); } catch(e) {} }
    if (key === 'onChildAdded' && typeof E['comp:firebase'] === 'function') { try { E['comp:firebase'](arg); } catch(e) {} }
  }
  function makeOverlay(innerHtml){
    var ov = document.createElement('div');
    ov.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,.48);z-index:99990;display:flex;align-items:center;justify-content:center;padding:18px;font-family:system-ui,sans-serif;';
    var box = document.createElement('div');
    box.style.cssText = 'width:100%;max-width:340px;background:#fff;color:#0f172a;border-radius:18px;padding:18px;box-shadow:0 16px 40px rgba(0,0,0,.3);';
    box.innerHTML = innerHtml;
    ov.appendChild(box);
    document.body.appendChild(ov);
    return { ov: ov, box: box };
  }
  var defs = ${JSON.stringify(spec)};
  defs.forEach(function(item){
    var n = item.name, t = item.type;
    if (t === 'intent') {
      C[n] = {
        openUrl: function(u){ var s = String(u||'').trim(); if(!s) return; if(window.__swOpenExternalUrl) window.__swOpenExternalUrl(s); else window.open(s,'_blank','noopener'); },
        openPage: function(p){ var s = String(p||'index.html').trim(); window.location.href = s; },
        share: function(title, text, url){ if(navigator.share){ navigator.share({title:title||'',text:text||'',url:url||''}).catch(function(){}); } else if(navigator.clipboard){ navigator.clipboard.writeText(String(text||url||'')); if(window.__swRuntimeToast) window.__swRuntimeToast('تم النسخ للمشاركة'); } },
        call: function(num){ window.location.href = 'tel:' + String(num||'').replace(/[^0-9+*#]/g,''); },
        mail: function(addr, subj){ window.location.href = 'mailto:' + encodeURIComponent(addr||'') + (subj ? '?subject=' + encodeURIComponent(subj) : ''); }
      };
    } else if (t === 'sharedpref') {
      var pfx = 'sw_sp_${projPrefix}_' + n + '_';
      C[n] = {
        set: function(k, v){ try{ localStorage.setItem(pfx + String(k), String(v ?? '')); }catch(e){} },
        get: function(k, def){ try{ var v = localStorage.getItem(pfx + String(k)); return v === null ? (def ?? '') : v; }catch(e){ return def ?? ''; } },
        remove: function(k){ try{ localStorage.removeItem(pfx + String(k)); }catch(e){} },
        clear: function(){ try{ Object.keys(localStorage).forEach(function(k){ if(k.indexOf(pfx)===0) localStorage.removeItem(k); }); }catch(e){} }
      };
    } else if (t === 'filepicker') {
      var inp = null;
      C[n] = {
        lastFiles: [],
        lastFileName: '',
        pick: function(accept, multiple){
          if(!inp){
            inp = document.createElement('input');
            inp.type = 'file';
            inp.style.display = 'none';
            document.body.appendChild(inp);
            inp.addEventListener('change', function(){
              var arr = Array.from(inp.files || []);
              C[n].lastFiles = arr;
              C[n].lastFileName = arr[0] ? arr[0].name : '';
              window[n + '_files'] = arr;
              emit(n, 'onFilesPicked', arr);
            });
          }
          inp.accept = accept || '*/*';
          inp.multiple = !!multiple;
          inp.value = '';
          inp.click();
        }
      };
    } else if (t === 'calendar') {
      var d = new Date();
      C[n] = {
        now: function(){ d = new Date(); return d.getTime(); },
        addDays: function(days){ d = new Date(d.getTime() + Number(days||0)*86400000); return d.getTime(); },
        format: function(fmt){
          var pad = function(x){ return String(x).padStart(2,'0'); };
          return String(fmt || 'YYYY-MM-DD HH:mm')
            .replace('YYYY', d.getFullYear())
            .replace('MM', pad(d.getMonth()+1))
            .replace('DD', pad(d.getDate()))
            .replace('HH', pad(d.getHours()))
            .replace('mm', pad(d.getMinutes()))
            .replace('ss', pad(d.getSeconds()));
        }
      };
    } else if (t === 'timer') {
      var tid = null;
      C[n] = {
        start: function(ms){ if(tid) clearInterval(tid); tid = setInterval(function(){ emit(n, 'onTick'); }, Math.max(50, Number(ms)||1000)); },
        after: function(ms){ if(tid) clearTimeout(tid); tid = setTimeout(function(){ emit(n, 'onTick'); }, Math.max(0, Number(ms)||1000)); },
        stop: function(){ if(tid){ clearInterval(tid); clearTimeout(tid); tid = null; } }
      };
    } else if (t === 'dialog') {
      var curOv = null;
      C[n] = {
        show: function(title, msg, okLbl, cancelLbl){
          if(curOv) curOv.remove();
          var m = makeOverlay('<div style="font-size:17px;font-weight:700;margin-bottom:8px;"></div><div style="font-size:14px;color:#334155;line-height:1.5;margin-bottom:16px;"></div><div style="display:flex;justify-content:flex-end;gap:8px;"><button data-dlg="cancel" style="border:1px solid #cbd5e1;background:#f8fafc;color:#0f172a;padding:8px 16px;border-radius:10px;font-weight:600;cursor:pointer;"></button><button data-dlg="ok" style="border:none;background:#2563eb;color:#fff;padding:8px 16px;border-radius:10px;font-weight:700;cursor:pointer;"></button></div>');
          curOv = m.ov;
          var kids = m.box.children;
          kids[0].textContent = String(title || 'تنبيه');
          kids[1].textContent = String(msg || '');
          var btnC = m.box.querySelector('[data-dlg="cancel"]');
          var btnO = m.box.querySelector('[data-dlg="ok"]');
          btnC.textContent = String(cancelLbl || 'إلغاء');
          btnO.textContent = String(okLbl || 'موافق');
          btnC.onclick = function(){ m.ov.remove(); curOv = null; emit(n, 'onCancel'); };
          btnO.onclick = function(){ m.ov.remove(); curOv = null; emit(n, 'onOk'); };
        },
        hide: function(){ if(curOv){ curOv.remove(); curOv = null; } }
      };
    } else if (t === 'progressdialog') {
      var pOv = null;
      C[n] = {
        show: function(msg){
          if(pOv) pOv.remove();
          var m = makeOverlay('<div style="display:flex;align-items:center;gap:14px;"><div style="width:28px;height:28px;border:3px solid #cbd5e1;border-top-color:#2563eb;border-radius:50%;animation:swSpin .75s linear infinite;flex-shrink:0;"></div><div style="font-size:14px;font-weight:600;color:#0f172a;"></div></div>');
          m.box.querySelector('div:last-child').textContent = String(msg || 'جاري التحميل...');
          pOv = m.ov;
        },
        hide: function(){ if(pOv){ pOv.remove(); pOv = null; } }
      };
    } else if (t === 'datepickerdialog') {
      C[n] = {
        lastDate: '',
        show: function(defDate){
          var m = makeOverlay('<div style="font-size:16px;font-weight:700;margin-bottom:10px;">اختر التاريخ</div><input type="date" style="width:100%;padding:10px;border:1.5px solid #cbd5e1;border-radius:10px;font-size:15px;box-sizing:border-box;"><div style="display:flex;justify-content:flex-end;gap:8px;margin-top:14px;"><button data-d="c" style="border:1px solid #cbd5e1;background:#f8fafc;padding:8px 14px;border-radius:10px;cursor:pointer;">إلغاء</button><button data-d="o" style="border:none;background:#2563eb;color:#fff;padding:8px 16px;border-radius:10px;font-weight:700;cursor:pointer;">اختيار</button></div>');
          var inp = m.box.querySelector('input');
          if(defDate) inp.value = defDate;
          m.box.querySelector('[data-d="c"]').onclick = function(){ m.ov.remove(); };
          m.box.querySelector('[data-d="o"]').onclick = function(){ C[n].lastDate = inp.value; window[n + '_date'] = inp.value; m.ov.remove(); emit(n, 'onDatePicked', inp.value); };
        }
      };
    } else if (t === 'timepickerdialog') {
      C[n] = {
        lastTime: '',
        show: function(defTime){
          var m = makeOverlay('<div style="font-size:16px;font-weight:700;margin-bottom:10px;">اختر الوقت</div><input type="time" style="width:100%;padding:10px;border:1.5px solid #cbd5e1;border-radius:10px;font-size:15px;box-sizing:border-box;"><div style="display:flex;justify-content:flex-end;gap:8px;margin-top:14px;"><button data-t="c" style="border:1px solid #cbd5e1;background:#f8fafc;padding:8px 14px;border-radius:10px;cursor:pointer;">إلغاء</button><button data-t="o" style="border:none;background:#2563eb;color:#fff;padding:8px 16px;border-radius:10px;font-weight:700;cursor:pointer;">اختيار</button></div>');
          var inp = m.box.querySelector('input');
          if(defTime) inp.value = defTime;
          m.box.querySelector('[data-t="c"]').onclick = function(){ m.ov.remove(); };
          m.box.querySelector('[data-t="o"]').onclick = function(){ C[n].lastTime = inp.value; window[n + '_time'] = inp.value; m.ov.remove(); emit(n, 'onTimePicked', inp.value); };
        }
      };
    } else if (t === 'objectanimator') {
      C[n] = {
        animate: function(id, prop, fromVal, toVal, ms){
          var el = document.getElementById(id); if(!el) return;
          var dur = Math.max(50, Number(ms)||400);
          var kf = [{}, {}];
          if(prop === 'alpha'){ kf[0].opacity = Number(fromVal); kf[1].opacity = Number(toVal); }
          else if(prop === 'rotation'){ kf[0].transform = 'rotate(' + Number(fromVal) + 'deg)'; kf[1].transform = 'rotate(' + Number(toVal) + 'deg)'; }
          else if(prop === 'scale'){ kf[0].transform = 'scale(' + Number(fromVal) + ')'; kf[1].transform = 'scale(' + Number(toVal) + ')'; }
          else if(prop === 'translationX'){ kf[0].transform = 'translateX(' + Number(fromVal) + 'px)'; kf[1].transform = 'translateX(' + Number(toVal) + 'px)'; }
          else if(prop === 'translationY'){ kf[0].transform = 'translateY(' + Number(fromVal) + 'px)'; kf[1].transform = 'translateY(' + Number(toVal) + 'px)'; }
          if(el.animate) el.animate(kf, { duration: dur, fill: 'forwards', easing: 'ease' });
        }
      };
    } else if (t === 'mediaplayer') {
      var aud = new Audio();
      aud.addEventListener('ended', function(){ emit(n, 'onComplete'); });
      C[n] = {
        play: function(src){ if(src){ var r = window.__swResolveAsset ? window.__swResolveAsset(src) : src; if(aud.src !== r) aud.src = r; } aud.play().catch(function(){}); },
        pause: function(){ aud.pause(); },
        stop: function(){ aud.pause(); aud.currentTime = 0; },
        setLoop: function(v){ aud.loop = !!v; },
        setVolume: function(v){ aud.volume = Math.max(0, Math.min(1, Number(v))); }
      };
    } else if (t === 'soundpool') {
      var pool = {};
      C[n] = {
        load: function(id, src){ pool[id] = window.__swResolveAsset ? window.__swResolveAsset(src) : src; },
        play: function(id){ var src = pool[id] || (window.__swResolveAsset ? window.__swResolveAsset(id) : id); if(!src) return; var a = new Audio(src); a.play().catch(function(){}); },
        beep: function(freq, ms){ try{ var AC = window.AudioContext || window.webkitAudioContext; var ctx = new AC(); var osc = ctx.createOscillator(); var g = ctx.createGain(); osc.frequency.value = Number(freq)||880; osc.connect(g); g.connect(ctx.destination); osc.start(); setTimeout(function(){ osc.stop(); ctx.close(); }, Number(ms)||120); }catch(e){} }
      };
    } else if (t === 'requestnetwork') {
      C[n] = {
        lastResponse: '',
        request: function(method, url, body){
          var opts = { method: String(method||'GET').toUpperCase() };
          if(body && opts.method !== 'GET' && opts.method !== 'HEAD'){
            opts.headers = { 'Content-Type': 'application/json' };
            opts.body = typeof body === 'string' ? body : JSON.stringify(body);
          }
          return fetch(String(url||''), opts).then(function(r){ return r.text(); }).then(function(txt){
            C[n].lastResponse = txt;
            window[n + '_response'] = txt;
            emit(n, 'onResponse', txt);
            return txt;
          }).catch(function(err){
            var msg = err && err.message ? err.message : String(err);
            window[n + '_error'] = msg;
            emit(n, 'onError', msg);
          });
        }
      };
    } else if (t === 'asynctask') {
      C[n] = {
        runAfter: function(ms){
          setTimeout(function(){ emit(n, 'onPostExecute'); }, Math.max(0, Number(ms)||500));
        }
      };
    } else if (t === 'firebasedb') {
      C[n] = {
        set: function(path, val){ if(window.firebase && firebase.database) firebase.database().ref(String(path||'data')).set(val); },
        push: function(path, val){ if(window.firebase && firebase.database) firebase.database().ref(String(path||'items')).push(val); },
        remove: function(path){ if(window.firebase && firebase.database) firebase.database().ref(String(path||'data')).remove(); },
        get: function(path, viewId){ if(window.firebase && firebase.database) firebase.database().ref(String(path||'data')).once('value').then(function(s){ var el=document.getElementById(viewId); if(el) el.innerText = String(s.val() ?? ''); }); },
        listen: function(path){ if(window.firebase && firebase.database) firebase.database().ref(String(path||'items')).on('child_added', function(s){ window[n + '_data'] = s.val(); emit(n, 'onChildAdded', s.val()); }); }
      };
    } else if (t === 'firebaseauth') {
      C[n] = {
        signIn: function(e, p){ if(window.firebase && firebase.auth) firebase.auth().signInWithEmailAndPassword(e, p).catch(function(err){ if(window.__swRuntimeToast) window.__swRuntimeToast(err.message); }); },
        signUp: function(e, p){ if(window.firebase && firebase.auth) firebase.auth().createUserWithEmailAndPassword(e, p).catch(function(err){ if(window.__swRuntimeToast) window.__swRuntimeToast(err.message); }); },
        signOut: function(){ if(window.firebase && firebase.auth) firebase.auth().signOut(); },
        listen: function(){ if(window.firebase && firebase.auth) firebase.auth().onAuthStateChanged(function(u){ window[n + '_user'] = u; emit(n, 'onAuthChanged', u); }); }
      };
    } else if (t === 'firebasestorage') {
      C[n] = {
        lastUrl: '',
        upload: function(path, fileObj){
          if(!(window.firebase && firebase.storage && fileObj)) return;
          firebase.storage().ref(String(path || ('uploads/' + (fileObj.name || 'file')))).put(fileObj).then(function(snap){ return snap.ref.getDownloadURL(); }).then(function(url){
            C[n].lastUrl = url;
            window[n + '_url'] = url;
            emit(n, 'onUploaded', url);
          }).catch(function(err){ if(window.__swRuntimeToast) window.__swRuntimeToast(err.message); });
        },
        deleteFile: function(path){ if(window.firebase && firebase.storage) firebase.storage().ref(String(path||'')).delete(); }
      };
    }
  });
})();`;
    }
