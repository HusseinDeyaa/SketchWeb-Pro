    function clearAllTouchGhosts() {
      try {
        if (typeof window._activeDragCleanup === 'function') {
          const fn = window._activeDragCleanup;
          window._activeDragCleanup = null;
          fn();
        }
      } catch (_) {}
      document.querySelectorAll('.touch-ghost').forEach(g => g.remove());
      document.querySelectorAll('.drag-over').forEach(el => el.classList.remove('drag-over'));
      if (typeof removeDropPlaceholder === 'function') removeDropPlaceholder();
      if (typeof canvasShadow !== 'undefined' && canvasShadow) {
        canvasShadow.querySelectorAll('.drag-over, .drag-target-active').forEach(el => {
          el.classList.remove('drag-over');
          el.classList.remove('drag-target-active');
          el.removeAttribute('data-drop-label');
        });
        canvasShadow.querySelectorAll('.dragging-src').forEach(el => el.classList.remove('dragging-src'));
      }
      if (typeof swTrashHot === 'function') swTrashHot(-1, -1);
    }
    window.addEventListener('touchcancel', clearAllTouchGhosts, { passive: true });
    window.addEventListener('pointercancel', clearAllTouchGhosts, { passive: true });
    window.addEventListener('blur', clearAllTouchGhosts);
    document.addEventListener('visibilitychange', () => { if (document.hidden) clearAllTouchGhosts(); });

    function pickDefaultAdUnitForType(adType) {
      const projUnits = Array.isArray(currentProject?.adUnits) && currentProject.adUnits.length ? currentProject.adUnits : [];
      const accUnits = Array.isArray(appPrefs?.account?.adUnits) ? appPrefs.account.adUnits : [];
      const units = projUnits.length ? projUnits : accUnits;
      if (!units.length) return null;
      const byType = units.find(u => {
        if (!u || u.enabled === false) return false;
        const name = String(u.name || u.displayName || '').toLowerCase();
        const type = String(u.type || '').toLowerCase();
        if (adType === 'ad_infeed') return type.includes('feed') || name.includes('feed');
        if (adType === 'ad_inarticle') return type.includes('article') || name.includes('article');
        if (adType === 'ad_multiplex') return type.includes('matched') || type.includes('multiplex') || name.includes('multiplex');
        return type.includes('display');
      });
      if (byType && byType.slotId) return byType;
      return units.find(u => u && u.enabled !== false && u.slotId) || null;
    }

    function pickDefaultAdSlotForType(adType) {
      const u = pickDefaultAdUnitForType(adType);
      return (u && u.slotId) ? String(u.slotId).trim() : '';
    }

    function autoInjectAdsenseForNode(node) {
      if (!currentProject || !node || !isAdType(node.type)) return false;
      const pub = normalizeAdsensePubId(node.props?.pubId || '') ||
                  normalizeAdsensePubId(currentProject.adsensePubId || '') ||
                  normalizeAdsensePubId(appPrefs?.account?.pubId || '');
      const matchedUnit = pickDefaultAdUnitForType(node.type);
      if (pub) {
        node.props.pubId = pub;
        if (!currentProject.adsensePubId) currentProject.adsensePubId = pub;
      }
      if (matchedUnit) {
        if (!node.props.slotId && matchedUnit.slotId) node.props.slotId = String(matchedUnit.slotId).trim();
        if (!node.props.layoutKey && matchedUnit.layoutKey) node.props.layoutKey = String(matchedUnit.layoutKey).trim();
      }
      currentProject.adsEnabled = true;
      currentProject.libraries = { ...(currentProject.libraries || {}), admob: true };
      if (!Array.isArray(currentProject.adUnits) || !currentProject.adUnits.length) {
        if (Array.isArray(appPrefs?.account?.adUnits) && appPrefs.account.adUnits.length) {
          currentProject.adUnits = JSON.parse(JSON.stringify(appPrefs.account.adUnits));
        }
      }
      if (typeof syncActivePageToStore === 'function') syncActivePageToStore();
      if (typeof syncBlocksToCodeFiles === 'function') syncBlocksToCodeFiles(currentProject);
      if (typeof refreshCodeFileSelector === 'function') refreshCodeFileSelector(true);
      autoSaveCurrent();
      return Boolean(pub);
    }

    const SINGLE_LEN_KEYS = new Set(['width','height','minWidth','minHeight','maxWidth','maxHeight','fontSize','gap','left','top','right','bottom','letterSpacing','translationX','translationY']);
    const MULTI_LEN_KEYS = new Set(['padding','margin','borderRadius']);
    function toLatinDigits(s) {
      return String(s ?? '').replace(/[٠-٩]/g, d => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d))).replace(/[۰-۹]/g, d => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)));
    }
    function normalizeCssToken(tok) {
      const t = tok.trim();
      if (!t) return '';
      const low = t.toLowerCase();
      if (low === 'match_parent' || low === 'fill_parent') return '100%';
      if (low === 'wrap_content') return 'auto';
      if (/^-?\d+(\.\d+)?(dp|sp|dip)$/i.test(t)) return t.replace(/(dp|sp|dip)$/i, 'px');
      if (/^-?\d+(\.\d+)?$/.test(t)) return t + 'px';
      return t;
    }
    function normalizeCssUnit(key, raw) {
      const cleaned = toLatinDigits(raw).trim();
      if (!cleaned) return '';
      if (SINGLE_LEN_KEYS.has(key)) return normalizeCssToken(cleaned);
      if (MULTI_LEN_KEYS.has(key)) return cleaned.split(/\s+/).map(normalizeCssToken).filter(Boolean).join(' ');
      return cleaned;
    }

    const DEFAULT_IMAGE_SVG_DATA = 'data:image/svg+xml;utf8,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="72" height="72" viewBox="0 0 96 96"><rect width="96" height="96" rx="16" fill="#eef2f6"/><path d="M32 42h32v24a4 4 0 01-4 4H36a4 4 0 01-4-4V42zm4-4a12 12 0 0124 0H36zm4-9l-3-5m22 5l3-5M24 44v14m48-14v14M40 70v10m16-10v10" stroke="#757575" stroke-width="5" stroke-linecap="round" fill="#757575"/></svg>');
    const CONTAINER_TYPES = ['linear_h','linear_v','relativelayout','scroll_h','scroll_v','grid2','centerbox','card','swiperefresh','container_tag'];
    function isContainerType(type) { return CONTAINER_TYPES.includes(type); }
    function isAdType(type) { return type && type.startsWith('ad_'); }
    function collectAllUsedNodeIds(proj) {
      const used = new Set();
      if (!proj) return used;
      const walk = (list) => {
        if (!Array.isArray(list)) return;
        for (const n of list) {
          if (!n) continue;
          if (n.id) used.add(String(n.id));
          if (Array.isArray(n.children)) walk(n.children);
        }
      };
      walk(proj.tree);
      if (Array.isArray(proj.pages)) proj.pages.forEach(pg => walk(pg && pg.tree));
      if (Array.isArray(proj.customViews)) proj.customViews.forEach(cv => walk(cv && cv.tree));
      return used;
    }
    function generateUniqueNodeId(type, proj = currentProject, extraUsed = null) {
      const prefix = String(type || 'view').replace(/_/g, '').replace(/[^a-zA-Z0-9]/g, '') || 'view';
      const used = collectAllUsedNodeIds(proj);
      if (extraUsed) extraUsed.forEach(id => used.add(String(id)));
      let num = Math.max(1, idCounter || 1);
      while (used.has(prefix + num)) num++;
      let candidate = prefix + num;
      // Ensure strictly unused across entire project even if counter was lower
      let fallback = 1;
      while (used.has(candidate)) { candidate = prefix + (fallback++); }
      idCounter = num + 1;
      return candidate;
    }
    function ensureUniqueTreeIds(proj) {
      if (!proj) return false;
      const seen = new Set();
      let changed = false;
      const walk = (list) => {
        if (!Array.isArray(list)) return;
        for (const n of list) {
          if (!n) continue;
          const prefix = String(n.type || 'view').replace(/_/g, '').replace(/[^a-zA-Z0-9]/g, '') || 'view';
          const curId = n.id ? String(n.id).trim() : '';
          if (!curId || seen.has(curId)) {
            let num = 1;
            while (seen.has(prefix + num)) num++;
            const newId = prefix + num;
            n.id = newId;
            changed = true;
            if (num >= idCounter) idCounter = num + 1;
          } else {
            const m = curId.match(/(\d+)$/);
            if (m) {
              const v = parseInt(m[1], 10);
              if (Number.isFinite(v) && v >= idCounter) idCounter = v + 1;
            }
          }
          seen.add(n.id);
          if (Array.isArray(n.children)) walk(n.children);
        }
      };
      walk(proj.tree);
      if (Array.isArray(proj.pages)) {
        proj.pages.forEach(pg => {
          if (!pg || pg.tree === proj.tree) return;
          walk(pg.tree);
        });
      }
      if (Array.isArray(proj.customViews)) {
        proj.customViews.forEach(cv => {
          if (!cv || cv.tree === proj.tree) return;
          walk(cv.tree);
        });
      }
      return changed;
    }
    function createNode(type) {
      const id = generateUniqueNodeId(type, currentProject);
      const base = { id, name: '', type, tag: null, className: '', attrs: {}, customAttrs: {}, props: {}, style: { margin: '0px', padding: '8px', borderRadius: '0px', width: '100%', height: 'auto' }, event: { type: 'none', value: '' }, children: [] };
      const autoSlot = isAdType(type) ? pickDefaultAdSlotForType(type) : '';
      const autoPub = isAdType(type) ? (normalizeAdsensePubId(currentProject?.adsensePubId || '') || normalizeAdsensePubId(appPrefs?.account?.pubId || '')) : '';
      const autoUnit = isAdType(type) ? pickDefaultAdUnitForType(type) : null;
      const autoLayoutKey = autoUnit?.layoutKey ? String(autoUnit.layoutKey).trim() : '';
      switch (type) {
        case 'linear_h': base.style = { ...base.style, display: 'flex', flexDirection: 'row', gap: '6px', alignItems: 'flex-start', overflow: 'hidden', backgroundColor: 'transparent', padding: '8px', width: '100%', height: 'auto' }; break;
        case 'linear_v': base.style = { ...base.style, display: 'flex', flexDirection: 'column', gap: '6px', overflow: 'hidden', backgroundColor: 'transparent', padding: '8px', width: '100%', height: 'auto' }; break;
        case 'relativelayout': base.style = { ...base.style, position: 'relative', minHeight: '180px', overflow: 'hidden', backgroundColor: 'transparent', padding: '8px', width: '100%', height: 'auto' }; break;
        case 'scroll_h': base.style = { ...base.style, display: 'flex', flexDirection: 'row', gap: '8px', overflowX: 'auto', overflowY: 'hidden', backgroundColor: 'transparent', padding: '8px', width: '100%', height: 'auto', minHeight: '64px' }; break;
        case 'scroll_v': base.style = { ...base.style, display: 'flex', flexDirection: 'column', gap: '6px', overflowY: 'auto', overflowX: 'hidden', backgroundColor: 'transparent', padding: '8px', width: '100%', height: 'auto', minHeight: '88px' }; break;
        case 'grid2': base.style = { ...base.style, display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', backgroundColor: 'transparent', padding: '8px', width: '100%', height: 'auto' }; break;
        case 'centerbox': base.style = { ...base.style, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '90px', overflow: 'hidden', backgroundColor: 'transparent', padding: '12px', width: '100%', height: 'auto' }; break;
        case 'swiperefresh': base.style = { ...base.style, display: 'flex', flexDirection: 'column', gap: '6px', minHeight: '96px', overflow: 'hidden', backgroundColor: '#f8fafc', border: '1px dashed #93c5fd', borderRadius: '8px', padding: '8px', width: '100%', height: 'auto' }; break;
        case 'spacer': base.style = { width: '100%', height: '24px', margin: '0px', padding: '0px', backgroundColor: 'transparent' }; break;
        case 'ad_banner': base.props = { pubId: autoPub, slotId: autoSlot, layoutKey: autoLayoutKey, adLabel: 'إعلان صوري (Display)' }; base.style = { ...base.style, width: '100%', minHeight: '52px', margin: '4px 0px', padding: '6px' }; break;
        case 'ad_large_banner': base.props = { pubId: autoPub, slotId: autoSlot, layoutKey: autoLayoutKey, adLabel: 'بانر كبير 320×100' }; base.style = { ...base.style, width: '100%', minHeight: '100px', margin: '4px 0px', padding: '6px' }; break;
        case 'ad_rectangle': base.props = { pubId: autoPub, slotId: autoSlot, layoutKey: autoLayoutKey, adLabel: 'إعلان مربع 300×250' }; base.style = { ...base.style, width: '100%', maxWidth: '300px', minHeight: '250px', margin: '8px auto', padding: '6px', alignSelf: 'center' }; break;
        case 'ad_infeed': base.props = { pubId: autoPub, slotId: autoSlot, layoutKey: autoLayoutKey, adLabel: 'إعلان ضمن الخلاصة (In-feed)' }; base.style = { ...base.style, width: '100%', minHeight: '90px', margin: '6px 0px', padding: '8px' }; break;
        case 'ad_inarticle': base.props = { pubId: autoPub, slotId: autoSlot, layoutKey: autoLayoutKey, adLabel: 'إعلان داخل المقالة (In-article)' }; base.style = { ...base.style, width: '100%', minHeight: '110px', margin: '6px 0px', padding: '8px' }; break;
        case 'ad_multiplex': base.props = { pubId: autoPub, slotId: autoSlot, layoutKey: autoLayoutKey, adLabel: 'إعلانات متعددة (Multiplex)' }; base.style = { ...base.style, width: '100%', minHeight: '130px', margin: '6px 0px', padding: '8px' }; break;
        case 'ad_interstitial': base.props = { pubId: autoPub, slotId: autoSlot, layoutKey: autoLayoutKey, adLabel: 'إعلان بيني' }; base.style = { ...base.style, width: '100%', minHeight: '44px', margin: '4px 0px', padding: '6px' }; break;
        case 'collapsingtoolbar': base.props = { text: 'عنوان الصفحة|شريط علوي متقلّص' }; base.style = { ...base.style, backgroundColor: '#1e3a8a', color: '#ffffff', padding: '22px 14px 12px', width: '100%', minHeight: '92px', display: 'flex', flexDirection: 'column', justifyContent: 'flex-end', gap: '4px' }; break;
        case 'textinputlayout': base.props = { text: 'اسم المستخدم', placeholder: 'أدخل البيانات هنا...' }; base.style = { ...base.style, backgroundColor: '#ffffff', color: '#1e293b', border: '1px solid #cbd5e1', borderRadius: '10px', padding: '8px 12px', margin: '4px', width: 'auto', fontSize: '14px' }; break;
        case 'autocomplete': base.props = { placeholder: 'ابدأ الكتابة للإكمال التلقائي...', items: 'اقتراح 1, اقتراح 2, اقتراح 3' }; base.style = { ...base.style, backgroundColor: '#ffffff', color: '#111827', border: '1px solid #cbd5e1', padding: '10px', borderRadius: '8px', margin: '4px', width: 'auto', fontSize: '14px' }; break;
        case 'radiobutton': base.props = { text: 'زر اختيار' }; base.style = { ...base.style, display: 'flex', alignItems: 'center', gap: '8px', fontSize: '14px', color: '#1f2937', padding: '6px 8px', width: 'auto' }; break;
        case 'navbarpro': base.props = { text: 'شعار الموقع', items: 'الرئيسية, الخدمات, تواصل' }; base.style = { ...base.style, display: 'flex', justifyContent: 'space-between', alignItems: 'center', backgroundColor: '#1e293b', color: '#ffffff', padding: '12px 14px', width: '100%' }; break;
        case 'herosection': base.props = { text: 'اصنع موقعك الاحترافي الآن|تصميم سريع وسهل ومتجاوب|ابدأ الآن' }; base.style = { ...base.style, backgroundColor: '#1e3a8a', color: '#ffffff', padding: '28px 16px', textAlign: 'center', display: 'flex', flexDirection: 'column', gap: '10px', alignItems: 'center' }; break;
        case 'card': base.style = { ...base.style, backgroundColor: '#ffffff', padding: '14px', margin: '6px', borderRadius: '10px', boxShadow: '0 2px 8px rgba(0,0,0,0.12)', border: '1px solid #e5e7eb', display: 'flex', flexDirection: 'column', gap: '6px', width: '100%' }; break;
        case 'pricingcard': base.props = { text: 'الباقة الاحترافية|$19 / شهر|تصميم غير محدود, دعم فني 24/7|اشترك الآن' }; base.style = { ...base.style, backgroundColor: '#ffffff', border: '2px solid #2563eb', borderRadius: '14px', padding: '18px', margin: '8px', textAlign: 'center', width: 'auto' }; break;
        case 'statscard': base.props = { text: '+15,400|مستخدم نشط يومياً' }; base.style = { ...base.style, backgroundColor: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '12px', padding: '14px', margin: '6px', textAlign: 'center', width: 'auto' }; break;
        case 'testimonial': base.props = { text: 'أفضل أداة استخدمتها لبناء موقعي!|أحمد علي' }; base.style = { ...base.style, backgroundColor: '#ffffff', borderRight: '4px solid #10b981', borderRadius: '10px', padding: '14px', margin: '6px', boxShadow: '0 2px 6px rgba(0,0,0,0.08)', width: 'auto' }; break;
        case 'faq': base.props = { text: 'كيف أبدأ الاستخدام؟|اسحب أي مكون إلى الشاشة وعدّله بسهولة.' }; base.style = { ...base.style, backgroundColor: '#f8fafc', border: '1px solid #cbd5e1', borderRadius: '8px', padding: '10px 12px', margin: '6px', width: 'auto' }; break;
        case 'contactform': base.props = { text: 'تواصل معنا|إرسال الرسالة' }; base.style = { ...base.style, backgroundColor: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '12px', padding: '14px', margin: '6px', display: 'flex', flexDirection: 'column', gap: '8px', width: 'auto' }; break;
        case 'footerpro': base.props = { text: '© 2026 جميع الحقوق محفوظة' }; base.style = { ...base.style, backgroundColor: '#0f172a', color: '#94a3b8', padding: '16px', textAlign: 'center', fontSize: '13px' }; break;
        case 'bottomnav': base.props.items = 'الرئيسية, الأقسام, حسابي'; base.style = { ...base.style, display: 'flex', justifyContent: 'space-around', alignItems: 'center', backgroundColor: '#1e293b', color: '#ffffff', padding: '12px', fontSize: '13px' }; break;
        case 'tabs': base.props.items = 'الكل, جديد, مميز'; base.style = { ...base.style, display: 'flex', borderBottom: '2px solid #e2e8f0', backgroundColor: '#f8fafc', padding: '6px', gap: '6px', fontSize: '13px' }; break;
        case 'alertbox': base.props.text = 'تنبيه: هذا إشعار مهم!'; base.style = { ...base.style, backgroundColor: '#fef3c7', color: '#92400e', border: '1px solid #f59e0b', padding: '12px', borderRadius: '8px', margin: '6px', width: 'auto', fontSize: '14px' }; break;
        case 'badge': base.props.text = 'جديد ✨'; base.style = { ...base.style, backgroundColor: '#dbeafe', color: '#1e40af', padding: '4px 12px', borderRadius: '999px', fontSize: '12px', fontWeight: 'bold', width: 'auto', display: 'inline-block', alignSelf: 'flex-start', margin: '4px' }; break;
        case 'socialicons': base.props.items = '📘 فيسبوك, 📸 إنستغرام, ✈️ تيليغرام, ▶️ يوتيوب'; base.style = { ...base.style, display: 'flex', justifyContent: 'center', gap: '10px', flexWrap: 'wrap', padding: '10px', fontSize: '13px' }; break;
        case 'divider': base.style = { width: '100%', border: 'none', borderTop: '1px solid #cbd5e1', margin: '6px 0px', padding: '0px' }; break;
        case 'textview': base.props.text = 'نص جديد'; base.style = { ...base.style, color: '#1f2937', fontSize: '15px', padding: '4px 8px', width: 'auto' }; break;
        case 'heading': base.props.text = 'عنوان رئيسي'; base.style = { ...base.style, color: '#111827', fontSize: '22px', fontWeight: 'bold', padding: '4px 8px', width: 'auto' }; break;
        case 'button': base.props.text = 'زر جديد'; base.style = { ...base.style, backgroundColor: '#2563eb', color: '#ffffff', padding: '10px 16px', borderRadius: '8px', margin: '4px', border: 'none', fontSize: '14px', fontWeight: 'bold', textAlign: 'center', width: 'auto' }; break;
        case 'outline_btn': base.props.text = 'زر بإطار'; base.style = { ...base.style, backgroundColor: 'transparent', color: '#2563eb', border: '2px solid #2563eb', padding: '8px 16px', borderRadius: '8px', margin: '4px', fontSize: '14px', fontWeight: 'bold', textAlign: 'center', width: 'auto' }; break;
        case 'edittext': base.props.placeholder = 'أدخل النص...'; base.props.inputType = 'text'; base.style = { ...base.style, backgroundColor: '#ffffff', color: '#111827', border: '1px solid #cbd5e1', padding: '10px', borderRadius: '8px', margin: '4px', width: 'auto', fontSize: '14px' }; break;
        case 'textarea': base.props.placeholder = 'اكتب هنا...'; base.style = { ...base.style, backgroundColor: '#ffffff', color: '#111827', border: '1px solid #cbd5e1', padding: '10px', borderRadius: '8px', margin: '4px', width: 'auto', fontSize: '14px', minHeight: '75px' }; break;
        case 'imageview': base.props.src = DEFAULT_IMAGE_SVG_DATA; base.style = { ...base.style, width: 'auto', height: 'auto', padding: '0px', objectFit: 'contain' }; break;
        case 'avatar': base.props.src = DEFAULT_IMAGE_SVG_DATA; base.style = { ...base.style, width: '72px', height: '72px', borderRadius: '50%', padding: '0px', objectFit: 'cover', alignSelf: 'center', margin: '6px' }; break;
        case 'checkbox': base.props.text = 'مربع اختيار'; base.style = { ...base.style, display: 'flex', alignItems: 'center', gap: '8px', fontSize: '14px', color: '#1f2937', padding: '6px 8px', width: 'auto' }; break;
        case 'radiogroup': base.props.items = 'خيار 1, خيار 2'; base.style = { ...base.style, display: 'flex', flexDirection: 'column', gap: '6px', fontSize: '14px', color: '#1f2937', padding: '6px 8px' }; break;
        case 'switch': base.props.text = 'مفتاح تبديل'; base.style = { ...base.style, display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '14px', color: '#1f2937', padding: '6px 8px' }; break;
        case 'seekbar': base.style = { ...base.style, width: '100%', padding: '4px 8px' }; break;
        case 'progressbar': base.props.value = '65'; base.style = { ...base.style, width: '100%', height: '16px', padding: '0px' }; break;
        case 'ratingbar': base.props.value = '4'; base.style = { ...base.style, fontSize: '22px', color: '#f59e0b', padding: '6px', letterSpacing: '3px', width: 'auto' }; break;
        case 'searchview': base.props.placeholder = 'بحث...'; base.style = { ...base.style, display: 'flex', alignItems: 'center', backgroundColor: '#f1f5f9', border: '1px solid #cbd5e1', borderRadius: '24px', padding: '6px 12px', margin: '6px', width: 'auto' }; break;
        case 'fileupload': base.props.text = '📎 اختر ملفاً للرفع'; base.style = { ...base.style, border: '2px dashed #94a3b8', borderRadius: '10px', padding: '14px', textAlign: 'center', margin: '6px', width: 'auto', color: '#475569', fontSize: '13px' }; break;
        case 'video': base.props.src = ''; base.style = { ...base.style, width: '100%', padding: '0px', backgroundColor: '#000', minHeight: '160px' }; break;
        case 'audio': base.props.src = ''; base.style = { ...base.style, width: '100%', padding: '4px' }; break;
        case 'webview': base.props.src = 'https://example.com'; base.style = { ...base.style, width: '100%', height: '200px', border: '1px solid #cbd5e1', padding: '0px' }; break;
        case 'link': base.props.text = 'رابط تشعبي'; base.props.href = 'https://google.com'; base.style = { ...base.style, color: '#2563eb', textDecoration: 'underline', fontSize: '14px', padding: '4px 8px', width: 'auto' }; break;
        case 'listview': base.props.items = 'العنصر الأول, العنصر الثاني, العنصر الثالث'; base.style = { ...base.style, backgroundColor: '#ffffff', color: '#1f2937', padding: '8px 24px', border: '1px solid #e5e7eb', fontSize: '14px' }; break;
        case 'gridview': base.props.items = 'بطاقة 1, بطاقة 2, بطاقة 3, بطاقة 4'; base.style = { ...base.style, display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', padding: '8px' }; break;
        case 'recyclerview': base.props.items = 'عنصر 1 | وصف قصير, عنصر 2 | وصف قصير'; base.style = { ...base.style, display: 'flex', flexDirection: 'column', gap: '6px', padding: '8px' }; break;
        case 'spinner': base.props.items = 'خيار 1, خيار 2, خيار 3'; base.style = { ...base.style, backgroundColor: '#ffffff', color: '#111827', border: '1px solid #cbd5e1', padding: '9px', borderRadius: '8px', margin: '4px', width: 'auto', fontSize: '14px' }; break;
        case 'viewpager': base.props.items = 'الشريحة 1, الشريحة 2, الشريحة 3'; base.style = { ...base.style, display: 'flex', overflowX: 'auto', gap: '8px', padding: '8px' }; break;
        case 'table': base.props.items = 'الاسم | السعر\nمنتج 1 | $10\nمنتج 2 | $25'; base.style = { ...base.style, width: '100%', borderCollapse: 'collapse', fontSize: '13px', backgroundColor: '#ffffff', color: '#111827', padding: '0px' }; break;
        case 'lottie': base.props = { src: '', text: 'Lottie Animation' }; base.style = { ...base.style, width: '140px', height: '140px', alignSelf: 'center', margin: '6px', padding: '4px' }; break;
        case 'wavesidebar': base.props.items = 'أ, ب, ت, ث, ج, ح'; base.style = { ...base.style, display: 'flex', flexDirection: 'column', alignItems: 'center', width: '36px', backgroundColor: '#1e293b', color: '#fff', borderRadius: '18px', padding: '6px 2px', fontSize: '11px', gap: '3px', alignSelf: 'flex-end', margin: '4px' }; break;
        case 'patternlock': base.style = { ...base.style, display: 'grid', gridTemplateColumns: 'repeat(3, 18px)', gap: '18px', justifyContent: 'center', padding: '16px', backgroundColor: '#0f172a', borderRadius: '12px', margin: '6px', width: 'auto', alignSelf: 'center' }; break;
        case 'codeview': base.props.text = 'console.log("مرحباً!");'; base.style = { ...base.style, backgroundColor: '#0f172a', color: '#38bdf8', fontFamily: 'monospace', padding: '12px', borderRadius: '8px', margin: '6px', fontSize: '13px', direction: 'ltr', width: 'auto', overflowX: 'auto' }; break;
        case 'otpview': base.style = { ...base.style, display: 'flex', justifyContent: 'center', gap: '8px', padding: '10px', direction: 'ltr' }; break;
        case 'countdown': base.props.text = '02:14:55'; base.style = { ...base.style, backgroundColor: '#1e293b', color: '#fbbf24', fontSize: '20px', fontWeight: 'bold', textAlign: 'center', padding: '12px', borderRadius: '10px', margin: '6px', width: 'auto', fontFamily: 'monospace' }; break;
        case 'mapview': base.props.src = 'https://maps.google.com/maps?q=Baghdad&t=&z=11&ie=UTF8&iwloc=&output=embed'; base.style = { ...base.style, width: '100%', height: '180px', border: 'none', padding: '0px' }; break;
        case 'signinbtn': base.props.text = 'تسجيل الدخول باستخدام Google'; base.style = { ...base.style, backgroundColor: '#ffffff', color: '#374151', border: '1px solid #d1d5db', padding: '10px 16px', borderRadius: '8px', margin: '6px', fontWeight: 'bold', fontSize: '14px', textAlign: 'center', boxShadow: '0 1px 3px rgba(0,0,0,0.1)', width: 'auto' }; break;
        case 'youtube': base.props.src = 'https://www.youtube.com/embed/dQw4w9WgXcQ'; base.style = { ...base.style, width: '100%', height: '190px', border: 'none', padding: '0px' }; break;
        case 'analogclock': base.style = { ...base.style, width: '96px', height: '96px', borderRadius: '50%', border: '3px solid #1e293b', backgroundColor: '#fff', alignSelf: 'center', margin: '8px', padding: '0px', position: 'relative' }; break;
        case 'digitalclock': base.style = { ...base.style, fontSize: '22px', fontWeight: 'bold', fontFamily: 'monospace', textAlign: 'center', padding: '8px', color: '#111827' }; break;
        case 'timepicker': base.style = { ...base.style, backgroundColor: '#ffffff', color: '#111827', border: '1px solid #cbd5e1', padding: '9px', borderRadius: '8px', margin: '4px', width: 'auto', fontSize: '14px' }; break;
        case 'datepicker': base.style = { ...base.style, backgroundColor: '#ffffff', color: '#111827', border: '1px solid #cbd5e1', padding: '9px', borderRadius: '8px', margin: '4px', width: 'auto', fontSize: '14px' }; break;
        case 'calendar': base.style = { ...base.style, backgroundColor: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '10px', margin: '6px', width: 'auto', fontSize: '12px', color: '#1e293b' }; break;
      }
      return base;
    }

    function findNodeAndParent(id, list = null, parent = null) {
      if (!id) return null;
      const isRootSearch = list === null;
      const targetList = isRootSearch ? (currentProject?.tree || []) : list;
      if (isRootSearch) {
        const tb = typeof getActiveToolbarNode === 'function' ? getActiveToolbarNode() : null;
        if (tb) {
          if (id === tb.id) return { node: tb, parent: null, list: [tb], index: 0, isToolbarRoot: true };
          if (Array.isArray(tb.children) && tb.children.length > 0) {
            const tbRes = findNodeAndParent(id, tb.children, tb);
            if (tbRes) return tbRes;
          }
        }
      }
      for (let i = 0; i < targetList.length; i++) {
        if (targetList[i].id === id) return { node: targetList[i], parent, list: targetList, index: i };
        if (targetList[i].children && targetList[i].children.length > 0) {
          const res = findNodeAndParent(id, targetList[i].children, targetList[i]);
          if (res) return res;
        }
      }
      return null;
    }
    function isDescendant(parentId, targetId) { const f = findNodeAndParent(parentId); if (!f) return false; const check = (n) => n.id === targetId || (n.children || []).some(check); return check(f.node); }
    function resolveAssetUrl(src) { if (!src || !currentProject) return src; const found = (currentProject.assets || []).find(a => a.path === src || a.name === src); return found ? found.dataUrl : src; }

    let _justDroppedNodeId = null;

    function renderCanvas() {
      if (!currentProject) return;
      if (typeof syncActivePageToStore === 'function') syncActivePageToStore();
      removeDropPlaceholder();
      // Save scroll positions of canvas host and all inner scrollable containers
      const canvasHostEl = document.getElementById('canvasHost');
      const savedHostScrollTop = canvasHostEl ? canvasHostEl.scrollTop : 0;
      const savedHostScrollLeft = canvasHostEl ? canvasHostEl.scrollLeft : 0;
      const savedNodeScrolls = [];
      if (canvasShadow) {
        canvasShadow.querySelectorAll('[data-sw-id]').forEach(el => {
          if (el.scrollTop > 0 || el.scrollLeft > 0) {
            savedNodeScrolls.push({
              id: el.getAttribute('data-sw-id'),
              top: el.scrollTop,
              left: el.scrollLeft
            });
          }
        });
      }
      canvasShadow.innerHTML = '';
      const cssFile = (currentProject.files || []).find(f => f.name === 'styles.css'), projectCss = (cssFile ? cssFile.content : '').replace(/\b(html|body)\b/gi, '.sw-canvas-root'), styleTag = document.createElement('style');
      const fontFacesCss = (currentProject.fonts || []).map(fn =>
        `@font-face { font-family: "${String(fn.family || fn.name || 'CustomFont').replace(/"/g, '')}"; src: url("${fn.dataUrl}"); }`
      ).join('\n');
      const activeObjForBg = typeof getActivePageObj === 'function' ? getActivePageObj() : null;
      const isDrawerCanvas = Boolean(currentProject.activeIsCustomView && activeObjForBg?.isDrawer);
      const hasFullBleedRoot = Array.isArray(currentProject.tree) && currentProject.tree.some(n => n && n.style && n.style.width === '100%' && n.style.height === '100%');
      const rootPadding = (isDrawerCanvas || hasFullBleedRoot) ? '0px' : (currentProject.padding || '0px');
      const rootGap = (isDrawerCanvas || hasFullBleedRoot) ? '0px' : '4px';
      const rootBgColor = isDrawerCanvas ? (activeObjForBg.drawerBg || '#f3f4f6') : (currentProject.bgColor || '#ffffff');
      styleTag.textContent = `${fontFacesCss}
        * { box-sizing: border-box; -webkit-user-select: none !important; user-select: none !important; -webkit-touch-callout: none !important; }
        .sw-canvas-root { flex: 1 0 auto; width: 100%; height: 100%; min-height: 100%; position: relative; padding: ${rootPadding}; margin: 0; background-color: ${rootBgColor}; direction: ${currentProject.dir || 'rtl'}; display: flex; flex-direction: column; align-items: stretch; gap: ${rootGap}; font-family: system-ui, -apple-system, sans-serif; }
        ${projectCss}
        .builder-node { position: relative; cursor: pointer; touch-action: pan-y; transition: transform 0.16s cubic-bezier(0.2, 0.8, 0.2, 1), outline-color 0.14s ease, background-color 0.14s ease; }
        .builder-node.sw-just-dropped { animation: swNodeDropIn 0.22s cubic-bezier(0.2, 0.9, 0.3, 1.05); }
        .builder-node.selected { outline: 1.8px solid #dc4c4c !important; outline-offset: -1.5px; }
        .builder-node.dragging-src { opacity: 0.35; transform: scale(0.97); }
        .node-badge { display: none; position: absolute; top: 0; left: 0; background: #dc4c4c; color: #fff; font-size: 9px; padding: 1px 6px; border-radius: 0 0 4px 0; z-index: 15; pointer-events: none; font-weight: 700; letter-spacing: 0.2px; }
        .builder-node.selected > .node-badge { display: block; }
        .drop-container { min-height: 48px; min-width: 56px; }
        .drop-container.is-empty-container { min-height: 54px !important; min-width: 64px !important; }
        .drop-container[data-sw-type="scroll_v"] > .builder-node { flex-shrink: 0; }
        ${appPrefs.showGuides ? `.drop-container { outline: 1px solid rgba(100, 148, 160, 0.52); outline-offset: -1px; background-color: rgba(173, 216, 224, 0.16); } .drop-container .drop-container { background-color: rgba(173, 216, 224, 0.26); }` : `.drop-container.is-empty-container { outline: 1px dashed rgba(148, 163, 184, 0.55); outline-offset: -1px; }`}
        .drag-target-active { background-color: rgba(173, 216, 224, 0.42) !important; outline: 1.8px solid #3b82f6 !important; outline-offset: -1.5px; }
        .drag-target-active::after { content: attr(data-drop-label); position: absolute; top: -1px; right: 2px; background: #2563eb; color: #fff; font-size: 9px; font-weight: 700; padding: 1px 6px; border-radius: 0 0 5px 5px; pointer-events: none; z-index: 18; white-space: nowrap; }
        .sw-drop-placeholder { pointer-events: none !important; flex-shrink: 0 !important; background: rgba(196, 202, 200, 0.88); border-radius: 3px; border: 1px solid rgba(148, 163, 184, 0.55); box-shadow: inset 0 0 0 1px rgba(255,255,255,0.45); position: relative; overflow: hidden; }
        .sw-drop-placeholder::after { content: ''; position: absolute; inset: 0; background: linear-gradient(90deg, transparent, rgba(255,255,255,0.45), transparent); animation: swPhShimmer 1.1s infinite linear; }
        .sw-drop-placeholder.sw-ph-horizontal { width: 100%; align-self: stretch; height: 28px; min-height: 28px; margin: 2px 0; animation: swPhExpandH 0.17s cubic-bezier(0.2, 0.9, 0.3, 1) forwards; }
        .sw-drop-placeholder.sw-ph-vertical { width: 38px; min-width: 38px; height: 100%; min-height: 110px; align-self: stretch; margin: 0 2px; animation: swPhExpandV 0.17s cubic-bezier(0.2, 0.9, 0.3, 1) forwards; }
        .sw-drop-placeholder.sw-ph-vertical.sw-ph-compact { min-height: 36px; width: 30px; min-width: 30px; }
        .sw-drop-placeholder.sw-ph-vertical.sw-ph-tall { flex: 1 1 auto; min-height: 260px; width: 42px; min-width: 42px; align-self: flex-start; }
        .drop-container.has-ph-inside > .sw-container-empty-lbl, .sw-canvas-root.has-ph-inside > .sw-empty-hint { display: none !important; }
        .ad-marker-box { background: repeating-linear-gradient(45deg, #fef3c7, #fef3c7 10px, #fde68a 10px, #fde68a 20px); border: 2px dashed #d97706; color: #92400e; display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center; font-weight: bold; font-size: 12px; border-radius: 6px; }
        .sw-empty-hint { margin: auto; text-align: center; color: #9ca3af; font-size: 0.78rem; padding: 16px 10px; border: 1.5px dashed #d1d5db; border-radius: 8px; width: 90%; pointer-events: none; }
        .sw-container-empty-lbl { font-size: 10px; color: #64748b; text-align: center; padding: 4px 8px; pointer-events: none; margin: auto; white-space: nowrap; }
        .sw-toolbar-dropzone { position: relative !important; flex-shrink: 0 !important; width: 100% !important; min-height: 44px !important; box-shadow: 0 2px 6px rgba(0,0,0,0.2); z-index: 6; display: flex !important; align-items: center; overflow: hidden; }
        .sw-tb-drawer-btn { background: transparent; border: none; color: inherit; font-size: 20px; line-height: 1; width: 36px; height: 36px; border-radius: 999px; display: inline-flex; align-items: center; justify-content: center; flex-shrink: 0; cursor: pointer; padding: 0; touch-action: none; }
        .sw-tb-drawer-btn:active { background: rgba(255,255,255,0.2); }
        .sw-tb-title-lbl { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-weight: 700; pointer-events: none; }
        @keyframes swPhExpandH { 0% { opacity: 0.35; transform: scaleY(0.18); height: 6px; } 100% { opacity: 1; transform: scaleY(1); height: 28px; } }
        @keyframes swPhExpandV { 0% { opacity: 0.35; transform: scaleX(0.18); width: 8px; } 100% { opacity: 1; transform: scaleX(1); } }
        @keyframes swPhShimmer { 0% { transform: translateX(-100%); } 100% { transform: translateX(100%); } }
        @keyframes swNodeDropIn { 0% { opacity: 0.55; transform: scale(0.92); } 100% { opacity: 1; transform: scale(1); } }
        @keyframes swSpin { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }`;
      canvasShadow.appendChild(styleTag);
      const root = document.createElement('div'); root.className = 'sw-canvas-root'; root.id = 'canvasRoot';
      const activeTbNode = typeof getActiveToolbarNode === 'function' ? getActiveToolbarNode() : null;
      if (activeTbNode) {
        const tbDom = createBuilderDom(activeTbNode, null);
        root.appendChild(tbDom);
      }
      if (currentProject.tree.length === 0) {
        const emptyHint = document.createElement('div');
        emptyHint.className = 'sw-empty-hint';
        emptyHint.innerHTML = 'المشروع فارغ ✨<br>اسحب وأفلت أي مكون من القائمة اليسرى هنا لإضافته';
        root.appendChild(emptyHint);
      } else {
        currentProject.tree.forEach(node => root.appendChild(createBuilderDom(node, null)));
      }
      root.addEventListener('click', () => { selectedId = null; renderCanvas(); });
      canvasShadow.appendChild(root);
      const restoreScrolls = () => {
        if (canvasHostEl) {
          canvasHostEl.scrollTop = savedHostScrollTop;
          canvasHostEl.scrollLeft = savedHostScrollLeft;
        }
        if (savedNodeScrolls.length && canvasShadow) {
          savedNodeScrolls.forEach(s => {
            const target = canvasShadow.querySelector(`[data-sw-id="${CSS.escape ? CSS.escape(s.id) : s.id}"]`);
            if (target) {
              target.scrollTop = s.top;
              target.scrollLeft = s.left;
            }
          });
        }
      };
      restoreScrolls();
      if (typeof requestAnimationFrame === 'function') requestAnimationFrame(restoreScrolls);
      _justDroppedNodeId = null;
      renderPropBar();
      if (typeof updateActiveViewPill === 'function') updateActiveViewPill();
      if (typeof syncBlocksToCodeFiles === 'function') syncBlocksToCodeFiles(currentProject);
      if (typeof updateBlocksTabBadge === 'function') updateBlocksTabBadge();
      if (typeof updateComponentsTabBadge === 'function') updateComponentsTabBadge();
      if (typeof refreshCodeFileSelector === 'function') refreshCodeFileSelector();
      if (document.getElementById('panelBlocks')?.classList.contains('active') && typeof renderBlocksTab === 'function') renderBlocksTab();
      if (typeof syncActivePageToStore === 'function') syncActivePageToStore();
      autoSaveCurrent();
    }

    const PSEUDO_STYLE_KEYS = new Set(['translationX','translationY','scaleX','scaleY','rotation','weightSum','gravityFlags','layoutGravityFlags']);
    function applyStyles(el, st, nodeType = '', parentNode = null, hasChildren = false) {
      const styleObj = st || {};
      el.style.width = '';
      el.style.height = '';
      el.style.alignSelf = '';
      el.style.flex = '';
      el.style.flexGrow = '';
      el.style.flexBasis = '';
      el.style.flexShrink = '';
      el.style.minWidth = '';
      el.style.minHeight = '';
      el.style.maxWidth = '';
      el.style.maxHeight = '';
      el.style.overflow = '';
      el.style.overflowX = '';
      el.style.overflowY = '';
      el.style.transform = '';
      el.style.backgroundImage = '';
      el.style.backgroundSize = '';
      el.style.backgroundPosition = '';
      el.style.opacity = '';

      for (const [k, rawV] of Object.entries(styleObj)) {
        if (PSEUDO_STYLE_KEYS.has(k)) continue;
        if (rawV === undefined || rawV === null || rawV === '') { el.style[k] = ''; continue; }
        if (k === 'backgroundImage') {
          const cleanBg = String(rawV).replace(/^url\(['"]?|['"]?\)$/g, '');
          const resolved = resolveAssetUrl(cleanBg);
          el.style.backgroundImage = resolved ? `url("${resolved}")` : '';
          el.style.backgroundSize = styleObj.backgroundSize || 'cover';
          el.style.backgroundPosition = styleObj.backgroundPosition || 'center';
          continue;
        }
        const v = normalizeCssUnit(k, rawV);
        el.style[k] = v;
      }

      // دمج التحويلات الهندسية (TranslationX/Y, ScaleX/Y, Rotation)
      const tfParts = [];
      if (styleObj.translationX !== undefined && styleObj.translationX !== '' && parseFloat(styleObj.translationX) !== 0) {
        tfParts.push(`translateX(${normalizeCssUnit('translationX', styleObj.translationX)})`);
      }
      if (styleObj.translationY !== undefined && styleObj.translationY !== '' && parseFloat(styleObj.translationY) !== 0) {
        tfParts.push(`translateY(${normalizeCssUnit('translationY', styleObj.translationY)})`);
      }
      if (styleObj.scaleX !== undefined && styleObj.scaleX !== '' && Number(styleObj.scaleX) !== 1) {
        tfParts.push(`scaleX(${Number(styleObj.scaleX)})`);
      }
      if (styleObj.scaleY !== undefined && styleObj.scaleY !== '' && Number(styleObj.scaleY) !== 1) {
        tfParts.push(`scaleY(${Number(styleObj.scaleY)})`);
      }
      if (styleObj.rotation !== undefined && styleObj.rotation !== '' && parseFloat(styleObj.rotation) !== 0) {
        tfParts.push(`rotate(${parseFloat(styleObj.rotation)}deg)`);
      }
      if (tfParts.length) el.style.transform = tfParts.join(' ');

      const parentDir = parentNode
        ? (parentNode.style?.flexDirection || (['linear_h','scroll_h'].includes(parentNode.type) ? 'row' : 'column'))
        : (el.parentElement && el.parentElement.style && el.parentElement.style.flexDirection === 'row' ? 'row' : 'column');
      const isParentRow = parentDir === 'row';
      const isContainer = isContainerType(nodeType);

      const normW = normalizeCssUnit('width', styleObj.width || '');
      const normH = normalizeCssUnit('height', styleObj.height || '');
      const weightNum = parseFloat(styleObj.flexGrow || '0');
      const hasWeight = !isNaN(weightNum) && weightNum > 0;

      // تطبيق العرض (Width) بشكل حقيقي ومباشر على الشاشة (match_parent / wrap_content / custom dp)
      if (normW === '100%') {
        el.style.width = '100%';
        if (isParentRow && !hasWeight) {
          el.style.flex = '1 1 0%';
          el.style.minWidth = (!hasChildren && isContainer) ? '60px' : '0px';
        } else if (!isParentRow && !styleObj.alignSelf) {
          el.style.alignSelf = 'stretch';
        }
      } else if (normW === 'auto') {
        el.style.width = (nodeType === 'imageview' || nodeType === 'avatar') ? 'auto' : 'fit-content';
        el.style.maxWidth = '100%';
        if (!isParentRow && !styleObj.alignSelf) {
          el.style.alignSelf = (nodeType === 'avatar' ? 'center' : 'flex-start');
        }
        if (isParentRow && !hasWeight) {
          el.style.flexShrink = '0';
        }
      } else if (normW) {
        el.style.width = normW;
        el.style.minWidth = '0px';
        el.style.maxWidth = '100%';
        if (!isParentRow && !styleObj.alignSelf) {
          el.style.alignSelf = (nodeType === 'avatar' ? 'center' : 'flex-start');
        }
        if (!hasWeight) {
          el.style.flexShrink = '0';
        }
      }

      const isParentScrollV = parentNode && parentNode.type === 'scroll_v';
      const isParentScrollH = parentNode && parentNode.type === 'scroll_h';
      // تطبيق الارتفاع (Height) بشكل حقيقي ومباشر على الشاشة (match_parent / wrap_content / custom dp)
      if (hasWeight) {
        el.style.flexGrow = String(weightNum);
        el.style.flexBasis = '0px';
        el.style.minWidth = (!hasChildren && isContainer) ? '52px' : '0px';
        el.style.minHeight = (!hasChildren && isContainer) ? '44px' : '0px';
      } else if (normH === '100%') {
        if (isParentRow) {
          el.style.height = '100%';
          if (!styleObj.alignSelf) el.style.alignSelf = 'stretch';
        } else if (isParentScrollV) {
          el.style.flex = '0 0 auto';
          el.style.height = 'auto';
          el.style.minHeight = '100%';
        } else {
          el.style.flex = '1 1 0%';
          el.style.height = '100%';
          el.style.minHeight = (!hasChildren && isContainer) ? '64px' : '0px';
        }
      } else if (normH === 'auto') {
        el.style.height = 'auto';
        if (!isParentRow) {
          el.style.flexGrow = '0';
          el.style.flexBasis = 'auto';
          el.style.flexShrink = '0';
        }
      } else if (normH) {
        el.style.height = normH;
        el.style.minHeight = '0px';
        if (!isParentRow) {
          el.style.flexGrow = '0';
          el.style.flexBasis = 'auto';
          el.style.flexShrink = '0';
        }
      }
      if (isParentScrollH && !hasWeight) {
        el.style.flexShrink = '0';
      }

      // قفل خواص كل تخطيط مع احترام Orientation المختار والحفاظ على قابلية الإفلات داخل الحاويات الفارغة
      const safeMinW = (!hasChildren && isContainer) ? '56px' : '0px';
      if (nodeType === 'linear_v' || nodeType === 'linear_h') {
        const dir = styleObj.flexDirection || (nodeType === 'linear_h' ? 'row' : 'column');
        if (dir === 'none') {
          el.style.display = 'block';
        } else {
          el.style.display = 'flex';
          el.style.flexDirection = dir;
        }
        el.style.overflow = 'hidden';
        if (!styleObj.minWidth) el.style.minWidth = safeMinW;
        el.style.maxWidth = '100%';
      } else if (nodeType === 'scroll_v') {
        el.style.display = 'flex';
        el.style.flexDirection = 'column';
        el.style.overflowY = 'auto';
        el.style.overflowX = 'hidden';
        if (normH === '100%' || (normH && normH !== 'auto') || styleObj.maxHeight === '260px' || styleObj.maxHeight === '220px') {
          el.style.maxHeight = 'none';
        }
        if (!styleObj.minWidth) el.style.minWidth = safeMinW;
      } else if (nodeType === 'scroll_h') {
        el.style.display = 'flex';
        el.style.flexDirection = 'row';
        el.style.overflowX = 'auto';
        el.style.overflowY = 'hidden';
        if (!styleObj.minWidth) el.style.minWidth = safeMinW;
      } else if (nodeType === 'swiperefresh') {
        el.style.display = 'flex';
        el.style.flexDirection = 'column';
        el.style.overflow = 'hidden';
        if (!styleObj.minWidth) el.style.minWidth = safeMinW;
      } else if (nodeType === 'relativelayout') {
        el.style.position = 'relative';
        el.style.overflow = 'hidden';
      } else if (nodeType === 'imageview' || nodeType === 'avatar') {
        el.style.display = 'block';
        el.style.maxWidth = '100%';
        el.style.objectFit = styleObj.objectFit || 'cover';
      }
    }

    // ===== نظام السحب والإفلات والتداخل الذكي (Sketchware Pro Style) =====
    let _activeDropPlan = null;
    let _dropPlaceholderEl = null;
    let _highlightedContainerEl = null;

    function removeDropPlaceholder() {
      if (_dropPlaceholderEl && _dropPlaceholderEl.parentNode) {
        _dropPlaceholderEl.parentNode.classList.remove('has-ph-inside');
        _dropPlaceholderEl.remove();
      }
      _dropPlaceholderEl = null;
      if (_highlightedContainerEl) {
        _highlightedContainerEl.classList.remove('drag-target-active');
        _highlightedContainerEl.classList.remove('has-ph-inside');
        _highlightedContainerEl.removeAttribute('data-drop-label');
        _highlightedContainerEl = null;
      }
      _activeDropPlan = null;
    }

    function getDomDepth(el) {
      let d = 0, cur = el;
      while (cur && cur.id !== 'canvasRoot' && cur.parentElement) {
        d++;
        cur = cur.parentElement;
      }
      return d;
    }

    function isContainerHorizontalFlow(containerEl, containerNode) {
      if (!containerEl || containerEl.id === 'canvasRoot') return false;
      if (containerNode) {
        if (containerNode.style?.flexDirection === 'row' || containerNode.style?.flexDirection === 'row-reverse') return true;
        if (containerNode.style?.flexDirection === 'column' || containerNode.style?.flexDirection === 'column-reverse') return false;
        if (containerNode.type === 'linear_h' || containerNode.type === 'scroll_h') return true;
      }
      try {
        const fd = getComputedStyle(containerEl).flexDirection;
        return fd === 'row' || fd === 'row-reverse';
      } catch (_) {
        return false;
      }
    }

    function findDropPlanAt(x, y, draggedType, excludeNodeId = null) {
      if (!isPointOverCanvasHost(x, y) || !canvasShadow) return null;
      const rootEl = canvasShadow.getElementById('canvasRoot');
      if (!rootEl) return null;

      // فحص هندسي دقيق لجميع الحاويات داخل Shadow DOM للعثور على أعمق حاوية (يدعم التداخل اللانهائي: Linear داخل Scroll والعكس)
      const candidates = [];
      const allContainers = canvasShadow.querySelectorAll('.drop-container');
      allContainers.forEach(cEl => {
        const cid = cEl.dataset?.swId;
        if (!cid) return;
        if (excludeNodeId && (cid === excludeNodeId || isDescendant(excludeNodeId, cid))) return;
        const r = cEl.getBoundingClientRect();
        if (r.width <= 0 || r.height <= 0) return;
        const padTol = cEl.classList.contains('is-empty-container') ? 10 : 4;
        if (x >= r.left - padTol && x <= r.right + padTol && y >= r.top - padTol && y <= r.bottom + padTol) {
          candidates.push({ el: cEl, id: cid, depth: getDomDepth(cEl), area: r.width * r.height });
        }
      });

      candidates.sort((a, b) => (b.depth - a.depth) || (a.area - b.area));

      let targetEl = rootEl;
      let targetNode = null;
      if (candidates.length > 0) {
        const best = candidates[0];
        const info = findNodeAndParent(best.id);
        if (info && isContainerType(info.node.type)) {
          targetEl = best.el;
          targetNode = info.node;
        }
      }

      const isRow = isContainerHorizontalFlow(targetEl, targetNode);
      let isRtl = (currentProject?.dir || 'rtl') === 'rtl';
      try { isRtl = getComputedStyle(targetEl).direction === 'rtl'; } catch (_) {}

      const directChildren = Array.from(targetEl.children).filter(ch =>
        ch.classList && ch.classList.contains('builder-node') && ch.dataset.swId !== excludeNodeId
      );

      let insertIndex = directChildren.length;
      for (let i = 0; i < directChildren.length; i++) {
        const cr = directChildren[i].getBoundingClientRect();
        if (isRow) {
          const midX = cr.left + cr.width / 2;
          if (isRtl ? (x > midX) : (x < midX)) { insertIndex = i; break; }
        } else {
          const midY = cr.top + cr.height / 2;
          if (y < midY) { insertIndex = i; break; }
        }
      }

      // تحديد شكل الأنميشن الرمادي حسب اتجاه الحاوية واتجاه المكون (أفقي / عمودي مطابق لـ Sketchware Pro)
      const isVerticalLayoutWidget = draggedType === 'linear_v' || draggedType === 'scroll_v';
      let phMode = 'horizontal';
      let phVariant = '';
      if (isRow) {
        phMode = 'vertical';
        phVariant = 'compact';
      } else if (isVerticalLayoutWidget && directChildren.length === 0) {
        phMode = 'vertical';
        phVariant = 'tall';
      }

      return {
        containerEl: targetEl,
        parentNode: targetNode,
        directChildren,
        insertIndex,
        isRow,
        phMode,
        phVariant,
        label: targetNode ? ('↓ داخل ' + (targetNode.name || targetNode.id)) : '↓ الشاشة الرئيسية'
      };
    }

    function showDropPlaceholderForPlan(plan) {
      if (!plan || !plan.containerEl) {
        removeDropPlaceholder();
        return;
      }
      const sameSlot = _activeDropPlan &&
        _activeDropPlan.containerEl === plan.containerEl &&
        _activeDropPlan.insertIndex === plan.insertIndex &&
        _activeDropPlan.phMode === plan.phMode &&
        _activeDropPlan.phVariant === plan.phVariant;

      if (_highlightedContainerEl && _highlightedContainerEl !== plan.containerEl) {
        _highlightedContainerEl.classList.remove('drag-target-active');
        _highlightedContainerEl.classList.remove('has-ph-inside');
        _highlightedContainerEl.removeAttribute('data-drop-label');
      }
      _highlightedContainerEl = plan.containerEl;
      if (plan.parentNode) {
        plan.containerEl.classList.add('drag-target-active');
        plan.containerEl.setAttribute('data-drop-label', plan.label);
      }
      plan.containerEl.classList.add('has-ph-inside');

      if (sameSlot && _dropPlaceholderEl && _dropPlaceholderEl.parentNode === plan.containerEl) {
        _activeDropPlan = plan;
        return;
      }

      if (_dropPlaceholderEl && _dropPlaceholderEl.parentNode) {
        _dropPlaceholderEl.remove();
      }
      const ph = document.createElement('div');
      ph.className = 'sw-drop-placeholder ' +
        (plan.phMode === 'vertical' ? 'sw-ph-vertical' : 'sw-ph-horizontal') +
        (plan.phVariant === 'compact' ? ' sw-ph-compact' : (plan.phVariant === 'tall' ? ' sw-ph-tall' : ''));

      const refChild = plan.directChildren[plan.insertIndex] || null;
      if (refChild && refChild.parentNode === plan.containerEl) {
        plan.containerEl.insertBefore(ph, refChild);
      } else {
        plan.containerEl.appendChild(ph);
      }
      _dropPlaceholderEl = ph;
      _activeDropPlan = plan;
    }

    function createBuilderDom(node, parentNode = null) {
      let el;
      const isContainer = isContainerType(node.type);
      const hasKids = Array.isArray(node.children) && node.children.length > 0;
      if (node.tag) { el = document.createElement(node.tag); if (node.className) el.className = node.className; for (const [k, v] of Object.entries(node.attrs || {})) if (!['style','class','id'].includes(k)) el.setAttribute(k, k === 'src' ? resolveAssetUrl(v) : v); if (isContainer) { el.classList.add('drop-container'); if (!hasKids) el.classList.add('is-empty-container'); node.children.forEach(c => el.appendChild(createBuilderDom(c, node))); } else if (node.props.rawHtml !== undefined) el.innerHTML = node.props.rawHtml; else if (node.props.text !== undefined) el.textContent = node.props.text; }
      else if (isContainer) { el = document.createElement('div'); el.className = 'drop-container' + (hasKids ? '' : ' is-empty-container'); }
      else if (isAdType(node.type)) { el = document.createElement('div'); el.className = 'ad-marker-box'; const pub = normalizeAdsensePubId(node.props.pubId || '') || normalizeAdsensePubId(currentProject.adsensePubId || '') || normalizeAdsensePubId(appPrefs.account.pubId || ''); const slot = node.props.slotId || ''; el.innerHTML = `<span>📢 ${escapeHtml(node.props.adLabel || node.type)}</span><small style="font-size:10px;opacity:0.92;direction:ltr;">${pub ? escapeHtml('AdSense • ' + pub + (slot ? ' • ' + slot : ' • Auto Ads') + ' ✅') : '⏳ تم حقن موضع الإعلان — اضغط قلم Google AdSense لإضافة pub-...'}</small>`; }
      else if (node.type === 'spacer') { el = document.createElement('div'); if (appPrefs.showGuides) el.style.border = '1px dotted #cbd5e1'; }
      else if (node.type === 'collapsingtoolbar') { el = document.createElement('header'); const [title, sub] = (node.props.text || 'عنوان|فرعي').split('|'); el.innerHTML = `<small style="font-size:11px;opacity:0.8;">${escapeHtml(sub || '')}</small><strong style="font-size:18px;">${escapeHtml(title || 'Toolbar')}</strong>`; }
      else if (node.type === 'textinputlayout') { el = document.createElement('div'); el.innerHTML = `<div style="font-size:11px;color:#2563eb;font-weight:bold;margin-bottom:2px;">${escapeHtml(node.props.text || 'Label')}</div><input readonly placeholder="${escapeAttr(node.props.placeholder || '')}" style="width:100%;border:none;outline:none;background:transparent;font-size:14px;color:inherit;">`; }
      else if (node.type === 'autocomplete') { el = document.createElement('input'); el.type = 'text'; el.placeholder = node.props.placeholder || 'إكمال تلقائي...'; el.readOnly = true; }
      else if (node.type === 'radiobutton') { el = document.createElement('div'); el.innerHTML = `<input type="radio" onclick="return false;"> <span>${escapeHtml(node.props.text || 'RadioButton')}</span>`; }
      else if (['alertbox', 'badge', 'signinbtn', 'footerpro'].includes(node.type)) { el = document.createElement('div'); el.textContent = node.props.text || ''; }
      else if (node.type === 'navbarpro') { el = document.createElement('header'); const links = (node.props.items || '').split(',').map(s => `<span style="font-size:12px;opacity:0.9;">${escapeHtml(s.trim())}</span>`).join(''); el.innerHTML = `<b>${escapeHtml(node.props.text || '')}</b><div style="display:flex;gap:10px;">${links}</div>`; }
      else if (node.type === 'herosection') { el = document.createElement('section'); const [h, sub, btn] = (node.props.text || '').split('|'); el.innerHTML = `<h2 style="margin:0;font-size:20px;">${escapeHtml(h||'')}</h2><p style="margin:0;font-size:13px;opacity:0.85;">${escapeHtml(sub||'')}</p><span style="background:#f59e0b;color:#111;padding:7px 16px;border-radius:8px;font-weight:bold;font-size:13px;">${escapeHtml(btn||'ابدأ')}</span>`; }
      else if (node.type === 'pricingcard') { el = document.createElement('div'); const [t, p, feats, b] = (node.props.text || '').split('|'); el.innerHTML = `<h3 style="margin:0;color:#1e293b;">${escapeHtml(t||'')}</h3><div style="font-size:24px;font-weight:bold;color:#2563eb;margin:6px 0;">${escapeHtml(p||'')}</div><div style="font-size:12px;color:#475569;margin-bottom:10px;">${(feats||'').split(',').map(x=>`<div>✔ ${escapeHtml(x.trim())}</div>`).join('')}</div><div style="background:#2563eb;color:#fff;padding:8px;border-radius:8px;font-weight:bold;">${escapeHtml(b||'اشترك')}</div>`; }
      else if (node.type === 'statscard') { el = document.createElement('div'); const [num, lbl] = (node.props.text || '').split('|'); el.innerHTML = `<div style="font-size:24px;font-weight:bold;color:#2563eb;">${escapeHtml(num||'')}</div><div style="font-size:12px;color:#64748b;">${escapeHtml(lbl||'')}</div>`; }
      else if (node.type === 'testimonial') { el = document.createElement('div'); const [q, au] = (node.props.text || '').split('|'); el.innerHTML = `<p style="margin:0 0 6px;font-size:13px;color:#1e293b;">"${escapeHtml(q||'')}"</p><small style="color:#10b981;font-weight:bold;">— ${escapeHtml(au||'')}</small>`; }
      else if (node.type === 'faq') { el = document.createElement('details'); const [q, a] = (node.props.text || '').split('|'); el.innerHTML = `<summary style="font-weight:bold;font-size:13px;">${escapeHtml(q||'')}</summary><p style="margin:6px 0 0;font-size:12px;color:#475569;">${escapeHtml(a||'')}</p>`; }
      else if (node.type === 'contactform') { el = document.createElement('div'); const [t, b] = (node.props.text || '').split('|'); el.innerHTML = `<b style="font-size:15px;">${escapeHtml(t||'تواصل')}</b><input readonly placeholder="الاسم" style="padding:7px;border:1px solid #cbd5e1;border-radius:6px;"><input readonly placeholder="البريد الإلكتروني" style="padding:7px;border:1px solid #cbd5e1;border-radius:6px;"><textarea readonly placeholder="الرسالة" style="padding:7px;border:1px solid #cbd5e1;border-radius:6px;"></textarea><div style="background:#2563eb;color:#fff;padding:8px;text-align:center;border-radius:6px;font-weight:bold;">${escapeHtml(b||'إرسال')}</div>`; }
      else if (node.type === 'socialicons') { el = document.createElement('div'); (node.props.items || '').split(',').forEach(s => { const sp = document.createElement('span'); sp.textContent = s.trim(); sp.style.cssText = 'background:#f1f5f9;padding:5px 10px;border-radius:20px;'; el.appendChild(sp); }); }
      else if (node.type === 'bottomnav') { el = document.createElement('div'); (node.props.items || '').split(',').forEach(it => { const sp = document.createElement('span'); sp.textContent = it.trim(); el.appendChild(sp); }); }
      else if (node.type === 'tabs') { el = document.createElement('div'); (node.props.items || '').split(',').forEach((it, idx) => { const sp = document.createElement('span'); sp.textContent = it.trim(); sp.style.cssText = `flex:1; text-align:center; padding:6px; ${idx===0 ? 'border-bottom:2px solid #2563eb; font-weight:bold; color:#2563eb;' : 'color:#64748b;'}`; el.appendChild(sp); }); }
      else if (node.type === 'textview') { el = document.createElement('p'); el.textContent = node.props.text || ''; }
      else if (node.type === 'heading') { el = document.createElement('h1'); el.textContent = node.props.text || ''; }
      else if (['button', 'outline_btn'].includes(node.type)) { el = document.createElement('button'); el.type = 'button'; el.textContent = node.props.text || ''; }
      else if (node.type === 'link') { el = document.createElement('a'); el.href = '#'; el.textContent = node.props.text || ''; el.onclick = e => e.preventDefault(); }
      else if (node.type === 'divider') { el = document.createElement('hr'); }
      else if (node.type === 'edittext') { el = document.createElement('input'); el.type = node.props.inputType || 'text'; el.placeholder = node.props.placeholder || ''; el.readOnly = true; }
      else if (node.type === 'textarea') { el = document.createElement('textarea'); el.placeholder = node.props.placeholder || ''; el.readOnly = true; }
      else if (['checkbox', 'switch'].includes(node.type)) { el = document.createElement('div'); el.innerHTML = `<input type="checkbox" onclick="return false;"> <span>${escapeHtml(node.props.text || '')}</span>`; }
      else if (node.type === 'radiogroup') { el = document.createElement('div'); (node.props.items || '').split(',').forEach(it => { const r = document.createElement('div'); r.innerHTML = `<input type="radio" onclick="return false;"> <span>${escapeHtml(it.trim())}</span>`; el.appendChild(r); }); }
      else if (node.type === 'seekbar') { el = document.createElement('input'); el.type = 'range'; }
      else if (node.type === 'progressbar') { el = document.createElement('progress'); el.max = 100; el.value = parseInt(node.props.value || '65', 10); }
      else if (node.type === 'ratingbar') { el = document.createElement('div'); const v = parseInt(node.props.value || '4', 10); el.textContent = '★'.repeat(Math.max(0, v)) + '☆'.repeat(Math.max(0, 5 - v)); }
      else if (node.type === 'searchview') { el = document.createElement('div'); el.innerHTML = `<span>🔍</span><input type="text" placeholder="${escapeAttr(node.props.placeholder || 'بحث...')}" readonly style="border:none;background:transparent;outline:none;width:100%;padding:0 6px;">`; }
      else if (node.type === 'fileupload') { el = document.createElement('div'); el.textContent = node.props.text || '📎 اختر ملفاً'; }
      else if (['imageview', 'avatar'].includes(node.type)) { el = document.createElement('img'); el.src = resolveAssetUrl(node.props.src || ''); }
      else if (node.type === 'video') { const src = resolveAssetUrl(node.props.src || ''); if (src) { el = document.createElement('video'); el.controls = true; el.src = src; } else { el = document.createElement('div'); el.style.cssText = 'color:#fff;display:flex;align-items:center;justify-content:center;font-size:13px;'; el.textContent = '🎬 مشغل فيديو'; } }
      else if (node.type === 'audio') { const src = resolveAssetUrl(node.props.src || ''); if (src) { el = document.createElement('audio'); el.controls = true; el.src = src; } else { el = document.createElement('div'); el.style.cssText = 'background:#f1f5f9;color:#334155;padding:12px;border-radius:8px;text-align:center;font-size:12px;'; el.textContent = '🎵 مشغل صوت'; } }
      else if (['webview', 'mapview', 'youtube'].includes(node.type)) { el = document.createElement('div'); el.style.cssText = 'background:#f1f5f9; color:#334155; display:flex; align-items:center; justify-content:center; font-size:12px;'; el.textContent = (node.type === 'mapview' ? '🗺️ خريطة جوجل' : node.type === 'youtube' ? '▶️ يوتيوب' : '🌐 متصفح'); }
      else if (node.type === 'lottie') { el = document.createElement('div'); el.style.cssText = 'border:1px dashed #2563eb;background:#eff6ff;border-radius:10px;display:flex;flex-direction:column;align-items:center;justify-content:center;font-size:12px;color:#1d4ed8;'; el.innerHTML = `<span style="font-size:28px;display:inline-block;animation:swSpin 2.5s linear infinite;">🌀</span><span>${(node.props.src||'').trim() ? 'Lottie جاهز ✅' : 'Lottie (اختر JSON)'}</span>`; }
      else if (node.type === 'listview') { el = document.createElement('ul'); (node.props.items || '').split(',').forEach(it => { const li = document.createElement('li'); li.textContent = it.trim(); li.style.padding = '4px 0'; el.appendChild(li); }); }
      else if (node.type === 'gridview') { el = document.createElement('div'); (node.props.items || '').split(',').forEach(it => { const c = document.createElement('div'); c.textContent = it.trim(); c.style.cssText = 'background:#f8fafc;border:1px solid #e2e8f0;padding:12px;border-radius:8px;text-align:center;'; el.appendChild(c); }); }
      else if (node.type === 'recyclerview') { el = document.createElement('div'); (node.props.items || '').split(',').forEach(it => { const [t, d] = it.split('|'); const r = document.createElement('div'); r.style.cssText = 'background:#fff;border:1px solid #e2e8f0;padding:10px;border-radius:8px;'; r.innerHTML = `<b>${escapeHtml((t||'').trim())}</b><div style="font-size:12px;color:#64748b">${escapeHtml((d||'').trim())}</div>`; el.appendChild(r); }); }
      else if (node.type === 'spinner') { el = document.createElement('select'); (node.props.items || '').split(',').forEach(it => { const op = document.createElement('option'); op.textContent = it.trim(); el.appendChild(op); }); }
      else if (node.type === 'viewpager') { el = document.createElement('div'); (node.props.items || '').split(',').forEach(it => { const s = document.createElement('div'); s.textContent = it.trim(); s.style.cssText = 'min-width:85%;background:#eff6ff;border:1px solid #bfdbfe;padding:28px 12px;border-radius:10px;text-align:center;'; el.appendChild(s); }); }
      else if (node.type === 'table') { el = document.createElement('table'); (node.props.items || '').split('\n').forEach((r, ri) => { const tr = document.createElement('tr'); r.split('|').forEach(cell => { const td = document.createElement(ri === 0 ? 'th' : 'td'); td.textContent = cell.trim(); td.style.cssText = 'border:1px solid #cbd5e1; padding:5px; text-align:center;'; tr.appendChild(td); }); el.appendChild(tr); }); }
      else if (node.type === 'wavesidebar') { el = document.createElement('div'); (node.props.items || '').split(',').forEach(it => { const s = document.createElement('span'); s.textContent = it.trim(); el.appendChild(s); }); }
      else if (node.type === 'patternlock') { el = document.createElement('div'); for (let i = 0; i < 9; i++) { const d = document.createElement('span'); d.style.cssText = 'width:12px;height:12px;border-radius:50%;background:#60a5fa;display:block;'; el.appendChild(d); } }
      else if (node.type === 'codeview') { el = document.createElement('pre'); el.textContent = node.props.text || ''; }
      else if (node.type === 'otpview') { el = document.createElement('div'); for (let i = 0; i < 4; i++) el.innerHTML += `<input maxlength="1" readonly style="width:38px;height:42px;text-align:center;font-size:18px;border:1px solid #cbd5e1;border-radius:8px;">`; }
      else if (node.type === 'countdown') { el = document.createElement('div'); el.textContent = '⏳ ' + (node.props.text || '02:14:55'); }
      else if (node.type === 'analogclock') { el = document.createElement('div'); el.innerHTML = `<div style="position:absolute;left:50%;top:22%;width:2px;height:28%;background:#1e293b;transform:translateX(-50%);"></div><div style="position:absolute;left:50%;top:50%;width:24%;height:2px;background:#ef4444;"></div>`; }
      else if (node.type === 'digitalclock') { el = document.createElement('div'); el.textContent = new Date().toLocaleTimeString('en-US', { hour12: false }); }
      else if (node.type === 'timepicker') { el = document.createElement('input'); el.type = 'time'; }
      else if (node.type === 'datepicker') { el = document.createElement('input'); el.type = 'date'; }
      else if (node.type === 'calendar') { el = document.createElement('div'); el.innerHTML = `<div style="text-align:center;font-weight:bold;margin-bottom:6px;">التقويم</div><div style="display:grid;grid-template-columns:repeat(7,1fr);gap:3px;text-align:center;">${Array.from({length:30},(_,i)=>`<span style="padding:3px;background:#f1f5f9;border-radius:4px;">${i+1}</span>`).join('')}</div>`; }

      if (node.customAttrs && typeof node.customAttrs === 'object') {
        Object.entries(node.customAttrs).forEach(([ak, av]) => {
          const cleanK = String(ak || '').trim();
          if (cleanK && !['style','id','class','onclick'].includes(cleanK.toLowerCase())) {
            try { el.setAttribute(cleanK, String(av ?? '')); } catch (_) {}
          }
        });
      }
      applyStyles(el, node.style, node.type, parentNode, hasKids);
      el.classList.add('builder-node');
      if (node.id === selectedId) el.classList.add('selected');
      if (node.id === _justDroppedNodeId) el.classList.add('sw-just-dropped');
      el.dataset.swId = node.id;
      el.dataset.swType = node.type;
      const badge = document.createElement('span'); badge.className = 'node-badge'; badge.textContent = node.name ? `${node.name} (${node.id})` : node.id; el.appendChild(badge);
      el.addEventListener('click', (e) => { e.stopPropagation(); selectedId = node.id; renderCanvas(); });

      if (node.id === '__toolbar__' || node.isToolbar) {
        el.classList.add('sw-toolbar-dropzone');
        el.style.direction = 'ltr';
        if (!node.style.position) el.style.position = 'relative';
        el.addEventListener('contextmenu', (e) => { e.preventDefault(); });
        if (!hasKids) {
          const hint = document.createElement('div');
          hint.className = 'sw-container-empty-lbl';
          hint.style.color = 'rgba(255,255,255,0.65)';
          hint.textContent = 'Toolbar • اسحب أي مكون هنا';
          el.appendChild(hint);
        } else {
          node.children.forEach(c => el.appendChild(createBuilderDom(c, node)));
        }
        return el;
      }

      let sx = 0, sy = 0, lx = 0, ly = 0, touchDown = false, movingActive = false, holdCancelled = false, holdTimer = null, moveGhost = null, startLeft = 0, startTop = 0;
      function beginNodeMove(x, y) {
        if (movingActive) return;
        movingActive = true;
        selectedId = node.id;
        el.classList.add('dragging-src');
        if (navigator.vibrate) { try { navigator.vibrate(25); } catch (_) {} }
        window._activeDragCleanup = cancelNodeMove;
        if (node.style.position === 'absolute') {
          startLeft = parseFloat(node.style.left) || el.offsetLeft || 0;
          startTop = parseFloat(node.style.top) || el.offsetTop || 0;
        } else {
          document.querySelectorAll('.touch-ghost').forEach(g => g.remove());
          moveGhost = document.createElement('div');
          moveGhost.className = 'touch-ghost';
          moveGhost.textContent = (node.name || node.id);
          moveGhost.style.left = x + 'px';
          moveGhost.style.top = y + 'px';
          document.body.appendChild(moveGhost);
        }
      }
      function cancelNodeMove() {
        if (holdTimer) { clearTimeout(holdTimer); holdTimer = null; }
        touchDown = false;
        movingActive = false;
        holdCancelled = false;
        el.classList.remove('dragging-src');
        removeDropPlaceholder();
        if (moveGhost) { moveGhost.remove(); moveGhost = null; }
        swTrashHot(-1, -1);
      }
      el.addEventListener('contextmenu', (e) => { e.preventDefault(); });
      el.addEventListener('touchstart', (e) => {
        if (e.touches.length !== 1) return;
        e.stopPropagation();
        const t = e.touches[0];
        sx = lx = t.clientX;
        sy = ly = t.clientY;
        touchDown = true;
        movingActive = false;
        holdCancelled = false;
        if (holdTimer) clearTimeout(holdTimer);
        holdTimer = setTimeout(() => {
          holdTimer = null;
          if (touchDown && !holdCancelled && !movingActive) {
            beginNodeMove(lx, ly);
          }
        }, 350);
      }, { passive: true });
      el.addEventListener('touchmove', (e) => {
        if (!touchDown || e.touches.length !== 1) return;
        const t = e.touches[0], dx = t.clientX - sx, dy = t.clientY - sy;
        lx = t.clientX;
        ly = t.clientY;
        if (!movingActive) {
          if (Math.abs(dx) > 10 || Math.abs(dy) > 10) {
            holdCancelled = true;
            if (holdTimer) { clearTimeout(holdTimer); holdTimer = null; }
          }
          return;
        }
        e.stopPropagation();
        e.preventDefault();
        swTrashHot(t.clientX, t.clientY);
        if (node.style.position === 'absolute') {
          node.style.left = Math.round(startLeft + dx) + 'px';
          node.style.top = Math.round(startTop + dy) + 'px';
          el.style.left = node.style.left;
          el.style.top = node.style.top;
          return;
        }
        if (moveGhost) { moveGhost.style.left = t.clientX + 'px'; moveGhost.style.top = t.clientY + 'px'; }
        const plan = findDropPlanAt(t.clientX, t.clientY, node.type, node.id);
        showDropPlaceholderForPlan(plan);
      }, { passive: false });
      el.addEventListener('touchcancel', () => { cancelNodeMove(); window._activeDragCleanup = null; });
      el.addEventListener('touchend', (e) => {
        if (holdTimer) { clearTimeout(holdTimer); holdTimer = null; }
        if (!touchDown) return;
        if (!movingActive) { touchDown = false; holdCancelled = false; return; }
        e.stopPropagation();
        const tt = e.changedTouches[0], hot = swOverTrash(tt.clientX, tt.clientY);
        const wasAbs = node.style.position === 'absolute';
        const finalPlan = _activeDropPlan || findDropPlanAt(tt.clientX, tt.clientY, node.type, node.id);
        cancelNodeMove();
        window._activeDragCleanup = null;
        if (hot) { deleteNode(node.id); showToast('تم الحذف 🗑️'); return; }
        if (wasAbs) { saveHistory(); renderCanvas(); return; }
        if (finalPlan) {
          const srcInfo = findNodeAndParent(node.id);
          if (srcInfo) {
            const targetList = finalPlan.parentNode ? finalPlan.parentNode.children : currentProject.tree;
            if (!finalPlan.parentNode || (finalPlan.parentNode.id !== node.id && !isDescendant(node.id, finalPlan.parentNode.id))) {
              saveHistory();
              const movedNode = srcInfo.node;
              const oldList = srcInfo.list;
              const oldIdx = srcInfo.index;
              oldList.splice(oldIdx, 1);
              let destIdx = finalPlan.insertIndex;
              if (oldList === targetList && oldIdx < destIdx) destIdx = Math.max(0, destIdx - 1);
              destIdx = Math.max(0, Math.min(targetList.length, destIdx));
              if (finalPlan.parentNode && finalPlan.parentNode.type === 'relativelayout') {
                movedNode.style.position = 'absolute';
                movedNode.style.left = '16px';
                movedNode.style.top = '16px';
              }
              targetList.splice(destIdx, 0, movedNode);
              selectedId = movedNode.id;
              _justDroppedNodeId = movedNode.id;
              renderCanvas();
            }
          }
        }
      });
      if (!node.tag && isContainer) {
        if (!hasKids) {
          const hint = document.createElement('div');
          hint.className = 'sw-container-empty-lbl';
          const shortType = node.type === 'linear_h' ? 'Linear(H)' : node.type === 'linear_v' ? 'Linear(V)' : node.type === 'scroll_h' ? 'Scroll(H)' : node.type === 'scroll_v' ? 'Scroll(V)' : node.type === 'relativelayout' ? 'RelativeLayout' : node.id;
          hint.textContent = shortType;
          el.appendChild(hint);
        } else {
          node.children.forEach(c => el.appendChild(createBuilderDom(c, node)));
        }
      }
      return el;
    }

    function instantiateCustomWidget(wid) {
      const list = Array.isArray(appPrefs.customWidgets) ? appPrefs.customWidgets : [];
      const cw = list.find(w => w.id === wid);
      if (!cw || !cw.template) return createNode('linear_v');
      const clone = JSON.parse(JSON.stringify(cw.template));
      const extraUsed = new Set();
      (function reId(node) {
        node.id = generateUniqueNodeId(node.type || 'widget', currentProject, extraUsed);
        extraUsed.add(node.id);
        if (Array.isArray(node.children)) node.children.forEach(reId);
      })(clone);
      if (!clone.name) clone.name = cw.name || '';
      return clone;
    }

    function addWidgetToCanvas(widgetType, targetNode = null, insertIndex = null) {
      if (!currentProject) return null;
      saveHistory();
      const n = String(widgetType || '').startsWith('custom_widget:')
        ? instantiateCustomWidget(widgetType.slice('custom_widget:'.length))
        : createNode(widgetType);

      let parentContainer = null;
      if (targetNode) {
        if (isContainerType(targetNode.type)) parentContainer = targetNode;
        else {
          const tInfo = findNodeAndParent(targetNode.id);
          if (tInfo && tInfo.parent) parentContainer = tInfo.parent;
        }
      } else if (insertIndex === null) {
        const selInfo = selectedId ? findNodeAndParent(selectedId) : null;
        if (selInfo && isContainerType(selInfo.node.type)) parentContainer = selInfo.node;
      }

      // ضبط أبعاد المكون بذكاء حسب الحاوية الأم (يدعم Linear داخل Scroll و Scroll داخل Linear بكل سلاسة)
      if (parentContainer) {
        const pIsRow = parentContainer.type === 'linear_h' || parentContainer.type === 'scroll_h' || parentContainer.style?.flexDirection === 'row';
        if (parentContainer.type === 'scroll_h') {
          if (isContainerType(n.type)) {
            n.style.width = '160px';
            n.style.height = '100%';
            n.style.minHeight = '64px';
            n.style.flexShrink = '0';
          } else {
            n.style.flexShrink = '0';
            if (n.style.width === '100%') n.style.width = 'auto';
          }
        } else if (pIsRow) {
          if (!n.style.width || n.style.width === '100%') {
            n.style.width = 'auto';
            if (isContainerType(n.type)) {
              n.style.flexGrow = n.style.flexGrow || '1';
              n.style.minWidth = '68px';
              n.style.height = '100%';
            }
          }
        } else if (parentContainer.type === 'scroll_v') {
          if (isContainerType(n.type)) {
            n.style.width = '100%';
            n.style.height = 'auto';
            n.style.minHeight = '64px';
            delete n.style.maxHeight;
          }
        } else if (n.type === 'scroll_v' || n.type === 'scroll_h') {
          n.style.width = '100%';
          n.style.height = n.type === 'scroll_v' ? '100%' : 'auto';
          n.style.minHeight = '72px';
          delete n.style.maxHeight;
        }
      } else if ((n.type === 'linear_v' || n.type === 'scroll_v') && currentProject.tree.length === 0) {
        n.style.width = '100%';
        n.style.height = '100%';
        delete n.style.maxHeight;
      }

      if (targetNode && isContainerType(targetNode.type)) {
        if (targetNode.type === 'relativelayout') { n.style.position = 'absolute'; n.style.left = '16px'; n.style.top = '16px'; n.style.width = 'auto'; }
        const idx = typeof insertIndex === 'number' ? Math.max(0, Math.min(targetNode.children.length, insertIndex)) : targetNode.children.length;
        targetNode.children.splice(idx, 0, n);
      } else if (targetNode) {
        const tInfo = findNodeAndParent(targetNode.id);
        if (tInfo) tInfo.list.splice(tInfo.index, 0, n);
        else currentProject.tree.push(n);
      } else {
        const targetList = (insertIndex === null && parentContainer) ? parentContainer.children : currentProject.tree;
        const idx = typeof insertIndex === 'number' ? Math.max(0, Math.min(targetList.length, insertIndex)) : targetList.length;
        targetList.splice(idx, 0, n);
      }

      const adCodeInjected = isAdType(n.type) ? autoInjectAdsenseForNode(n) : null;
      selectedId = n.id;
      _justDroppedNodeId = n.id;
      renderCanvas();
      const whereTxt = parentContainer ? ` داخل ${parentContainer.name || parentContainer.id}` : '';
      if (isAdType(n.type)) {
        showToast(adCodeInjected
          ? `✅ تمت إضافة ${n.id}${whereTxt} وحقن كود Google AdSense تلقائياً`
          : `📢 تمت إضافة ${n.id}${whereTxt} وتجهيز كود الإعلان — أدخل معرّف pub-... من Google AdSense`);
      } else {
        showToast(`تمت إضافة ${n.id}${whereTxt} ✨`);
      }
      return n;
    }
    function handleDropOnNode(targetNode, widgetType) { addWidgetToCanvas(widgetType, targetNode); }
    function isPointOverCanvasHost(x, y) {
      const host = document.getElementById('canvasHost');
      if (!host) return false;
      const r = host.getBoundingClientRect();
      return x >= r.left - 8 && x <= r.right + 8 && y >= r.top - 8 && y <= r.bottom + 8;
    }

    function dropWidgetAtPoint(type, x, y, cachedPlan = null) {
      if (!isPointOverCanvasHost(x, y)) return false;
      const plan = cachedPlan || findDropPlanAt(x, y, type, null);
      if (plan) {
        addWidgetToCanvas(type, plan.parentNode, plan.insertIndex);
        return true;
      }
      addWidgetToCanvas(type, null, currentProject?.tree?.length || 0);
      return true;
    }

    // السحب والإفلات فقط لإضافة المكونات — مع أنميشن شريط الإدراج الأفقي/العمودي المطابق لـ Sketchware Pro
    function bindWidgetPillDrag(pill) {
      if (!pill || pill.dataset.dragBound === '1') return;
      pill.dataset.dragBound = '1';
      const type = pill.dataset.type;
      let startX = 0, startY = 0, lastX = 0, lastY = 0, isDragging = false, decided = false, ghost = null, holdTimer = null, mouseActive = false;

      function cleanupPillDrag() {
        clearTimeout(holdTimer);
        holdTimer = null;
        isDragging = false;
        decided = false;
        mouseActive = false;
        pill.classList.remove('is-dragging');
        removeDropPlaceholder();
        if (ghost) { ghost.remove(); ghost = null; }
        document.querySelectorAll('.touch-ghost').forEach(g => g.remove());
      }

      function startDragGhost(x, y) {
        if (isDragging) return;
        document.querySelectorAll('.touch-ghost').forEach(g => g.remove());
        isDragging = true;
        decided = true;
        pill.classList.add('is-dragging');
        try { if (navigator.vibrate) navigator.vibrate(25); } catch (_) {}
        window._activeDragCleanup = cleanupPillDrag;
        ghost = document.createElement('div');
        ghost.className = 'touch-ghost';
        const icoEl = pill.querySelector('.w-ico');
        const icoTxt = icoEl ? icoEl.textContent : '';
        const lblTxt = pill.innerText.replace(icoTxt, '').trim();
        ghost.innerHTML = `${icoTxt ? `<span class="g-ico">${escapeHtml(icoTxt)}</span>` : ''}<span>${escapeHtml(lblTxt || type)}</span>`;
        ghost.style.left = x + 'px';
        ghost.style.top = y + 'px';
        document.body.appendChild(ghost);
        updateHoverAt(x, y);
      }

      function updateHoverAt(x, y) {
        if (ghost) {
          ghost.style.left = x + 'px';
          ghost.style.top = y + 'px';
        }
        if (!isPointOverCanvasHost(x, y)) {
          removeDropPlaceholder();
          return;
        }
        const plan = findDropPlanAt(x, y, type, null);
        showDropPlaceholderForPlan(plan);
      }

      pill.addEventListener('contextmenu', e => {
        e.preventDefault();
        e.stopPropagation();
      });

      pill.addEventListener('touchstart', e => {
        if (e.touches.length !== 1) return;
        if (e.target && e.target.closest && e.target.closest('.cw-del-btn')) return;
        const t = e.touches[0];
        startX = t.clientX;
        startY = t.clientY;
        lastX = t.clientX;
        lastY = t.clientY;
        isDragging = false;
        decided = false;
        clearTimeout(holdTimer);
        holdTimer = setTimeout(() => {
          if (!decided) startDragGhost(lastX, lastY);
        }, 280);
      }, { passive: true });

      pill.addEventListener('touchmove', e => {
        const t = e.touches[0];
        lastX = t.clientX;
        lastY = t.clientY;
        const dx = t.clientX - startX, dy = t.clientY - startY;
        if (!isDragging) {
          // Cancel immediately on vertical scrolling, allow small jitter during direct hold
          if (Math.abs(dy) > 10 || Math.abs(dx) > 20) {
            clearTimeout(holdTimer);
            holdTimer = null;
            decided = true;
            isDragging = false;
          }
          return;
        }
        e.preventDefault();
        updateHoverAt(t.clientX, t.clientY);
      }, { passive: false });

      pill.addEventListener('touchend', e => {
        clearTimeout(holdTimer);
        const wasDragging = isDragging;
        const t = e.changedTouches[0];
        const finalPlan = _activeDropPlan;
        cleanupPillDrag();
        window._activeDragCleanup = null;
        if (wasDragging && t) {
          dropWidgetAtPoint(type, t.clientX, t.clientY, finalPlan);
        } else if (!wasDragging && !decided && !(e.target && e.target.closest && e.target.closest('.cw-del-btn'))) {
          showToast('اضغط مطولاً على المكون ثم اسحبه إلى شاشة التصميم ✋');
        }
      });

      pill.addEventListener('touchcancel', () => {
        cleanupPillDrag();
        window._activeDragCleanup = null;
      });

      pill.addEventListener('mousedown', e => {
        if (e.button !== 0) return;
        if (e.target && e.target.closest && e.target.closest('.cw-del-btn')) return;
        startX = e.clientX;
        startY = e.clientY;
        mouseActive = true;
        isDragging = false;
        decided = false;
        const onMouseMove = (me) => {
          if (!mouseActive) return;
          const dx = me.clientX - startX, dy = me.clientY - startY;
          if (!isDragging && (Math.abs(dx) > 7 || Math.abs(dy) > 7)) {
            startDragGhost(me.clientX, me.clientY);
          }
          if (isDragging) {
            me.preventDefault();
            updateHoverAt(me.clientX, me.clientY);
          }
        };
        const onMouseUp = (ue) => {
          window.removeEventListener('mousemove', onMouseMove);
          window.removeEventListener('mouseup', onMouseUp);
          const wasDragging = isDragging;
          const finalPlan = _activeDropPlan;
          cleanupPillDrag();
          window._activeDragCleanup = null;
          if (wasDragging) {
            dropWidgetAtPoint(type, ue.clientX, ue.clientY, finalPlan);
          } else {
            showToast('اسحب المكون وأفلته داخل شاشة التصميم لإضافته ✋');
          }
        };
        window.addEventListener('mousemove', onMouseMove);
        window.addEventListener('mouseup', onMouseUp);
      });
    }
    document.querySelectorAll('.sw-widget-pill').forEach(bindWidgetPillDrag);

    const TEXT_STYLE_TYPES = new Set([
      'textview','heading','button','outline_btn','link','badge','alertbox',
      'edittext','textarea','searchview','checkbox','switch','radiogroup','radiobutton','spinner',
      'listview','gridview','recyclerview','table','codeview','countdown','digitalclock',
      'footerpro','navbarpro','herosection','pricingcard','statscard','testimonial',
      'faq','contactform','bottomnav','tabs','socialicons','signinbtn','fileupload',
      'calendar','ratingbar','timepicker','datepicker','collapsingtoolbar','textinputlayout','autocomplete'
    ]);
    const FLEX_GAP_TYPES = new Set(['linear_h','linear_v','scroll_h','scroll_v','grid2','centerbox','card','swiperefresh']);
    const NO_BG_TYPES = new Set(['divider','seekbar','progressbar']);
    const NO_RADIUS_TYPES = new Set(['divider','spacer','seekbar','audio']);
    const NO_PADDING_TYPES = new Set(['divider','spacer','imageview','avatar','video','webview','mapview','youtube']);

    let propBarTab = 'basic';
    let recentPropKeys = [];

    function setPropTab(tab) {
      propBarTab = tab || 'basic';
      document.querySelectorAll('#propBarTabs .sw-prop-tab').forEach(b => {
        b.classList.toggle('active', b.dataset.ptab === propBarTab);
      });
      renderPropBar();
    }

    function recordRecentProp(key) {
      if (!key) return;
      recentPropKeys = [key, ...recentPropKeys.filter(k => k !== key)].slice(0, 14);
    }

    function getOrientationLabel(n) {
      const fd = n.style.flexDirection || (n.type === 'linear_h' ? 'row' : 'column');
      if (fd === 'none') return 'none';
      return fd === 'row' ? 'horizontal' : 'vertical';
    }

    function getNodeGravityFlags(n, isLayoutGravity) {
      const raw = isLayoutGravity ? n.style.layoutGravityFlags : n.style.gravityFlags;
      if (Array.isArray(raw)) return raw.filter(Boolean);
      if (typeof raw === 'string' && raw.trim()) return raw.split('|').map(s => s.trim()).filter(Boolean);
      if (isLayoutGravity) {
        const a = n.style.alignSelf || '';
        if (a === 'center') return ['center_horizontal'];
        if (a === 'flex-start') return ['left'];
        if (a === 'flex-end') return ['right'];
        return [];
      }
      const fd = n.style.flexDirection || (n.type === 'linear_h' ? 'row' : 'column');
      const isRow = fd === 'row';
      const jc = n.style.justifyContent || '';
      const ai = n.style.alignItems || '';
      if (jc === 'center' && ai === 'center') return ['center'];
      const out = [];
      if (isRow) {
        if (jc === 'center') out.push('center_horizontal');
        else if (jc === 'flex-end') out.push('right');
        else if (jc === 'flex-start') out.push('left');
        if (ai === 'center') out.push('center_vertical');
        else if (ai === 'flex-end') out.push('bottom');
        else if (ai === 'flex-start') out.push('top');
      } else {
        if (ai === 'center') out.push('center_horizontal');
        else if (ai === 'flex-end') out.push('right');
        else if (ai === 'flex-start') out.push('left');
        if (jc === 'center') out.push('center_vertical');
        else if (jc === 'flex-end') out.push('bottom');
        else if (jc === 'flex-start') out.push('top');
      }
      return out;
    }

    function getGravitySummary(n, isLayoutGravity) {
      const flags = getNodeGravityFlags(n, isLayoutGravity);
      return flags.length ? flags.join(' | ') : 'none';
    }

    function getNodePropList(n, found) {
      const list = [];
      const isContainer = isContainerType(n.type);
      const isImg = n.type === 'imageview' || n.type === 'avatar';
      const isAd = isAdType(n.type);
      const hasTextStyle = TEXT_STYLE_TYPES.has(n.type);
      const canFreePos = (found.parent && found.parent.type === 'relativelayout') || n.style.position === 'absolute';
      const customAttrCount = Object.keys(n.customAttrs || {}).length;

      const wrap = (key, fn) => () => { recordRecentProp(key); fn(); };

      if (n.id === '__toolbar__' || n.isToolbar) {
        const curPg = getActivePageObj();
        const pgProps = curPg ? getNormalizedPageProps(curPg) : getNormalizedPageProps({});
        const wrapTb = (key, fn) => () => { recordRecentProp(key); fn(); };
        list.push({ key: 'backgroundColor', ico: '🎨', lbl: 'Background color', val: n.style.backgroundColor || '#1e3a8a', accent: true, fn: wrapTb('backgroundColor', () => editColorModal(n.id, 'backgroundColor', 'لون خلفية التول بار')) });
        list.push({ key: 'height', ico: '↕', lbl: 'Height', val: formatSizeChipLabel('height', n.style.height || '52px'), fn: wrapTb('height', () => editSizeModal(n.id, 'height', 'ارتفاع التول بار')) });
        list.push({ key: 'padding', ico: '⤢', lbl: 'Padding', val: normalizeCssUnit('padding', n.style.padding || '0px 10px') || '0px', fn: wrapTb('padding', () => editPaddingMarginModal(n.id, 'padding', 'Padding')) });
        list.push({ key: 'margin', ico: '|↔|', lbl: 'Margin', val: normalizeCssUnit('margin', n.style.margin || '0px') || '0px', fn: wrapTb('margin', () => editPaddingMarginModal(n.id, 'margin', 'Margin')) });
        list.push({ key: 'gap', ico: '⇳', lbl: 'Gap', val: normalizeCssUnit('gap', n.style.gap || '8px') || '8px', fn: wrapTb('gap', () => editStylePrompt(n.id, 'gap', 'المسافة بين العناصر (Gap)')) });
        list.push({ key: 'orientation', ico: '▤', lbl: 'Orientation', val: getOrientationLabel(n), fn: wrapTb('orientation', () => editOrientationModal(n.id)) });
        list.push({ key: 'gravity', ico: '⌖', lbl: 'Gravity', val: getGravitySummary(n, false), fn: wrapTb('gravity', () => editGravityModal(n.id, false)) });
        list.push({ key: 'borderRadius', ico: '▢', lbl: 'Corner radius', val: normalizeCssUnit('borderRadius', n.style.borderRadius || '0px') || '0px', fn: wrapTb('borderRadius', () => editStylePrompt(n.id, 'borderRadius', 'Corner radius')) });
        if (pgProps.drawer) {
          list.push({ key: 'previewDrawer', ico: '📂', lbl: 'Preview Drawer', val: 'فتح', accent: true, fn: () => toggleCanvasDrawerPreview() });
          const hasToggle = Array.isArray(n.children) && n.children.some(c => c && (c.isDrawerToggle || c.id === 'tb_menu_btn'));
          if (!hasToggle) {
            list.push({ key: 'addDrawerBtn', ico: '☰', lbl: 'Add Menu Button', val: 'إضافة', accent: true, fn: () => { if (curPg) { ensureDrawerToggleInToolbar(curPg); autoSaveCurrent(); renderCanvas(); } } });
          }
        }
        return list;
      }

      const canFreePosInToolbar = Boolean(found.parent && (found.parent.id === '__toolbar__' || found.parent.isToolbar));
      if (canFreePosInToolbar) {
        const isAbs = n.style.position === 'absolute';
        list.push({ key: 'freePos', ico: '✥', lbl: 'تحريك حر', val: isAbs ? 'مفعّل' : 'تفعيل', accent: true, fn: () => toggleFreePosition(n.id) });
      }
      if (n.isDrawerToggle || n.id === 'tb_menu_btn') {
        list.push({ key: 'previewDrawer', ico: '📂', lbl: 'معاينة القائمة', val: 'فتح', accent: true, fn: () => toggleCanvasDrawerPreview() });
      }

      const swWidthChipIco = '<svg width="20" height="16" viewBox="0 0 24 20" fill="none" style="display:block;"><rect x="2" y="3" width="20" height="14" rx="2.5" stroke="currentColor" stroke-width="1.9"/><polygon points="8.5,7.2 5.2,10 8.5,12.8" fill="currentColor"/><polygon points="15.5,7.2 18.8,10 15.5,12.8" fill="currentColor"/></svg>';
      const swHeightChipIco = '<svg width="16" height="20" viewBox="0 0 20 24" fill="none" style="display:block;"><rect x="3" y="2" width="14" height="20" rx="2.5" stroke="currentColor" stroke-width="1.9"/><polygon points="7.2,8.5 10,5.2 12.8,8.5" fill="currentColor"/><polygon points="7.2,15.5 10,18.8 12.8,15.5" fill="currentColor"/></svg>';

      list.push({ key: 'customAttrs', ico: '<>', lbl: 'Custom attributes', val: customAttrCount ? `${customAttrCount} attrs` : 'إضافة', fn: wrap('customAttrs', () => editCustomAttrsModal(n.id)) });
      list.push({ key: 'convert', ico: '⇄', lbl: 'Convert', val: n.type, fn: wrap('convert', () => editConvertWidgetModal(n.id)) });
      list.push({ key: 'width', ico: swWidthChipIco, lbl: 'Width', val: formatSizeChipLabel('width', n.style.width || '100%'), fn: wrap('width', () => editSizeModal(n.id, 'width', 'Width')) });
      if (n.type !== 'divider') {
        list.push({ key: 'height', ico: swHeightChipIco, lbl: 'Height', val: formatSizeChipLabel('height', n.style.height || 'auto'), fn: wrap('height', () => editSizeModal(n.id, 'height', 'Height')) });
      }
      if (!NO_PADDING_TYPES.has(n.type) && !isAd) {
        list.push({ key: 'padding', ico: '⤢', lbl: 'Padding', val: normalizeCssUnit('padding', n.style.padding || '0px') || '0px', fn: wrap('padding', () => editPaddingMarginModal(n.id, 'padding', 'Padding')) });
      }
      list.push({ key: 'margin', ico: '|↔|', lbl: 'Margin', val: normalizeCssUnit('margin', n.style.margin || '0px') || '0px', fn: wrap('margin', () => editPaddingMarginModal(n.id, 'margin', 'Margin')) });

      if (['linear_h','linear_v','centerbox','radiogroup'].includes(n.type)) {
        list.push({ key: 'orientation', ico: '▤', lbl: 'Orientation', val: getOrientationLabel(n), accent: true, fn: wrap('orientation', () => editOrientationModal(n.id)) });
      }
      if (['linear_h','linear_v'].includes(n.type)) {
        list.push({ key: 'weightSum', ico: '▭', lbl: 'Weight sum', val: n.style.weightSum || '0', fn: wrap('weightSum', () => editWeightSumModal(n.id)) });
      }
      if (isContainer) {
        list.push({ key: 'gravity', ico: '⌖', lbl: 'Gravity', val: getGravitySummary(n, false), fn: wrap('gravity', () => editGravityModal(n.id, false)) });
      }
      list.push({ key: 'layoutGravity', ico: '⊡', lbl: 'Layout gravity', val: getGravitySummary(n, true), fn: wrap('layoutGravity', () => editGravityModal(n.id, true)) });
      list.push({ key: 'weight', ico: '⚖', lbl: 'Weight', val: n.style.flexGrow || '0', fn: wrap('weight', () => editWeightModal(n.id)) });

      if (isAd) {
        list.push({ key: 'adsense', ico: '📢', lbl: 'AdSense', val: currentProject.adsensePubId || 'غير مضبوط', accent: true, fn: wrap('adsense', () => editAdSettingsModal(n.id)) });
        list.push({ key: 'slotId', ico: '🎯', lbl: 'Ad Slot', val: n.props.slotId || 'غير مضبوط', fn: wrap('slotId', () => editPropPrompt(n.id, 'slotId', 'معرّف الوحدة (data-ad-slot)')) });
      }
      if (n.props.text !== undefined) list.push({ key: 'text', ico: 'T', lbl: 'Text', val: n.props.text, accent: true, fn: wrap('text', () => editPropPrompt(n.id, 'text', 'تعديل النص', 'textarea')) });
      if (n.props.items !== undefined) list.push({ key: 'items', ico: '☰', lbl: 'Items', val: n.props.items, fn: wrap('items', () => editPropPrompt(n.id, 'items', 'تعديل العناصر', 'textarea')) });
      if (n.props.placeholder !== undefined) list.push({ key: 'placeholder', ico: '💬', lbl: 'Hint', val: n.props.placeholder, fn: wrap('placeholder', () => editPropPrompt(n.id, 'placeholder', 'النص التوضيحي')) });
      if (n.props.src !== undefined) {
        const srcLabel = isImg
          ? (n.props.src && !n.props.src.includes('via.placeholder.com') ? formatAssetShortName(n.props.src) : 'default_image')
          : ((n.props.src || '').split('/').pop() || 'اختر ملف');
        const imgChipIco = '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" style="display:block;"><rect x="3" y="3" width="18" height="18" rx="2.5" stroke="currentColor" stroke-width="1.9"/><circle cx="8.5" cy="8.5" r="1.5" fill="currentColor"/><path d="M4 17l5-5 4 4 3-3 4 4" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';
        list.push({ key: 'src', ico: isImg ? imgChipIco : '🖼️', lbl: isImg ? 'Image' : 'Src', val: srcLabel, accent: true, fn: wrap('src', () => editMediaSrcModal(n.id)) });
      }
      if (n.props.href !== undefined) list.push({ key: 'href', ico: '🔗', lbl: 'Link', val: n.props.href, fn: wrap('href', () => editPropPrompt(n.id, 'href', 'الرابط')) });
      if (n.props.value !== undefined) list.push({ key: 'value', ico: '#', lbl: 'Value', val: n.props.value, fn: wrap('value', () => editPropPrompt(n.id, 'value', 'القيمة')) });

      if (isImg) {
        const fitMap = { cover: 'CENTER_CROP', contain: 'FIT_CENTER', fill: 'FIT_XY', 'scale-down': 'CENTER_INSIDE' };
        list.push({ key: 'objectFit', ico: '⛶', lbl: 'ScaleType', val: fitMap[n.style.objectFit || 'cover'] || 'CENTER_CROP', accent: true, fn: wrap('objectFit', () => editObjectFitModal(n.id)) });
      }
      if (!NO_BG_TYPES.has(n.type) && !isAd) {
        list.push({ key: 'backgroundResource', ico: '🏞️', lbl: 'Background resource', val: n.style.backgroundImage ? 'صورة مخصصة' : 'none', fn: wrap('backgroundResource', () => editBgResourceModal(n.id)) });
        list.push({ key: 'backgroundColor', ico: '🎨', lbl: 'Background color', val: n.style.backgroundColor || 'transparent', fn: wrap('backgroundColor', () => editColorModal(n.id, 'backgroundColor', 'Background color')) });
      }
      if (hasTextStyle) {
        list.push({ key: 'fontSize', ico: 'Aa', lbl: 'Text size', val: normalizeCssUnit('fontSize', n.style.fontSize || '14px') || '14px', fn: wrap('fontSize', () => editStylePrompt(n.id, 'fontSize', 'Text size')) });
        list.push({ key: 'color', ico: '🖍️', lbl: 'Text color', val: n.style.color || '#111', fn: wrap('color', () => editColorModal(n.id, 'color', 'Text color')) });
        list.push({ key: 'textAlign', ico: '≡', lbl: 'Text align', val: n.style.textAlign || 'right', fn: wrap('textAlign', () => editAlignModal(n.id)) });
      }
      if (FLEX_GAP_TYPES.has(n.type)) {
        list.push({ key: 'gap', ico: '⇳', lbl: 'Gap', val: normalizeCssUnit('gap', n.style.gap || '6px') || '6px', fn: wrap('gap', () => editStylePrompt(n.id, 'gap', 'المسافة بين العناصر (Gap)')) });
      }
      if (!NO_RADIUS_TYPES.has(n.type) && !isAd) {
        list.push({ key: 'borderRadius', ico: '▢', lbl: 'Corner radius', val: normalizeCssUnit('borderRadius', n.style.borderRadius || '0px') || '0px', fn: wrap('borderRadius', () => editStylePrompt(n.id, 'borderRadius', 'Corner radius')) });
      }
      if (n.type === 'scroll_v') {
        list.push({ key: 'maxHeight', ico: '⇕', lbl: 'Max height', val: normalizeCssUnit('maxHeight', n.style.maxHeight || '220px') || '220px', fn: wrap('maxHeight', () => editSizeModal(n.id, 'maxHeight', 'أقصى ارتفاع للتمرير')) });
      }
      if (isContainer) {
        list.push({ key: 'fullscreen', ico: '⛶', lbl: 'Match screen', val: '100%', fn: wrap('fullscreen', () => makeNodeFullScreen(n.id)) });
      }
      if (canFreePos && !canFreePosInToolbar) {
        const isFree = n.style.position === 'absolute';
        list.push({ key: 'freePos', ico: '📍', lbl: 'Free position', val: isFree ? 'ON' : 'AUTO', accent: isFree, fn: wrap('freePos', () => toggleFreePosition(n.id)) });
      }
      if (n.type === 'grid2') {
        list.push({ key: 'columns', ico: '⊞', lbl: 'Columns', val: n.style.gridTemplateColumns === '1fr' ? '1' : '2', fn: wrap('columns', () => swSetOrientation(n.id, n.style.gridTemplateColumns === '1fr' ? 'row' : 'column')) });
      }

      // خصائص التحويل والشفافية والـ ID المطابقة لـ Sketchware Pro
      list.push({ key: 'translationX', ico: '⇥', lbl: 'TranslationX', val: n.style.translationX || '0', fn: wrap('translationX', () => editTransformPropModal(n.id, 'translationX', 'TranslationX', -200, 200, 1, 'px')) });
      list.push({ key: 'translationY', ico: '⇩', lbl: 'TranslationY', val: n.style.translationY || '0', fn: wrap('translationY', () => editTransformPropModal(n.id, 'translationY', 'TranslationY', -200, 200, 1, 'px')) });
      list.push({ key: 'scaleX', ico: '⬌', lbl: 'ScaleX', val: n.style.scaleX || '1.0', fn: wrap('scaleX', () => editTransformPropModal(n.id, 'scaleX', 'ScaleX', 0.1, 3.0, 0.1, '')) });
      list.push({ key: 'scaleY', ico: '⬍', lbl: 'ScaleY', val: n.style.scaleY || '1.0', fn: wrap('scaleY', () => editTransformPropModal(n.id, 'scaleY', 'ScaleY', 0.1, 3.0, 0.1, '')) });
      list.push({ key: 'rotation', ico: '↻', lbl: 'Rotation', val: (n.style.rotation || '0') + '°', fn: wrap('rotation', () => editTransformPropModal(n.id, 'rotation', 'Rotation', -360, 360, 1, '')) });
      list.push({ key: 'opacity', ico: '◐', lbl: 'Alpha', val: n.style.opacity || '1.0', fn: wrap('opacity', () => editTransformPropModal(n.id, 'opacity', 'Alpha', 0, 1, 0.05, '')) });
      list.push({ key: 'id', ico: '🆔', lbl: 'ID', val: n.id, accent: true, fn: wrap('id', () => editIdAndNameModal(n.id)) });
      list.push({ key: 'duplicate', ico: '⧉', lbl: 'Duplicate', val: 'نسخ', fn: () => duplicateNode(n.id) });
      list.push({ key: 'delete', ico: '🗑️', lbl: 'Delete', val: 'حذف', danger: true, fn: () => deleteNode(n.id) });
      return list;
    }

    function getNodeEventList(n) {
      const eb = currentProject?.eventBlocks || {};
      const cnt = (k) => (eb[k] || []).length;
      const openBlk = (evKey) => () => {
        if (currentProject) {
          if (typeof ensureAddedEventsList === 'function') ensureAddedEventsList(currentProject);
          if (!Array.isArray(currentProject.addedEvents)) currentProject.addedEvents = ['onCreate'];
          if (!currentProject.addedEvents.includes(evKey)) currentProject.addedEvents.push(evKey);
          autoSaveCurrent();
        }
        blkEventName = evKey;
        if (typeof blkHubCategory !== 'undefined') blkHubCategory = 'view';
        if (typeof blkViewMode !== 'undefined') blkViewMode = 'editor';
        if (typeof blkInsertIdx !== 'undefined') blkInsertIdx = null;
        switchMainTab('blocks', document.querySelector('.sw-tab-btn[data-mtab="blocks"]'));
      };
      const items = [
        { ico: '👆', lbl: 'onClick', val: cnt('onClick:' + n.id) ? `${cnt('onClick:' + n.id)} بلوك` : 'إضافة بلوك', accent: true, fn: openBlk('onClick:' + n.id) }
      ];
      if (['edittext','textarea','searchview','seekbar','autocomplete','textinputlayout'].includes(n.type)) {
        items.push({ ico: '⌨️', lbl: 'onTextChanged', val: cnt('onInput:' + n.id) ? `${cnt('onInput:' + n.id)} بلوك` : 'إضافة بلوك', fn: openBlk('onInput:' + n.id) });
      }
      if (['checkbox','switch','spinner','radiogroup','radiobutton','datepicker','timepicker'].includes(n.type)) {
        items.push({ ico: '☑️', lbl: 'onCheckedChange', val: cnt('onChange:' + n.id) ? `${cnt('onChange:' + n.id)} بلوك` : 'إضافة بلوك', fn: openBlk('onChange:' + n.id) });
      }
      items.push({ ico: '⚡', lbl: 'Quick Action', val: n.event?.type || 'none', fn: () => editEventModal(n.id) });
      return items;
    }

    function renderPropBar() {
      const bar = document.getElementById('propBar'), chips = document.getElementById('propChips');
      if (!selectedId) { bar.classList.remove('open'); return; }
      const found = findNodeAndParent(selectedId); if (!found) { bar.classList.remove('open'); return; }
      const n = found.node; bar.classList.add('open');
      document.getElementById('propBarTitle').textContent = `${n.name ? n.name + ' • ' : ''}${n.id}`;
      document.querySelectorAll('#propBarTabs .sw-prop-tab').forEach(b => {
        b.classList.toggle('active', b.dataset.ptab === propBarTab);
      });

      const allProps = getNodePropList(n, found);
      let displayList;
      if (propBarTab === 'event') {
        displayList = getNodeEventList(n);
      } else if (propBarTab === 'recent') {
        displayList = recentPropKeys.map(k => allProps.find(p => p.key === k)).filter(Boolean);
        if (!displayList.length) displayList = allProps.slice(0, 8);
      } else {
        displayList = allProps;
      }

      chips.innerHTML = '';
      displayList.forEach(item => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'sw-prop-chip' + (item.danger ? ' danger' : '') + (item.accent ? ' accent' : '');
        if (item.key) btn.dataset.propKey = item.key;
        btn.innerHTML = `<span class="p-ico">${item.ico || '•'}</span><span class="p-lbl">${escapeHtml(item.lbl)}</span><span class="p-val">${escapeHtml(String(item.val ?? ''))}</span>`;
        btn.onclick = item.fn;
        chips.appendChild(btn);
      });
    }

    function openSeeAllPropsModal() {
      if (!selectedId) return;
      const found = findNodeAndParent(selectedId);
      if (!found) return;
      const allProps = getNodePropList(found.node, found);
      window._seeAllPropsCache = allProps;
      openModal(`جميع خصائص: ${found.node.id}`, `
        <input id="seeAllPropSearch" class="sw-input" placeholder="🔍 ابحث عن خاصية (Padding, Margin, Weight, Alpha...)" oninput="filterSeeAllProps(this.value)" style="margin-bottom:10px;">
        <div id="seeAllPropsList" style="display:flex;flex-direction:column;gap:6px;">
          ${renderSeeAllPropsRows(allProps)}
        </div>
      `, true);
    }
    function renderSeeAllPropsRows(items) {
      if (!items.length) return '<div style="text-align:center;color:var(--sw-muted);padding:16px;">لا توجد خاصية مطابقة</div>';
      return items.map((item, idx) => `
        <div class="sw-menu-row" style="background:var(--sw-bg);border:1px solid var(--sw-border);border-radius:10px;padding:9px 10px;" onclick="closeModal(); window._seeAllPropsFiltered[${idx}].fn()">
          <div class="sw-menu-ico" style="font-size:1rem;">${item.ico || '•'}</div>
          <div class="sw-menu-txt"><strong>${escapeHtml(item.lbl)}</strong><span style="direction:ltr;">${escapeHtml(String(item.val ?? ''))}</span></div>
          <span class="sw-menu-arrow">‹</span>
        </div>
      `).join('');
    }
    function filterSeeAllProps(q) {
      const all = window._seeAllPropsCache || [];
      const query = String(q || '').trim().toLowerCase();
      const filtered = query ? all.filter(p => (p.lbl + ' ' + (p.key || '') + ' ' + (p.val || '')).toLowerCase().includes(query)) : all;
      window._seeAllPropsFiltered = filtered;
      const box = document.getElementById('seeAllPropsList');
      if (box) box.innerHTML = renderSeeAllPropsRows(filtered);
    }
    // تهيئة مرجع التصفية عند فتح See All
    const _origOpenSeeAll = openSeeAllPropsModal;
    openSeeAllPropsModal = function() {
      if (!selectedId) return;
      const found = findNodeAndParent(selectedId);
      if (!found) return;
      const allProps = getNodePropList(found.node, found);
      window._seeAllPropsCache = allProps;
      window._seeAllPropsFiltered = allProps;
      openModal(`جميع خصائص: ${found.node.id}`, `
        <input id="seeAllPropSearch" class="sw-input" placeholder="🔍 ابحث عن خاصية (Padding, Margin, Weight, Alpha...)" oninput="filterSeeAllProps(this.value)" style="margin-bottom:10px;">
        <div id="seeAllPropsList" style="display:flex;flex-direction:column;gap:6px;">
          ${renderSeeAllPropsRows(allProps)}
        </div>
      `, true);
    };

    // ===== نوافذ Sketchware Pro الكاملة (Orientation, Padding, Margin, Weight, Gravity, BgResource, CustomAttrs, Convert, Transforms) =====
    function editOrientationModal(id) {
      const f = findNodeAndParent(id); if (!f) return;
      const cur = getOrientationLabel(f.node);
      window._pendingOrientation = cur;
      openModal('Orientation', `
        <div style="display:flex;flex-direction:column;gap:4px;direction:ltr;">
          ${['none','horizontal','vertical'].map(opt => `
            <label class="sw-radio-row">
              <input type="radio" name="swOriOpt" value="${opt}" ${cur===opt?'checked':''} onchange="window._pendingOrientation=this.value" style="accent-color:var(--sw-accent);width:18px;height:18px;">
              <span>${opt}</span>
            </label>
          `).join('')}
        </div>
        <div style="margin-top:14px;display:flex;justify-content:flex-end;gap:10px;direction:ltr;">
          <button type="button" class="sw-btn" onclick="closeModal()">Cancel</button>
          <button type="button" class="sw-btn primary" onclick="saveOrientationModal('${id}')">Select</button>
        </div>
      `, false, true);
    }
    function saveOrientationModal(id) {
      const f = findNodeAndParent(id); if (!f) return;
      const ori = window._pendingOrientation || 'vertical';
      saveHistory();
      if (ori === 'horizontal') {
        f.node.style.flexDirection = 'row';
        f.node.style.display = 'flex';
      } else if (ori === 'vertical') {
        f.node.style.flexDirection = 'column';
        f.node.style.display = 'flex';
      } else {
        f.node.style.flexDirection = 'none';
      }
      closeModal();
      renderCanvas();
      showToast(`Orientation: ${ori} ✅`);
    }

    function parseFourSidesDp(raw) {
      const parts = String(raw || '0').trim().split(/\s+/).map(p => parseInt(p, 10) || 0);
      if (parts.length === 1) return { top: parts[0], right: parts[0], bottom: parts[0], left: parts[0], uniform: true };
      if (parts.length === 2) return { top: parts[0], right: parts[1], bottom: parts[0], left: parts[1], uniform: parts[0] === parts[1] };
      if (parts.length === 3) return { top: parts[0], right: parts[1], bottom: parts[2], left: parts[1], uniform: false };
      return { top: parts[0], right: parts[1], bottom: parts[2], left: parts[3], uniform: parts[0] === parts[1] && parts[1] === parts[2] && parts[2] === parts[3] };
    }
    function editPaddingMarginModal(id, key, title) {
      const f = findNodeAndParent(id); if (!f) return;
      startLiveEditSession(id, key);
      const parsed = parseFourSidesDp(f.node.style[key] || '0px');
      const allLabel = key === 'padding' ? 'Padding on all sides' : 'Margin on all sides';
      openModal(title, `
        <div style="direction:ltr;display:flex;flex-direction:column;gap:10px;">
          <div id="swPmAllWrap" style="display:${parsed.uniform ? 'block' : 'none'};">
            <div class="sw-dp-box">
              <input id="swPmAll" type="text" inputmode="numeric" lang="en" dir="ltr" data-en-num="1" value="${toAsciiDigits(parsed.top)}" oninput="liveUpdatePaddingMargin('${id}','${key}')" placeholder="0">
              <span>dp</span>
            </div>
          </div>
          <label style="display:flex;align-items:center;gap:8px;font-size:0.84rem;cursor:pointer;">
            <input id="swPmUniformChk" type="checkbox" ${parsed.uniform ? 'checked' : ''} onchange="togglePmUniformMode('${id}','${key}')" style="accent-color:var(--sw-accent);width:17px;height:17px;">
            <span>${allLabel}</span>
          </label>
          <div id="swPmFourWrap" style="display:${parsed.uniform ? 'none' : 'grid'};grid-template-columns:1fr 1fr;gap:8px;">
            <div><small style="color:var(--sw-muted);">Left</small><div class="sw-dp-box"><input id="swPmLeft" type="text" inputmode="numeric" lang="en" dir="ltr" data-en-num="1" value="${toAsciiDigits(parsed.left)}" oninput="liveUpdatePaddingMargin('${id}','${key}')"><span>dp</span></div></div>
            <div><small style="color:var(--sw-muted);">Top</small><div class="sw-dp-box"><input id="swPmTop" type="text" inputmode="numeric" lang="en" dir="ltr" data-en-num="1" value="${toAsciiDigits(parsed.top)}" oninput="liveUpdatePaddingMargin('${id}','${key}')"><span>dp</span></div></div>
            <div><small style="color:var(--sw-muted);">Right</small><div class="sw-dp-box"><input id="swPmRight" type="text" inputmode="numeric" lang="en" dir="ltr" data-en-num="1" value="${toAsciiDigits(parsed.right)}" oninput="liveUpdatePaddingMargin('${id}','${key}')"><span>dp</span></div></div>
            <div><small style="color:var(--sw-muted);">Bottom</small><div class="sw-dp-box"><input id="swPmBottom" type="text" inputmode="numeric" lang="en" dir="ltr" data-en-num="1" value="${toAsciiDigits(parsed.bottom)}" oninput="liveUpdatePaddingMargin('${id}','${key}')"><span>dp</span></div></div>
          </div>
          <div style="display:flex;justify-content:flex-end;gap:10px;margin-top:6px;">
            <button type="button" class="sw-btn" onclick="cancelLiveEditModal()">Cancel</button>
            <button type="button" class="sw-btn primary" onclick="liveUpdatePaddingMargin('${id}','${key}'); commitLiveEditModal();">Save</button>
          </div>
        </div>
      `, false, true);
    }
    function togglePmUniformMode(id, key) {
      const uniform = Boolean(document.getElementById('swPmUniformChk')?.checked);
      const allW = document.getElementById('swPmAllWrap');
      const fourW = document.getElementById('swPmFourWrap');
      if (allW) allW.style.display = uniform ? 'block' : 'none';
      if (fourW) fourW.style.display = uniform ? 'none' : 'grid';
      if (!uniform) {
        const v = toAsciiDigits(document.getElementById('swPmAll')?.value || '0');
        ['swPmLeft','swPmTop','swPmRight','swPmBottom'].forEach(elId => { const el = document.getElementById(elId); if (el) el.value = v; });
      }
      liveUpdatePaddingMargin(id, key);
    }
    function liveUpdatePaddingMargin(id, key) {
      const uniform = Boolean(document.getElementById('swPmUniformChk')?.checked);
      let cssVal = '0px';
      if (uniform) {
        const v = parseInt(toAsciiDigits(document.getElementById('swPmAll')?.value || '0'), 10) || 0;
        cssVal = `${v}px`;
      } else {
        const l = parseInt(toAsciiDigits(document.getElementById('swPmLeft')?.value || '0'), 10) || 0;
        const t = parseInt(toAsciiDigits(document.getElementById('swPmTop')?.value || '0'), 10) || 0;
        const r = parseInt(toAsciiDigits(document.getElementById('swPmRight')?.value || '0'), 10) || 0;
        const b = parseInt(toAsciiDigits(document.getElementById('swPmBottom')?.value || '0'), 10) || 0;
        cssVal = `${t}px ${r}px ${b}px ${l}px`;
      }
      applyNodeStyleLive(id, key, cssVal);
    }

    function editWeightModal(id) {
      const f = findNodeAndParent(id); if (!f) return;
      startLiveEditSession(id, 'flexGrow');
      const cur = parseFloat(f.node.style.flexGrow || '0') || 0;
      openModal('Weight', `
        <div style="direction:ltr;display:flex;flex-direction:column;gap:12px;">
          <div style="text-align:center;font-size:2rem;font-weight:800;color:var(--sw-accent);" id="swWeightReadout">${cur}</div>
          <input id="swWeightSlider" type="range" min="0" max="10" step="1" value="${Math.min(10, Math.max(0, Math.round(cur)))}" style="width:100%;accent-color:var(--sw-accent);" oninput="updateWeightLive('${id}', this.value)">
          <div id="swWeightCustomWrap" style="display:none;">
            <input id="swWeightCustomInp" type="text" inputmode="decimal" lang="en" dir="ltr" data-en-num="1" class="sw-input" value="${toAsciiDigits(cur)}" placeholder="Enter custom weight..." oninput="updateWeightLive('${id}', this.value)">
          </div>
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-top:4px;">
            <button type="button" class="sw-btn" onclick="const w=document.getElementById('swWeightCustomWrap'); if(w) w.style.display=w.style.display==='none'?'block':'none';">Custom</button>
            <div style="display:flex;gap:8px;">
              <button type="button" class="sw-btn" onclick="updateWeightLive('${id}', '0')">Reset</button>
              <button type="button" class="sw-btn primary" onclick="commitLiveEditModal()">Save</button>
            </div>
          </div>
        </div>
      `, false, true);
    }
    function updateWeightLive(id, rawVal) {
      const num = Math.max(0, parseFloat(toAsciiDigits(rawVal)) || 0);
      const out = document.getElementById('swWeightReadout');
      if (out) out.textContent = String(num);
      const sl = document.getElementById('swWeightSlider');
      if (sl && num <= 10) sl.value = String(Math.round(num));
      applyNodeStyleLive(id, 'flexGrow', num > 0 ? String(num) : '');
    }

    function editWeightSumModal(id) {
      const f = findNodeAndParent(id); if (!f) return;
      const cur = f.node.style.weightSum || '0';
      openModal('Weight sum', `
        <div style="direction:ltr;">
          <input id="swWeightSumInp" type="text" inputmode="numeric" lang="en" dir="ltr" data-en-num="1" class="sw-input" value="${escapeAttr(toAsciiDigits(cur))}" placeholder="0">
          <div style="font-size:0.72rem;color:var(--sw-muted);margin-top:6px;">مجموع الأوزان الكلي لتوزيع العناصر داخل Linear</div>
          <div style="margin-top:12px;display:flex;justify-content:flex-end;gap:8px;">
            <button type="button" class="sw-btn" onclick="closeModal()">Cancel</button>
            <button type="button" class="sw-btn primary" onclick="saveWeightSum('${id}')">Save</button>
          </div>
        </div>
      `, false, true);
    }
    function saveWeightSum(id) {
      const f = findNodeAndParent(id); if (!f) return;
      const val = toAsciiDigits(document.getElementById('swWeightSumInp')?.value.trim() || '');
      saveHistory();
      if (!val || val === '0') delete f.node.style.weightSum;
      else f.node.style.weightSum = val;
      closeModal();
      renderCanvas();
    }

    const SW_GRAVITY_OPTIONS = [
      'left',
      'right',
      'center',
      'center_horizontal',
      'top',
      'bottom',
      'center_vertical'
    ];
    let _gravModalState = { id: null, isLayout: false, flags: new Set() };
    function editGravityModal(id, isLayoutGravity) {
      const f = findNodeAndParent(id); if (!f) return;
      const initial = getNodeGravityFlags(f.node, isLayoutGravity);
      _gravModalState = { id, isLayout: !!isLayoutGravity, flags: new Set(initial) };
      const title = isLayoutGravity ? 'Layout gravity' : 'Gravity';
      const icoSvg = `<svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="2.2"/><path d="M12 2v5m0 10v5M2 12h5m10 0h5"/><path d="m9.5 4.5 2.5 2.5 2.5-2.5M9.5 19.5l2.5-2.5 2.5 2.5M4.5 9.5 7 12l-2.5 2.5M19.5 9.5 17 12l2.5 2.5"/></svg>`;
      openModal(title, `
        <div class="sw-grav-dialog">
          <div class="sw-grav-ico">${icoSvg}</div>
          <div class="sw-grav-title">${title}</div>
          <div class="sw-grav-list">
            ${SW_GRAVITY_OPTIONS.map(opt => `
              <label class="sw-grav-opt">
                <input type="checkbox" data-grav-opt="${opt}" ${_gravModalState.flags.has(opt) ? 'checked' : ''} onchange="onToggleGravityFlag('${opt}', this.checked)">
                <span>${opt}</span>
              </label>
            `).join('')}
          </div>
          <div class="sw-grav-actions">
            <button type="button" class="sw-grav-btn cancel" onclick="closeModal()">Cancel</button>
            <button type="button" class="sw-grav-btn select" onclick="confirmGravitySelection()">Select</button>
          </div>
        </div>
      `, false, false);
      const ov = document.getElementById('modalOverlay');
      if (ov) ov.classList.add('sw-ev-light-modal');
    }
    function onToggleGravityFlag(opt, checked) {
      const s = _gravModalState.flags;
      const horiz = ['left', 'right', 'center_horizontal'];
      const vert = ['top', 'bottom', 'center_vertical'];
      if (!checked) {
        s.delete(opt);
      } else if (opt === 'center') {
        s.clear();
        s.add('center');
      } else {
        s.delete('center');
        if (horiz.includes(opt)) horiz.forEach(h => s.delete(h));
        if (vert.includes(opt)) vert.forEach(v => s.delete(v));
        s.add(opt);
      }
      // Keep UI checkboxes strictly in sync with compatibility rules
      document.querySelectorAll('[data-grav-opt]').forEach(cb => {
        cb.checked = s.has(cb.getAttribute('data-grav-opt'));
      });
    }
    function confirmGravitySelection() {
      const { id, isLayout, flags } = _gravModalState;
      const f = findNodeAndParent(id);
      if (!f) { closeModal(); return; }
      saveHistory();
      const arr = Array.from(flags);
      if (isLayout) {
        if (arr.length) f.node.style.layoutGravityFlags = arr.join('|');
        else delete f.node.style.layoutGravityFlags;
        if (!arr.length) {
          delete f.node.style.alignSelf;
        } else if (arr.includes('center') || arr.includes('center_horizontal') || arr.includes('center_vertical')) {
          f.node.style.alignSelf = 'center';
        } else if (arr.includes('right') || arr.includes('bottom')) {
          f.node.style.alignSelf = 'flex-end';
        } else {
          f.node.style.alignSelf = 'flex-start';
        }
      } else {
        if (arr.length) f.node.style.gravityFlags = arr.join('|');
        else delete f.node.style.gravityFlags;
        const fd = f.node.style.flexDirection || (f.node.type === 'linear_h' ? 'row' : 'column');
        const isRow = fd === 'row';
        if (!arr.length) {
          delete f.node.style.justifyContent;
          delete f.node.style.alignItems;
        } else if (arr.includes('center')) {
          f.node.style.justifyContent = 'center';
          f.node.style.alignItems = 'center';
        } else {
          const hVal = arr.includes('center_horizontal') ? 'center' : (arr.includes('right') ? 'flex-end' : (arr.includes('left') ? 'flex-start' : ''));
          const vVal = arr.includes('center_vertical') ? 'center' : (arr.includes('bottom') ? 'flex-end' : (arr.includes('top') ? 'flex-start' : ''));
          if (isRow) {
            if (hVal) f.node.style.justifyContent = hVal; else delete f.node.style.justifyContent;
            if (vVal) f.node.style.alignItems = vVal; else delete f.node.style.alignItems;
          } else {
            if (vVal) f.node.style.justifyContent = vVal; else delete f.node.style.justifyContent;
            if (hVal) f.node.style.alignItems = hVal; else delete f.node.style.alignItems;
          }
        }
      }
      closeModal();
      renderCanvas();
    }

    function editBgResourceModal(id) {
      const f = findNodeAndParent(id); if (!f) return;
      const cur = String(f.node.style.backgroundImage || '').replace(/^url\(['"]?|['"]?\)$/g, '');
      const imgs = (currentProject?.assets || []).filter(a => (a.mime || '').startsWith('image/'));
      openModal('Background resource', `
        <input id="swBgResInp" class="sw-input" value="${escapeAttr(cur)}" placeholder="assets/bg.png أو https://..." style="direction:ltr;margin-bottom:8px;">
        ${imgs.length
          ? `<div class="sw-media-thumb-grid" style="max-height:200px;overflow-y:auto;">${imgs.map(a => `
              <button type="button" class="sw-media-thumb-tile${cur===a.path?' selected':''}" onclick="document.getElementById('swBgResInp').value='${escapeJs(a.path)}'; applyBgResVal('${id}','${escapeJs(a.path)}')">
                <img class="sw-thumb-img" src="${a.dataUrl}" alt="${escapeAttr(a.name)}" loading="lazy" />
              </button>
            `).join('')}</div>`
          : '<div style="font-size:0.75rem;color:var(--sw-muted);text-align:center;padding:10px;">استورد صوراً من قائمة المشروع لتظهر هنا</div>'}
        <div style="margin-top:12px;display:flex;justify-content:space-between;gap:8px;">
          <button type="button" class="sw-btn danger" onclick="applyBgResVal('${id}',''); closeModal();">إزالة الخلفية</button>
          <div style="display:flex;gap:8px;">
            <button type="button" class="sw-btn" onclick="closeModal()">إلغاء</button>
            <button type="button" class="sw-btn primary" onclick="applyBgResVal('${id}', document.getElementById('swBgResInp').value); closeModal();">حفظ</button>
          </div>
        </div>
      `);
    }
    function applyBgResVal(id, rawPath) {
      const f = findNodeAndParent(id); if (!f) return;
      saveHistory();
      const p = String(rawPath || '').trim();
      if (!p) {
        delete f.node.style.backgroundImage;
        delete f.node.style.backgroundSize;
        delete f.node.style.backgroundPosition;
      } else {
        f.node.style.backgroundImage = `url("${p}")`;
        f.node.style.backgroundSize = 'cover';
        f.node.style.backgroundPosition = 'center';
      }
      renderCanvas();
    }

    function editTransformPropModal(id, key, title, min, max, step, unit) {
      const f = findNodeAndParent(id); if (!f) return;
      startLiveEditSession(id, key);
      const defVal = (key === 'scaleX' || key === 'scaleY' || key === 'opacity') ? 1 : 0;
      const curNum = f.node.style[key] !== undefined && f.node.style[key] !== '' ? parseFloat(f.node.style[key]) : defVal;
      openModal(title, `
        <div style="direction:ltr;display:flex;flex-direction:column;gap:12px;">
          <div style="display:flex;align-items:center;justify-content:center;gap:8px;">
            <input id="swTfNumInput" type="text" inputmode="decimal" lang="en" dir="ltr" data-en-num="1" value="${toAsciiDigits(curNum)}" class="sw-input" style="max-width:180px;text-align:center;font-size:1.25rem;font-weight:700;color:var(--sw-accent);margin:0;direction:ltr;" oninput="updateTransformLive('${id}','${key}',this.value,'${unit}')">
            ${unit ? `<span style="font-size:0.95rem;font-weight:700;color:var(--sw-muted);">${unit}</span>` : ''}
          </div>
          <div style="font-size:0.74rem;color:var(--sw-muted);text-align:center;">القيمة الافتراضية: ${defVal}${unit}</div>
          <div style="display:flex;justify-content:space-between;gap:8px;">
            <button type="button" class="sw-btn" onclick="updateTransformLive('${id}','${key}','${defVal}','${unit}')">Reset</button>
            <div style="display:flex;gap:8px;">
              <button type="button" class="sw-btn" onclick="cancelLiveEditModal()">Cancel</button>
              <button type="button" class="sw-btn primary" onclick="commitLiveEditModal()">Save</button>
            </div>
          </div>
        </div>
      `, false, true);
      setTimeout(() => { const inp = document.getElementById('swTfNumInput'); if (inp) { inp.focus(); inp.select(); } }, 60);
    }
    function updateTransformLive(id, key, val, unit) {
      const cleanVal = toAsciiDigits(val);
      const inp = document.getElementById('swTfNumInput');
      if (inp && String(inp.value) !== String(cleanVal)) inp.value = cleanVal;
      if (cleanVal === '' || cleanVal === '-' || cleanVal === '.' || cleanVal === '-.') return;
      const num = parseFloat(cleanVal);
      if (isNaN(num)) return;
      applyNodeStyleLive(id, key, unit ? (num + unit) : String(num));
    }

    function editCustomAttrsModal(id) {
      const f = findNodeAndParent(id); if (!f) return;
      const entries = Object.entries(f.node.customAttrs || {});
      const lines = entries.map(([k, v]) => `${k}=${v}`).join('\n');
      openModal('Custom attributes (<>)', `
        <div style="font-size:0.75rem;color:var(--sw-muted);margin-bottom:6px;">أضف سمة في كل سطر بصيغة <code>key=value</code> (مثل <code>data-role=card</code> أو <code>aria-label=Menu</code>):</div>
        <textarea id="swCustomAttrsTxt" class="sw-textarea" rows="5" style="direction:ltr;font-family:monospace;" placeholder="data-role=hero&#10;title=My Element">${escapeHtml(lines)}</textarea>
        <div style="margin-top:12px;display:flex;justify-content:flex-end;gap:8px;">
          <button type="button" class="sw-btn" onclick="closeModal()">إلغاء</button>
          <button type="button" class="sw-btn primary" onclick="saveCustomAttrsModal('${id}')">حفظ</button>
        </div>
      `);
    }
    function saveCustomAttrsModal(id) {
      const f = findNodeAndParent(id); if (!f) return;
      const raw = document.getElementById('swCustomAttrsTxt')?.value || '';
      const map = {};
      raw.split('\n').forEach(line => {
        const idx = line.indexOf('=');
        if (idx > 0) {
          const k = line.slice(0, idx).trim();
          const v = line.slice(idx + 1).trim();
          if (k) map[k] = v;
        }
      });
      saveHistory();
      f.node.customAttrs = map;
      closeModal();
      renderCanvas();
      showToast('تم حفظ السمات المخصصة ✅');
    }

    function editConvertWidgetModal(id) {
      const f = findNodeAndParent(id); if (!f) return;
      const targets = isContainerType(f.node.type)
        ? [['linear_v','Linear(V)'],['linear_h','Linear(H)'],['scroll_v','Scroll(V)'],['scroll_h','Scroll(H)'],['card','CardView'],['centerbox','CenterBox'],['relativelayout','RelativeLayout'],['swiperefresh','SwipeRefreshLayout']]
        : [['textview','TextView'],['heading','Heading'],['button','Button'],['outline_btn','OutlineButton'],['edittext','EditText'],['autocomplete','AutoCompleteTextView'],['textarea','TextArea'],['badge','Badge'],['link','Link']];
      openModal(`Convert (${f.node.id})`, `
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;direction:ltr;">
          ${targets.map(([t, lbl]) => `<button type="button" class="sw-btn${f.node.type===t?' primary':''}" onclick="convertNodeType('${id}','${t}')">${lbl}</button>`).join('')}
        </div>
      `, false, true);
    }
    function convertNodeType(id, newType) {
      const f = findNodeAndParent(id); if (!f) return;
      saveHistory();
      const fresh = createNode(newType);
      f.node.type = newType;
      if (fresh.props.text !== undefined && f.node.props.text === undefined) f.node.props.text = fresh.props.text;
      if (fresh.props.placeholder !== undefined && f.node.props.placeholder === undefined) f.node.props.placeholder = fresh.props.placeholder;
      if (newType === 'linear_h') { f.node.style.flexDirection = 'row'; f.node.style.overflow = 'hidden'; }
      else if (newType === 'linear_v') { f.node.style.flexDirection = 'column'; f.node.style.overflow = 'hidden'; }
      else if (newType === 'scroll_v') { f.node.style.flexDirection = 'column'; f.node.style.overflowY = 'auto'; delete f.node.style.maxHeight; }
      else if (newType === 'scroll_h') { f.node.style.flexDirection = 'row'; f.node.style.overflowX = 'auto'; }
      closeModal();
      renderCanvas();
      showToast(`تم التحويل إلى ${newType} ✅`);
    }

    // ===== + Create a widget & Sketchware Pro 2-Tab Palette (All / Saved) =====
    function switchPaletteTab(tab) {
      const isSaved = tab === 'saved';
      const stdPane = document.getElementById('paletteStdPane');
      const savedPane = document.getElementById('paletteSavedPane');
      if (stdPane) stdPane.style.display = isSaved ? 'none' : 'block';
      if (savedPane) savedPane.style.display = isSaved ? 'block' : 'none';
      document.querySelectorAll('#paletteTabBar .sw-palette-tab, #paletteTabBar .sw-ptab-btn').forEach(btn => {
        const key = btn.dataset.paltab || btn.dataset.ptab;
        btn.classList.toggle('active', key === (isSaved ? 'saved' : 'all'));
      });
      if (isSaved) renderCustomWidgetsPalette();
    }

    function renderCustomWidgetsPalette() {
      const wrap = document.getElementById('customWidgetsPaletteWrap');
      if (!wrap) return;
      const list = Array.isArray(appPrefs.customWidgets) ? appPrefs.customWidgets : [];
      if (!list.length) {
        wrap.innerHTML = `<div style="padding:20px 8px;text-align:center;color:var(--sw-muted);font-size:0.7rem;line-height:1.55;">لا توجد مكونات محفوظة بعد.<br>حدد أي عنصر واضغط <b>Save</b> لحفظه هنا وسحبه لاحقاً.</div>`;
        return;
      }
      wrap.innerHTML = `<div class="sw-cat-title">Saved Widgets (${list.length})</div>` + list.map(cw => `
        <div class="sw-widget-pill" data-type="custom_widget:${escapeAttr(cw.id)}" style="justify-content:space-between;">
          <span style="display:flex;align-items:center;gap:4px;overflow:hidden;"><span class="w-ico">${escapeHtml(cw.icon || '🧩')}</span><span style="overflow:hidden;text-overflow:ellipsis;">${escapeHtml(cw.name)}</span></span>
          <button type="button" class="cw-del-btn" onclick="event.stopPropagation(); deleteCustomWidget('${escapeJs(cw.id)}')" style="background:none;border:none;color:#fca5a5;font-size:0.7rem;cursor:pointer;padding:0 2px;">✕</button>
        </div>
      `).join('');
      wrap.querySelectorAll('.sw-widget-pill').forEach(bindWidgetPillDrag);
    }

    function openCreateCustomWidgetModal() {
      const selNode = selectedId ? findNodeAndParent(selectedId)?.node : null;
      openModal('＋ Create a widget', `
        <label style="font-size:0.78rem;color:var(--sw-muted);">اسم المكون المخصص:</label>
        <input id="cwNameInp" class="sw-input" value="${escapeAttr(selNode ? (selNode.name || selNode.id) : 'MyWidget')}" placeholder="مثال: بطاقة منتج">
        <label style="font-size:0.78rem;color:var(--sw-muted);display:block;margin-top:8px;">الأيقونة:</label>
        <input id="cwIconInp" class="sw-input" value="🧩" style="width:90px;text-align:center;">
        <label style="font-size:0.78rem;color:var(--sw-muted);display:block;margin-top:8px;">النوع الأساسي:</label>
        <select id="cwBaseType" class="sw-select">
          ${selNode ? `<option value="__selected__" selected>نسخة من العنصر المحدد حالياً (${escapeHtml(selNode.id)})</option>` : ''}
          <option value="card">CardView (بطاقة)</option>
          <option value="linear_h">Linear(H) أفقي</option>
          <option value="linear_v">Linear(V) عمودي</option>
          <option value="button">Button زر مخصص</option>
          <option value="textview">TextView نص مخصص</option>
        </select>
        <div style="margin-top:14px;display:flex;justify-content:flex-end;gap:8px;">
          <button type="button" class="sw-btn" onclick="closeModal()">إلغاء</button>
          <button type="button" class="sw-btn primary" onclick="confirmCreateCustomWidget()">Save</button>
        </div>
      `);
    }

    function confirmCreateCustomWidget() {
      const name = (document.getElementById('cwNameInp')?.value || '').trim();
      const icon = (document.getElementById('cwIconInp')?.value || '🧩').trim();
      const baseType = document.getElementById('cwBaseType')?.value || 'card';
      if (!name) return showToast('أدخل اسماً للمكون');
      let tpl;
      if (baseType === '__selected__' && selectedId) {
        const f = findNodeAndParent(selectedId);
        tpl = f ? JSON.parse(JSON.stringify(f.node)) : createNode('card');
      } else {
        tpl = createNode(baseType);
        tpl.name = name;
        if (tpl.props.text !== undefined) tpl.props.text = name;
      }
      appPrefs.customWidgets = Array.isArray(appPrefs.customWidgets) ? appPrefs.customWidgets : [];
      appPrefs.customWidgets.push({ id: 'cw_' + Date.now(), name, icon, template: tpl });
      saveAppPrefs();
      renderCustomWidgetsPalette();
      closeModal();
      showToast('Save complete ✅');
    }

    function saveSelectedAsCustomWidget() {
      if (!selectedId) return showToast('حدد عنصراً أولاً');
      openCreateCustomWidgetModal();
    }

    function deleteCustomWidget(wid) {
      appPrefs.customWidgets = (appPrefs.customWidgets || []).filter(w => w.id !== wid);
      saveAppPrefs();
      renderCustomWidgetsPalette();
      showToast('تم حذف المكون المخصص 🗑️');
    }

    // ===== مدير الصفحات والعروض (View / Custom View) + تعديل الصفحة المطابق لـ Sketchware Pro =====
    function getDefaultSideForProject(proj = currentProject) {
      return (proj && proj.dir === 'ltr') ? 'left' : 'right';
    }

    function createToolbarMenuBtnNode(pg, color = '#ffffff') {
      return {
        id: 'tb_menu_btn',
        type: 'button',
        name: 'Menu',
        isDrawerToggle: true,
        tag: null,
        className: '',
        attrs: {},
        customAttrs: {},
        props: { text: pg?.toolbarIcon || '☰' },
        style: {
          width: '40px',
          height: '40px',
          backgroundColor: 'transparent',
          color: pg?.toolbarIconColor || color || '#ffffff',
          fontSize: '22px',
          fontWeight: 'bold',
          padding: '0px',
          margin: '0px',
          border: 'none',
          borderRadius: '999px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          flexShrink: '0'
        },
        event: { type: 'none', value: '' },
        children: []
      };
    }

    function ensureDrawerToggleInToolbar(pg) {
      if (!pg || !pg.toolbarNode || !Array.isArray(pg.toolbarNode.children)) return;
      const exists = pg.toolbarNode.children.some(c => c && (c.isDrawerToggle || c.id === 'tb_menu_btn'));
      if (!exists) {
        const defSide = getDefaultSideForProject();
        const side = (pg.drawerIconSide === 'left' || pg.drawerIconSide === 'right') ? pg.drawerIconSide : defSide;
        const btn = createToolbarMenuBtnNode(pg, pg.toolbarNode.style?.color || pg.toolbarColor || '#ffffff');
        if (side === 'right') pg.toolbarNode.children.push(btn);
        else pg.toolbarNode.children.unshift(btn);
      }
    }

    function ensureToolbarNodeForPage(pg) {
      if (!pg) return null;
      const defSide = getDefaultSideForProject();
      const tbBg = pg.toolbarBg || '#1e3a8a';
      const tbColor = pg.toolbarColor || '#ffffff';
      const tbHeight = pg.toolbarHeight || '52px';
      const tbTitle = (pg.toolbarTitle !== undefined && pg.toolbarTitle !== null && pg.toolbarTitle !== '') ? String(pg.toolbarTitle) : (pg.title || pg.name || 'Toolbar');
      const side = (pg.drawerIconSide === 'left' || pg.drawerIconSide === 'right') ? pg.drawerIconSide : defSide;
      if (!pg.toolbarNode || typeof pg.toolbarNode !== 'object') {
        pg.toolbarNode = {
          id: '__toolbar__',
          type: 'linear_h',
          name: 'Toolbar',
          isToolbar: true,
          _seeded: true,
          props: { text: '' },
          style: {
            width: '100%',
            height: tbHeight,
            backgroundColor: tbBg,
            color: tbColor,
            fontSize: '16px',
            padding: '0px 8px',
            margin: '0px',
            gap: '6px',
            display: 'flex',
            position: 'relative',
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'flex-start',
            borderRadius: '0px'
          },
          children: []
        };
        const titleNode = {
          id: 'tb_title_txt',
          type: 'textview',
          name: 'Title',
          tag: null,
          className: '',
          attrs: {},
          customAttrs: {},
          props: { text: tbTitle },
          style: {
            width: 'auto',
            height: 'auto',
            color: tbColor,
            fontSize: '17px',
            fontWeight: 'bold',
            padding: '4px 8px',
            margin: '0px',
            backgroundColor: 'transparent',
            flexGrow: '1',
            textAlign: side === 'right' ? 'right' : 'left'
          },
          event: { type: 'none', value: '' },
          children: []
        };
        if (pg.drawer) {
          const btn = createToolbarMenuBtnNode(pg, tbColor);
          pg.toolbarNode.children = side === 'right' ? [titleNode, btn] : [btn, titleNode];
        } else {
          pg.toolbarNode.children = [titleNode];
        }
      } else {
        pg.toolbarNode.id = '__toolbar__';
        pg.toolbarNode.type = 'linear_h';
        pg.toolbarNode.isToolbar = true;
        if (!pg.toolbarNode.props || typeof pg.toolbarNode.props !== 'object') pg.toolbarNode.props = { text: '' };
        if (!pg.toolbarNode.style || typeof pg.toolbarNode.style !== 'object') pg.toolbarNode.style = {};
        if (!Array.isArray(pg.toolbarNode.children)) pg.toolbarNode.children = [];
        pg.toolbarNode.style.width = '100%';
        pg.toolbarNode.style.position = 'relative';
        if (!pg.toolbarNode.style.height) pg.toolbarNode.style.height = tbHeight;
        if (!pg.toolbarNode.style.backgroundColor) pg.toolbarNode.style.backgroundColor = tbBg;
        if (!pg.toolbarNode.style.color) pg.toolbarNode.style.color = tbColor;
        if (!pg.toolbarNode.style.display) pg.toolbarNode.style.display = 'flex';
        if (!pg.toolbarNode.style.alignItems) pg.toolbarNode.style.alignItems = 'center';
        if (!pg.toolbarNode._seeded && pg.toolbarNode.children.length === 0) {
          pg.toolbarNode._seeded = true;
          const titleNode = {
            id: 'tb_title_txt',
            type: 'textview',
            name: 'Title',
            tag: null,
            className: '',
            attrs: {},
            customAttrs: {},
            props: { text: pg.toolbarNode.props?.text || tbTitle },
            style: {
              width: 'auto',
              height: 'auto',
              color: pg.toolbarNode.style.color || tbColor,
              fontSize: '17px',
              fontWeight: 'bold',
              padding: '4px 8px',
              margin: '0px',
              backgroundColor: 'transparent',
              flexGrow: '1',
              textAlign: side === 'right' ? 'right' : 'left'
            },
            event: { type: 'none', value: '' },
            children: []
          };
          if (pg.drawer) {
            const btn = createToolbarMenuBtnNode(pg, pg.toolbarNode.style.color || tbColor);
            pg.toolbarNode.children = side === 'right' ? [titleNode, btn] : [btn, titleNode];
          } else {
            pg.toolbarNode.children = [titleNode];
          }
        }
      }
      if (pg.drawerIconSide !== 'left' && pg.drawerIconSide !== 'right') pg.drawerIconSide = defSide;
      return pg.toolbarNode;
    }

    function getActiveToolbarNode() {
      if (!currentProject || currentProject.activeIsCustomView) return null;
      const cur = (currentProject.pages || []).find(p => p && p.id === currentProject.activePageId) || null;
      if (!cur || cur.toolbar === false) return null;
      return ensureToolbarNodeForPage(cur);
    }

    function getNormalizedPageProps(pg) {
      const defSide = getDefaultSideForProject();
      return {
        statusBar: pg.statusBar !== false,
        toolbar: pg.toolbar !== false,
        drawer: Boolean(pg.drawer),
        fab: Boolean(pg.fab),
        orientation: pg.orientation || 'portrait',
        keyboard: pg.keyboard || 'unspecified',
        toolbarTitle: (pg.toolbarTitle !== undefined && pg.toolbarTitle !== null) ? String(pg.toolbarTitle) : '',
        toolbarBg: pg.toolbarBg || '#1e3a8a',
        toolbarColor: pg.toolbarColor || '#ffffff',
        toolbarHeight: pg.toolbarHeight || '52px',
        toolbarIcon: pg.toolbarIcon || '☰',
        toolbarIconColor: pg.toolbarIconColor || pg.toolbarColor || '#ffffff',
        drawerIconSide: (pg.drawerIconSide === 'left' || pg.drawerIconSide === 'right') ? pg.drawerIconSide : defSide
      };
    }

    function ensureDrawerViewForPage(proj, pg) {
      if (!proj || !pg) return null;
      if (!Array.isArray(proj.customViews)) proj.customViews = [];
      const drawerId = 'drawer_' + pg.id;
      const base = pageDisplayBaseName(pg.name);
      const expectedName = `_drawer_${base}.xml`;
      const defSide = getDefaultSideForProject(proj);
      let dv = proj.customViews.find(cv => cv && (cv.id === drawerId || (cv.isDrawer && (cv.forPageId === pg.id || String(cv.name || '').toLowerCase() === expectedName.toLowerCase()))));
      if (!dv) {
        dv = {
          id: drawerId,
          name: expectedName,
          title: `Drawer (${base})`,
          isDrawer: true,
          forPageId: pg.id,
          drawerWidth: '80%',
          drawerHeight: '100%',
          drawerSide: defSide,
          drawerIconSide: (pg.drawerIconSide === 'left' || pg.drawerIconSide === 'right') ? pg.drawerIconSide : defSide,
          drawerBg: '#f3f4f6',
          tree: []
        };
        proj.customViews.push(dv);
      } else {
        dv.isDrawer = true;
        dv.forPageId = pg.id;
        dv.name = expectedName;
        dv.title = `Drawer (${base})`;
        if (!dv.drawerWidth) dv.drawerWidth = '80%';
        if (!dv.drawerHeight) dv.drawerHeight = '100%';
        if (dv.drawerSide !== 'left' && dv.drawerSide !== 'right') dv.drawerSide = defSide;
        if (dv.drawerIconSide !== 'left' && dv.drawerIconSide !== 'right') dv.drawerIconSide = (pg.drawerIconSide === 'left' || pg.drawerIconSide === 'right') ? pg.drawerIconSide : defSide;
        if (!dv.drawerBg) dv.drawerBg = '#f3f4f6';
        if (!Array.isArray(dv.tree)) dv.tree = [];
      }
      return dv;
    }

    function getDrawerViewForPage(proj, pg) {
      if (!proj || !pg) return null;
      if (!Array.isArray(proj.customViews)) return null;
      const drawerId = 'drawer_' + pg.id;
      const base = pageDisplayBaseName(pg.name).toLowerCase();
      const expectedLower = `_drawer_${base}.xml`;
      return proj.customViews.find(cv => cv && (
        cv.id === drawerId ||
        (cv.isDrawer && cv.forPageId === pg.id) ||
        (cv.isDrawer && String(cv.name || '').toLowerCase() === expectedLower)
      )) || null;
    }

    function ensureProjectPages(proj = currentProject) {
      if (!proj) return;
      if (!Array.isArray(proj.pages) || !proj.pages.length) {
        proj.pages = [{ id: 'main', name: 'index.html', title: 'MainView', tree: Array.isArray(proj.tree) && !proj.activeIsCustomView ? proj.tree : [], statusBar: true, toolbar: true, drawer: false, fab: false, orientation: 'portrait', keyboard: 'unspecified' }];
      }
      if (!Array.isArray(proj.customViews)) proj.customViews = [];
      proj.pages.forEach(p => {
        if (!p) return;
        if (!Array.isArray(p.tree)) p.tree = [];
        Object.assign(p, getNormalizedPageProps(p));
        if (p.drawer) ensureDrawerViewForPage(proj, p);
      });
      proj.customViews.forEach(cv => {
        if (!cv) return;
        if (!Array.isArray(cv.tree)) cv.tree = [];
      });
      if (!proj.activePageId) proj.activePageId = proj.pages[0].id;
    }

    function getActivePageObj() {
      if (!currentProject) return null;
      ensureProjectPages(currentProject);
      const isCustom = Boolean(currentProject.activeIsCustomView);
      if (isCustom) {
        return currentProject.customViews.find(p => p && p.id === currentProject.activePageId) || null;
      }
      return currentProject.pages.find(p => p && p.id === currentProject.activePageId) || currentProject.pages[0] || null;
    }

    function syncActivePageToStore() {
      if (!currentProject) return;
      const isCustom = Boolean(currentProject.activeIsCustomView);
      if (isCustom) {
        const cv = (currentProject.customViews || []).find(p => p && p.id === currentProject.activePageId);
        if (cv) cv.tree = Array.isArray(currentProject.tree) ? currentProject.tree : [];
        return;
      }
      const pg = (currentProject.pages || []).find(p => p && p.id === currentProject.activePageId);
      if (pg) pg.tree = Array.isArray(currentProject.tree) ? currentProject.tree : [];
    }

    function closeCanvasDrawerPreview() {
      document.getElementById('swCanvasDrawerBackdrop')?.classList.remove('open');
      document.getElementById('swCanvasDrawerPanel')?.classList.remove('open');
    }

    function renderCanvasDrawerContent(drawerView) {
      const box = document.getElementById('swCanvasDrawerContent');
      const panel = document.getElementById('swCanvasDrawerPanel');
      if (!box || !panel || !currentProject) return;
      const isRtl = (currentProject.dir || 'rtl') === 'rtl';
      const side = (drawerView?.drawerSide === 'left' || drawerView?.drawerSide === 'right') ? drawerView.drawerSide : (isRtl ? 'right' : 'left');
      panel.classList.toggle('ltr', side === 'left');
      panel.style.width = drawerView?.drawerWidth || '80%';
      panel.style.height = drawerView?.drawerHeight || '100%';
      panel.style.bottom = (drawerView?.drawerHeight && drawerView.drawerHeight !== '100%') ? 'auto' : '0';
      panel.style.background = drawerView?.drawerBg || '#f3f4f6';
      const nodes = Array.isArray(drawerView?.tree) ? drawerView.tree : [];
      if (!nodes.length) {
        box.innerHTML = '<div style="margin:auto;text-align:center;color:#64748b;font-size:12px;padding:18px 12px;">القائمة الجانبية فارغة<br>اضغط <b>تعديل المحتوى</b> بالأسفل لإضافة عناصر</div>';
        return;
      }
      if (typeof generateNodeHTML === 'function') {
        box.innerHTML = `<div style="width:100%;height:100%;min-height:100%;box-sizing:border-box;direction:${isRtl ? 'rtl' : 'ltr'};display:flex;flex-direction:column;align-items:stretch;padding:0;margin:0;">${nodes.map(n => generateNodeHTML(n, '', true)).join('')}</div>`;
      }
    }

    function toggleCanvasDrawerPreview() {
      if (!currentProject) return;
      const cur = getActivePageObj();
      if (!cur || currentProject.activeIsCustomView || !cur.drawer) return;
      const panel = document.getElementById('swCanvasDrawerPanel');
      const backdrop = document.getElementById('swCanvasDrawerBackdrop');
      if (!panel || !backdrop) return;
      if (panel.classList.contains('open')) {
        closeCanvasDrawerPreview();
        return;
      }
      const dv = ensureDrawerViewForPage(currentProject, cur);
      renderCanvasDrawerContent(dv);
      backdrop.classList.add('open');
      panel.classList.add('open');
    }

    function editActivePageDrawer() {
      if (!currentProject) return;
      const cur = getActivePageObj();
      if (!cur || currentProject.activeIsCustomView) return;
      const dv = ensureDrawerViewForPage(currentProject, cur);
      closeCanvasDrawerPreview();
      if (dv) switchActivePage(dv.id, true);
    }

    function openActiveDrawerSettings() {
      if (!currentProject) return;
      const cur = getActivePageObj();
      if (!cur) return;
      if (currentProject.activeIsCustomView && cur.isDrawer) {
        openDrawerSettingsModal(cur.id);
        return;
      }
      if (!currentProject.activeIsCustomView && cur.drawer) {
        const dv = ensureDrawerViewForPage(currentProject, cur);
        if (dv) openDrawerSettingsModal(dv.id);
      }
    }

    function openActiveToolbarSettings() {
      if (!currentProject) return;
      const cur = getActivePageObj();
      if (!cur || currentProject.activeIsCustomView) return;
      openToolbarSettingsModal(cur.id);
    }

    function openDrawerSettingsModal(drawerId) {
      if (!currentProject) return;
      ensureProjectPages(currentProject);
      const dv = (currentProject.customViews || []).find(cv => cv && cv.id === drawerId && cv.isDrawer);
      if (!dv) return;
      const parentPg = (currentProject.pages || []).find(p => p && p.id === dv.forPageId) || null;
      const defSide = getDefaultSideForProject(currentProject);
      const wVal = dv.drawerWidth || '80%';
      const hVal = dv.drawerHeight || '100%';
      const sideVal = (dv.drawerSide === 'left' || dv.drawerSide === 'right') ? dv.drawerSide : defSide;
      const iconSideVal = (parentPg?.drawerIconSide === 'left' || parentPg?.drawerIconSide === 'right')
        ? parentPg.drawerIconSide
        : ((dv.drawerIconSide === 'left' || dv.drawerIconSide === 'right') ? dv.drawerIconSide : defSide);
      const bgVal = dv.drawerBg || '#f3f4f6';
      openModal(`إعدادات القائمة الجانبية (${dv.name})`, `
        <div style="display:flex;flex-direction:column;gap:12px;">
          <div>
            <label style="font-size:0.8rem;color:var(--sw-muted);display:block;margin-bottom:4px;">عرض القائمة الجانبية (مثال: 80% أو 280px):</label>
            <input id="swDrawerWidthInp" class="sw-input" type="text" lang="en" dir="ltr" value="${escapeAttr(wVal)}">
            <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:6px;">
              ${['60%','70%','80%','85%','260px','300px'].map(p => `<button type="button" class="sw-btn" style="padding:5px 10px;font-size:0.74rem;" onclick="document.getElementById('swDrawerWidthInp').value='${p}'">${p}</button>`).join('')}
            </div>
          </div>
          <div>
            <label style="font-size:0.8rem;color:var(--sw-muted);display:block;margin-bottom:4px;">ارتفاع القائمة الجانبية (مثال: 100% أو 80% أو 500px):</label>
            <input id="swDrawerHeightInp" class="sw-input" type="text" lang="en" dir="ltr" value="${escapeAttr(hVal)}">
            <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:6px;">
              ${['100%','90%','80%','65%','500px'].map(p => `<button type="button" class="sw-btn" style="padding:5px 10px;font-size:0.74rem;" onclick="document.getElementById('swDrawerHeightInp').value='${p}'">${p}</button>`).join('')}
            </div>
          </div>
          <div>
            <label style="font-size:0.8rem;color:var(--sw-muted);display:block;margin-bottom:4px;">جهة فتح القائمة الجانبية:</label>
            <select id="swDrawerSideSel" class="sw-input">
              <option value="right"${sideVal === 'right' ? ' selected' : ''}>من اليمين (Right)</option>
              <option value="left"${sideVal === 'left' ? ' selected' : ''}>من اليسار (Left)</option>
            </select>
          </div>
          <div>
            <label style="font-size:0.8rem;color:var(--sw-muted);display:block;margin-bottom:4px;">مكان أيقونة فتح القائمة في التول بار (☰):</label>
            <select id="swDrawerIconSideSel" class="sw-input">
              <option value="right"${iconSideVal === 'right' ? ' selected' : ''}>يمين التول بار (Right)</option>
              <option value="left"${iconSideVal === 'left' ? ' selected' : ''}>يسار التول بار (Left)</option>
            </select>
          </div>
          <div>
            <label style="font-size:0.8rem;color:var(--sw-muted);display:block;margin-bottom:4px;">لون الخلفية:</label>
            <div style="display:flex;align-items:center;gap:8px;">
              <input id="swDrawerBgColor" type="color" value="${escapeAttr(/^#[0-9a-f]{6}$/i.test(bgVal) ? bgVal : '#f3f4f6')}" style="width:48px;height:40px;border:none;background:none;cursor:pointer;" oninput="document.getElementById('swDrawerBgHex').value=this.value">
              <input id="swDrawerBgHex" class="sw-input" type="text" lang="en" dir="ltr" value="${escapeAttr(bgVal)}" oninput="if(/^#[0-9a-f]{6}$/i.test(this.value)) document.getElementById('swDrawerBgColor').value=this.value">
            </div>
          </div>
          <div style="display:flex;gap:8px;justify-content:flex-end;margin-top:6px;">
            <button type="button" class="sw-btn" onclick="closeModal()">إلغاء</button>
            <button type="button" class="sw-btn primary" onclick="saveDrawerSettingsModal('${escapeJs(dv.id)}')">حفظ</button>
          </div>
        </div>
      `);
    }

    function saveDrawerSettingsModal(drawerId) {
      if (!currentProject) return;
      const dv = (currentProject.customViews || []).find(cv => cv && cv.id === drawerId && cv.isDrawer);
      if (!dv) return closeModal();
      const rawW = (document.getElementById('swDrawerWidthInp')?.value || '80%').trim();
      const rawH = (document.getElementById('swDrawerHeightInp')?.value || '100%').trim();
      const side = document.getElementById('swDrawerSideSel')?.value === 'left' ? 'left' : 'right';
      const iconSide = document.getElementById('swDrawerIconSideSel')?.value === 'left' ? 'left' : 'right';
      const rawBg = (document.getElementById('swDrawerBgHex')?.value || document.getElementById('swDrawerBgColor')?.value || '#f3f4f6').trim();
      dv.drawerWidth = rawW || '80%';
      dv.drawerHeight = rawH || '100%';
      dv.drawerSide = side;
      dv.drawerIconSide = iconSide;
      dv.drawerBg = rawBg || '#f3f4f6';
      const parentPg = (currentProject.pages || []).find(p => p && p.id === dv.forPageId);
      if (parentPg) parentPg.drawerIconSide = iconSide;
      autoSaveCurrent();
      closeModal();
      updateActiveViewPill();
      if (document.getElementById('swCanvasDrawerPanel')?.classList.contains('open')) {
        renderCanvasDrawerContent(dv);
      }
      if (document.getElementById('swViewsManagerScreen')?.classList.contains('active')) {
        openViewsManagerModal('drawer');
      }
      renderCanvas();
      showToast('تم حفظ إعدادات القائمة الجانبية ✅');
    }

    function openToolbarSettingsModal(pageId) {
      if (!currentProject) return;
      ensureProjectPages(currentProject);
      const pg = (currentProject.pages || []).find(p => p && p.id === pageId);
      if (!pg) return;
      const props = getNormalizedPageProps(pg);
      const titleVal = props.toolbarTitle || pg.title || pg.name;
      openModal(`تعديل التول بار (${pg.name})`, `
        <div style="display:flex;flex-direction:column;gap:12px;">
          <div>
            <label style="font-size:0.8rem;color:var(--sw-muted);display:block;margin-bottom:4px;">عنوان التول بار:</label>
            <input id="swTbTitleInp" class="sw-input" type="text" value="${escapeAttr(titleVal)}">
          </div>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">
            <div>
              <label style="font-size:0.8rem;color:var(--sw-muted);display:block;margin-bottom:4px;">لون الخلفية:</label>
              <div style="display:flex;align-items:center;gap:6px;">
                <input id="swTbBgColor" type="color" value="${escapeAttr(/^#[0-9a-f]{6}$/i.test(props.toolbarBg) ? props.toolbarBg : '#1e3a8a')}" style="width:40px;height:36px;border:none;background:none;cursor:pointer;" oninput="document.getElementById('swTbBgHex').value=this.value">
                <input id="swTbBgHex" class="sw-input" type="text" lang="en" dir="ltr" value="${escapeAttr(props.toolbarBg)}" oninput="if(/^#[0-9a-f]{6}$/i.test(this.value)) document.getElementById('swTbBgColor').value=this.value">
              </div>
            </div>
            <div>
              <label style="font-size:0.8rem;color:var(--sw-muted);display:block;margin-bottom:4px;">لون النص:</label>
              <div style="display:flex;align-items:center;gap:6px;">
                <input id="swTbTxtColor" type="color" value="${escapeAttr(/^#[0-9a-f]{6}$/i.test(props.toolbarColor) ? props.toolbarColor : '#ffffff')}" style="width:40px;height:36px;border:none;background:none;cursor:pointer;" oninput="document.getElementById('swTbTxtHex').value=this.value">
                <input id="swTbTxtHex" class="sw-input" type="text" lang="en" dir="ltr" value="${escapeAttr(props.toolbarColor)}" oninput="if(/^#[0-9a-f]{6}$/i.test(this.value)) document.getElementById('swTbTxtColor').value=this.value">
              </div>
            </div>
          </div>
          <div>
            <label style="font-size:0.8rem;color:var(--sw-muted);display:block;margin-bottom:4px;">ارتفاع التول بار (مثال: 52px أو 60px):</label>
            <input id="swTbHeightInp" class="sw-input" type="text" lang="en" dir="ltr" value="${escapeAttr(props.toolbarHeight)}">
          </div>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">
            <div>
              <label style="font-size:0.8rem;color:var(--sw-muted);display:block;margin-bottom:4px;">رمز أيقونة القائمة:</label>
              <input id="swTbIconInp" class="sw-input" type="text" lang="en" dir="ltr" value="${escapeAttr(props.toolbarIcon)}" placeholder="☰">
            </div>
            <div>
              <label style="font-size:0.8rem;color:var(--sw-muted);display:block;margin-bottom:4px;">لون الأيقونة:</label>
              <div style="display:flex;align-items:center;gap:6px;">
                <input id="swTbIcoColor" type="color" value="${escapeAttr(/^#[0-9a-f]{6}$/i.test(props.toolbarIconColor) ? props.toolbarIconColor : '#ffffff')}" style="width:40px;height:36px;border:none;background:none;cursor:pointer;" oninput="document.getElementById('swTbIcoHex').value=this.value">
                <input id="swTbIcoHex" class="sw-input" type="text" lang="en" dir="ltr" value="${escapeAttr(props.toolbarIconColor)}" oninput="if(/^#[0-9a-f]{6}$/i.test(this.value)) document.getElementById('swTbIcoColor').value=this.value">
              </div>
            </div>
          </div>
          <div>
            <label style="font-size:0.8rem;color:var(--sw-muted);display:block;margin-bottom:4px;">مكان أيقونة القائمة في التول بار:</label>
            <select id="swTbIconSideSel" class="sw-input">
              <option value="right"${props.drawerIconSide === 'right' ? ' selected' : ''}>يمين (Right)</option>
              <option value="left"${props.drawerIconSide === 'left' ? ' selected' : ''}>يسار (Left)</option>
            </select>
          </div>
          <div style="display:flex;gap:8px;justify-content:flex-end;margin-top:6px;">
            <button type="button" class="sw-btn" onclick="closeModal()">إلغاء</button>
            <button type="button" class="sw-btn primary" onclick="saveToolbarSettingsModal('${escapeJs(pg.id)}')">حفظ</button>
          </div>
        </div>
      `);
    }

    function saveToolbarSettingsModal(pageId) {
      if (!currentProject) return;
      const pg = (currentProject.pages || []).find(p => p && p.id === pageId);
      if (!pg) return closeModal();
      pg.toolbarTitle = (document.getElementById('swTbTitleInp')?.value ?? '').trim();
      pg.toolbarBg = (document.getElementById('swTbBgHex')?.value || document.getElementById('swTbBgColor')?.value || '#1e3a8a').trim();
      pg.toolbarColor = (document.getElementById('swTbTxtHex')?.value || document.getElementById('swTbTxtColor')?.value || '#ffffff').trim();
      pg.toolbarHeight = (document.getElementById('swTbHeightInp')?.value || '52px').trim() || '52px';
      pg.toolbarIcon = (document.getElementById('swTbIconInp')?.value || '☰').trim() || '☰';
      pg.toolbarIconColor = (document.getElementById('swTbIcoHex')?.value || document.getElementById('swTbIcoColor')?.value || '#ffffff').trim();
      pg.drawerIconSide = document.getElementById('swTbIconSideSel')?.value === 'left' ? 'left' : 'right';
      const dv = getDrawerViewForPage(currentProject, pg);
      if (dv) dv.drawerIconSide = pg.drawerIconSide;
      autoSaveCurrent();
      closeModal();
      updateActiveViewPill();
      renderCanvas();
      showToast('تم حفظ إعدادات التول بار ✅');
    }

    function updateActiveViewPill() {
      if (!currentProject) return;
      const isCustom = Boolean(currentProject.activeIsCustomView);
      const cur = getActivePageObj();
      const isDrawerView = Boolean(isCustom && cur && cur.isDrawer);
      const name = cur ? cur.name : 'index.html';
      const pill = document.getElementById('activeViewPillLabel');
      const status = document.getElementById('statusFileName');
      const sub = document.getElementById('edProjectSub');
      if (pill) pill.textContent = name;
      if (status) status.textContent = name;
      if (sub) sub.textContent = isDrawerView ? `Drawer • ${name}` : (isCustom ? `Custom View • ${name}` : name);

      // مزامنة شاشة الهاتف الحية (StatusBar, Toolbar, Drawer, FAB) مع خصائص الصفحة
      const props = cur ? getNormalizedPageProps(cur) : getNormalizedPageProps({});
      const statusBarEl = document.querySelector('.sw-android-statusbar');
      const toolbarEl = document.getElementById('swCanvasToolbar');
      const fabEl = document.getElementById('swCanvasFab');
      if (statusBarEl) statusBarEl.style.display = (!isCustom && props.statusBar) ? 'flex' : 'none';
      // التول بار القابل للتعديل بالسحب والإفلات يُعرض مباشرة داخل canvasHost
      if (toolbarEl) toolbarEl.style.display = 'none';
      if (fabEl) fabEl.style.display = (!isCustom && props.fab) ? 'flex' : 'none';
      if (isCustom || !props.drawer) closeCanvasDrawerPreview();
    }

    function pageDisplayBaseName(name) {
      return String(name || 'main').replace(/\.(html|htm|xml)$/i, '');
    }

    function pageClassLabel(name, isCustom) {
      const base = pageDisplayBaseName(name).replace(/[^a-zA-Z0-9]+/g, ' ').trim()
        .split(/\s+/).map(w => w ? w[0].toUpperCase() + w.slice(1) : '').join('') || 'Main';
      return isCustom ? `${base}.xml` : `${base}Activity.java`;
    }

    function buildMiniPhonePreviewHtml(props, count = 2, isCustom = false, drawerMeta = null) {
      if (drawerMeta) {
        const dSide = drawerMeta.drawerSide === 'left' ? 'left' : 'right';
        const dJustify = dSide === 'right' ? 'flex-end' : 'flex-start';
        const dHeight = drawerMeta.drawerHeight || '100%';
        const dShadow = dSide === 'right' ? '-2px 0 6px rgba(0,0,0,0.18)' : '2px 0 6px rgba(0,0,0,0.18)';
        return `
          <div class="sw-vm-phone">
            <div class="sw-vm-ph-status"></div>
            <div class="sw-vm-phone-body" style="padding:0;background:rgba(0,0,0,0.28);display:flex;justify-content:${dJustify};align-items:flex-start;">
              <div style="width:${escapeAttr(drawerMeta.drawerWidth || '80%')};height:${escapeAttr(dHeight)};max-height:100%;background:${escapeAttr(drawerMeta.drawerBg || '#f3f4f6')};box-shadow:${dShadow};padding:8px 5px;display:flex;flex-direction:column;gap:4px;box-sizing:border-box;">
                ${count > 0 ? Array.from({ length: Math.min(4, count) }).map(() => `<div class="sw-vm-skel"></div>`).join('') : '<div style="font-size:8px;color:#94a3b8;text-align:center;margin-top:26px;">Empty</div>'}
              </div>
            </div>
          </div>`;
      }
      if (isCustom) {
        return `
          <div class="sw-vm-phone custom">
            <div class="sw-vm-phone-body" style="padding:10px 6px;">
              ${Array.from({ length: Math.min(4, Math.max(2, count)) }).map(() => `<div class="sw-vm-skel"></div>`).join('')}
            </div>
          </div>`;
      }
      const p = getNormalizedPageProps(props || {});
      return `
        <div class="sw-vm-phone">
          ${p.statusBar ? '<div class="sw-vm-ph-status"></div>' : ''}
          ${p.toolbar ? `<div class="sw-vm-ph-toolbar" style="background:${escapeAttr(p.toolbarBg)};flex-direction:${p.drawerIconSide === 'right' ? 'row-reverse' : 'row'};">${p.drawer ? `<span class="sw-vm-ph-ham" style="color:${escapeAttr(p.toolbarIconColor)};">${escapeHtml(p.toolbarIcon || '☰')}</span>` : ''}<span class="sw-vm-ph-tbar-line"></span></div>` : ''}
          <div class="sw-vm-phone-body">
            ${p.drawer ? '<div class="sw-vm-ph-drawer"></div>' : ''}
            <div style="flex:1;display:flex;flex-direction:column;gap:4px;">
              ${Array.from({ length: Math.min(3, Math.max(1, count)) }).map(() => `<div class="sw-vm-skel"></div>`).join('')}
            </div>
            ${p.fab ? '<span class="sw-vm-ph-fab"></span>' : ''}
          </div>
          ${p.keyboard === 'visible' ? '<div class="sw-vm-ph-kb"></div>' : ''}
        </div>`;
    }

    let _viewsModalTab = 'view';
    let _editViewState = null;

    function closeViewsManagerScreen() {
      const scr = document.getElementById('swViewsManagerScreen');
      if (scr) scr.classList.remove('active');
    }

    function closeViewEditScreen() {
      const scr = document.getElementById('swViewEditScreen');
      if (scr) scr.classList.remove('active');
      _editViewState = null;
    }

    function openViewsManagerModal(tab = null) {
      if (!currentProject) return;
      syncActivePageToStore();
      ensureProjectPages(currentProject);
      if (tab) _viewsModalTab = tab;
      const isDrawerTab = _viewsModalTab === 'drawer';
      const isCustom = _viewsModalTab === 'custom';
      const list = isDrawerTab
        ? (currentProject.customViews || []).filter(cv => cv && cv.isDrawer)
        : (isCustom ? (currentProject.customViews || []).filter(cv => cv && !cv.isDrawer) : currentProject.pages);
      const scr = document.getElementById('swViewsManagerScreen');
      if (!scr) return;

      const cardsHtml = list.length ? list.map(pg => {
        const isActive = currentProject.activePageId === pg.id && Boolean(currentProject.activeIsCustomView) === (isCustom || isDrawerTab);
        const count = (pg.tree || []).length;
        const xmlLabel = (isCustom || isDrawerTab) ? pg.name : (pageDisplayBaseName(pg.name) + '.xml');
        const subLabel = isDrawerTab
          ? `${pg.drawerWidth || '80%'} × ${pg.drawerHeight || '100%'} • ${(pg.drawerSide || getDefaultSideForProject()) === 'left' ? 'Left' : 'Right'} • ${count} widgets`
          : (isCustom ? `${count} widgets` : pageClassLabel(pg.name, false));
        const canEdit = !isCustom;
        const canDelete = !isDrawerTab && pg.id !== 'main';
        const editOnClick = isDrawerTab
          ? `event.stopPropagation(); openDrawerSettingsModal('${escapeJs(pg.id)}')`
          : `event.stopPropagation(); openEditViewScreen('${escapeJs(pg.id)}', false)`;
        return `
          <div class="sw-vm-card${isActive ? ' active' : ''}" onclick="switchActivePage('${escapeJs(pg.id)}', ${isCustom || isDrawerTab})">
            <div class="sw-vm-card-top">
              ${canEdit ? `<button type="button" class="sw-vm-edit-btn" title="${isDrawerTab ? 'Drawer settings' : 'Edit view'}" onclick="${editOnClick}">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none"><path d="M12 20h9M16.5 3.5a2.121 2.121 0 113 3L7 19l-4 1 1-4 12.5-12.5z" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>
              </button>` : '<span></span>'}
              ${canDelete ? `<button type="button" class="sw-vm-del-btn" title="Delete view" onclick="event.stopPropagation(); deleteProjectPage('${escapeJs(pg.id)}', ${isCustom})">
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none"><path d="M3 6h18M8 6V4h8v2m2 0v14H6V6h12z" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>
              </button>` : ''}
            </div>
            <div class="sw-vm-phone-wrap">${buildMiniPhonePreviewHtml(pg, count, isCustom, isDrawerTab ? pg : null)}</div>
            <div class="sw-vm-card-title">${escapeHtml(xmlLabel)}</div>
            <div class="sw-vm-card-sub">${escapeHtml(subLabel)}</div>
          </div>`;
      }).join('') : `<div class="sw-vm-empty">${isDrawerTab
        ? 'No Navigation Drawer enabled yet.<br>Open a View\'s pencil icon ✏️ and turn on <b>Drawer</b>.'
        : `No ${isCustom ? 'custom views' : 'views'} yet.<br>Tap <b>+ Create new ${isCustom ? 'custom view' : 'view'}</b> below to add one.`}</div>`;

      scr.innerHTML = `
        <header class="sw-vm-header">
          <button type="button" class="sw-vm-back" onclick="closeViewsManagerScreen()" title="Back">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none"><path d="M19 12H5M12 19l-7-7 7-7" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>
          </button>
          <div class="sw-vm-title">Views</div>
          <span style="width:40px;"></span>
        </header>
        <div class="sw-vm-seg">
          <button type="button" class="sw-vm-seg-btn${!isCustom && !isDrawerTab ? ' active' : ''}" onclick="openViewsManagerModal('view')">View</button>
          <button type="button" class="sw-vm-seg-btn${isCustom ? ' active' : ''}" onclick="openViewsManagerModal('custom')">Custom View</button>
          <button type="button" class="sw-vm-seg-btn${isDrawerTab ? ' active' : ''}" onclick="openViewsManagerModal('drawer')">Drawer</button>
        </div>
        <div class="sw-vm-grid">${cardsHtml}</div>
        ${!isDrawerTab ? `<button type="button" class="sw-vm-fab" onclick="openCreateNewViewModal(${isCustom})">
          <span style="font-size:1.25rem;line-height:1;">＋</span>
          <span>Create new ${isCustom ? 'custom view' : 'view'}</span>
        </button>` : ''}
      `;
      scr.classList.add('active');
    }

    function openEditViewScreen(pageId, isCustom = false) {
      if (!currentProject) return;
      ensureProjectPages(currentProject);
      const list = isCustom ? currentProject.customViews : currentProject.pages;
      const pg = list.find(p => p.id === pageId);
      if (!pg) return;
      const props = getNormalizedPageProps(pg);
      _editViewState = {
        pageId,
        isCustom,
        isNew: false,
        name: pageDisplayBaseName(pg.name),
        statusBar: props.statusBar,
        toolbar: props.toolbar,
        drawer: props.drawer,
        fab: props.fab,
        orientation: props.orientation,
        keyboard: props.keyboard
      };
      renderEditViewScreen();
    }

    function renderEditViewScreen() {
      const scr = document.getElementById('swViewEditScreen');
      const st = _editViewState;
      if (!scr || !st) return;
      const heading = st.isNew ? 'Create new view' : `Edit ${st.name}`;
      const isMain = !st.isNew && st.pageId === 'main';
      scr.innerHTML = `
        <header class="sw-ve-header">
          <button type="button" class="sw-vm-back" onclick="closeViewEditScreen()" title="Back">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none"><path d="M19 12H5M12 19l-7-7 7-7" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>
          </button>
          <div class="sw-ve-title">${escapeHtml(heading)}</div>
        </header>
        <div class="sw-ve-body">
          <div class="sw-ve-preview-box">
            <div id="swVePhonePreview">${buildMiniPhonePreviewHtml(st, 3, false)}</div>
            <div class="sw-ve-toggles">
              <label class="sw-ve-chk"><input type="checkbox" ${st.statusBar ? 'checked' : ''} onchange="_editViewState.statusBar=this.checked; refreshEditViewPreview();"><span>StatusBar</span></label>
              <label class="sw-ve-chk"><input type="checkbox" ${st.toolbar ? 'checked' : ''} onchange="_editViewState.toolbar=this.checked; renderEditViewScreen();"><span>Toolbar</span></label>
              <label class="sw-ve-chk"><input type="checkbox" ${st.drawer ? 'checked' : ''} onchange="_editViewState.drawer=this.checked; renderEditViewScreen();"><span>Drawer</span></label>
              <label class="sw-ve-chk"><input type="checkbox" ${st.fab ? 'checked' : ''} onchange="_editViewState.fab=this.checked; refreshEditViewPreview();"><span>FAB</span></label>
            </div>
          </div>

          <div class="sw-ve-field">
            <label>Enter name</label>
            <input id="swVeNameInp" type="text" lang="en" dir="ltr" value="${escapeAttr(st.name)}" ${isMain ? 'readonly' : ''} placeholder="Enter view name" oninput="_editViewState.name=this.value">
            <small>${isMain ? 'Main page name cannot be changed' : 'Only letters, numbers and underscore (a-z, 0-9, _)'}</small>
          </div>

          <div class="sw-ve-group">
            <div class="sw-ve-group-title">Screen orientation</div>
            <div class="sw-ve-seg">
              ${['portrait','landscape','both'].map(opt => `<button type="button" class="sw-ve-seg-btn${st.orientation === opt ? ' active' : ''}" onclick="_editViewState.orientation='${opt}'; renderEditViewScreen();">${opt[0].toUpperCase() + opt.slice(1)}</button>`).join('')}
            </div>
          </div>

          <div class="sw-ve-group">
            <div class="sw-ve-group-title">Keyboard settings</div>
            <div class="sw-ve-seg">
              ${['unspecified','visible','hidden'].map(opt => `<button type="button" class="sw-ve-seg-btn${st.keyboard === opt ? ' active' : ''}" onclick="_editViewState.keyboard='${opt}'; renderEditViewScreen();">${opt[0].toUpperCase() + opt.slice(1)}</button>`).join('')}
            </div>
          </div>
          ${(!st.isNew && !st.isCustom && st.drawer) ? `<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:4px;">
            <button type="button" class="sw-btn" style="flex:1;min-width:140px;font-size:0.78rem;" onclick="const p=(currentProject.pages||[]).find(x=>x.id==='${escapeJs(st.pageId)}');if(p){const d=ensureDrawerViewForPage(currentProject,p);if(d)openDrawerSettingsModal(d.id);}">⚙️ إعدادات القائمة الجانبية</button>
          </div>` : ''}
        </div>
        <div class="sw-ve-footer">
          <button type="button" class="sw-ve-cancel" onclick="closeViewEditScreen()">Cancel</button>
          <button type="button" class="sw-ve-save" onclick="saveEditViewScreen()">Save</button>
        </div>
      `;
      scr.classList.add('active');
    }

    function refreshEditViewPreview() {
      const box = document.getElementById('swVePhonePreview');
      if (box && _editViewState) box.innerHTML = buildMiniPhonePreviewHtml(_editViewState, 3, false);
    }

    function saveEditViewScreen() {
      if (!currentProject || !_editViewState) return;
      const st = _editViewState;
      const rawName = (document.getElementById('swVeNameInp')?.value ?? st.name).trim();
      const clean = rawName.replace(/[^a-zA-Z0-9_-]/g, '_').replace(/^_+|_+$/g, '');
      if (!clean) return showToast('Enter a valid view name');
      ensureProjectPages(currentProject);
      const list = st.isCustom ? currentProject.customViews : currentProject.pages;
      const fileName = st.isCustom ? (clean.endsWith('.xml') ? clean : clean + '.xml') : (clean.endsWith('.html') ? clean : clean + '.html');

      if (st.isNew) {
        if (list.some(p => p.name === fileName)) return showToast('هذا الاسم موجود بالفعل');
        const newPg = {
          id: (st.isCustom ? 'cv_' : 'pg_') + Date.now(),
          name: fileName,
          title: clean,
          tree: [],
          statusBar: st.statusBar,
          toolbar: st.toolbar,
          drawer: st.drawer,
          fab: st.fab,
          orientation: st.orientation,
          keyboard: st.keyboard
        };
        list.push(newPg);
        if (!st.isCustom && newPg.drawer) ensureDrawerViewForPage(currentProject, newPg);
        autoSaveCurrent();
        closeViewEditScreen();
        closeViewsManagerScreen();
        switchActivePage(newPg.id, st.isCustom);
        return;
      }

      const pg = list.find(p => p.id === st.pageId);
      if (!pg) return closeViewEditScreen();
      if (pg.id !== 'main' && fileName !== pg.name && list.some(p => p.id !== pg.id && p.name === fileName)) {
        return showToast('هذا الاسم موجود بالفعل');
      }
      if (pg.id !== 'main') {
        pg.name = fileName;
        pg.title = clean;
      }
      pg.statusBar = Boolean(st.statusBar);
      pg.toolbar = Boolean(st.toolbar);
      pg.drawer = Boolean(st.drawer);
      pg.fab = Boolean(st.fab);
      pg.orientation = st.orientation;
      pg.keyboard = st.keyboard;
      if (!st.isCustom && pg.drawer) {
        ensureDrawerViewForPage(currentProject, pg);
        if (pg.toolbar !== false) {
          ensureToolbarNodeForPage(pg);
          ensureDrawerToggleInToolbar(pg);
        }
      }
      autoSaveCurrent();
      closeViewEditScreen();
      updateActiveViewPill();
      renderCanvas();
      openViewsManagerModal(st.isCustom ? 'custom' : 'view');
      showToast('View saved ✅');
    }

    function switchActivePage(pageId, isCustom) {
      if (!currentProject) return;
      syncActivePageToStore();
      const list = isCustom ? currentProject.customViews : currentProject.pages;
      const target = list.find(p => p && p.id === pageId);
      if (!target) return;
      if (!Array.isArray(target.tree)) target.tree = [];
      currentProject.activePageId = target.id;
      currentProject.activeIsCustomView = Boolean(isCustom);
      currentProject.tree = target.tree;
      selectedId = null;
      historyStack = [];
      redoStack = [];
      if (typeof updateUndoRedoUI === 'function') updateUndoRedoUI();
      closeModal();
      closeViewEditScreen();
      closeViewsManagerScreen();
      closeCanvasDrawerPreview();
      updateActiveViewPill();
      renderCanvas();
      showToast(`تم فتح ${target.name} 📱`);
    }

    function openCreateNewViewModal(isCustom) {
      if (!isCustom) {
        _editViewState = {
          pageId: null,
          isCustom: false,
          isNew: true,
          name: 'page' + ((currentProject.pages || []).length + 1),
          statusBar: true,
          toolbar: true,
          drawer: false,
          fab: false,
          orientation: 'portrait',
          keyboard: 'unspecified'
        };
        renderEditViewScreen();
        return;
      }
      swPrompt('اسم العرض المخصص (Custom View):', 'custom_item', (raw) => {
        const clean = String(raw || '').trim().replace(/[^a-zA-Z0-9_-]/g, '_');
        if (!clean) return;
        ensureProjectPages(currentProject);
        const fileName = clean.endsWith('.xml') ? clean : clean + '.xml';
        const list = currentProject.customViews;
        if (list.some(p => p.name === fileName)) return showToast('هذا الاسم موجود بالفعل');
        const newPg = { id: 'cv_' + Date.now(), name: fileName, title: clean, tree: [] };
        list.push(newPg);
        autoSaveCurrent();
        switchActivePage(newPg.id, true);
      });
    }

    function deleteProjectPage(pageId, isCustom) {
      if (!currentProject || pageId === 'main') return;
      swConfirm('حذف هذه الصفحة نهائياً؟', () => {
        const list = isCustom ? currentProject.customViews : currentProject.pages;
        const idx = list.findIndex(p => p && p.id === pageId);
        const removed = idx >= 0 ? list.splice(idx, 1)[0] : null;
        if (!isCustom && removed && Array.isArray(currentProject.customViews)) {
          const base = pageDisplayBaseName(removed.name).toLowerCase();
          currentProject.customViews = currentProject.customViews.filter(cv => !(cv && cv.isDrawer && (cv.forPageId === pageId || cv.id === 'drawer_' + pageId || String(cv.name || '').toLowerCase() === `_drawer_${base}.xml`)));
        }
        if (currentProject.activePageId === pageId && Boolean(currentProject.activeIsCustomView) === isCustom) {
          switchActivePage((currentProject.pages[0] && currentProject.pages[0].id) || 'main', false);
        } else {
          autoSaveCurrent();
          openViewsManagerModal(isCustom ? 'custom' : 'view');
        }
      }, 'حذف');
    }

    let _liveEditSession = null;
    function startLiveEditSession(id, key) {
      const f = findNodeAndParent(id);
      if (!f) return null;
      _liveEditSession = {
        id,
        key,
        oldValue: f.node.style[key],
        treeSnapshot: JSON.stringify(currentProject.tree),
        dirty: false,
        finalized: false
      };
      return _liveEditSession;
    }
    function applyNodeStyleLive(id, key, rawVal) {
      const f = findNodeAndParent(id);
      if (!f) return;
      const norm = normalizeCssUnit(key, rawVal);
      if (!norm) {
        delete f.node.style[key];
      } else {
        f.node.style[key] = norm;
      }
      if (key === 'height') {
        delete f.node.style.maxHeight;
      }
      if (_liveEditSession && _liveEditSession.id === id && _liveEditSession.key === key) {
        _liveEditSession.dirty = true;
      }
      if (typeof canvasShadow !== 'undefined' && canvasShadow) {
        const domEl = canvasShadow.querySelector(`[data-sw-id="${CSS.escape(id)}"]`);
        if (domEl) applyStyles(domEl, f.node.style, f.node.type, f.parent, Array.isArray(f.node.children) && f.node.children.length > 0);
      }
      const chipVal = document.querySelector(`#propChips .sw-prop-chip[data-prop-key="${key}"] .p-val`);
      if (chipVal) {
        chipVal.textContent = (key === 'width' || key === 'height' || key === 'maxHeight')
          ? formatSizeChipLabel(key, norm)
          : (norm || '0px');
      }
    }
    function finalizeLiveEditOnClose() {
      const s = _liveEditSession;
      _liveEditSession = null;
      if (!s || s.finalized || !s.dirty || !currentProject) return;
      historyStack.push(s.treeSnapshot);
      if (historyStack.length > 30) historyStack.shift();
      redoStack = [];
      updateUndoRedoUI();
      autoSaveCurrent();
      if (typeof syncBlocksToCodeFiles === 'function') syncBlocksToCodeFiles(currentProject);
    }
    function commitLiveEditModal() {
      const s = _liveEditSession;
      if (s && s.dirty && currentProject) {
        s.finalized = true;
        historyStack.push(s.treeSnapshot);
        if (historyStack.length > 30) historyStack.shift();
        redoStack = [];
        updateUndoRedoUI();
        autoSaveCurrent();
        if (typeof syncBlocksToCodeFiles === 'function') syncBlocksToCodeFiles(currentProject);
      }
      _liveEditSession = null;
      closeModal();
    }
    function cancelLiveEditModal() {
      const s = _liveEditSession;
      _liveEditSession = null;
      if (s) {
        s.finalized = true;
        const f = findNodeAndParent(s.id);
        if (f) {
          if (s.oldValue === undefined) delete f.node.style[s.key];
          else f.node.style[s.key] = s.oldValue;
          if (typeof canvasShadow !== 'undefined' && canvasShadow) {
            const domEl = canvasShadow.querySelector(`[data-sw-id="${CSS.escape(s.id)}"]`);
            if (domEl) applyStyles(domEl, f.node.style, f.node.type, f.parent);
          }
          const chipVal = document.querySelector(`#propChips .sw-prop-chip[data-prop-key="${s.key}"] .p-val`);
          if (chipVal) {
            chipVal.textContent = (s.key === 'width' || s.key === 'height' || s.key === 'maxHeight')
              ? formatSizeChipLabel(s.key, s.oldValue || '')
              : (normalizeCssUnit(s.key, s.oldValue || '') || '0px');
          }
        }
      }
      closeModal();
    }

    function editIdAndNameModal(id) { const f = findNodeAndParent(id); if (!f) return; openModal('تغيير المعرّف والاسم', `<label style="font-size:0.8rem;color:var(--sw-muted);">اسم المكون:</label><input id="mNodeName" class="sw-input" value="${escapeAttr(f.node.name||'')}"><label style="font-size:0.8rem;color:var(--sw-muted);display:block;margin-top:10px;">ID:</label><input id="mNodeId" class="sw-input" value="${escapeAttr(f.node.id)}" style="direction:ltr;"><div style="margin-top:14px;display:flex;justify-content:flex-end;gap:8px;"><button class="sw-btn" onclick="closeModal()">إلغاء</button><button class="sw-btn primary" onclick="saveIdAndName('${id}')">حفظ</button></div>`); }
    function saveIdAndName(oldId) { const f = findNodeAndParent(oldId); if (!f) return; const newName = document.getElementById('mNodeName').value.trim(), newId = document.getElementById('mNodeId').value.trim().replace(/\s+/g, '_'); if (!newId) return alert('اكتب ID صالح'); if (newId !== oldId && findNodeAndParent(newId)) return alert('ID مستخدم!'); saveHistory(); f.node.name = newName; f.node.id = newId; if (newId !== oldId) { ['onClick:', 'onInput:', 'onChange:'].forEach(p => { if (currentProject.eventBlocks && currentProject.eventBlocks[p + oldId]) { currentProject.eventBlocks[p + newId] = currentProject.eventBlocks[p + oldId]; delete currentProject.eventBlocks[p + oldId]; } if (Array.isArray(currentProject.addedEvents)) { const ei = currentProject.addedEvents.indexOf(p + oldId); if (ei >= 0) currentProject.addedEvents[ei] = p + newId; } }); } selectedId = newId; closeModal(); renderCanvas(); showToast('تم التحديث ✅'); }
    function toggleFreePosition(id) { const f = findNodeAndParent(id); if (!f) return; saveHistory(); if (f.node.style.position === 'absolute') { f.node.style.position = 'relative'; delete f.node.style.left; delete f.node.style.top; delete f.node.style.zIndex; } else { f.node.style.position = 'absolute'; f.node.style.left = f.node.style.left || '20px'; f.node.style.top = f.node.style.top || '20px'; f.node.style.zIndex = '20'; if (f.node.style.width === '100%') f.node.style.width = 'auto'; showToast('اضغط مطولاً واسحب العنصر ✥'); } renderCanvas(); }
    function editAdSettingsModal(id) {
      const f = findNodeAndParent(id); if (!f) return;
      const units = Array.isArray(appPrefs.account.adUnits) ? appPrefs.account.adUnits : [];
      const unitBtns = units.length
        ? `<div style="margin-top:8px;font-size:0.74rem;color:var(--sw-accent);">وحدات AdSense المجلوبة من حسابك:</div>
           <div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:4px;">${units.map(u => `<button type="button" class="sw-btn" style="font-size:0.72rem;padding:4px 8px;" onclick="document.getElementById('mAdSlot').value='${escapeJs(u.slotId || '')}'">${escapeHtml(u.name || u.slotId)}</button>`).join('')}</div>`
        : '';
      openModal('إعدادات Google AdSense', `
        <label style="font-size:0.78rem;color:var(--sw-muted);">معرّف الناشر (يقبل pub- أو ca-pub- أو 16 رقم):</label>
        <input id="mAdPub" class="sw-input" value="${escapeAttr(currentProject.adsensePubId || appPrefs.account.pubId || '')}" placeholder="pub-7215240692306003 أو ca-pub-..." style="direction:ltr;">
        <label style="font-size:0.78rem;color:var(--sw-muted);display:block;margin-top:8px;">رمز الوحدة الإعلانية (data-ad-slot أو الصق كود &lt;ins&gt;):</label>
        <input id="mAdSlot" class="sw-input" value="${escapeAttr(f.node.props.slotId||'')}" placeholder="1234567890" style="direction:ltr;">
        ${unitBtns}
        <div style="margin-top:14px;display:flex;justify-content:flex-end;gap:8px;">
          <button class="sw-btn" onclick="closeModal()">إلغاء</button>
          <button class="sw-btn primary" onclick="saveAdSettings('${id}')">حفظ</button>
        </div>
      `);
    }
    function saveAdSettings(id) {
      const f = findNodeAndParent(id); if (!f) return;
      const rawPub = document.getElementById('mAdPub').value.trim();
      const rawSlot = document.getElementById('mAdSlot').value.trim();
      const pub = rawPub ? normalizeAdsensePubId(rawPub) : '';
      const slot = rawSlot ? (extractAdsenseSlotId(rawSlot) || rawSlot) : '';
      if (rawPub && !pub) return showToast('⚠️ أدخل معرّف ناشر صالح مثل pub-7215240692306003');
      saveHistory();
      if (pub) { currentProject.adsensePubId = pub; currentProject.adsEnabled = true; }
      f.node.props.slotId = slot;
      closeModal();
      renderCanvas();
      showToast('تم حفظ إعدادات الوحدة الإعلانية ✅');
    }
    function makeNodeFullScreen(id) { const f = findNodeAndParent(id); if (!f) return; saveHistory(); f.node.style.position = 'relative'; delete f.node.style.left; delete f.node.style.top; f.node.style.width = '100%'; f.node.style.height = '100%'; f.node.style.margin = '0px'; f.node.style.borderRadius = '0px'; currentProject.padding = '0px'; renderCanvas(); }

    function formatSizeChipLabel(key, rawVal) {
      const def = key === 'width' ? '100%' : 'auto';
      const norm = normalizeCssUnit(key, rawVal || '') || def;
      if (norm === '100%') return 'match_parent';
      if (norm === 'auto') return 'wrap_content';
      if (/^(\d+(\.\d+)?)px$/i.test(norm)) return norm.replace(/px$/i, 'dp');
      return norm;
    }

    let _sizeModalMode = 'wrap_content';
    function onSizeModeSelect(id, key, mode) {
      _sizeModalMode = mode;
      document.querySelectorAll('#swSizeRadioList .sw-m3-radio-opt').forEach(el => {
        el.classList.toggle('selected', el.dataset.mode === mode);
      });
      const wrap = document.getElementById('swCustomSizeWrap');
      if (wrap) wrap.classList.toggle('open', mode === 'custom');
      if (mode === 'match_parent') {
        applyNodeStyleLive(id, key, '100%');
      } else if (mode === 'wrap_content') {
        applyNodeStyleLive(id, key, 'auto');
      } else if (mode === 'custom') {
        const inp = document.getElementById('mSizeField');
        if (inp) {
          if (!inp.value.trim()) inp.value = '100';
          applyNodeStyleLive(id, key, inp.value.trim());
          setTimeout(() => { try { inp.focus(); inp.select(); } catch(_) {} }, 40);
        }
      }
    }
    function onSizeCustomInput(id, key, rawVal) {
      const clean = String(rawVal || '').trim();
      if (!clean) return;
      applyNodeStyleLive(id, key, clean);
    }
    function editSizeModal(id, key, title) {
      const f = findNodeAndParent(id); if (!f) return;
      startLiveEditSession(id, key);
      const defVal = key === 'width' ? '100%' : (key === 'maxHeight' ? '220px' : 'auto');
      const cur = normalizeCssUnit(key, f.node.style[key] || defVal) || defVal;
      const mode = cur === '100%' ? 'match_parent' : (cur === 'auto' ? 'wrap_content' : 'custom');
      _sizeModalMode = mode;
      const customVal = mode === 'custom' ? cur.replace(/px$/i, '') : '';
      const isWidth = key === 'width';
      const dlgTitle = title || (isWidth ? 'Width' : 'Height');
      const dlgIcon = isWidth
        ? '<svg width="28" height="22" viewBox="0 0 24 20" fill="none"><rect x="2" y="3" width="20" height="14" rx="2.5" stroke="currentColor" stroke-width="1.9"/><polygon points="8.5,7.2 5.2,10 8.5,12.8" fill="currentColor"/><polygon points="15.5,7.2 18.8,10 15.5,12.8" fill="currentColor"/></svg>'
        : '<svg width="22" height="28" viewBox="0 0 20 24" fill="none"><rect x="3" y="2" width="14" height="20" rx="2.5" stroke="currentColor" stroke-width="1.9"/><polygon points="7.2,8.5 10,5.2 12.8,8.5" fill="currentColor"/><polygon points="7.2,15.5 10,18.8 12.8,15.5" fill="currentColor"/></svg>';

      openModal(dlgTitle, `
        <div class="sw-m3-size-head">
          <div class="sw-m3-size-ico">${dlgIcon}</div>
          <div class="sw-m3-size-title">${escapeHtml(dlgTitle)}</div>
        </div>
        <div id="swSizeRadioList" class="sw-m3-radio-list">
          <div class="sw-m3-radio-opt${mode === 'match_parent' ? ' selected' : ''}" data-mode="match_parent" onclick="onSizeModeSelect('${id}','${key}','match_parent')">
            <span class="sw-m3-radio-dot"></span>
            <span>match_parent</span>
          </div>
          <div class="sw-m3-radio-opt${mode === 'wrap_content' ? ' selected' : ''}" data-mode="wrap_content" onclick="onSizeModeSelect('${id}','${key}','wrap_content')">
            <span class="sw-m3-radio-dot"></span>
            <span>wrap_content</span>
          </div>
          <div class="sw-m3-radio-opt${mode === 'custom' ? ' selected' : ''}" data-mode="custom" onclick="onSizeModeSelect('${id}','${key}','custom')">
            <span class="sw-m3-radio-dot"></span>
            <span>Custom value</span>
          </div>
          <div id="swCustomSizeWrap" class="sw-m3-custom-wrap${mode === 'custom' ? ' open' : ''}">
            <div class="sw-dp-box">
              <input id="mSizeField" value="${escapeAttr(customVal)}" placeholder="100" inputmode="decimal" autocomplete="off" autocorrect="off" spellcheck="false" oninput="onSizeCustomInput('${id}','${key}',this.value)">
              <span>dp</span>
            </div>
          </div>
        </div>
        <div class="sw-m3-actions">
          <button type="button" class="sw-m3-action-btn" onclick="cancelLiveEditModal()">Cancel</button>
          <button type="button" class="sw-m3-action-btn" onclick="saveSizeModal('${id}','${key}')">Select</button>
        </div>
      `, false, false);
      const ov = document.getElementById('modalOverlay');
      if (ov) ov.classList.add('sw-m3-dialog');
    }
    function saveSizeModal(id, key) {
      if (_sizeModalMode === 'match_parent') {
        applyNodeStyleLive(id, key, '100%');
      } else if (_sizeModalMode === 'wrap_content') {
        applyNodeStyleLive(id, key, 'auto');
      } else {
        const inp = document.getElementById('mSizeField');
        const val = (inp ? inp.value : '').trim();
        applyNodeStyleLive(id, key, val || 'auto');
      }
      commitLiveEditModal();
    }

    function editObjectFitModal(id) {
      const f = findNodeAndParent(id); if (!f) return;
      startLiveEditSession(id, 'objectFit');
      const cur = f.node.style.objectFit || 'cover';
      const opts = [
        ['cover', 'ملء وقص (Cover)'],
        ['contain', 'احتواء كامل (Contain)'],
        ['fill', 'تمديد (Fill)'],
        ['scale-down', 'تصغير تلقائي']
      ];
      openModal('ملاءمة الصورة', `
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
          ${opts.map(([val, lbl]) => `<button type="button" class="sw-btn${cur===val?' primary':''}" onclick="applyNodeStyleLive('${id}','objectFit','${val}');commitLiveEditModal();">${lbl}</button>`).join('')}
        </div>
      `, false, true);
    }

    function editContainerAlignModal(id) {
      const f = findNodeAndParent(id); if (!f) return;
      startLiveEditSession(id, 'alignItems');
      const cur = f.node.style.alignItems || 'stretch';
      const opts = [
        ['flex-start', 'بداية'],
        ['center', 'وسط'],
        ['flex-end', 'نهاية'],
        ['stretch', 'تمديد كامل']
      ];
      openModal('محاذاة العناصر داخل الحاوية', `
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
          ${opts.map(([val, lbl]) => `<button type="button" class="sw-btn${cur===val?' primary':''}" onclick="applyNodeStyleLive('${id}','alignItems','${val}');commitLiveEditModal();">${lbl}</button>`).join('')}
        </div>
      `, false, true);
    }

    let pendingMediaNodeId = null;
    let _imgPickerState = null;

    function buildMediaThumbGridHtml(nodeId, currentSrc) {
      const assets = currentProject?.assets || [];
      if (!assets.length) {
        return '<div style="font-size:0.75rem;color:var(--sw-muted);text-align:center;padding:12px;">لا توجد صور أو وسائط مستوردة بعد</div>';
      }
      return `<div class="sw-media-thumb-grid">${assets.map(a => {
        const isImg = (a.mime || '').startsWith('image/');
        const isSelected = currentSrc === a.path || currentSrc === a.dataUrl;
        const icon = (a.mime || '').startsWith('video/') ? '🎬' : (a.mime || '').startsWith('audio/') ? '🎵' : '📄';
        return `<button type="button" class="sw-media-thumb-tile" title="${escapeAttr(a.name)}" style="${isSelected ? 'border-color:var(--sw-accent);box-shadow:0 0 0 2px rgba(96,165,250,0.45);' : ''}" onclick="selectMediaThumb('${escapeJs(nodeId)}','${escapeJs(a.path)}',this)">
          ${isImg
            ? `<img class="sw-thumb-img" src="${a.dataUrl}" alt="${escapeAttr(a.name)}" loading="lazy" decoding="async" />`
            : `<div class="sw-thumb-fallback">${icon}<span>${escapeHtml(a.name)}</span></div>`}
        </button>`;
      }).join('')}</div>`;
    }
    function selectMediaThumb(id, path, btnEl) {
      const field = document.getElementById('mSrcField');
      if (field) field.value = path;
      document.querySelectorAll('#mediaPickerGridWrap .sw-media-thumb-tile').forEach(t => {
        t.style.borderColor = '';
        t.style.boxShadow = '';
      });
      if (btnEl) {
        btnEl.style.borderColor = 'var(--sw-accent)';
        btnEl.style.boxShadow = '0 0 0 2px rgba(96,165,250,0.45)';
      }
      const f = findNodeAndParent(id);
      if (f && typeof canvasShadow !== 'undefined' && canvasShadow) {
        const domEl = canvasShadow.querySelector(`[data-sw-id="${CSS.escape(id)}"]`);
        if (domEl && domEl.tagName === 'IMG') domEl.src = resolveAssetUrl(path);
      }
    }

    function buildSketchwareImageRowsHtml(id, selectedSrc) {
      const imgs = (currentProject?.assets || []).filter(a => (a.mime || '').startsWith('image/'));
      const isDefault = !selectedSrc || selectedSrc.includes('via.placeholder.com') || selectedSrc === DEFAULT_IMAGE_SVG_DATA;
      const rows = [
        `<div class="sw-m3-img-row sw-m3-radio-opt${isDefault ? ' selected' : ''}" data-src="__default__" onclick="onSketchwareImageRadioPick('${escapeJs(id)}','__default__')">
          <span class="sw-m3-radio-dot"></span>
          <span class="sw-m3-img-name">default_image</span>
          <span class="sw-m3-img-thumb"><img src="${DEFAULT_IMAGE_SVG_DATA}" alt="default_image"></span>
        </div>`
      ];
      imgs.forEach(a => {
        const shortName = typeof formatAssetShortName === 'function' ? formatAssetShortName(a.name) : a.name;
        const isSel = !isDefault && (selectedSrc === a.path || selectedSrc === a.dataUrl || selectedSrc === a.name);
        rows.push(`<div class="sw-m3-img-row sw-m3-radio-opt${isSel ? ' selected' : ''}" data-src="${escapeAttr(a.path)}" onclick="onSketchwareImageRadioPick('${escapeJs(id)}','${escapeJs(a.path)}')">
          <span class="sw-m3-radio-dot"></span>
          <span class="sw-m3-img-name">${escapeHtml(shortName)}</span>
          <span class="sw-m3-img-thumb"><img src="${a.dataUrl}" loading="lazy" decoding="async" alt="${escapeAttr(shortName)}"></span>
        </div>`);
      });
      return rows.join('');
    }

    function onSketchwareImageRadioPick(id, chosenSrc) {
      if (!_imgPickerState || _imgPickerState.id !== id) return;
      _imgPickerState.selectedSrc = chosenSrc;
      document.querySelectorAll('#swImageRadioList .sw-m3-img-row').forEach(row => {
        row.classList.toggle('selected', row.dataset.src === chosenSrc);
      });
      const realSrc = chosenSrc === '__default__' ? DEFAULT_IMAGE_SVG_DATA : chosenSrc;
      const f = findNodeAndParent(id);
      if (f) {
        f.node.props.src = realSrc;
        if (typeof canvasShadow !== 'undefined' && canvasShadow) {
          const domEl = canvasShadow.querySelector(`[data-sw-id="${CSS.escape(id)}"]`);
          if (domEl && domEl.tagName === 'IMG') domEl.src = resolveAssetUrl(realSrc);
        }
      }
    }

    function cancelSketchwareImagePicker() {
      const st = _imgPickerState;
      _imgPickerState = null;
      pendingMediaNodeId = null;
      if (st) {
        const f = findNodeAndParent(st.id);
        if (f) {
          f.node.props.src = st.oldSrc;
          if (typeof canvasShadow !== 'undefined' && canvasShadow) {
            const domEl = canvasShadow.querySelector(`[data-sw-id="${CSS.escape(st.id)}"]`);
            if (domEl && domEl.tagName === 'IMG') domEl.src = resolveAssetUrl(st.oldSrc);
          }
        }
      }
      closeModal();
    }

    function commitSketchwareImagePicker() {
      const st = _imgPickerState;
      _imgPickerState = null;
      pendingMediaNodeId = null;
      if (st) {
        const f = findNodeAndParent(st.id);
        if (f) {
          const realSrc = st.selectedSrc === '__default__' ? DEFAULT_IMAGE_SVG_DATA : st.selectedSrc;
          if (realSrc !== st.oldSrc) {
            f.node.props.src = st.oldSrc;
            saveHistory();
            f.node.props.src = realSrc;
          }
        }
      }
      closeModal();
      renderCanvas();
    }

    function editMediaSrcModal(id) {
      const f = findNodeAndParent(id); if (!f) return;
      pendingMediaNodeId = id;
      const curSrc = f.node.props.src || '';
      if (f.node.type === 'imageview' || f.node.type === 'avatar') {
        const isDefault = !curSrc || curSrc.includes('via.placeholder.com') || curSrc === DEFAULT_IMAGE_SVG_DATA;
        _imgPickerState = { id, oldSrc: curSrc, selectedSrc: isDefault ? '__default__' : curSrc };
        const imgIcon = '<svg width="26" height="26" viewBox="0 0 24 24" fill="none"><rect x="3" y="3" width="18" height="18" rx="2.5" stroke="currentColor" stroke-width="1.9"/><circle cx="8.5" cy="8.5" r="1.5" fill="currentColor"/><path d="M4 17l5-5 4 4 3-3 4 4" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';
        openModal('Image', `
          <div class="sw-m3-size-head">
            <div class="sw-m3-size-ico">${imgIcon}</div>
            <div class="sw-m3-size-title">Image</div>
          </div>
          <div id="swImageRadioList" class="sw-m3-img-list">${buildSketchwareImageRowsHtml(id, curSrc)}</div>
          <div style="margin-top:10px;text-align:center;">
            <button type="button" class="sw-btn" style="font-size:0.75rem;padding:6px 12px;" onclick="window.SketchWebBridge.pickFile('mediaNode')">＋ استيراد صورة من الجهاز</button>
          </div>
          <div class="sw-m3-actions">
            <button type="button" class="sw-m3-action-btn" onclick="cancelSketchwareImagePicker()">Cancel</button>
            <button type="button" class="sw-m3-action-btn" onclick="commitSketchwareImagePicker()">Select</button>
          </div>
        `, false, false);
        const ov = document.getElementById('modalOverlay');
        if (ov) ov.classList.add('sw-m3-dialog');
        return;
      }
      openModal('مصدر الوسائط', `
        <button type="button" class="sw-btn primary" style="width:100%;margin-bottom:8px;" onclick="window.SketchWebBridge.pickFile('mediaNode')">📱 اختيار ملف من الجهاز (صورة / صوت / فيديو)</button>
        <input id="mSrcField" class="sw-input" value="${escapeAttr(curSrc)}" placeholder="assets/file.png أو https://..." style="direction:ltr;">
        <div id="mediaPickerGridWrap" style="margin-top:8px;max-height:220px;overflow-y:auto;">${buildMediaThumbGridHtml(id, curSrc)}</div>
        <div style="margin-top:12px;display:flex;justify-content:flex-end;gap:8px;">
          <button type="button" class="sw-btn" onclick="pendingMediaNodeId=null;closeModal()">إلغاء</button>
          <button type="button" class="sw-btn primary" onclick="saveMediaSrc('${id}')">حفظ</button>
        </div>
      `);
    }
    function saveMediaSrc(id) { const f = findNodeAndParent(id); if (f) { saveHistory(); f.node.props.src = document.getElementById('mSrcField').value; renderCanvas(); } pendingMediaNodeId = null; closeModal(); }
    function deselectNode() { selectedId = null; renderCanvas(); }
    function duplicateNode(id) { if (id === '__toolbar__') { showToast('لا يمكن تكرار التول بار'); return; } const f = findNodeAndParent(id); if (!f) return; saveHistory(); const clone = JSON.parse(JSON.stringify(f.node)); const extraUsed = new Set(); (function reId(n) { n.id = generateUniqueNodeId(n.type || 'view', currentProject, extraUsed); extraUsed.add(n.id); if (n.children) n.children.forEach(reId); })(clone); f.list.splice(f.index + 1, 0, clone); selectedId = clone.id; renderCanvas(); }
    function deleteNode(id) { if (id === '__toolbar__') { showToast('لإخفاء التول بار أوقفه من Edit View'); return; } const f = findNodeAndParent(id); if (!f) return; saveHistory(); f.list.splice(f.index, 1); selectedId = null; renderCanvas(); }

    function openModal(title, htmlBody, full = false, liveSheet = false) {
      if (typeof clearAllTouchGhosts === 'function') clearAllTouchGhosts();
      document.getElementById('modalTitle').textContent = title;
      document.getElementById('modalBody').innerHTML = htmlBody;
      document.getElementById('modalBox').classList.toggle('full', !!full);
      const ov = document.getElementById('modalOverlay');
      ov.classList.remove('sw-m3-dialog', 'preview-full', 'sw-ev-light-modal');
      ov.classList.toggle('live-sheet', !!liveSheet);
      ov.classList.add('open');
    }
    function editPropPrompt(id, key, title, type = 'input') { const f = findNodeAndParent(id); if (!f) return; const val = f.node.props[key] || '', field = type === 'textarea' ? `<textarea id="mField" class="sw-textarea" rows="4">${escapeHtml(val)}</textarea>` : `<input id="mField" class="sw-input" value="${escapeAttr(val)}">`; openModal(title, `${field}<div style="margin-top:12px;display:flex;justify-content:flex-end;gap:8px;"><button class="sw-btn" onclick="closeModal()">إلغاء</button><button class="sw-btn primary" onclick="savePropModal('${id}','${key}')">حفظ</button></div>`); }
    function savePropModal(id, key) { const f = findNodeAndParent(id); if (f) { saveHistory(); f.node.props[key] = document.getElementById('mField').value; if (f.node.props.rawHtml !== undefined && key === 'text') delete f.node.props.rawHtml; renderCanvas(); } closeModal(); }
    function editStylePrompt(id, key, title) {
      const f = findNodeAndParent(id); if (!f) return;
      startLiveEditSession(id, key);
      const cur = normalizeCssUnit(key, f.node.style[key] || '') || '0px';
      const maxSlider = key === 'fontSize' ? 64 : (key === 'borderRadius' ? 60 : 48);
      const numPx = /^(\d+(\.\d+)?)px$/i.test(cur) ? Math.min(maxSlider, Math.max(0, Math.round(parseFloat(cur)))) : 8;
      openModal(title + ' (تغيير فوري)', `
        <div style="display:flex;gap:8px;align-items:center;">
          <input type="range" min="0" max="${maxSlider}" value="${numPx}" style="flex:1;accent-color:var(--sw-accent);" oninput="document.getElementById('mField').value=this.value+'px';applyNodeStyleLive('${id}','${key}',this.value+'px')">
          <input id="mField" class="sw-input" value="${escapeAttr(cur)}" autocomplete="off" autocorrect="off" spellcheck="false" style="width:118px;margin:0;direction:ltr;text-align:center;" oninput="applyNodeStyleLive('${id}','${key}',this.value)">
        </div>
        <div style="margin-top:12px;display:flex;justify-content:flex-end;gap:8px;">
          <button type="button" class="sw-btn" onclick="cancelLiveEditModal()">إلغاء</button>
          <button type="button" class="sw-btn primary" onclick="saveStyleModal('${id}','${key}')">تطبيق</button>
        </div>
      `, false, true);
    }
    function saveStyleModal(id, key) {
      const inp = document.getElementById('mField');
      if (inp) applyNodeStyleLive(id, key, inp.value);
      commitLiveEditModal();
    }
    function editColorModal(id, key, title) {
      const f = findNodeAndParent(id); if (!f) return;
      startLiveEditSession(id, key);
      const cur = f.node.style[key] || '#ffffff', hex = /^#[0-9A-F]{6}$/i.test(cur) ? cur : '#ffffff';
      openModal(title + ' (تغيير فوري)', `
        <div style="display:flex;gap:10px;align-items:center;">
          <input type="color" value="${hex}" style="width:55px;height:42px;border:none;background:none;" oninput="document.getElementById('mColTxt').value=this.value;applyNodeStyleLive('${id}','${key}',this.value)">
          <input id="mColTxt" class="sw-input" value="${escapeAttr(cur)}" autocomplete="off" style="margin:0;direction:ltr;" oninput="applyNodeStyleLive('${id}','${key}',this.value)">
        </div>
        <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:10px;">
          ${['transparent','#ffffff','#000000','#2563eb','#10b981','#ef4444','#f59e0b','#8b5cf6','#f1f5f9'].map(c=>`<button type="button" class="sw-btn" style="background:${c==='transparent'?'#333':c};width:34px;height:28px;padding:0;" onclick="document.getElementById('mColTxt').value='${c}';applyNodeStyleLive('${id}','${key}','${c}')"></button>`).join('')}
        </div>
        <div style="margin-top:14px;display:flex;justify-content:flex-end;gap:8px;">
          <button type="button" class="sw-btn" onclick="cancelLiveEditModal()">إلغاء</button>
          <button type="button" class="sw-btn primary" onclick="saveColorModal('${id}','${key}')">حفظ</button>
        </div>
      `, false, true);
    }
    function saveColorModal(id, key) {
      const inp = document.getElementById('mColTxt');
      if (inp) applyNodeStyleLive(id, key, inp.value);
      commitLiveEditModal();
    }
    function editAlignModal(id) { openModal('محاذاة النص', `<div style="display:flex;gap:8px;"><button class="sw-btn" style="flex:1" onclick="setAlign('${id}','right')">يمين</button><button class="sw-btn" style="flex:1" onclick="setAlign('${id}','center')">وسط</button><button class="sw-btn" style="flex:1" onclick="setAlign('${id}','left')">يسار</button></div>`, false, true); }
    function setAlign(id, val) { const f = findNodeAndParent(id); if (f) { saveHistory(); f.node.style.textAlign = val; renderCanvas(); } closeModal(); }
    function editEventModal(id) { const f = findNodeAndParent(id); if (!f) return; const ev = f.node.event; openModal(`حدث عند النقر: ${id}`, `<select id="mEvType" class="sw-select"><option value="none" ${ev.type==='none'?'selected':''}>بدون حدث</option><option value="alert" ${ev.type==='alert'?'selected':''}>إظهار رسالة</option><option value="url" ${ev.type==='url'?'selected':''}>فتح رابط خارجي</option><option value="changeText" ${ev.type==='changeText'?'selected':''}>تغيير نص هذا العنصر</option><option value="toggleHide" ${ev.type==='toggleHide'?'selected':''}>إخفاء عنصر بالـ ID</option><option value="js" ${ev.type==='js'?'selected':''}>كود JavaScript مخصص</option></select><textarea id="mEvVal" class="sw-textarea" rows="3" style="direction:ltr;">${escapeHtml(ev.value||'')}</textarea><div style="margin-top:14px;display:flex;justify-content:flex-end;gap:8px;"><button class="sw-btn" onclick="closeModal()">إلغاء</button><button class="sw-btn primary" onclick="saveEventModal('${id}')">حفظ</button></div>`); }
    function saveEventModal(id) { const f = findNodeAndParent(id); if (f) { saveHistory(); f.node.event = { type: document.getElementById('mEvType').value, value: document.getElementById('mEvVal').value }; renderCanvas(); } closeModal(); }

    let _importBatchCount = 0;
    window.onNativeFilePicked = async function(purpose, fileName, mime, base64Data, isLast = true, idx = 1, total = 1) {
      try {
        const cleanB64 = String(base64Data || '').replace(/\s+/g, '');
        const safeName = String(fileName || ('file_' + Date.now())).split(/[\\/]/).pop();
        const cleanMime = mime || guessMime(safeName);

        if (purpose === 'firebaseJson') { applyFirebaseFileContent(new TextDecoder('utf-8').decode(base64ToUint8(cleanB64))); return; }

        if (purpose === 'logo') {
          const dataUrl = `data:${cleanMime};base64,${cleanB64}`;
          window._tempPickedLogoDataUrl = dataUrl;
          const prev = document.getElementById('psLogoPreview');
          if (prev) {
            if (prev.tagName === 'IMG') {
              prev.src = dataUrl;
              prev.style.display = 'block';
            } else {
              prev.innerHTML = `<img src="${dataUrl}" alt="logo" />`;
            }
          }
          showToast('تم اختيار شعار المشروع ✅');
          return;
        }

        if (purpose === 'project') {
          closeModal();
          const bytes = base64ToUint8(cleanB64);
          if (/\.zip$/i.test(safeName)) {
            const entries = await readZipBuffer(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength));
            await handleImportedZipEntries(safeName.replace(/\.zip$/i, ''), entries);
          } else {
            const text = new TextDecoder('utf-8').decode(bytes);
            if (/\.json$/i.test(safeName)) {
              const parsed = JSON.parse(text);
              if (Array.isArray(parsed.projects)) {
                let cnt = 0;
                for (const bp of parsed.projects) if (bp && bp.id) { const i = projectsList.findIndex(x => x.id === bp.id); if (i >= 0) projectsList[i] = bp; else projectsList.push(bp); await dbSaveProject(bp, true); cnt++; }
                renderHomeProjects(); showToast(`تمت استعادة ${cnt} مشروع ✅`);
              } else if (parsed.id && Array.isArray(parsed.tree)) {
                const i = projectsList.findIndex(x => x.id === parsed.id); if (i >= 0) projectsList[i] = parsed; else projectsList.push(parsed);
                await dbSaveProject(parsed); renderHomeProjects(); openProject(parsed.id); showToast(`تم استيراد "${parsed.name}" ✅`);
              } else showToast('ملف JSON لا يحتوي على مشروع صالح');
            } else {
              await importHtmlCodeString(text, safeName);
            }
          }
          return;
        }

        if (purpose === 'webfile' && currentProject) {
          const text = new TextDecoder('utf-8').decode(base64ToUint8(cleanB64));
          currentProject.files = currentProject.files || [];
          if (safeName.toLowerCase() === 'index.html') parseHtmlIntoCurrentProject(text);
          else { const fi = currentProject.files.findIndex(f => f.name === safeName); if (fi >= 0) currentProject.files[fi].content = text; else currentProject.files.push({ name: safeName, content: text }); }
          if (isLast) {
            await dbSaveProject(currentProject); renderCanvas();
            if (document.getElementById('editorRightDrawer')?.classList.contains('open')) renderDrawerFilesView();
            showToast(total > 1 ? `تم استيراد ${total} ملفات داخل المشروع ✅` : `تم استيراد ${safeName} داخل المشروع ✅`);
          }
          return;
        }

        if ((purpose === 'font' || /\.(ttf|otf|woff2?)$/i.test(safeName)) && currentProject) {
          const dataUrl = `data:${cleanMime || 'font/ttf'};base64,${cleanB64}`;
          const fontName = safeName.replace(/\.[^.]+$/, '').replace(/[^a-zA-Z0-9_\-]/g, '_') || ('font_' + Date.now());
          currentProject.fonts = Array.isArray(currentProject.fonts) ? currentProject.fonts : [];
          const fItem = { id: 'fn_' + Date.now() + '_' + Math.random().toString(36).slice(2, 5), name: fontName, fileName: safeName, path: 'fonts/' + safeName, dataUrl };
          const exF = currentProject.fonts.findIndex(f => f.fileName === safeName);
          if (exF >= 0) currentProject.fonts[exF] = fItem; else currentProject.fonts.push(fItem);
          if (isLast) {
            await dbSaveProject(currentProject);
            if (typeof renderSwManagerBody === 'function' && document.getElementById('swManagerScreen')?.classList.contains('active')) renderSwManagerBody();
            showToast(`تمت إضافة الخط "${fontName}" ✅`);
          }
          return;
        }

        if (currentProject) {
          if (idx === 1) _importBatchCount = 0;
          const dataUrl = `data:${cleanMime};base64,${cleanB64}`, path = 'assets/' + safeName;
          const item = { id: 'as_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6), name: safeName, path, mime: cleanMime, dataUrl };
          currentProject.assets = currentProject.assets || [];
          const ex = currentProject.assets.findIndex(a => a.name === safeName);
          if (ex >= 0) currentProject.assets[ex] = item; else currentProject.assets.push(item);
          _importBatchCount++;

          // حفظ كل ملف مستورد بشكل منفرد على القرص لمنع تجميع سلاسل ضخمة وإغلاق البرنامج
          try {
            if (window.SketchWebBridge?.saveProjectAssetToSW) {
              const safeProjName = (currentProject.name || 'Project').replace(/[\\/:*?"<>|]/g, '_');
              window.SketchWebBridge.saveProjectAssetToSW(safeProjName, path, cleanB64);
            }
          } catch (_) {}

          if (purpose === 'mediaNode' && pendingMediaNodeId) {
            if (isLast) {
              const targetId = pendingMediaNodeId;
              const f = findNodeAndParent(targetId);
              if (f) { saveHistory(); f.node.props.src = path; }
              _imgPickerState = null;
              pendingMediaNodeId = null; closeModal();
              await dbSaveProject(currentProject); renderCanvas();
              showToast(_importBatchCount > 1 ? `تم استيراد ${_importBatchCount} وسائط وربط الأخيرة بالعنصر ✅` : `تم ربط ${safeName} بالعنصر بنجاح ✅`);
              _importBatchCount = 0;
            } else if (idx % 3 === 0 || idx === 1) {
              showToast(`جاري استيراد الوسائط (${idx}/${total})...`);
            }
          } else {
            if (isLast) {
              await dbSaveProject(currentProject);
              if (document.getElementById('imageManagerScreen')?.classList.contains('active') && typeof renderImageManagerGrid === 'function') {
                renderImageManagerGrid();
              }
              if (document.getElementById('swManagerScreen')?.classList.contains('active') && typeof renderSwManagerBody === 'function') {
                renderSwManagerBody();
              }
              const imgRadioList = document.getElementById('swImageRadioList');
              if (imgRadioList && _imgPickerState) {
                imgRadioList.innerHTML = buildSketchwareImageRowsHtml(_imgPickerState.id, _imgPickerState.selectedSrc);
              }
              const pickerWrap = document.getElementById('mediaPickerGridWrap');
              if (pickerWrap && pendingMediaNodeId) {
                const fieldVal = document.getElementById('mSrcField')?.value || '';
                pickerWrap.innerHTML = buildMediaThumbGridHtml(pendingMediaNodeId, fieldVal);
              }
              showToast(_importBatchCount > 1 ? `تم استيراد ${_importBatchCount} صورة/ملف بنجاح ✅` : `تم استيراد "${safeName}" في أصول المشروع ✅`);
              _importBatchCount = 0;
            } else if (idx % 4 === 0 || idx === 1) {
              showToast(`جاري استيراد الملفات (${idx}/${total})...`);
            }
          }
        }
      } catch (e) { showToast('تعذر استيراد الملف: ' + (e.message || e)); }
    };

    window.onNativeBatchFinished = async function(purpose, skippedCount) {
      if (!currentProject) return;
      if (_importBatchCount > 0) {
        await dbSaveProject(currentProject);
        if (document.getElementById('imageManagerScreen')?.classList.contains('active') && typeof renderImageManagerGrid === 'function') {
          renderImageManagerGrid();
        }
        showToast(`تم استيراد ${_importBatchCount} ملف (تم تخطي ${skippedCount || 0} ملف كبير جداً) ✅`);
        _importBatchCount = 0;
      }
    };

    function addAssetByUrlModal() { openModal('إضافة وسائط عبر رابط', `<input id="auName" class="sw-input" placeholder="الاسم"><select id="auMime" class="sw-select"><option value="image/png">صورة</option><option value="audio/mpeg">صوت</option><option value="video/mp4">فيديو</option><option value="application/json">Lottie JSON</option></select><input id="auUrl" class="sw-input" placeholder="https://..." style="direction:ltr;"><div style="margin-top:12px;display:flex;justify-content:flex-end;"><button class="sw-btn primary" onclick="saveAssetByUrl()">إضافة</button></div>`); }
    function saveAssetByUrl() { const name = document.getElementById('auName').value.trim() || ('media_' + Date.now()), mime = document.getElementById('auMime').value, url = document.getElementById('auUrl').value.trim(); if (!url) return; currentProject.assets = currentProject.assets || []; currentProject.assets.push({ id: 'as_' + Date.now(), name, path: url, mime, dataUrl: url }); autoSaveCurrent(); closeModal(); renderDrawerAssetsView(); showToast('تمت الإضافة ✅'); }
    function insertAssetToCanvas(assetId) { const a = (currentProject.assets || []).find(x => x.id === assetId); if (!a) return; saveHistory(); let node; if (a.mime.startsWith('image/')) { node = createNode('imageview'); node.props.src = a.path; node.name = a.name; } else if (a.mime.startsWith('audio/')) { node = createNode('audio'); node.props.src = a.path; node.name = a.name; } else if (a.mime.startsWith('video/')) { node = createNode('video'); node.props.src = a.path; node.name = a.name; } else if (a.name.toLowerCase().endsWith('.json')) { node = createNode('lottie'); node.props.src = a.path; node.name = a.name; } else { node = createNode('link'); node.props.text = 'تحميل: ' + a.name; node.props.href = a.path; node.name = a.name; } const found = selectedId ? findNodeAndParent(selectedId) : null; if (found && isContainerType(found.node.type)) found.node.children.push(node); else currentProject.tree.push(node); selectedId = node.id; closeAllDrawers(); renderCanvas(); showToast(`تم إدراج "${a.name}" في الشاشة وتحديث الكود ✅`); }
    function deleteAsset(assetId) { currentProject.assets = (currentProject.assets || []).filter(a => a.id !== assetId); autoSaveCurrent(); renderDrawerAssetsView(); renderCanvas(); }
    function createNewProjectFile() { swPrompt('اسم الملف:', 'file.js', (name) => { if (!name || !name.trim()) return; const clean = name.trim(); if (clean === 'index.html') return; currentProject.files = currentProject.files || []; if (!currentProject.files.some(f => f.name === clean)) currentProject.files.push({ name: clean, content: '' }); autoSaveCurrent(); renderDrawerFilesView(); openFileInCodeTab(clean); }); }
    function deleteProjectFile(idx) { currentProject.files.splice(idx, 1); if (currentCodeFile !== 'index.html') currentCodeFile = 'index.html'; autoSaveCurrent(); renderDrawerFilesView(); refreshCodeFileSelector(); }
    function openFileInCodeTab(fileName) { closeAllDrawers(); currentCodeFile = fileName; switchMainTab('code', document.querySelector('.sw-tab-btn[data-mtab="code"]')); }

