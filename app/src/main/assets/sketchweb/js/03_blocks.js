    // ===== بلوكات سكتشوير برو المطابقة (Sketchware Pro Blocks Engine) =====
    const SW_BLOCKS_START = '// === SW_BLOCKS_START ===';
    const SW_BLOCKS_END = '// === SW_BLOCKS_END ===';

    // التصنيفات والألوان الرسمية المطابقة لـ Sketchware Pro بالترتيب الدقيق
    const BLK_CATS = [
      ['Variable', '#EE7D16', [
        'set %m to %s',
        'set number %m to %n',
        'set boolean %m to %b',
        'increase %m by 1',
        'decrease %m by 1',
        'increase %m by %n',
        'decrease %m by %n',
        'toggle boolean %m',
        'get text of %v into %m',
        'get value of %v into %m'
      ]],
      ['List', '#CC5B22', [
        'create list %l',
        'add %s to %l',
        'add %s at %n to %l',
        'get at %n of %l into %m',
        'delete at %n of %l',
        'remove last from %l',
        'clear %l',
        'length of %l into %m',
        'list %l contains %s into %m',
        'show %l in %v'
      ]],
      ['Control', '#E1A92A', [
        'if %b then',
        'if %b then else',
        'repeat %n',
        'while %b',
        'forever',
        'every %n ms do',
        'wait %n ms',
        'break',
        'else',
        'end if',
        'end repeat',
        'end timer'
      ]],
      ['Operator', '#5CB722', [
        'add source directly %s',
        'set %m to %n + %n',
        'set %m to %n - %n',
        'set %m to %n * %n',
        'set %m to %n / %n',
        'set %m to %n % %n',
        'set %m to (%s equals %s)',
        'set %m to (%n > %n)',
        'set %m to (%n < %n)',
        'set %m to (%b and %b)',
        'set %m to (%b or %b)',
        'set %m to not %b',
        'join %s and %s into %m',
        'toUpperCase %s into %m',
        'toLowerCase %s into %m',
        'replace %s with %s in %m',
        'length of %s into %m',
        'substring %s from %n to %n into %m',
        'toString %n into %m',
        'toNumber %s into %m'
      ]],
      ['Math', '#23B9A9', [
        'set %m to random %n to %n',
        'set %m to round %n',
        'set %m to floor %n',
        'set %m to ceil %n',
        'set %m to abs %n',
        'set %m to sqrt %n',
        'set %m to pow %n ^ %n',
        'set %m to min %n and %n',
        'set %m to max %n and %n',
        'set %m to sin %n',
        'set %m to cos %n'
      ]],
      ['File', '#A1887F', [
        'read file path %s into %m',
        'write String %s to file path %s',
        'copy file path %s to path %s',
        'copy dir path %s to path %s',
        'move file path %s to path %s',
        'delete file path %s',
        'isExist file %s into %m',
        'make dir %s',
        'SharedPreferences set key %s value %s',
        'SharedPreferences set key %s from %m',
        'SharedPreferences get key %s into %v',
        'SharedPreferences get key %s into %m',
        'SharedPreferences remove key %s',
        'SharedPreferences clear all'
      ]],
      ['View', '#4A6CD4', [
        '%v setText %s',
        '%v setText from %m',
        '%v appendText %s',
        '%v setHtml %s',
        '%v setTextColor %s',
        '%v setTextSize %n',
        '%v setBackgroundColor %s',
        '%v setVisibility %s',
        '%v toggleVisibility',
        '%v setEnabled %b',
        '%v setAlpha %n',
        '%v setRotation %n',
        '%v addClass %s',
        '%v removeClass %s',
        '%v setImage %s',
        '%v setVideo %s',
        '%v setAudio %s',
        '%v playMedia',
        '%v pauseMedia',
        '%v requestFocus',
        '%v scrollIntoView',
        'WebView %v loadUrl %s',
        'WebView %v loadAsset %s',
        'WebView %v loadHtml %s',
        'WebView %v getUrl into %m',
        'WebView %v getProgress into %m',
        'WebView %v setCacheMode %s',
        'WebView %v canGoBack into %m',
        'WebView %v canGoForward into %m',
        'WebView %v goBack',
        'WebView %v goForward',
        'WebView %v reload',
        'WebView %v stopLoading',
        'WebView %v clearCache'
      ]],
      ['Component', '#2CA5E2', [
        'Toast %s',
        'Toast var %m',
        'AlertDialog %s',
        'Intent openUrl %s',
        'CopyToClipboard %s',
        'Share text %s url %s',
        'MediaPlayer play %s',
        'Vibrator vibrate %n ms',
        'RequestNetwork GET %s into %v',
        'RequestNetwork GET %s into %m',
        'Component %s openPage %s',
        'Component %s timer start %n ms',
        'Component %s timer stop',
        'Component %s dialog title %s msg %s',
        'Component %s progress show %s',
        'Component %s progress hide',
        'Component %s datePicker show',
        'Component %s timePicker show',
        'Component %s filePicker pick %s',
        'Component %s request GET %s',
        'Component %s beep %n Hz %n ms',
        'Component %s animate %v alpha %n to %n',
        'Component %s asyncTask after %n ms',
        'FirebaseDB set %s value %s',
        'FirebaseDB set %s from %m',
        'FirebaseDB push %s value %s',
        'FirebaseDB get %s into %v',
        'FirebaseDB delete %s',
        'Firestore set col %s doc %s value %s',
        'Firestore get col %s doc %s into %v',
        'FirebaseAuth signIn %s %s',
        'FirebaseAuth signOut',
        'AdView %v loadAd',
        'AdView %v hide',
        'AdView %v show',
        'console.log %s'
      ]],
      ['XML Strings', '#5C6BC0', [
        'getString %s into %m',
        'setString %s value %s',
        'formatString %s with %s into %m',
        'getAppTitle into %m'
      ]],
      ['More Block', '#7E57C2', [
        'add source directly %s',
        'setTitle %s',
        'navigateTo %s',
        'scrollPageToTop',
        'toggleDarkMode',
        'reloadPage',
        'finishActivity'
      ]]
    ];

    const SW_VIEW_CLASS_MAP = {
      linear_h: 'LinearLayout',
      linear_v: 'LinearLayout',
      scroll_h: 'HorizontalScrollView',
      scroll_v: 'ScrollView',
      relativelayout: 'RelativeLayout',
      card: 'CardView',
      swiperefresh: 'SwipeRefreshLayout',
      tabs: 'TabLayout',
      bottomnav: 'BottomNavigationView',
      collapsingtoolbar: 'CollapsingToolbarLayout',
      textinputlayout: 'TextInputLayout',
      textview: 'TextView',
      heading: 'TextView',
      button: 'Button',
      outline_btn: 'MaterialButton',
      edittext: 'EditText',
      autocomplete: 'AutoCompleteTextView',
      textarea: 'EditText',
      imageview: 'ImageView',
      avatar: 'CircleImageView',
      checkbox: 'CheckBox',
      radiogroup: 'RadioGroup',
      radiobutton: 'RadioButton',
      switch: 'Switch',
      seekbar: 'SeekBar',
      progressbar: 'ProgressBar',
      ratingbar: 'RatingBar',
      searchview: 'SearchView',
      webview: 'WebView',
      video: 'VideoView',
      listview: 'ListView',
      gridview: 'GridView',
      recyclerview: 'RecyclerView',
      spinner: 'Spinner',
      viewpager: 'ViewPager',
      ad_banner: 'AdView',
      ad_infeed: 'AdView',
      ad_inarticle: 'AdView',
      ad_multiplex: 'AdView',
      ad_large_banner: 'AdView',
      ad_rectangle: 'AdView',
      ad_interstitial: 'InterstitialAd'
    };
    function getSwViewClassLabel(v) {
      return SW_VIEW_CLASS_MAP[v.type] || 'View';
    }

    const SW_OPEN_C_BLOCKS = new Set([
      'if %b then',
      'repeat %n',
      'while %b',
      'forever',
      'every %n ms do'
    ]);
    const SW_MID_C_BLOCKS = new Set(['else']);
    const SW_CLOSE_C_BLOCKS = new Set(['end if', 'end repeat', 'end timer']);

    let blkCat = 0;
    let blkTrayOpen = true;
    let blkSearch = '';
    let blkEventName = 'onCreate';
    let blkViewMode = 'hub';
    let blkHubCategory = 'activity';
    let _addEventModalTab = 'activity';
    let _addEventPendingSet = new Set();
    let blkInsertIdx = null; // فهرس الإدراج داخل بلوك C أو في نهاية السلسلة
    let blkRedoStack = [];

    const SW_ACTIVITY_EVENTS = [
      { id: 'onCreate', title: 'onCreate', hat: 'On activity create', subtitle: 'On activity create', isDefault: true },
      { id: 'Import', title: 'Import', hat: 'Custom imports', subtitle: 'add custom imports' },
      { id: 'initializeLogic', title: 'initializeLogic', hat: 'Initialize logic', subtitle: 'On activity create' },
      { id: 'onActivityResult', title: 'onActivityResult', hat: 'On activity result', subtitle: 'onActivityResult' },
      { id: 'onBackPressed', title: 'onBackPressed', hat: 'On back pressed', subtitle: 'On back button press' },
      { id: 'onPostCreate', title: 'onPostCreate', hat: 'On post create', subtitle: 'On activity start-up complete' },
      { id: 'onStart', title: 'onStart', hat: 'On start', subtitle: 'On activity becoming visible' },
      { id: 'onResume', title: 'onResume', hat: 'On resume', subtitle: 'On activity resume' },
      { id: 'onPause', title: 'onPause', hat: 'On pause', subtitle: 'On activity pause' },
      { id: 'onStop', title: 'onStop', hat: 'On stop', subtitle: 'On activity no longer visible' },
      { id: 'onDestroy', title: 'onDestroy', hat: 'On destroy', subtitle: 'On activity destroyed' },
      { id: 'onSaveInstanceState', title: 'onSaveInstanceState', hat: 'On save instance state', subtitle: 'On activity save instance state' },
      { id: 'onRestoreInstanceState', title: 'onRestoreInstanceState', hat: 'On restore instance state', subtitle: 'On activity restore instance state' },
      { id: 'onCreateOptionsMenu', title: 'onCreateOptionsMenu', hat: 'On create options menu', subtitle: 'On create options menu' },
      { id: 'onOptionsItemSelected', title: 'onOptionsItemSelected', hat: 'On options item selected', subtitle: 'On options menu selected' },
      { id: 'onCreateContextMenu', title: 'onCreateContextMenu', hat: 'On create context menu', subtitle: 'On create context menu' },
      { id: 'onContextItemSelected', title: 'onContextItemSelected', hat: 'On context item selected', subtitle: 'On context menu selected' },
      { id: 'onTabLayoutNewTabAdded', title: 'onTabLayoutNewTabAdded', hat: 'On tab layout new tab added', subtitle: 'return the name of current tab' }
    ];

    const SW_COMPONENT_EVENTS = [
      { id: 'comp:timer', title: 'TimerTask', hat: 'On timer tick', subtitle: 'Timer interval callback' },
      { id: 'comp:firebase', title: 'FirebaseDB', hat: 'On child added', subtitle: 'Realtime data change event' },
      { id: 'comp:request', title: 'RequestNetwork', hat: 'On response', subtitle: 'HTTP response received' },
      { id: 'comp:dialog', title: 'AlertDialog', hat: 'On dialog confirm', subtitle: 'Dialog button clicked' }
    ];

    const SW_DRAWER_EVENTS = [
      { id: 'drawer:open', title: 'onDrawerOpened', hat: 'On drawer opened', subtitle: 'On navigation drawer opened' },
      { id: 'drawer:close', title: 'onDrawerClosed', hat: 'On drawer closed', subtitle: 'On navigation drawer closed' },
      { id: 'drawer:item', title: 'onNavigationItemSelected', hat: 'On drawer item selected', subtitle: 'On drawer menu item clicked' }
    ];

    function ensureAddedEventsList(proj = currentProject) {
      if (!proj) return ['onCreate'];
      if (!Array.isArray(proj.addedEvents)) {
        proj.addedEvents = ['onCreate'];
      }
      // Keep any events that already have blocks saved synced into addedEvents
      Object.keys(proj.eventBlocks || {}).forEach(k => {
        if (Array.isArray(proj.eventBlocks[k]) && proj.eventBlocks[k].length && !proj.addedEvents.includes(k)) {
          proj.addedEvents.push(k);
        }
      });
      if (!proj.addedEvents.includes('onCreate')) proj.addedEvents.unshift('onCreate');
      if (!Array.isArray(proj.moreBlocks)) proj.moreBlocks = [];
      return proj.addedEvents;
    }

    function getHubCategoryIconSvg(cat) {
      if (cat === 'activity') return '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 19H4.815a1.83 1.83 0 0 1-1.57-.881 1.785 1.785 0 0 1-.004-1.784L7.196 9.5"/><path d="M11 19h8.2a1.8 1.8 0 0 0 1.55-.89 1.78 1.78 0 0 0 .01-1.79L17.9 11"/><path d="M14 5.5l-1.3-2.2a1.8 1.8 0 0 0-3.1 0L6.6 8.5"/><path d="M9.5 16.5L7 19l2.5 2.5"/><path d="M14.5 9.5l3 1.5 1.5-3"/></svg>';
      if (cat === 'view') return '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="3" width="16" height="18" rx="2"/><line x1="8" y1="8" x2="16" y2="8"/><line x1="8" y1="12" x2="16" y2="12"/><line x1="8" y1="16" x2="16" y2="16"/></svg>';
      if (cat === 'component') return '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 8v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8"/><rect x="1" y="3" width="22" height="5" rx="1"/><line x1="10" y1="12" x2="14" y2="12"/></svg>';
      if (cat === 'drawer') return '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="2"/><line x1="9" y1="3" x2="9" y2="21"/><path d="M3 3h6v18H3z" fill="currentColor" opacity="0.75"/></svg>';
      return '<svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor"><path d="M4 9h4c.6-1.2 1.8-2 3-2s2.4.8 3 2h6a1 1 0 0 1 1 1v5a1 1 0 0 1-1 1h-6c-.6 1.2-1.8 2-3 2s-2.4-.8-3-2H4a1 1 0 0 1-1-1v-5a1 1 0 0 1 1-1z"/></svg>';
    }

    function openEventFromHub(evId) {
      blkEventName = evId;
      blkInsertIdx = null;
      blkRedoStack = [];
      blkViewMode = 'editor';
      renderBlocksTab();
    }

    function openAddEventPickerModal(tab = null) {
      if (!currentProject) return;
      ensureAddedEventsList(currentProject);
      if (!tab) {
        _addEventModalTab = blkHubCategory;
        _addEventPendingSet = new Set();
      } else {
        _addEventModalTab = tab;
      }
      const tabs = [
        ['activity', getHubCategoryIconSvg('activity'), 'Activity'],
        ['view', getHubCategoryIconSvg('view'), 'View'],
        ['component', getHubCategoryIconSvg('component'), 'Component'],
        ['drawer', getHubCategoryIconSvg('drawer'), 'Drawer'],
        ['moreblock', getHubCategoryIconSvg('moreblock'), 'Moreblock']
      ];
      const added = new Set(currentProject.addedEvents);
      let listHtml = '';
      if (_addEventModalTab === 'activity') {
        const items = SW_ACTIVITY_EVENTS.filter(ev => !added.has(ev.id));
        listHtml = items.length ? items.map(ev => {
          const chk = _addEventPendingSet.has(ev.id);
          return `<label class="sw-ev-pick-row" onclick="toggleAddEventChoice('${escapeJs(ev.id)}', event)">
            <span class="sw-ev-pick-ico">&lt;&gt;</span>
            <span class="sw-ev-pick-txt"><strong>Activity: <b>${escapeHtml(ev.title)}</b></strong><small>${escapeHtml(ev.subtitle)}</small></span>
            <input type="checkbox" ${chk ? 'checked' : ''} onchange="return false;">
          </label>`;
        }).join('') : `<div class="sw-ev-empty-msg">تمت إضافة جميع أحداث Activity بالفعل ✅</div>`;
      } else if (_addEventModalTab === 'view') {
        const views = collectProjectViews();
        const inputTypes = ['edittext', 'textarea', 'searchview', 'seekbar'];
        const changeTypes = ['checkbox', 'switch', 'spinner', 'radiogroup', 'datepicker', 'timepicker'];
        const viewEvs = [];
        views.forEach(v => {
          const base = [
            { id: 'onClick:' + v.id, title: `${v.id}: onClick`, subtitle: `On click ${v.name || v.id}` }
          ];
          if (inputTypes.includes(v.type)) base.push({ id: 'onInput:' + v.id, title: `${v.id}: onTextChanged`, subtitle: `On text changed ${v.id}` });
          if (changeTypes.includes(v.type)) base.push({ id: 'onChange:' + v.id, title: `${v.id}: onCheckedChange`, subtitle: `On value changed ${v.id}` });
          base.forEach(b => { if (!added.has(b.id)) viewEvs.push(b); });
        });
        listHtml = viewEvs.length ? viewEvs.map(ev => {
          const chk = _addEventPendingSet.has(ev.id);
          return `<label class="sw-ev-pick-row" onclick="toggleAddEventChoice('${escapeJs(ev.id)}', event)">
            <span class="sw-ev-pick-ico">&lt;&gt;</span>
            <span class="sw-ev-pick-txt"><strong>${escapeHtml(ev.title)}</strong><small>${escapeHtml(ev.subtitle)}</small></span>
            <input type="checkbox" ${chk ? 'checked' : ''} onchange="return false;">
          </label>`;
        }).join('') : `<div class="sw-ev-empty-msg">${views.length ? 'تمت إضافة جميع أحداث العناصر ✅' : 'أضف عناصر في واجهة التصميم أولاً لتظهر أحداثها هنا'}</div>`;
      } else if (_addEventModalTab === 'component') {
        const dynComps = typeof getDynamicComponentEvents === 'function' ? getDynamicComponentEvents(currentProject) : [];
        const items = [...dynComps, ...SW_COMPONENT_EVENTS].filter(ev => !added.has(ev.id));
        listHtml = items.length ? items.map(ev => {
          const chk = _addEventPendingSet.has(ev.id);
          return `<label class="sw-ev-pick-row" onclick="toggleAddEventChoice('${escapeJs(ev.id)}', event)">
            <span class="sw-ev-pick-ico">&lt;&gt;</span>
            <span class="sw-ev-pick-txt"><strong>${escapeHtml(ev.title)}</strong><small>${escapeHtml(ev.subtitle)}</small></span>
            <input type="checkbox" ${chk ? 'checked' : ''} onchange="return false;">
          </label>`;
        }).join('') : `<div class="sw-ev-empty-msg">تمت إضافة جميع أحداث المكونات ✅</div>`;
      } else if (_addEventModalTab === 'drawer') {
        const items = SW_DRAWER_EVENTS.filter(ev => !added.has(ev.id));
        listHtml = items.length ? items.map(ev => {
          const chk = _addEventPendingSet.has(ev.id);
          return `<label class="sw-ev-pick-row" onclick="toggleAddEventChoice('${escapeJs(ev.id)}', event)">
            <span class="sw-ev-pick-ico">&lt;&gt;</span>
            <span class="sw-ev-pick-txt"><strong>${escapeHtml(ev.title)}</strong><small>${escapeHtml(ev.subtitle)}</small></span>
            <input type="checkbox" ${chk ? 'checked' : ''} onchange="return false;">
          </label>`;
        }).join('') : `<div class="sw-ev-empty-msg">تمت إضافة جميع أحداث Drawer ✅</div>`;
      } else {
        listHtml = `<div style="padding:14px 6px;display:flex;flex-direction:column;gap:10px;direction:ltr;">
          <div style="font-size:0.82rem;color:#4B5952;">Create a reusable Moreblock function:</div>
          <input id="swNewMoreBlockName" class="sw-input" style="background:#fff;color:#111827;border:1px solid #cbd5e1;" placeholder="myFunction">
          <button type="button" class="sw-btn primary" style="background:#2E6B4B;border-color:#2E6B4B;" onclick="createNewMoreBlockFromModal()">＋ Add Moreblock</button>
        </div>`;
      }

      openModal('', `
        <div class="sw-ev-modal-wrap" style="direction:ltr;">
          <div class="sw-ev-modal-tabs">
            ${tabs.map(([k, svg, lbl]) => `<button type="button" class="sw-ev-mtab${_addEventModalTab===k?' active':''}" title="${lbl}" onclick="openAddEventPickerModal('${k}')">${svg}</button>`).join('')}
          </div>
          <div class="sw-ev-modal-title">${tabs.find(t => t[0] === _addEventModalTab)?.[2] || 'Activity'}</div>
          <div class="sw-ev-modal-list">${listHtml}</div>
          <div class="sw-ev-modal-actions">
            <button type="button" class="sw-ev-pill-btn cancel" onclick="closeModal()">Cancel</button>
            <button type="button" class="sw-ev-pill-btn add" onclick="confirmAddSelectedEvents()">Add</button>
          </div>
        </div>
      `, false, false);
      const ov = document.getElementById('modalOverlay');
      if (ov) ov.classList.add('sw-ev-light-modal');
    }

    function toggleAddEventChoice(evId, e) {
      if (e) e.preventDefault();
      if (_addEventPendingSet.has(evId)) _addEventPendingSet.delete(evId);
      else _addEventPendingSet.add(evId);
      openAddEventPickerModal(_addEventModalTab);
    }

    function confirmAddSelectedEvents() {
      if (!currentProject) return closeModal();
      ensureAddedEventsList(currentProject);
      let count = 0;
      _addEventPendingSet.forEach(evId => {
        if (!currentProject.addedEvents.includes(evId)) {
          currentProject.addedEvents.push(evId);
          count++;
        }
      });
      _addEventPendingSet.clear();
      document.getElementById('modalOverlay')?.classList.remove('sw-ev-light-modal');
      closeModal();
      if (count > 0) {
        autoSaveCurrent();
        showToast(`تمت إضافة ${count} حدث ✅`);
      }
      blkHubCategory = _addEventModalTab;
      renderBlocksTab();
    }

    function createNewMoreBlockFromModal() {
      const inp = document.getElementById('swNewMoreBlockName');
      const clean = sanitizeVarName(inp?.value || '', '');
      if (!clean) return showToast('أدخل اسماً صحيحاً للدالة');
      ensureAddedEventsList(currentProject);
      const evId = 'moreblock:' + clean;
      if (!currentProject.moreBlocks.includes(clean)) currentProject.moreBlocks.push(clean);
      if (!currentProject.addedEvents.includes(evId)) currentProject.addedEvents.push(evId);
      document.getElementById('modalOverlay')?.classList.remove('sw-ev-light-modal');
      closeModal();
      autoSaveCurrent();
      blkHubCategory = 'moreblock';
      renderBlocksTab();
      showToast(`تمت إضافة Moreblock: ${clean} ✅`);
    }

    function renderEventsHubScreen(p) {
      ensureAddedEventsList(currentProject);
      const added = currentProject.addedEvents || ['onCreate'];
      const allChoices = collectEventChoices();
      const cats = [
        ['activity', 'Activity'],
        ['view', 'View'],
        ['component', 'Component'],
        ['drawer', 'Drawer'],
        ['moreblock', 'Moreblock']
      ];

      let cards = [];
      if (blkHubCategory === 'activity') {
        cards = SW_ACTIVITY_EVENTS.filter(ev => added.includes(ev.id)).map(ev => ({
          id: ev.id,
          title: ev.title,
          subtitle: ev.subtitle,
          count: (currentProject.eventBlocks?.[ev.id] || []).length
        }));
      } else if (blkHubCategory === 'view') {
        const quickActionViewIds = new Set(
          collectProjectViews()
            .filter(v => v && v.event && v.event.type && v.event.type !== 'none')
            .map(v => v.id)
        );
        const viewMap = new Map(collectProjectViews().map(v => [v.id, v]));
        cards = allChoices
          .filter(c => {
            if (!(c.id.startsWith('onClick:') || c.id.startsWith('onInput:') || c.id.startsWith('onChange:'))) return false;
            const hasBlocks = (currentProject.eventBlocks?.[c.id] || []).length > 0;
            const hasQuickAction = c.id.startsWith('onClick:') && quickActionViewIds.has(c.id.slice('onClick:'.length));
            return added.includes(c.id) || hasBlocks || hasQuickAction;
          })
          .map(c => {
            const cnt = (currentProject.eventBlocks?.[c.id] || []).length;
            let subtitle = c.subtitle;
            if (c.id.startsWith('onClick:')) {
              const v = viewMap.get(c.id.slice('onClick:'.length));
              if (v && v.event && v.event.type && v.event.type !== 'none') {
                subtitle = `${c.subtitle} • Quick: ${v.event.type}`;
              }
            }
            return {
              id: c.id,
              title: c.title,
              subtitle,
              count: cnt
            };
          });
      } else if (blkHubCategory === 'component') {
        const dynComps = typeof getDynamicComponentEvents === 'function' ? getDynamicComponentEvents(currentProject) : [];
        cards = [...dynComps, ...SW_COMPONENT_EVENTS]
          .filter(ev => added.includes(ev.id) || (currentProject.eventBlocks?.[ev.id] || []).length > 0)
          .map(ev => ({
            id: ev.id,
            title: ev.title,
            subtitle: ev.subtitle,
            count: (currentProject.eventBlocks?.[ev.id] || []).length
          }));
      } else if (blkHubCategory === 'drawer') {
        cards = SW_DRAWER_EVENTS.filter(ev => added.includes(ev.id)).map(ev => ({
          id: ev.id,
          title: ev.title,
          subtitle: ev.subtitle,
          count: (currentProject.eventBlocks?.[ev.id] || []).length
        }));
      } else {
        cards = (currentProject.moreBlocks || []).map(mb => {
          const evId = 'moreblock:' + mb;
          return {
            id: evId,
            title: mb,
            subtitle: 'Moreblock function',
            count: (currentProject.eventBlocks?.[evId] || []).length
          };
        });
      }

      p.innerHTML = `<div class="swe-hub-root">
        <aside class="swe-hub-rail">
          ${cats.map(([k, lbl]) => `
            <button type="button" class="swe-hub-cat${blkHubCategory===k?' active':''}" onclick="blkHubCategory='${k}'; renderBlocksTab();">
              <span class="swe-hub-cat-pill">${getHubCategoryIconSvg(k)}</span>
              <span class="swe-hub-cat-lbl">${lbl}</span>
            </button>
          `).join('')}
        </aside>
        <div class="swe-hub-content">
          ${cards.length ? cards.map(c => `
            <div class="swe-hub-card" onclick="openEventFromHub('${escapeJs(c.id)}')">
              <div class="swe-hub-card-ico">&lt;&gt;</div>
              <div class="swe-hub-card-txt">
                <strong>${escapeHtml(c.title)}${c.count ? ` <span class="swe-hub-badge">${c.count}</span>` : ''}</strong>
                <span>${escapeHtml(c.subtitle)}</span>
              </div>
              <div class="swe-hub-card-arrow">▾</div>
            </div>
          `).join('') : `<div class="swe-hub-empty">لا توجد أحداث مضافة في هذا القسم بعد<br><small>اضغط زر <b>+</b> في الأسفل لإضافة حدث</small></div>`}
        </div>
        <button type="button" class="swe-hub-fab" title="إضافة حدث" onclick="openAddEventPickerModal()">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
        </button>
      </div>`;
    }

    function filterBlocksForProjectWidgets(catIndex, blockList, projViews) {
      const hasViews = Array.isArray(projViews) && projViews.length > 0;
      const types = new Set((projViews || []).map(v => v.type));
      const hasText = ['textview','heading','button','outline_btn','edittext','textarea','autocomplete','textinputlayout','link','badge','alertbox','checkbox','switch','radiobutton','searchview','footerpro','collapsingtoolbar','codeview','countdown','signinbtn'].some(t => types.has(t));
      const hasImg = types.has('imageview') || types.has('avatar');
      const hasVideo = types.has('video');
      const hasAudio = types.has('audio');
      const hasWeb = types.has('webview') || types.has('mapview') || types.has('youtube');
      const hasAds = (projViews || []).some(v => isAdType(v.type));

      if (catIndex === 0) {
        const hasVars = Array.isArray(currentProject?.variables) && currentProject.variables.length > 0;
        if (!hasVars && !hasViews) return [];
        return blockList.filter(t => {
          if (t.includes('%v') && !hasViews) return false;
          if (!hasVars && !t.includes('%v')) return false;
          return true;
        });
      }
      if (catIndex === 1) {
        const hasLists = Array.isArray(currentProject?.lists) && currentProject.lists.length > 0;
        if (!hasLists) return [];
        return blockList.filter(t => !t.includes('%v') || hasViews);
      }
      if (catIndex === 6) {
        if (!hasViews) return [];
        return blockList.filter(t => {
          if (t.startsWith('WebView %v')) return hasWeb;
          if (t === '%v setImage %s') return hasImg;
          if (t === '%v setVideo %s') return hasVideo;
          if (t === '%v setAudio %s') return hasAudio;
          if (t === '%v playMedia' || t === '%v pauseMedia') return hasVideo || hasAudio;
          if (t.includes('setText') || t.includes('appendText') || t.includes('setHtml')) return hasText;
          return true;
        });
      }
      if (catIndex === 7) {
        const comps = Array.isArray(currentProject?.components) ? currentProject.components : [];
        const hasComp = (tp) => comps.some(c => c && c.type === tp);
        const compBlockType = (tpl) => {
          if (tpl.startsWith('Component %s openPage')) return 'intent';
          if (tpl.startsWith('Component %s timer')) return 'timer';
          if (tpl.startsWith('Component %s dialog')) return 'dialog';
          if (tpl.startsWith('Component %s progress')) return 'progressdialog';
          if (tpl.startsWith('Component %s datePicker')) return 'datepickerdialog';
          if (tpl.startsWith('Component %s timePicker')) return 'timepickerdialog';
          if (tpl.startsWith('Component %s filePicker')) return 'filepicker';
          if (tpl.startsWith('Component %s request')) return 'requestnetwork';
          if (tpl.startsWith('Component %s beep')) return 'soundpool';
          if (tpl.startsWith('Component %s animate')) return 'objectanimator';
          if (tpl.startsWith('Component %s asyncTask')) return 'asynctask';
          return null;
        };
        return blockList.filter(t => {
          if (t.startsWith('AdView %v')) return hasAds;
          const reqType = compBlockType(t);
          if (reqType && !hasComp(reqType)) return false;
          if (t.includes('%v') && !hasViews) return false;
          return true;
        });
      }
      return blockList.filter(t => !t.includes('%v') || hasViews);
    }

    function openBlocksEventPickerModal() {
      const eventChoices = collectEventChoices();
      const rows = eventChoices.map(ec => {
        const cnt = (currentProject?.eventBlocks?.[ec.id] || []).length;
        const active = ec.id === blkEventName;
        return `<div class="sw-menu-row" style="background:${active ? 'var(--sw-surface-2)' : 'transparent'};border:1px solid ${active ? 'var(--sw-accent)' : 'var(--sw-border)'};margin-bottom:6px;border-radius:10px;padding:10px 12px;" onclick="blkEventName='${escapeJs(ec.id)}'; blkInsertIdx=null; blkRedoStack=[]; closeModal(); renderBlocksTab();">
          <div class="sw-menu-ico">⚡</div>
          <div class="sw-menu-txt"><strong>${escapeHtml(ec.title)}${cnt ? ` (${cnt})` : ''}</strong><span>${escapeHtml(ec.ar)}</span></div>
          ${active ? '<span style="color:var(--sw-accent);font-weight:bold;">✓</span>' : ''}
        </div>`;
      }).join('');
      openModal('اختر الحدث (Event)', `<div style="max-height:55vh;overflow-y:auto;">${rows}</div>`, false, true);
    }

    function sanitizeVarName(raw, fallback = 'myVar') {
      const cleaned = String(raw || '')
        .replace(/^(String|int|double|boolean|var|let|const)\s+/i, '')
        .replace(/[^a-zA-Z0-9_$]/g, '_')
        .trim();
      if (!cleaned) return fallback;
      return /^[0-9]/.test(cleaned) ? ('_' + cleaned) : cleaned;
    }

    function jsExprOrString(raw) {
      const s = String(raw ?? '').trim();
      if (s === '') return '""';
      if (/^-?\d+(\.\d+)?$/.test(s)) return s;
      if (s === 'true' || s === 'false' || s === 'null') return s;
      return JSON.stringify(String(raw ?? ''));
    }

    function jsConditionExpr(raw) {
      const s = String(raw ?? '').trim();
      if (!s) return 'true';
      if (s === 'true' || s === 'false') return s;
      if (/^[a-zA-Z0-9_$.\s=!<>+\-*/%&|()'"]+$/.test(s)) return s;
      return 'Boolean(' + JSON.stringify(s) + ')';
    }

    function getCurEventBlocks() {
      if (!currentProject) return [];
      currentProject.eventBlocks = currentProject.eventBlocks || {};
      if (!currentProject.eventBlocks[blkEventName]) currentProject.eventBlocks[blkEventName] = [];
      return currentProject.eventBlocks[blkEventName];
    }

    function collectProjectViews() {
      const views = [];
      const seen = new Set();
      function walk(list) {
        (list || []).forEach(n => {
          if (!n || !n.id || seen.has(n.id)) return;
          seen.add(n.id);
          views.push(n);
          if (n.children) walk(n.children);
        });
      }
      if (currentProject) {
        if (!currentProject.activeIsCustomView && typeof getActivePageObj === 'function') {
          const activePg = getActivePageObj();
          if (activePg && activePg.toolbar === true && activePg.toolbarNode) {
            walk(activePg.toolbarNode.children || []);
          }
        }
        walk(currentProject.tree || []);
      }
      return views;
    }

    function collectEventChoices() {
      const choices = SW_ACTIVITY_EVENTS.map(ev => ({
        id: ev.id,
        title: ev.title,
        hat: ev.hat,
        ar: ev.title,
        subtitle: ev.subtitle
      }));
      const dynComps = typeof getDynamicComponentEvents === 'function' ? getDynamicComponentEvents(currentProject) : [];
      dynComps.forEach(ev => choices.push({ id: ev.id, title: ev.title, hat: ev.hat, ar: ev.title, subtitle: ev.subtitle }));
      SW_COMPONENT_EVENTS.forEach(ev => choices.push({ id: ev.id, title: ev.title, hat: ev.hat, ar: ev.title, subtitle: ev.subtitle }));
      SW_DRAWER_EVENTS.forEach(ev => choices.push({ id: ev.id, title: ev.title, hat: ev.hat, ar: ev.title, subtitle: ev.subtitle }));
      (currentProject?.moreBlocks || []).forEach(mb => {
        choices.push({ id: 'moreblock:' + mb, title: mb, hat: `define ${mb}`, ar: mb, subtitle: 'Moreblock function' });
      });
      const inputTypes = ['edittext', 'textarea', 'searchview', 'seekbar'];
      const changeTypes = ['checkbox', 'switch', 'spinner', 'radiogroup', 'datepicker', 'timepicker'];
      collectProjectViews().forEach(v => {
        const label = v.name ? `${v.id} (${v.name})` : v.id;
        choices.push({ id: 'onClick:' + v.id, title: `when ${v.id} onClick`, ar: `عند النقر: ${label}`, subtitle: `View • click #${v.id}` });
        if (inputTypes.includes(v.type)) {
          choices.push({ id: 'onInput:' + v.id, title: `when ${v.id} onTextChanged`, ar: `عند الكتابة: ${label}`, subtitle: `View • input #${v.id}` });
        }
        if (changeTypes.includes(v.type)) {
          choices.push({ id: 'onChange:' + v.id, title: `when ${v.id} onCheckedChange`, ar: `عند التغيير: ${label}`, subtitle: `View • change #${v.id}` });
        }
      });
      return choices;
    }

    function countTotalProjectBlocks(proj = currentProject) {
      if (!proj || !proj.eventBlocks) return 0;
      return Object.values(proj.eventBlocks).reduce((sum, arr) => sum + (Array.isArray(arr) ? arr.length : 0), 0);
    }

    function updateBlocksTabBadge() {
      const badge = document.getElementById('blocksCountBadge');
      if (!badge || !currentProject) return;
      const totalBlocks = countTotalProjectBlocks(currentProject);
      const totalViews = collectProjectViews().length;
      if (totalBlocks > 0) {
        badge.textContent = String(totalBlocks);
        badge.style.display = 'inline-flex';
      } else if (totalViews > 0) {
        badge.textContent = `${totalViews}⚡`;
        badge.style.display = 'inline-flex';
      } else {
        badge.textContent = '';
        badge.style.display = 'none';
      }
    }

    function renderSlotMarkup(template, values, idx, isWorkspace) {
      let slotCounter = 0;
      return escapeHtml(template).replace(/%([sbnvlm])/g, (m, k) => {
        const slotIdx = slotCounter++;
        const defaultMap = { s: ' ', b: 'true', n: '0', v: 'view', l: 'list', m: 'var' };
        const rawVal = (values && values[slotIdx] !== undefined && values[slotIdx] !== '') ? String(values[slotIdx]) : defaultMap[k];
        const displayVal = rawVal.trim() === '' ? '\u00A0\u00A0' : rawVal;
        const cls = k === 'b'
          ? 'sws-bool'
          : k === 'n'
            ? 'sws-num'
            : (k === 'v' || k === 'l' || k === 'm')
              ? 'sws-drop'
              : 'sws-str';
        const suffix = (k === 'v' || k === 'l' || k === 'm') ? ' ▾' : '';
        if (isWorkspace && idx >= 0) {
          return `<span class="sws-slot ${cls} editable" onclick="event.stopPropagation(); editBlockSlot(${idx}, ${slotIdx}, '${k}')">${escapeHtml(displayVal)}${suffix}</span>`;
        }
        return `<span class="sws-slot ${cls}">${escapeHtml(displayVal)}${suffix}</span>`;
      });
    }

    function renderBlockPiece(blockOrText, color, idx, isWorkspace = false, extraClass = '') {
      const template = (typeof blockOrText === 'object') ? blockOrText.t : blockOrText;
      const values = (typeof blockOrText === 'object' && Array.isArray(blockOrText.values)) ? blockOrText.values : [];
      const isAsd = template === 'add source directly %s';
      const isEndCap = SW_CLOSE_C_BLOCKS.has(template);
      const isElseCap = SW_MID_C_BLOCKS.has(template);
      const isOpenC = SW_OPEN_C_BLOCKS.has(template);

      let bodyHtml;
      if (isEndCap) {
        bodyHtml = `<span class="swb-cap-lbl">${escapeHtml(template)}</span>`;
      } else if (isElseCap) {
        bodyHtml = `<span class="swb-cap-lbl">else</span>`;
      } else if (isAsd) {
        const preview = (values[0] || '').trim();
        const shortAsd = preview ? (preview.length > 28 ? preview.slice(0, 28) + '…' : preview) : 'JavaScript code';
        bodyHtml = isWorkspace && idx >= 0
          ? `<span class="swb-asd-tag">ASD</span> add source directly <span class="sws-slot sws-str editable" style="min-width:68px;" onclick="event.stopPropagation(); editBlockSlot(${idx}, 0, 's')">${escapeHtml(shortAsd)}</span>`
          : `<span class="swb-asd-tag">ASD</span> add source directly <span class="sws-slot sws-str" style="min-width:48px;">code</span>`;
      } else {
        bodyHtml = renderSlotMarkup(template, values, idx, isWorkspace);
      }

      const actions = (isWorkspace && idx >= 0)
        ? `<span class="swb-act-group" onclick="event.stopPropagation()">
            ${isOpenC || isElseCap ? `<button type="button" class="swb-mini-btn add-in" onclick="setBlockInsertAfter(${idx})" title="إضافة بلوك بالداخل">＋</button>` : ''}
            <button type="button" class="swb-mini-btn" onclick="moveBlock(${idx}, -1)" title="تحريك لأعلى">▲</button>
            <button type="button" class="swb-mini-btn" onclick="moveBlock(${idx}, 1)" title="تحريك لأسفل">▼</button>
            <button type="button" class="swb-mini-btn del" onclick="removeBlock(${idx})" title="حذف">✕</button>
          </span>`
        : '';

      const shapeCls = isOpenC
        ? 'swb-c-top'
        : isElseCap
          ? 'swb-c-mid'
          : isEndCap
            ? 'swb-c-end'
            : 'swb-stmt';

      const bgColor = isAsd ? '#546E7A' : color;
      return `<div class="swb-piece ${shapeCls} ${extraClass}" data-blk-idx="${idx}" style="--blk-bg:${bgColor};">${bodyHtml}${actions}</div>`;
    }

    function renderWorkspaceStackHtml(curBlocks) {
      if (!curBlocks || !curBlocks.length) {
        return '';
      }
      let html = '';
      let openSpines = 0;

      for (let i = 0; i < curBlocks.length; i++) {
        const b = curBlocks[i];
        const t = b.t;

        if (SW_MID_C_BLOCKS.has(t)) {
          if (openSpines > 0) {
            html += `</div>`; // إغلاق فرع if الداخلي
          }
          html += renderBlockPiece(b, b.c || '#E1A92A', i, true);
          html += `<div class="swb-c-inner" style="--spine-col:${b.c || '#E1A92A'};">`;
          if (blkInsertIdx === i + 1) {
            html += `<div class="swb-insert-marker">▼ الإدراج هنا داخل else</div>`;
          }
          continue;
        }

        if (SW_CLOSE_C_BLOCKS.has(t)) {
          if (openSpines > 0) {
            html += `</div>`; // إغلاق الحاوية الداخلية
            openSpines--;
          }
          html += renderBlockPiece(b, b.c || '#E1A92A', i, true);
          html += `</div>`; // إغلاق غلاف C
          if (blkInsertIdx === i + 1) {
            html += `<div class="swb-insert-marker">▼ الإدراج هنا</div>`;
          }
          continue;
        }

        if (SW_OPEN_C_BLOCKS.has(t)) {
          const col = b.c || '#E1A92A';
          html += `<div class="swb-c-wrapper" style="--spine-col:${col};">`;
          html += renderBlockPiece(b, col, i, true);
          html += `<div class="swb-c-inner" style="--spine-col:${col};">`;
          openSpines++;
          if (blkInsertIdx === i + 1) {
            html += `<div class="swb-insert-marker">▼ الإدراج هنا داخل البلوك</div>`;
          }
          continue;
        }

        html += renderBlockPiece(b, b.c || '#4A6CD4', i, true);
        if (blkInsertIdx === i + 1) {
          html += `<div class="swb-insert-marker">▼ الإدراج هنا</div>`;
        }
      }

      while (openSpines > 0) {
        html += `<div class="swb-c-unclosed-hint">… بلوك مفتوح</div></div></div>`;
        openSpines--;
      }
      return html;
    }

    function setBlockInsertAfter(idx) {
      blkInsertIdx = (blkInsertIdx === idx + 1) ? null : (idx + 1);
      renderBlocksTab();
      if (blkInsertIdx !== null) {
        showToast('اختر الآن أي بلوك من الأسفل لإدراجه داخل هذا البلوك ⬇');
      }
    }

    function renderBlocksTab() {
      const p = document.getElementById('panelBlocks');
      if (!p || !currentProject) return;
      currentProject.eventBlocks = currentProject.eventBlocks || {};
      currentProject.variables = currentProject.variables || [];
      currentProject.lists = currentProject.lists || [];
      ensureAddedEventsList(currentProject);

      if (blkViewMode === 'hub') {
        renderEventsHubScreen(p);
        return;
      }

      const projViews = collectProjectViews();
      const eventChoices = collectEventChoices();
      if (!eventChoices.some(x => x.id === blkEventName)) blkEventName = 'onCreate';
      const curChoice = eventChoices.find(x => x.id === blkEventName) || eventChoices[0];
      const curBlocks = getCurEventBlocks();
      const c = BLK_CATS[blkCat] || BLK_CATS[0];
      const q = blkSearch.trim().toLowerCase();
      const filteredBlocks = q
        ? BLK_CATS.flatMap((cat, ci) => filterBlocksForProjectWidgets(ci, cat[2], projViews).filter(t => t.toLowerCase().includes(q)).map(t => ({ t, color: cat[1], ci })))
        : filterBlocksForProjectWidgets(blkCat, c[2], projViews).map(t => ({ t, color: c[1], ci: blkCat }));

      const renderedWorkspace = renderWorkspaceStackHtml(curBlocks);
      const hatLabel = curChoice.hat || curChoice.title || 'On activity create';
      const showViewsList = projViews.length > 0;
      const showAnyWorkspaceHat = projViews.length > 0 || curBlocks.length > 0;

      p.innerHTML = `<style>
        .swb-root{display:flex;flex-direction:column;flex:1;height:100%;background:#F8FBF8;color:#1F2937;position:relative;overflow:hidden;direction:ltr;font-family:'Roboto','Segoe UI',sans-serif}
        .swb-header{min-height:54px;background:#F7FAF6;color:#1F2937;display:flex;align-items:center;justify-content:space-between;padding:4px 8px;border-bottom:1px solid #E5ECE6;flex-shrink:0;gap:6px;z-index:10}
        .swb-hdr-btn{background:transparent;border:none;color:#2E3833;width:38px;height:38px;border-radius:50%;display:inline-flex;align-items:center;justify-content:center;cursor:pointer;padding:0}
        .swb-hdr-btn:active{background:rgba(0,0,0,0.08)}
        .swb-hdr-btn:disabled{opacity:0.32;pointer-events:none}
        .swb-ev-trigger{display:flex;flex-direction:column;line-height:1.18;min-width:0;flex:1;cursor:pointer;padding:4px 6px;border-radius:8px}
        .swb-ev-trigger:active{background:rgba(0,0,0,0.06)}
        .swb-ev-main{font-size:1.05rem;font-weight:500;color:#111827;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
        .swb-ev-sub{font-size:0.78rem;color:#4B5952;margin-top:1px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}

        /* مساحة العمل البيضاء النظيفة المطابقة لـ Sketchware Pro */
        .swb-workspace{
          flex:1;overflow:auto;padding:12px 12px 96px;position:relative;
          background-color:#F8FBF8;color:#1e293b;
        }
        .swb-workspace.drop-hot{outline:2.5px dashed #3478D6;outline-offset:-6px;background-color:#EFF7F2}
        .swb-stack{display:flex;flex-direction:column;align-items:flex-start;position:relative}
        .swb-blank-hint{margin:auto;text-align:center;color:#7C8B82;font-size:0.84rem;padding:48px 20px;direction:rtl;line-height:1.65;user-select:none}

        /* بلوك الحدث العلوي (Hat Block) الذهبي المطابق تماماً لصورة Sketchware Pro */
        .swb-hat{
          position:relative;display:inline-flex;align-items:center;gap:6px;
          background:#BA9137;color:#ffffff;font-size:12.5px;font-weight:700;
          padding:11px 14px 8px 12px;min-height:38px;
          border-radius:28px 28px 4px 4px;
          box-shadow:inset 0 1.5px 0 rgba(255,255,255,0.28), inset 0 -2px 0 rgba(0,0,0,0.22), 0 1px 3px rgba(0,0,0,0.16);
          margin-bottom:0;z-index:2;
        }
        .swb-hat::after{
          content:"";position:absolute;bottom:-5px;left:16px;width:18px;height:6px;
          background:#BA9137;border-radius:0 0 4px 4px;
          box-shadow:inset 0 -2px 0 rgba(0,0,0,0.22);z-index:4;
        }

        /* البلوكات المترابطة بأسلوب سكتشوير (Jigsaw Interlocking) */
        .swb-piece{
          position:relative;background:var(--blk-bg,#4A6CD4);color:#fff;
          font-size:12px;font-weight:700;letter-spacing:0.1px;
          padding:7px 11px 7px 10px;min-height:35px;
          border-radius:4px;display:inline-flex;align-items:center;gap:5px;flex-wrap:wrap;
          width:max-content;max-width:100%;cursor:grab;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;
          box-shadow:inset 0 1px 0 rgba(255,255,255,0.3), inset 0 -2px 0 rgba(0,0,0,0.22), 0 1px 2px rgba(0,0,0,0.14);
          margin:0;z-index:1;touch-action:pan-y;
        }
        .swb-piece.swb-hold-ready{transform:scale(1.03);box-shadow:0 4px 12px rgba(0,0,0,0.28)}
        .swb-piece::before{
          content:"";position:absolute;top:0;left:16px;width:18px;height:5px;
          background:rgba(0,0,0,0.16);border-radius:0 0 4px 4px;pointer-events:none;
        }
        .swb-piece::after{
          content:"";position:absolute;bottom:-5px;left:16px;width:18px;height:6px;
          background:var(--blk-bg,#4A6CD4);border-radius:0 0 4px 4px;
          box-shadow:inset 0 -2px 0 rgba(0,0,0,0.22);z-index:5;pointer-events:none;
        }
        .swb-piece.tray-blk{margin-bottom:7px}

        .swb-c-wrapper{display:flex;flex-direction:column;align-items:flex-start;margin:0;position:relative}
        .swb-c-top{border-bottom-left-radius:0 !important}
        .swb-c-top::after{left:30px !important}
        .swb-c-mid{border-top-left-radius:0 !important;border-bottom-left-radius:0 !important;min-width:110px}
        .swb-c-mid::before{left:30px !important}
        .swb-c-mid::after{left:30px !important}
        .swb-c-end{border-top-left-radius:0 !important;min-width:110px;min-height:28px;padding:4px 10px}
        .swb-c-end::before{left:30px !important}
        .swb-c-inner{
          border-left:14px solid var(--spine-col,#E1A92A);
          padding-left:0;min-height:24px;min-width:96px;
          display:flex;flex-direction:column;align-items:flex-start;
          position:relative;box-shadow:inset 1px 0 0 rgba(0,0,0,0.14);
        }
        .swb-c-unclosed-hint{font-size:10px;color:#94a3b8;padding:4px 8px;font-style:italic}
        .swb-cap-lbl{font-size:11px;font-weight:700;opacity:0.95}
        .swb-asd-tag{background:#263238;color:#80cbc4;font-size:9px;font-weight:800;padding:2px 5px;border-radius:3px;letter-spacing:0.5px}

        .sws-slot{display:inline-flex;align-items:center;justify-content:center;font-size:11px;font-weight:700;line-height:1.25;min-height:20px;vertical-align:middle}
        .sws-slot.editable{cursor:pointer}
        .sws-str{background:#ffffff;color:#111827;border-radius:2px;padding:2px 7px;min-width:26px;box-shadow:inset 0 1px 2px rgba(0,0,0,0.24)}
        .sws-num{background:#ffffff;color:#0f172a;border-radius:999px;padding:2px 9px;min-width:26px;box-shadow:inset 0 1px 2px rgba(0,0,0,0.24)}
        .sws-bool{
          background:#ffffff;color:#1e293b;padding:2px 12px;min-width:44px;
          clip-path:polygon(7px 0, calc(100% - 7px) 0, 100% 50%, calc(100% - 7px) 100%, 7px 100%, 0 50%);
        }
        .sws-drop{
          background:rgba(0,0,0,0.22);color:#ffffff;border:1px solid rgba(255,255,255,0.34);
          border-radius:3px;padding:2px 7px;min-width:34px;
        }
        .swb-var-pill{
          display:inline-flex;align-items:center;gap:5px;padding:5px 12px;border-radius:999px;
          color:#fff;font-size:11.5px;font-weight:700;cursor:pointer;width:max-content;
          box-shadow:inset 0 1px 0 rgba(255,255,255,0.35), 0 1px 3px rgba(0,0,0,0.2);
        }

        .swb-act-group{display:inline-flex;align-items:center;gap:2px;margin-left:6px}
        .swb-mini-btn{background:rgba(0,0,0,0.28);color:#fff;border:none;border-radius:3px;padding:2px 6px;font-size:10px;cursor:pointer;line-height:1.2}
        .swb-mini-btn.add-in{background:rgba(16,185,129,0.85)}
        .swb-mini-btn.del{background:rgba(220,38,38,0.88)}
        .swb-insert-marker{
          background:#0284c7;color:#fff;font-size:10.5px;font-weight:700;
          padding:3px 10px;border-radius:999px;margin:4px 0 2px 10px;direction:rtl;
        }

        /* زر البلوكات المربع الدائري الأخضر النعناعي المطابق لـ Sketchware Pro */
        .swb-fab{
          position:absolute;right:16px;bottom:${blkTrayOpen ? 'calc(44% + 14px)' : '18px'};
          width:56px;height:56px;border-radius:16px;background:#B8E8CC;color:#183D2B;border:none;
          display:flex;align-items:center;justify-content:center;
          box-shadow:0 3px 10px rgba(0,0,0,0.16);cursor:pointer;z-index:25;
        }
        .swb-fab:active{transform:scale(0.94)}

        /* الدرج السفلي بالنعناعي الفاتح المطابق لصورة Sketchware Pro */
        .swb-tray{
          height:44%;min-height:240px;background:#EBF1EC;color:#1F2937;
          border-top:1px solid #D9E2DB;display:${blkTrayOpen ? 'flex' : 'none'};flex-shrink:0;
        }
        .swb-tray-left{
          flex:1;overflow-y:auto;padding:10px 10px 24px;display:flex;flex-direction:column;gap:6px;
          background:#EBF1EC;-webkit-overflow-scrolling:touch;
        }
        .swb-sw-btn{
          background:#DCE2DD;border:none;color:#24302A;
          padding:11px 14px;border-radius:999px;font-size:0.8rem;font-weight:600;
          text-align:center;cursor:pointer;width:100%;
        }
        .swb-sw-btn:active{background:#CCD5CE}
        .swb-sec-pill{
          background:#0F1412;color:#ffffff;font-size:0.78rem;padding:5px 14px;border-radius:999px;
          margin:8px 0 2px;width:92%;max-width:250px;font-weight:500;letter-spacing:0.1px;
        }
        .swb-view-chip{
          background:#3478D6;color:#ffffff;font-size:0.75rem;font-weight:600;padding:5px 8px;
          border-radius:2px;display:inline-flex;align-items:center;gap:4px;width:max-content;max-width:100%;cursor:pointer;
          box-shadow:inset 0 -2px 0 rgba(0,0,0,0.18);border-left:2px solid rgba(255,255,255,0.35);
          overflow:hidden;text-overflow:ellipsis;white-space:nowrap;
        }
        .swb-tray-right{
          width:116px;overflow-y:auto;background:#EBF1EC;display:flex;flex-direction:column;
          padding:4px 0 12px;-webkit-overflow-scrolling:touch;
        }
        .swb-search-box{padding:4px 8px 6px}
        .swb-search-box input{
          width:100%;background:transparent;border:none;border-bottom:1px solid #CFD9D1;
          padding:5px 2px;color:#1F2937;font-size:0.86rem;outline:none;
        }
        .swb-search-box input::placeholder{color:#5A6961}
        .swb-cat-item{
          padding:7px 8px 7px 10px;font-size:0.88rem;border-left:4px solid;cursor:pointer;
          white-space:nowrap;font-weight:400;margin:2px 0;border-radius:2px 0 0 2px;
        }
      </style>
      <div class="swb-root">
        <div class="swb-header">
          <button type="button" class="swb-hdr-btn" onclick="blkViewMode='hub'; renderBlocksTab();" title="رجوع للأحداث">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/></svg>
          </button>
          <div class="swb-ev-trigger" onclick="openBlocksEventPickerModal()">
            <span class="swb-ev-main">${escapeHtml(curChoice.title)}</span>
            <span class="swb-ev-sub">${escapeHtml(curChoice.subtitle)}</span>
          </div>
          <div style="display:flex;align-items:center;gap:2px;flex-shrink:0;">
            ${blkInsertIdx !== null ? `<button type="button" class="swb-hdr-btn" onclick="blkInsertIdx=null; renderBlocksTab();" title="إلغاء الإدراج بالداخل">✖</button>` : ''}
            <button type="button" class="swb-hdr-btn" onclick="showBlocksCodeModal()" title="عرض الكود">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/></svg>
            </button>
            <button type="button" class="swb-hdr-btn" onclick="undoBlock()" ${curBlocks.length ? '' : 'disabled'} title="تراجع">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 14L4 9l5-5"/><path d="M20 20v-7a4 4 0 0 0-4-4H4"/></svg>
            </button>
            <button type="button" class="swb-hdr-btn" onclick="redoBlock()" ${blkRedoStack.length ? '' : 'disabled'} title="إعادة">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 14l5-5-5-5"/><path d="M4 20v-7a4 4 0 0 1 4-4h12"/></svg>
            </button>
            <button type="button" class="swb-hdr-btn" onclick="clearEventBlocks()" title="مسح بلوكات الحدث">
              <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/></svg>
            </button>
          </div>
        </div>

        <div class="swb-workspace" id="swBlocksWorkspace">
          ${showAnyWorkspaceHat ? `
            <div class="swb-stack">
              <div class="swb-hat"><span>${escapeHtml(hatLabel)}</span></div>
              ${renderedWorkspace}
            </div>
          ` : `
            <div class="swb-blank-hint">
              صفحة البلوكات فارغة حالياً<br>
              <span style="font-size:0.75rem;opacity:0.8;">أضف أي عنصر في واجهة التصميم ليظهر البلوك الخاص به هنا تلقائياً</span>
            </div>
          `}
        </div>

        <button type="button" class="swb-fab" onclick="blkTrayOpen=!blkTrayOpen; renderBlocksTab();" title="مكتبة البلوكات">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor"><path d="M20.5 11H19V7c0-1.1-.9-2-2-2h-4V3.5a2.5 2.5 0 0 0-5 0V5H4c-1.1 0-1.99.9-1.99 2v3.8H3.5c1.49 0 2.7 1.21 2.7 2.7s-1.21 2.7-2.7 2.7H2V20c0 1.1.9 2 2 2h3.8v-1.5c0-1.49 1.21-2.7 2.7-2.7s2.7 1.21 2.7 2.7V22H17c1.1 0 2-.9 2-2v-4h1.5a2.5 2.5 0 0 0 0-5z"/></svg>
        </button>

        <div class="swb-tray">
          <div class="swb-tray-left" id="swbTrayLeftScroll">
            ${blkCat === 0 && !q ? `
              <div style="display:flex;flex-direction:column;gap:8px;margin-bottom:8px;">
                <button type="button" class="swb-sw-btn" onclick="addSwVariable(false)">Add variable</button>
                <button type="button" class="swb-sw-btn" onclick="addSwVariable(true)">Add custom variable</button>
                <button type="button" class="swb-sw-btn" onclick="removeSwVariable()">Remove variable</button>
              </div>
              ${currentProject.variables.length ? `<div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:4px;">
                ${currentProject.variables.map(v => `<div class="swb-var-pill" style="background:#D9822B;" onclick="addBlock(0, 'set %m to %s', ['${escapeJs(sanitizeVarName(v))}',''])">${escapeHtml(v)}</div>`).join('')}
              </div>` : ''}
            ` : ''}

            ${blkCat === 1 && !q ? `
              <div style="display:flex;flex-direction:column;gap:8px;margin-bottom:8px;">
                <button type="button" class="swb-sw-btn" onclick="addSwList()">Add list</button>
                <button type="button" class="swb-sw-btn" onclick="removeSwList()">Remove list</button>
              </div>
              ${currentProject.lists.length ? `<div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:4px;">
                ${currentProject.lists.map(l => `<div class="swb-var-pill" style="background:#B85D19;" onclick="addBlock(1, 'add %s to %l', ['item','${escapeJs(sanitizeVarName(l))}'])">${escapeHtml(l)}</div>`).join('')}
              </div>` : ''}
            ` : ''}

            <div class="swb-sec-pill">${q ? `Search (${filteredBlocks.length})` : 'Blocks'}</div>
            ${filteredBlocks.length
              ? filteredBlocks.map(item => {
                  const piece = renderBlockPiece(item.t, item.color, -1, false, 'tray-blk');
                  return `<div class="swb-tray-draggable" data-ci="${item.ci}" data-tpl="${escapeAttr(item.t)}" data-col="${escapeAttr(item.color)}">${piece}</div>`;
                }).join('')
              : (blkCat === 6 && !showViewsList ? `<div style="font-size:0.74rem;color:#64748b;padding:6px 4px;direction:rtl;">أضف عنصراً في التصميم لتظهر بلوكات العرض الخاصة به</div>` : '')}

            ${showViewsList ? `
              <div class="swb-sec-pill">Views</div>
              <div style="display:flex;flex-direction:column;gap:6px;margin-top:4px;">
                ${projViews.map(v => `<div class="swb-view-chip" onclick="selectViewQuickBlock('${escapeJs(v.id)}')"><span>${escapeHtml(getSwViewClassLabel(v))} : binding.${escapeHtml(v.id)}</span></div>`).join('')}
              </div>
            ` : ''}
          </div>

          <div class="swb-tray-right">
            <div class="swb-search-box">
              <input placeholder="Search..." value="${escapeAttr(blkSearch)}" oninput="blkSearch=this.value; renderBlocksTab();">
            </div>
            ${BLK_CATS.map((x, i) => `<div class="swb-cat-item" style="border-left-color:${x[1]};background:${i === blkCat && !q ? x[1] : 'transparent'};color:${i === blkCat && !q ? '#ffffff' : '#1F2937'};" onclick="blkSearch=''; blkCat=${i}; renderBlocksTab()">${x[0]}</div>`).join('')}
          </div>
        </div>
      </div>`;

      bindBlockTrayInteractions();
      updateBlocksTabBadge();
    }

    function bindBlockTrayInteractions() {
      const ws = document.getElementById('swBlocksWorkspace');
      const trayScroll = document.getElementById('swbTrayLeftScroll');
      let cancelActiveHold = null;

      if (trayScroll) {
        trayScroll.addEventListener('scroll', () => {
          if (typeof cancelActiveHold === 'function') cancelActiveHold();
        }, { passive: true });
      }

      document.querySelectorAll('.swb-tray-draggable').forEach(wrap => {
        const ci = Number(wrap.dataset.ci || 0);
        const tpl = wrap.dataset.tpl || '';
        const col = wrap.dataset.col || '#4A6CD4';
        const pieceEl = wrap.querySelector('.swb-piece');
        let sx = 0, sy = 0, dragging = false, moved = false, holdTimer = null, ghost = null;

        function cleanupBlockDrag() {
          clearTimeout(holdTimer);
          holdTimer = null;
          dragging = false;
          moved = false;
          if (pieceEl) pieceEl.classList.remove('swb-hold-ready');
          if (ghost) { ghost.remove(); ghost = null; }
          document.querySelectorAll('.touch-ghost').forEach(g => g.remove());
          if (ws) ws.classList.remove('drop-hot');
          if (cancelActiveHold === cancelPendingOnly) cancelActiveHold = null;
        }

        function cancelPendingOnly() {
          if (!dragging && holdTimer) {
            clearTimeout(holdTimer);
            holdTimer = null;
            moved = true;
          }
        }

        function activateLongPressDrag(x, y) {
          if (dragging) return;
          document.querySelectorAll('.touch-ghost').forEach(g => g.remove());
          dragging = true;
          window._activeDragCleanup = cleanupBlockDrag;
          if (pieceEl) pieceEl.classList.add('swb-hold-ready');
          try { navigator.vibrate?.(18); } catch (_) {}
          ghost = document.createElement('div');
          ghost.className = 'touch-ghost';
          ghost.style.background = col;
          ghost.style.color = '#fff';
          ghost.style.borderColor = 'rgba(255,255,255,0.35)';
          ghost.textContent = tpl.replace(/%[sbnvlm]/g, '[ ]');
          ghost.style.left = x + 'px';
          ghost.style.top = y + 'px';
          document.body.appendChild(ghost);
        }

        wrap.addEventListener('contextmenu', e => {
          e.preventDefault();
          e.stopPropagation();
        });

        wrap.addEventListener('touchstart', e => {
          if (e.touches.length !== 1) return;
          const t = e.touches[0];
          sx = t.clientX; sy = t.clientY;
          dragging = false; moved = false;
          clearTimeout(holdTimer);
          cancelActiveHold = cancelPendingOnly;
          holdTimer = setTimeout(() => {
            if (!moved) activateLongPressDrag(sx, sy);
          }, 320);
        }, { passive: true });

        wrap.addEventListener('touchmove', e => {
          const t = e.touches[0];
          const dx = t.clientX - sx, dy = t.clientY - sy;
          if (!dragging) {
            if (Math.abs(dx) > 8 || Math.abs(dy) > 8) {
              moved = true;
              clearTimeout(holdTimer);
              holdTimer = null;
            }
            return;
          }
          e.preventDefault();
          if (ghost) {
            ghost.style.left = t.clientX + 'px';
            ghost.style.top = t.clientY + 'px';
          }
          if (ws) {
            const r = ws.getBoundingClientRect();
            ws.classList.toggle('drop-hot', t.clientX >= r.left && t.clientX <= r.right && t.clientY >= r.top && t.clientY <= r.bottom);
          }
        }, { passive: false });

        wrap.addEventListener('touchend', e => {
          const wasDragging = dragging;
          const wasMoved = moved;
          const t = e.changedTouches[0];
          let droppedInWs = false;
          if (wasDragging && ws && t) {
            const r = ws.getBoundingClientRect();
            droppedInWs = t.clientX >= r.left && t.clientX <= r.right && t.clientY >= r.top && t.clientY <= r.bottom;
          }
          cleanupBlockDrag();
          window._activeDragCleanup = null;
          if (wasDragging) {
            if (droppedInWs) addBlock(ci, tpl);
          } else if (!wasMoved) {
            showToast('اضغط مطولاً على البلوك ثم اسحبه للأعلى ✋');
          }
        });

        wrap.addEventListener('touchcancel', () => {
          cleanupBlockDrag();
          window._activeDragCleanup = null;
        });

        // دعم الضغط المطول بالماوس أيضاً
        wrap.addEventListener('mousedown', e => {
          if (e.button !== 0) return;
          sx = e.clientX; sy = e.clientY;
          dragging = false; moved = false;
          clearTimeout(holdTimer);
          holdTimer = setTimeout(() => {
            if (!moved) activateLongPressDrag(sx, sy);
          }, 320);
          const onMove = (me) => {
            const dx = me.clientX - sx, dy = me.clientY - sy;
            if (!dragging) {
              if (Math.abs(dx) > 8 || Math.abs(dy) > 8) { moved = true; clearTimeout(holdTimer); holdTimer = null; }
              return;
            }
            me.preventDefault();
            if (ghost) { ghost.style.left = me.clientX + 'px'; ghost.style.top = me.clientY + 'px'; }
            if (ws) {
              const r = ws.getBoundingClientRect();
              ws.classList.toggle('drop-hot', me.clientX >= r.left && me.clientX <= r.right && me.clientY >= r.top && me.clientY <= r.bottom);
            }
          };
          const onUp = (ue) => {
            document.removeEventListener('mousemove', onMove);
            document.removeEventListener('mouseup', onUp);
            const wasDragging = dragging;
            let droppedInWs = false;
            if (wasDragging && ws) {
              const r = ws.getBoundingClientRect();
              droppedInWs = ue.clientX >= r.left && ue.clientX <= r.right && ue.clientY >= r.top && ue.clientY <= r.bottom;
            }
            cleanupBlockDrag();
            window._activeDragCleanup = null;
            if (wasDragging && droppedInWs) addBlock(ci, tpl);
          };
          document.addEventListener('mousemove', onMove);
          document.addEventListener('mouseup', onUp);
        });
      });
    }

    function selectViewQuickBlock(viewId) {
      openModal(`View: ${viewId}`, `
        <div style="display:flex;flex-direction:column;gap:8px;">
          <button class="sw-btn primary" onclick="closeModal(); ensureAddedEventsList(currentProject); if(!currentProject.addedEvents.includes('onClick:${escapeJs(viewId)}')) currentProject.addedEvents.push('onClick:${escapeJs(viewId)}'); blkHubCategory='view'; blkViewMode='editor'; blkEventName='onClick:${escapeJs(viewId)}'; blkInsertIdx=null; autoSaveCurrent(); renderBlocksTab(); showToast('when ${escapeJs(viewId)} onClick ⚡')">⚡ when ${escapeHtml(viewId)} onClick</button>
          <button class="sw-btn" onclick="closeModal(); addBlock(6, '%v setText %s', ['${escapeJs(viewId)}', 'نص جديد'])">📝 ${escapeHtml(viewId)} setText</button>
          <button class="sw-btn" onclick="closeModal(); addBlock(6, '%v toggleVisibility', ['${escapeJs(viewId)}'])">👁️ ${escapeHtml(viewId)} toggleVisibility</button>
          <button class="sw-btn" onclick="closeModal(); addBlock(6, '%v setBackgroundColor %s', ['${escapeJs(viewId)}', '#2563eb'])">🎨 ${escapeHtml(viewId)} setBackgroundColor</button>
        </div>
      `);
    }

    function getAllowedViewFilterForBlock(tpl) {
      const t = String(tpl || '').trim();
      const tl = t.toLowerCase();
      if (tl.startsWith('webview ')) {
        return { label: 'WebView', match: v => v.type === 'webview' };
      }
      if (tl.startsWith('adview ') || tl.includes('ad unit')) {
        return { label: 'AdView', match: v => String(v.type || '').startsWith('ad_') };
      }
      if (tl.includes('setimage') || tl.startsWith('set image of')) {
        return { label: 'ImageView', match: v => v.type === 'imageview' || v.type === 'avatar' };
      }
      if (tl.includes('setvideo') || tl.startsWith('set video of')) {
        return { label: 'VideoView', match: v => v.type === 'video' };
      }
      if (tl.includes('setaudio') || tl.startsWith('set audio of')) {
        return { label: 'AudioPlayer', match: v => v.type === 'audio' };
      }
      if (tl.includes('playmedia') || tl.includes('pausemedia') || tl.startsWith('play media') || tl.startsWith('pause media')) {
        return { label: 'Video / Audio', match: v => v.type === 'video' || v.type === 'audio' };
      }
      if (tl.startsWith('show %l in ') || tl.startsWith('show list %l in ')) {
        return { label: 'List / Grid / Spinner', match: v => ['listview', 'gridview', 'recyclerview', 'spinner', 'textview', 'linear_v'].includes(v.type) };
      }
      if (tl.includes('requestfocus') || tl.startsWith('focus view')) {
        return { label: 'Input / Focusable View', match: v => ['edittext', 'textarea', 'autocomplete', 'searchview', 'button', 'outline_btn', 'checkbox', 'switch', 'radiobutton', 'spinner'].includes(v.type) };
      }
      if (tl.includes('settext') || tl.includes('appendtext') || tl.includes('append text') ||
          tl.includes('sethtml') || tl.includes('settextcolor') || tl.includes('settextsize') ||
          tl.startsWith('get text of') || tl.includes('into %v')) {
        return {
          label: 'Text / Display View',
          match: v => !['webview', 'video', 'audio', 'imageview', 'avatar', 'spacer', 'divider', 'mapview', 'youtube'].includes(v.type) && !String(v.type || '').startsWith('ad_')
        };
      }
      return { label: 'View', match: () => true };
    }

    function filterViewsForBlock(tpl, projViews) {
      const rule = getAllowedViewFilterForBlock(tpl);
      const matched = (projViews || []).filter(rule.match);
      return { rule, matched };
    }

    function buildDefaultSlots(t, presetValues, projViews) {
      const slots = [];
      const matches = t.match(/%([sbnvlm])/g) || [];
      const firstVar = (currentProject && currentProject.variables && currentProject.variables[0]) || 'myVar';
      const firstList = (currentProject && currentProject.lists && currentProject.lists[0]) || 'myList';
      const { matched: filteredViews } = filterViewsForBlock(t, projViews);
      matches.forEach((m, idx) => {
        if (presetValues && presetValues[idx] !== undefined) {
          slots.push(presetValues[idx]);
          return;
        }
        const k = m.charAt(1);
        if (k === 'v') slots.push(filteredViews[0] ? filteredViews[0].id : (projViews[0] ? projViews[0].id : 'view1'));
        else if (k === 'm') slots.push(firstVar);
        else if (k === 'l') slots.push(firstList);
        else if (k === 'n') slots.push(t.includes('ms') ? '1000' : (t.includes('repeat') ? '5' : '1'));
        else if (k === 'b') slots.push('true');
        else if (t === 'add source directly %s') slots.push('// اكتب كود JavaScript هنا');
        else if (t.toLowerCase().includes('loadurl') || t.toLowerCase().includes('load url') || t.toLowerCase().includes('openurl')) slots.push('https://example.com');
        else if (t.toLowerCase().includes('loadhtml') || t.toLowerCase().includes('load html')) slots.push('<h1>Hello SketchWeb</h1>');
        else if (t.toLowerCase().includes('loadasset') || t.toLowerCase().includes('load asset')) {
          const firstHtml = ((currentProject && currentProject.files) || []).find(f => /\.html?$/i.test(f.name));
          slots.push(firstHtml ? firstHtml.name : 'index.html');
        }
        else if (idx === 0 && t.startsWith('Component %s ')) {
          const comps = Array.isArray(currentProject?.components) ? currentProject.components : [];
          let reqType = '';
          if (t.includes('openPage')) reqType = 'intent';
          else if (t.includes('timer')) reqType = 'timer';
          else if (t.includes('dialog')) reqType = 'dialog';
          else if (t.includes('progress')) reqType = 'progressdialog';
          else if (t.includes('datePicker')) reqType = 'datepickerdialog';
          else if (t.includes('timePicker')) reqType = 'timepickerdialog';
          else if (t.includes('filePicker')) reqType = 'filepicker';
          else if (t.includes('request')) reqType = 'requestnetwork';
          else if (t.includes('beep')) reqType = 'soundpool';
          else if (t.includes('animate')) reqType = 'objectanimator';
          else if (t.includes('asyncTask')) reqType = 'asynctask';
          const hit = comps.find(c => c && c.type === reqType);
          slots.push(hit ? hit.name : (comps[0]?.name || reqType || 'comp1'));
        }
        else slots.push(idx === 0 && (t.startsWith('set ') || t.startsWith('calc ') || t.startsWith('check ') || t.startsWith('logic ')) ? firstVar : 'hello');
      });
      return slots;
    }

    function addBlock(ci, t, presetValues = null) {
      const cur = getCurEventBlocks();
      let openIf = 0, openLoop = 0, openTimer = 0;
      for (const b of cur) {
        if (b.t === 'if %b then') openIf++;
        else if (b.t === 'end if') openIf = Math.max(0, openIf - 1);
        else if (b.t === 'repeat %n' || b.t === 'while %b' || b.t === 'forever') openLoop++;
        else if (b.t === 'end repeat') openLoop = Math.max(0, openLoop - 1);
        else if (b.t === 'every %n ms do') openTimer++;
        else if (b.t === 'end timer') openTimer = Math.max(0, openTimer - 1);
      }
      if ((t === 'else' || t === 'end if') && openIf === 0) return showToast('⚠️ يجب وضع بلوك (if) أولاً!');
      if (t === 'end repeat' && openLoop === 0) return showToast('⚠️ يجب وضع بلوك (repeat / while / forever) أولاً!');
      if (t === 'end timer' && openTimer === 0) return showToast('⚠️ يجب وضع بلوك (every ms do) أولاً!');
      if (t === 'break' && openLoop === 0) return showToast('⚠️ بلوك (break) يُستخدم داخل الحلقات فقط!');

      const projViews = collectProjectViews();
      if (t.includes('%v')) {
        if (!projViews.length) return showToast('⚠️ اسحب عنصراً إلى شاشة التصميم أولاً!');
        const { rule, matched } = filterViewsForBlock(t, projViews);
        if (!matched.length) return showToast(`⚠️ أضف عنصر ${rule.label} في شاشة التصميم أولاً!`);
      }

      const col = BLK_CATS[ci] ? BLK_CATS[ci][1] : '#EE7D16';
      const mk = (tpl, vals = null) => ({
        id: 'blk_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
        t: tpl,
        c: col,
        values: buildDefaultSlots(tpl, vals, projViews)
      });

      // بناء بلوكات C-Shaped تلقائياً مع الغطاء السفلي تماماً مثل Sketchware Pro
      const toInsert = [];
      let autoCursorOffset = null;
      if (t === 'if %b then else') {
        toInsert.push(mk('if %b then', presetValues), mk('else', []), mk('end if', []));
        autoCursorOffset = 1;
      } else if (t === 'if %b then') {
        toInsert.push(mk('if %b then', presetValues), mk('end if', []));
        autoCursorOffset = 1;
      } else if (t === 'repeat %n' || t === 'while %b' || t === 'forever') {
        toInsert.push(mk(t, presetValues), mk('end repeat', []));
        autoCursorOffset = 1;
      } else if (t === 'every %n ms do') {
        toInsert.push(mk(t, presetValues), mk('end timer', []));
        autoCursorOffset = 1;
      } else {
        toInsert.push(mk(t, presetValues));
      }

      const insertAt = (blkInsertIdx !== null && blkInsertIdx >= 0 && blkInsertIdx <= cur.length)
        ? blkInsertIdx
        : cur.length;

      cur.splice(insertAt, 0, ...toInsert);
      if (autoCursorOffset !== null) {
        blkInsertIdx = insertAt + autoCursorOffset;
      } else if (blkInsertIdx !== null) {
        blkInsertIdx = insertAt + toInsert.length;
      }

      ensureAddedEventsList(currentProject);
      if (blkEventName && !currentProject.addedEvents.includes(blkEventName)) {
        currentProject.addedEvents.push(blkEventName);
      }
      syncBlocksToCodeFiles(currentProject);
      autoSaveCurrent();
      renderBlocksTab();
      showToast('تم تركيب البلوك وتحديث script.js ✅');
    }

    function removeBlock(i) {
      const cur = getCurEventBlocks();
      const target = cur[i];
      if (!target) return;
      cur.splice(i, 1);
      if (blkInsertIdx !== null && blkInsertIdx > cur.length) blkInsertIdx = null;
      syncBlocksToCodeFiles(currentProject);
      autoSaveCurrent();
      renderBlocksTab();
    }

    function moveBlock(i, dir) {
      const cur = getCurEventBlocks();
      const t = i + dir;
      if (t < 0 || t >= cur.length) return;
      [cur[i], cur[t]] = [cur[t], cur[i]];
      syncBlocksToCodeFiles(currentProject);
      autoSaveCurrent();
      renderBlocksTab();
    }

    function undoBlock() {
      const cur = getCurEventBlocks();
      if (!cur.length) return showToast('لا توجد بلوكات للتراجع عنها');
      const popped = cur.pop();
      if (popped) blkRedoStack.push(popped);
      if (blkInsertIdx !== null && blkInsertIdx > cur.length) blkInsertIdx = null;
      syncBlocksToCodeFiles(currentProject);
      autoSaveCurrent();
      renderBlocksTab();
    }

    function redoBlock() {
      if (!blkRedoStack.length) return;
      const cur = getCurEventBlocks();
      cur.push(blkRedoStack.pop());
      syncBlocksToCodeFiles(currentProject);
      autoSaveCurrent();
      renderBlocksTab();
    }

    function clearEventBlocks() {
      swConfirm('مسح جميع بلوكات هذا الحدث؟', () => {
        getCurEventBlocks().length = 0;
        blkInsertIdx = null;
        syncBlocksToCodeFiles(currentProject);
        autoSaveCurrent();
        renderBlocksTab();
      }, 'مسح');
    }

    function editBlockSlot(blockIdx, slotIdx, slotType) {
      const blk = getCurEventBlocks()[blockIdx];
      if (!blk) return;
      blk.values = blk.values || [];
      const curVal = blk.values[slotIdx] || '';

      if (slotType === 'v') {
        const allViews = collectProjectViews();
        const { rule, matched } = filterViewsForBlock(blk.t, allViews);
        const listHtml = matched.length
          ? matched.map(v => `<div class="sw-menu-row" style="background:var(--sw-surface-2);border:1px solid var(--sw-border);border-radius:8px;padding:8px 10px;" onclick="saveBlockSlotVal(${blockIdx}, ${slotIdx}, '${escapeJs(v.id)}')"><div class="sw-menu-txt"><strong>${escapeHtml(v.id)}</strong><span>${escapeHtml(v.type)}${v.name ? ' • ' + escapeHtml(v.name) : ''}</span></div></div>`).join('')
          : `<div style="padding:14px;text-align:center;color:var(--sw-muted);font-size:0.82rem;border:1px dashed var(--sw-border);border-radius:8px;">لا يوجد عنصر <b>${escapeHtml(rule.label)}</b> في هذه الصفحة حالياً.<br>أضف عنصر ${escapeHtml(rule.label)} في شاشة التصميم أولاً.</div>`;
        openModal(`Select ${rule.label}`, `<div style="display:flex;flex-direction:column;gap:6px;">${listHtml}</div>`);
      } else if (slotType === 'm') {
        const vars = currentProject.variables || [];
        openModal('Select Variable', `
          <input id="slotVarVal" class="sw-input" value="${escapeAttr(curVal || 'myVar')}" style="direction:ltr;" placeholder="myVar">
          ${vars.length ? `<div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:8px;">${vars.map(vn => `<button type="button" class="sw-btn" style="background:#EE7D16;color:#fff;border:none;" onclick="saveBlockSlotVal(${blockIdx}, ${slotIdx}, '${escapeJs(sanitizeVarName(vn))}')">${escapeHtml(vn)}</button>`).join('')}</div>` : ''}
          <div style="margin-top:10px;display:flex;justify-content:flex-end;gap:8px;">
            <button class="sw-btn" onclick="closeModal()">إلغاء</button>
            <button class="sw-btn primary" onclick="saveBlockSlotVal(${blockIdx}, ${slotIdx}, document.getElementById('slotVarVal').value)">حفظ</button>
          </div>
        `);
      } else if (slotType === 'b') {
        openModal('Boolean / Condition', `
          <div style="display:flex;gap:8px;margin-bottom:8px;">
            <button class="sw-btn primary" style="flex:1;" onclick="saveBlockSlotVal(${blockIdx}, ${slotIdx}, 'true')">true</button>
            <button class="sw-btn" style="flex:1;" onclick="saveBlockSlotVal(${blockIdx}, ${slotIdx}, 'false')">false</button>
          </div>
          <label style="font-size:0.75rem;color:var(--sw-muted);">أو شرط مخصص (مثال: window.score > 10 أو x == 5):</label>
          <input id="customBoolVal" class="sw-input" style="direction:ltr;" value="${escapeAttr(curVal)}">
          <button class="sw-btn primary" style="margin-top:8px;width:100%;" onclick="saveBlockSlotVal(${blockIdx}, ${slotIdx}, document.getElementById('customBoolVal').value)">حفظ</button>
        `);
      } else if (slotType === 'n') {
        const vars = currentProject.variables || [];
        openModal('Enter Number or Variable', `
          <input id="slotNumVal" class="sw-input" value="${escapeAttr(curVal)}" style="direction:ltr;" placeholder="0">
          ${vars.length ? `<div style="display:flex;flex-wrap:wrap;gap:5px;margin-top:8px;">${vars.map(vn => `<button type="button" class="sw-btn" style="padding:3px 8px;font-size:0.72rem;" onclick="document.getElementById('slotNumVal').value='${escapeJs(sanitizeVarName(vn))}'">${escapeHtml(vn)}</button>`).join('')}</div>` : ''}
          <div style="margin-top:10px;display:flex;justify-content:flex-end;gap:8px;">
            <button class="sw-btn" onclick="closeModal()">إلغاء</button>
            <button class="sw-btn primary" onclick="saveBlockSlotVal(${blockIdx}, ${slotIdx}, document.getElementById('slotNumVal').value)">حفظ</button>
          </div>
        `);
      } else if (slotType === 'l') {
        const lists = currentProject.lists || [];
        openModal('Select List', `
          <input id="slotListVal" class="sw-input" value="${escapeAttr(curVal || 'myList')}" style="direction:ltr;">
          ${lists.length ? `<div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:8px;">${lists.map(ln => `<button type="button" class="sw-btn" style="background:#CC5B22;color:#fff;border:none;" onclick="saveBlockSlotVal(${blockIdx}, ${slotIdx}, '${escapeJs(sanitizeVarName(ln))}')">${escapeHtml(ln)}</button>`).join('')}</div>` : ''}
          <div style="margin-top:10px;display:flex;justify-content:flex-end;gap:8px;">
            <button class="sw-btn" onclick="closeModal()">إلغاء</button>
            <button class="sw-btn primary" onclick="saveBlockSlotVal(${blockIdx}, ${slotIdx}, document.getElementById('slotListVal').value)">حفظ</button>
          </div>
        `);
      } else {
        const isAsd = blk.t === 'add source directly %s';
        const assets = currentProject.assets || [];
        const vars = currentProject.variables || [];
        openModal(isAsd ? 'Add Source Directly (JavaScript)' : 'Enter String / Value', `
          <textarea id="slotStrVal" class="sw-textarea" rows="${isAsd ? 7 : 3}" style="${isAsd ? 'direction:ltr;font-family:monospace;' : ''}">${escapeHtml(curVal)}</textarea>
          ${!isAsd && vars.length ? `<div style="margin-top:8px;font-size:0.75rem;color:#fbbf24;">المتغيرات:</div><div style="display:flex;gap:5px;flex-wrap:wrap;margin-top:4px;">${vars.map(vn => `<button type="button" class="sw-btn" style="padding:3px 8px;font-size:0.72rem;" onclick="document.getElementById('slotStrVal').value='${escapeJs(sanitizeVarName(vn))}'">${escapeHtml(vn)}</button>`).join('')}</div>` : ''}
          ${!isAsd && assets.length ? `<div style="margin-top:8px;font-size:0.75rem;color:var(--sw-accent);">من وسائط المشروع:</div><div style="display:flex;gap:5px;flex-wrap:wrap;margin-top:4px;">${assets.map(a => `<button type="button" class="sw-btn" style="padding:3px 8px;font-size:0.72rem;" onclick="document.getElementById('slotStrVal').value='${escapeJs(a.path)}'">${escapeHtml(a.name)}</button>`).join('')}</div>` : ''}
          <div style="margin-top:10px;display:flex;justify-content:flex-end;gap:8px;">
            <button class="sw-btn" onclick="closeModal()">إلغاء</button>
            <button class="sw-btn primary" onclick="saveBlockSlotVal(${blockIdx}, ${slotIdx}, document.getElementById('slotStrVal').value)">حفظ</button>
          </div>
        `);
      }
    }

    function saveBlockSlotVal(bIdx, sIdx, val) {
      const blk = getCurEventBlocks()[bIdx];
      if (blk) {
        blk.values[sIdx] = val;
        syncBlocksToCodeFiles(currentProject);
        autoSaveCurrent();
        renderBlocksTab();
      }
      closeModal();
    }

    function numExpr(raw) {
      const s = String(raw ?? '0').trim();
      if (/^-?\d+(\.\d+)?$/.test(s)) return s;
      if (/^[a-zA-Z_$][a-zA-Z0-9_$]*$/.test(s)) return `Number(window.${s} || 0)`;
      return `Number(${JSON.stringify(s)}) || 0`;
    }

    function compileBlocksToJS(blocks) {
      let js = '';
      let indent = '  ';
      const timerStack = [];
      for (const b of (blocks || [])) {
        const t = b.t, v = b.values || [];

        // === ASD (Add Source Directly — أيقونة سكتشوير الشهيرة) ===
        if (t === 'add source directly %s') {
          const rawCode = String(v[0] || '').trim();
          if (rawCode) {
            rawCode.split('\n').forEach(line => { js += `${indent}${line}\n`; });
          }
          continue;
        }

        // === Variables ===
        if (t === 'set %m to %s' || t === 'set %s to %s') {
          const vn = sanitizeVarName(v[0], 'myVar');
          js += `${indent}window.${vn} = ${jsExprOrString(v[1])};\n`;
        } else if (t === 'set number %m to %n' || t === 'set number %s to %n') {
          const vn = sanitizeVarName(v[0], 'num');
          js += `${indent}window.${vn} = ${numExpr(v[1])};\n`;
        } else if (t === 'set boolean %m to %b') {
          const vn = sanitizeVarName(v[0], 'flag');
          js += `${indent}window.${vn} = Boolean(${jsConditionExpr(v[1])});\n`;
        } else if (t === 'increase %m by 1' || t === 'increase %n by 1') {
          const vn = sanitizeVarName(v[0], 'count');
          js += `${indent}window.${vn} = Number(window.${vn} || 0) + 1;\n`;
        } else if (t === 'decrease %m by 1' || t === 'decrease %n by 1') {
          const vn = sanitizeVarName(v[0], 'count');
          js += `${indent}window.${vn} = Number(window.${vn} || 0) - 1;\n`;
        } else if (t === 'increase %m by %n' || t === 'increase %s by %n') {
          const vn = sanitizeVarName(v[0], 'count');
          js += `${indent}window.${vn} = Number(window.${vn} || 0) + (${numExpr(v[1] || '1')});\n`;
        } else if (t === 'decrease %m by %n' || t === 'decrease %s by %n') {
          const vn = sanitizeVarName(v[0], 'count');
          js += `${indent}window.${vn} = Number(window.${vn} || 0) - (${numExpr(v[1] || '1')});\n`;
        } else if (t === 'get text of %v into %m' || t === 'get text of %v into %s') {
          const vn = sanitizeVarName(v[1], 'txt');
          js += `${indent}(function(){ var el=document.getElementById(${JSON.stringify(v[0]||'view1')}); window.${vn}=el ? (('value' in el && (el.tagName==='INPUT'||el.tagName==='TEXTAREA'||el.tagName==='SELECT')) ? el.value : el.innerText) : ''; })();\n`;
        } else if (t === 'get value of %v into %m' || t === 'get value of %v into %s') {
          const vn = sanitizeVarName(v[1], 'val');
          js += `${indent}(function(){ var el=document.getElementById(${JSON.stringify(v[0]||'view1')}); window.${vn}=el ? (el.type==='checkbox' ? el.checked : ('value' in el ? el.value : el.innerText)) : ''; })();\n`;
        } else if (t === 'toggle boolean %m' || t === 'toggle boolean %s') {
          const vn = sanitizeVarName(v[0], 'flag');
          js += `${indent}window.${vn} = !Boolean(window.${vn});\n`;
        }

        // === Lists ===
        else if (t === 'create list %l') {
          js += `${indent}window.${sanitizeVarName(v[0], 'myList')} = [];\n`;
        } else if (t === 'add %s to %l' || t === 'add %s to list %l' || t === 'add %s to list') {
          const ln = sanitizeVarName(t === 'add %s to list' ? 'myList' : v[1], 'myList');
          js += `${indent}(window.${ln} = window.${ln} || []).push(${JSON.stringify(v[0] || '')});\n`;
        } else if (t === 'add %s at %n to %l') {
          const ln = sanitizeVarName(v[2], 'myList');
          js += `${indent}(window.${ln} = window.${ln} || []).splice(${numExpr(v[1])}, 0, ${JSON.stringify(v[0] || '')});\n`;
        } else if (t === 'get at %n of %l into %m') {
          const ln = sanitizeVarName(v[1], 'myList'), vn = sanitizeVarName(v[2], 'item');
          js += `${indent}window.${vn} = (Array.isArray(window.${ln}) ? window.${ln}[${numExpr(v[0])}] : '') ?? '';\n`;
        } else if (t === 'delete at %n of %l' || t === 'remove index %n from list %l') {
          const ln = sanitizeVarName(v[1], 'myList');
          js += `${indent}if (Array.isArray(window.${ln})) window.${ln}.splice(${numExpr(v[0])}, 1);\n`;
        } else if (t === 'remove last from %l' || t === 'remove last from list %l' || t === 'remove last from list') {
          const ln = sanitizeVarName(t === 'remove last from list' ? 'myList' : v[0], 'myList');
          js += `${indent}if (Array.isArray(window.${ln})) window.${ln}.pop();\n`;
        } else if (t === 'clear %l' || t === 'clear list %l' || t === 'clear list') {
          const ln = sanitizeVarName(t === 'clear list' ? 'myList' : v[0], 'myList');
          js += `${indent}window.${ln} = [];\n`;
        } else if (t === 'length of %l into %m') {
          const ln = sanitizeVarName(v[0], 'myList'), vn = sanitizeVarName(v[1], 'len');
          js += `${indent}window.${vn} = Array.isArray(window.${ln}) ? window.${ln}.length : 0;\n`;
        } else if (t === 'list %l contains %s into %m') {
          const ln = sanitizeVarName(v[0], 'myList'), vn = sanitizeVarName(v[2], 'has');
          js += `${indent}window.${vn} = Array.isArray(window.${ln}) && window.${ln}.includes(${JSON.stringify(v[1] || '')});\n`;
        } else if (t === 'show %l in %v' || t === 'show list %l in %v') {
          const ln = sanitizeVarName(v[0], 'myList');
          js += `${indent}(function(){ var el=document.getElementById(${JSON.stringify(v[1]||'view1')}); if(el){ var arr=window.${ln}||[]; if(el.tagName==='UL'||el.tagName==='OL'){ el.innerHTML=arr.map(function(x){return '<li>'+String(x).replace(/</g,'&lt;')+'</li>';}).join(''); } else { el.innerText=arr.join(', '); } } })();\n`;
        }

        // === Control ===
        else if (t === 'if %b then') {
          js += `${indent}if (${jsConditionExpr(v[0])}) {\n`;
          indent += '  ';
        } else if (t === 'else') {
          indent = indent.slice(0, -2) || '  ';
          js += `${indent}} else {\n`;
          indent += '  ';
        } else if (t === 'end if' || t === 'end repeat') {
          indent = indent.slice(0, -2) || '  ';
          js += `${indent}}\n`;
        } else if (t === 'repeat %n') {
          js += `${indent}for (let _i = 0; _i < ${numExpr(v[0] || '5')}; _i++) {\n`;
          indent += '  ';
        } else if (t === 'while %b') {
          js += `${indent}let _guard = 0;\n${indent}while ((${jsConditionExpr(v[0])}) && (++_guard < 10000)) {\n`;
          indent += '  ';
        } else if (t === 'forever') {
          js += `${indent}let _foreverGuard = 0;\n${indent}while (++_foreverGuard < 1000) {\n`;
          indent += '  ';
        } else if (t === 'break') {
          js += `${indent}break;\n`;
        } else if (t === 'wait %n ms') {
          js += `${indent}await new Promise(function(r){ setTimeout(r, ${numExpr(v[0] || '1000')}); });\n`;
        } else if (t === 'every %n ms do') {
          timerStack.push(numExpr(v[0] || '1000'));
          js += `${indent}setInterval(async function() {\n`;
          indent += '  ';
        } else if (t === 'end timer') {
          indent = indent.slice(0, -2) || '  ';
          const ms = timerStack.pop() || '1000';
          js += `${indent}}, ${ms});\n`;
        }

        // === Operator ===
        else if (t === 'set %m to %n + %n' || t === 'calc %s = %n + %n') {
          js += `${indent}window.${sanitizeVarName(v[0],'result')} = (${numExpr(v[1])}) + (${numExpr(v[2])});\n`;
        } else if (t === 'set %m to %n - %n' || t === 'calc %s = %n - %n') {
          js += `${indent}window.${sanitizeVarName(v[0],'result')} = (${numExpr(v[1])}) - (${numExpr(v[2])});\n`;
        } else if (t === 'set %m to %n * %n' || t === 'calc %s = %n * %n') {
          js += `${indent}window.${sanitizeVarName(v[0],'result')} = (${numExpr(v[1])}) * (${numExpr(v[2])});\n`;
        } else if (t === 'set %m to %n / %n' || t === 'calc %s = %n / %n') {
          js += `${indent}window.${sanitizeVarName(v[0],'result')} = (${numExpr(v[2])}) === 0 ? 0 : ((${numExpr(v[1])}) / (${numExpr(v[2])}));\n`;
        } else if (t === 'set %m to %n % %n') {
          js += `${indent}window.${sanitizeVarName(v[0],'result')} = (${numExpr(v[2])}) === 0 ? 0 : ((${numExpr(v[1])}) % (${numExpr(v[2])}));\n`;
        } else if (t === 'set %m to (%s equals %s)' || t === 'check %s = (%s == %s)') {
          js += `${indent}window.${sanitizeVarName(v[0],'result')} = (String(${jsExprOrString(v[1])}) === String(${jsExprOrString(v[2])}));\n`;
        } else if (t === 'set %m to (%n > %n)' || t === 'check %s = (%n > %n)') {
          js += `${indent}window.${sanitizeVarName(v[0],'result')} = ((${numExpr(v[1])}) > (${numExpr(v[2])}));\n`;
        } else if (t === 'set %m to (%n < %n)' || t === 'check %s = (%n < %n)') {
          js += `${indent}window.${sanitizeVarName(v[0],'result')} = ((${numExpr(v[1])}) < (${numExpr(v[2])}));\n`;
        } else if (t === 'set %m to (%b and %b)' || t === 'logic %s = (%b and %b)') {
          js += `${indent}window.${sanitizeVarName(v[0],'result')} = Boolean(${jsConditionExpr(v[1])}) && Boolean(${jsConditionExpr(v[2])});\n`;
        } else if (t === 'set %m to (%b or %b)' || t === 'logic %s = (%b or %b)') {
          js += `${indent}window.${sanitizeVarName(v[0],'result')} = Boolean(${jsConditionExpr(v[1])}) || Boolean(${jsConditionExpr(v[2])});\n`;
        } else if (t === 'set %m to not %b' || t === 'logic %s = not %b') {
          js += `${indent}window.${sanitizeVarName(v[0],'result')} = !Boolean(${jsConditionExpr(v[1])});\n`;
        } else if (t === 'join %s and %s into %m' || t === 'join %s and %s into %s') {
          js += `${indent}window.${sanitizeVarName(v[2],'joined')} = String(${JSON.stringify(v[0]||'')}) + String(${JSON.stringify(v[1]||'')});\n`;
        } else if (t === 'toUpperCase %s into %m' || t === 'uppercase %s into %s') {
          js += `${indent}window.${sanitizeVarName(v[1],'text')} = String(window[${JSON.stringify(v[0]||'')}] ?? ${JSON.stringify(v[0]||'')}).toUpperCase();\n`;
        } else if (t === 'toLowerCase %s into %m' || t === 'lowercase %s into %s') {
          js += `${indent}window.${sanitizeVarName(v[1],'text')} = String(window[${JSON.stringify(v[0]||'')}] ?? ${JSON.stringify(v[0]||'')}).toLowerCase();\n`;
        } else if (t === 'replace %s with %s in %m' || t === 'replace %s with %s in %s') {
          const vn = sanitizeVarName(v[2], 'text');
          js += `${indent}window.${vn} = String(window.${vn} || '').split(${JSON.stringify(v[0]||'')}).join(${JSON.stringify(v[1]||'')});\n`;
        } else if (t === 'length of %s into %m' || t === 'length of %s into %s') {
          js += `${indent}window.${sanitizeVarName(v[1],'len')} = String(window[${JSON.stringify(v[0]||'')}] ?? ${JSON.stringify(v[0]||'')}).length;\n`;
        } else if (t === 'substring %s from %n to %n into %m') {
          js += `${indent}window.${sanitizeVarName(v[3],'sub')} = String(window[${JSON.stringify(v[0]||'')}] ?? ${JSON.stringify(v[0]||'')}).substring(${numExpr(v[1])}, ${numExpr(v[2])});\n`;
        } else if (t === 'toString %n into %m') {
          js += `${indent}window.${sanitizeVarName(v[1],'str')} = String(${numExpr(v[0])});\n`;
        } else if (t === 'toNumber %s into %m') {
          js += `${indent}window.${sanitizeVarName(v[1],'num')} = Number(window[${JSON.stringify(v[0]||'')}] ?? ${JSON.stringify(v[0]||'')}) || 0;\n`;
        }

        // === Math ===
        else if (t === 'set %m to random %n to %n' || t === 'set %s to random %n to %n') {
          js += `${indent}window.${sanitizeVarName(v[0],'rand')} = Math.floor(Math.random() * ((${numExpr(v[2])}) - (${numExpr(v[1])}) + 1)) + (${numExpr(v[1])});\n`;
        } else if (t === 'set %m to round %n' || t === 'set %s to round %n') {
          js += `${indent}window.${sanitizeVarName(v[0],'result')} = Math.round(${numExpr(v[1])});\n`;
        } else if (t === 'set %m to floor %n' || t === 'set %s to floor %n') {
          js += `${indent}window.${sanitizeVarName(v[0],'result')} = Math.floor(${numExpr(v[1])});\n`;
        } else if (t === 'set %m to ceil %n' || t === 'set %s to ceil %n') {
          js += `${indent}window.${sanitizeVarName(v[0],'result')} = Math.ceil(${numExpr(v[1])});\n`;
        } else if (t === 'set %m to abs %n' || t === 'set %s to abs %n') {
          js += `${indent}window.${sanitizeVarName(v[0],'result')} = Math.abs(${numExpr(v[1])});\n`;
        } else if (t === 'set %m to sqrt %n' || t === 'set %s to sqrt %n') {
          js += `${indent}window.${sanitizeVarName(v[0],'result')} = Math.sqrt(Math.max(0, ${numExpr(v[1])}));\n`;
        } else if (t === 'set %m to pow %n ^ %n' || t === 'set %s to pow %n ^ %n') {
          js += `${indent}window.${sanitizeVarName(v[0],'result')} = Math.pow(${numExpr(v[1])}, ${numExpr(v[2])});\n`;
        } else if (t === 'set %m to min %n and %n') {
          js += `${indent}window.${sanitizeVarName(v[0],'result')} = Math.min(${numExpr(v[1])}, ${numExpr(v[2])});\n`;
        } else if (t === 'set %m to max %n and %n') {
          js += `${indent}window.${sanitizeVarName(v[0],'result')} = Math.max(${numExpr(v[1])}, ${numExpr(v[2])});\n`;
        } else if (t === 'set %m to sin %n') {
          js += `${indent}window.${sanitizeVarName(v[0],'result')} = Math.sin(${numExpr(v[1])});\n`;
        } else if (t === 'set %m to cos %n') {
          js += `${indent}window.${sanitizeVarName(v[0],'result')} = Math.cos(${numExpr(v[1])});\n`;
        }

        // === File / FileUtil / SharedPreferences ===
        else if (t === 'read file path %s into %m') {
          js += `${indent}window.${sanitizeVarName(v[1],'fileData')} = window.__swFs.read(${JSON.stringify(v[0]||'/file.txt')});\n`;
        } else if (t === 'write String %s to file path %s') {
          js += `${indent}window.__swFs.write(${JSON.stringify(v[1]||'/file.txt')}, ${JSON.stringify(v[0]||'')});\n`;
        } else if (t === 'copy file path %s to path %s') {
          js += `${indent}window.__swFs.copy(${JSON.stringify(v[0]||'/a.txt')}, ${JSON.stringify(v[1]||'/b.txt')});\n`;
        } else if (t === 'copy dir path %s to path %s') {
          js += `${indent}window.__swFs.copyDir(${JSON.stringify(v[0]||'/dir1')}, ${JSON.stringify(v[1]||'/dir2')});\n`;
        } else if (t === 'move file path %s to path %s') {
          js += `${indent}window.__swFs.move(${JSON.stringify(v[0]||'/a.txt')}, ${JSON.stringify(v[1]||'/b.txt')});\n`;
        } else if (t === 'delete file path %s') {
          js += `${indent}window.__swFs.del(${JSON.stringify(v[0]||'/file.txt')});\n`;
        } else if (t === 'isExist file %s into %m') {
          js += `${indent}window.${sanitizeVarName(v[1],'exists')} = window.__swFs.exists(${JSON.stringify(v[0]||'/file.txt')});\n`;
        } else if (t === 'make dir %s') {
          js += `${indent}window.__swFs.mkdir(${JSON.stringify(v[0]||'/folder')});\n`;
        } else if (t === 'SharedPreferences set key %s value %s' || t === 'save key %s value %s') {
          js += `${indent}localStorage.setItem(${JSON.stringify(v[0]||'k')}, ${JSON.stringify(v[1]||'')});\n`;
        } else if (t === 'SharedPreferences set key %s from %m' || t === 'save key %s from var %s') {
          const vn = sanitizeVarName(v[1], 'myVar');
          js += `${indent}localStorage.setItem(${JSON.stringify(v[0]||'k')}, String(window.${vn} ?? ''));\n`;
        } else if (t === 'SharedPreferences get key %s into %v' || t === 'load key %s into %v') {
          js += `${indent}(function(){ var el=document.getElementById(${JSON.stringify(v[1]||'view1')}); var val=localStorage.getItem(${JSON.stringify(v[0]||'k')})||''; if(el){ if('value' in el && (el.tagName==='INPUT'||el.tagName==='TEXTAREA')) el.value=val; else el.innerText=val; } })();\n`;
        } else if (t === 'SharedPreferences get key %s into %m' || t === 'load key %s into var %s') {
          js += `${indent}window.${sanitizeVarName(v[1],'loaded')} = localStorage.getItem(${JSON.stringify(v[0]||'k')}) || '';\n`;
        } else if (t === 'SharedPreferences remove key %s' || t === 'remove key %s') {
          js += `${indent}localStorage.removeItem(${JSON.stringify(v[0]||'k')});\n`;
        } else if (t === 'SharedPreferences clear all' || t === 'clear all storage') {
          js += `${indent}localStorage.clear();\n`;
        }

        // === View ===
        else if (t === '%v setText %s' || t === 'set text of %v to %s') {
          js += `${indent}(function(){ var el=document.getElementById(${JSON.stringify(v[0]||'view1')}); if(el){ if('value' in el && (el.tagName==='INPUT'||el.tagName==='TEXTAREA')) el.value=${JSON.stringify(v[1]||'')}; else el.innerText=${JSON.stringify(v[1]||'')}; } })();\n`;
        } else if (t === '%v setText from %m' || t === 'set text of %v to var %s') {
          const vn = sanitizeVarName(v[1], 'result');
          js += `${indent}(function(){ var el=document.getElementById(${JSON.stringify(v[0]||'view1')}); var val=String(window.${vn} ?? ''); if(el){ if('value' in el && (el.tagName==='INPUT'||el.tagName==='TEXTAREA')) el.value=val; else el.innerText=val; } })();\n`;
        } else if (t === '%v appendText %s') {
          js += `${indent}(function(){ var el=document.getElementById(${JSON.stringify(v[0]||'view1')}); if(el) el.innerText += ${JSON.stringify(v[1]||'')}; })();\n`;
        } else if (t === 'append text %s to %v') {
          js += `${indent}(function(){ var el=document.getElementById(${JSON.stringify(v[1]||'view1')}); if(el) el.innerText += ${JSON.stringify(v[0]||'')}; })();\n`;
        } else if (t === '%v setHtml %s' || t === 'set html of %v to %s') {
          js += `${indent}(function(){ var el=document.getElementById(${JSON.stringify(v[0]||'view1')}); if(el) el.innerHTML = ${JSON.stringify(v[1]||'')}; })();\n`;
        } else if (t === '%v setTextColor %s' || t === 'set text color of %v to %s') {
          js += `${indent}(function(){ var el=document.getElementById(${JSON.stringify(v[0]||'view1')}); if(el) el.style.color=${JSON.stringify(v[1]||'#000000')}; })();\n`;
        } else if (t === '%v setTextSize %n' || t === 'set text size of %v to %n') {
          js += `${indent}(function(){ var el=document.getElementById(${JSON.stringify(v[0]||'view1')}); if(el) el.style.fontSize=(${numExpr(v[1]||'16')})+'px'; })();\n`;
        } else if (t === '%v setBackgroundColor %s' || t === 'set background of %v to %s') {
          js += `${indent}(function(){ var el=document.getElementById(${JSON.stringify(v[0]||'view1')}); if(el) el.style.backgroundColor=${JSON.stringify(v[1]||'#ffffff')}; })();\n`;
        } else if (t === '%v setVisibility %s' || t === 'set visibility of %v to %s') {
          const vis = String(v[1] || 'visible').toLowerCase();
          js += `${indent}(function(){ var el=document.getElementById(${JSON.stringify(v[0]||'view1')}); if(el){ el.style.display=${JSON.stringify((vis === 'gone' || vis === 'none' || vis === 'hidden') ? 'none' : '')}; } })();\n`;
        } else if (t === '%v toggleVisibility' || t === 'toggle visibility of %v') {
          js += `${indent}(function(){ var el=document.getElementById(${JSON.stringify(v[0]||'view1')}); if(el) el.style.display = (el.style.display === 'none') ? '' : 'none'; })();\n`;
        } else if (t === '%v setEnabled %b' || t === 'set enabled of %v to %b') {
          js += `${indent}(function(){ var el=document.getElementById(${JSON.stringify(v[0]||'view1')}); if(el) el.disabled = !Boolean(${jsConditionExpr(v[1])}); })();\n`;
        } else if (t === '%v setAlpha %n') {
          js += `${indent}(function(){ var el=document.getElementById(${JSON.stringify(v[0]||'view1')}); if(el) el.style.opacity = Math.max(0, Math.min(1, ${numExpr(v[1]||'1')})); })();\n`;
        } else if (t === '%v setRotation %n') {
          js += `${indent}(function(){ var el=document.getElementById(${JSON.stringify(v[0]||'view1')}); if(el) el.style.transform = 'rotate(' + (${numExpr(v[1]||'0')}) + 'deg)'; })();\n`;
        } else if (t === '%v addClass %s') {
          js += `${indent}(function(){ var el=document.getElementById(${JSON.stringify(v[0]||'view1')}); if(el) el.classList.add(${JSON.stringify(v[1]||'active')}); })();\n`;
        } else if (t === 'add class %s to %v') {
          js += `${indent}(function(){ var el=document.getElementById(${JSON.stringify(v[1]||'view1')}); if(el) el.classList.add(${JSON.stringify(v[0]||'active')}); })();\n`;
        } else if (t === '%v removeClass %s') {
          js += `${indent}(function(){ var el=document.getElementById(${JSON.stringify(v[0]||'view1')}); if(el) el.classList.remove(${JSON.stringify(v[1]||'active')}); })();\n`;
        } else if (t === 'remove class %s from %v') {
          js += `${indent}(function(){ var el=document.getElementById(${JSON.stringify(v[1]||'view1')}); if(el) el.classList.remove(${JSON.stringify(v[0]||'active')}); })();\n`;
        } else if (t === '%v setImage %s' || t === 'set image of %v to %s') {
          js += `${indent}(function(){ var el=document.getElementById(${JSON.stringify(v[0]||'imageview1')}); if(el) el.src=window.__swResolveAsset(${JSON.stringify(v[1]||'')}); })();\n`;
        } else if (t === '%v setVideo %s' || t === 'set video of %v to %s') {
          js += `${indent}(function(){ var el=document.getElementById(${JSON.stringify(v[0]||'video1')}); if(el) el.src=window.__swResolveAsset(${JSON.stringify(v[1]||'')}); })();\n`;
        } else if (t === '%v setAudio %s' || t === 'set audio of %v to %s') {
          js += `${indent}(function(){ var el=document.getElementById(${JSON.stringify(v[0]||'audio1')}); if(el) el.src=window.__swResolveAsset(${JSON.stringify(v[1]||'')}); })();\n`;
        } else if (t === '%v playMedia' || t === 'play media %v') {
          js += `${indent}(function(){ var el=document.getElementById(${JSON.stringify(v[0]||'video1')}); if(el && el.play) el.play().catch(function(){}); })();\n`;
        } else if (t === '%v pauseMedia' || t === 'pause media %v') {
          js += `${indent}(function(){ var el=document.getElementById(${JSON.stringify(v[0]||'video1')}); if(el && el.pause) el.pause(); })();\n`;
        } else if (t === '%v requestFocus' || t === 'focus view %v') {
          js += `${indent}(function(){ var el=document.getElementById(${JSON.stringify(v[0]||'edittext1')}); if(el && el.focus) el.focus(); })();\n`;
        } else if (t === '%v scrollIntoView' || t === 'scroll to view %v') {
          js += `${indent}(function(){ var el=document.getElementById(${JSON.stringify(v[0]||'view1')}); if(el && el.scrollIntoView) el.scrollIntoView({ behavior: 'smooth', block: 'center' }); })();\n`;
        } else if (t === 'WebView %v loadUrl %s' || t === 'webview %v load url %s') {
          js += `${indent}window.__swWebLoad(${JSON.stringify(v[0]||'webview1')}, ${jsExprOrString(v[1]||'https://example.com')}, 'url');\n`;
        } else if (t === 'WebView %v loadAsset %s' || t === 'webview %v load asset %s') {
          js += `${indent}window.__swWebLoad(${JSON.stringify(v[0]||'webview1')}, ${jsExprOrString(v[1]||'')}, 'asset');\n`;
        } else if (t === 'WebView %v loadHtml %s' || t === 'webview %v load html %s') {
          js += `${indent}window.__swWebLoad(${JSON.stringify(v[0]||'webview1')}, ${jsExprOrString(v[1]||'<h1>Hello</h1>')}, 'html');\n`;
        } else if (t === 'WebView %v getUrl into %m') {
          js += `${indent}(function(){ var el=document.getElementById(${JSON.stringify(v[0]||'webview1')}); window.${sanitizeVarName(v[1],'url')} = el ? (el.dataset.swUrl || el.src || '') : ''; })();\n`;
        } else if (t === 'WebView %v getProgress into %m') {
          js += `${indent}window.${sanitizeVarName(v[1],'progress')} = 100;\n`;
        } else if (t === 'WebView %v setCacheMode %s') {
          js += `${indent}(function(){ var el=document.getElementById(${JSON.stringify(v[0]||'webview1')}); if(el) el.dataset.cacheMode=${JSON.stringify(v[1]||'LOAD_DEFAULT')}; })();\n`;
        } else if (t === 'WebView %v canGoBack into %m') {
          js += `${indent}window.${sanitizeVarName(v[1],'canBack')} = window.history.length > 1;\n`;
        } else if (t === 'WebView %v canGoForward into %m') {
          js += `${indent}window.${sanitizeVarName(v[1],'canFwd')} = false;\n`;
        } else if (t === 'WebView %v goBack') {
          js += `${indent}(function(){ var el=document.getElementById(${JSON.stringify(v[0]||'webview1')}); if(!el) return; try{ el.contentWindow.history.back(); }catch(e){ var h=el._swHist||[]; if(h.length>1){ h.pop(); window.__swWebLoad(el.id, h[h.length-1], 'url', true); } } })();\n`;
        } else if (t === 'WebView %v goForward') {
          js += `${indent}(function(){ var el=document.getElementById(${JSON.stringify(v[0]||'webview1')}); try{ if(el && el.contentWindow) el.contentWindow.history.forward(); }catch(e){} })();\n`;
        } else if (t === 'WebView %v reload') {
          js += `${indent}(function(){ var el=document.getElementById(${JSON.stringify(v[0]||'webview1')}); if(!el) return; if(el.srcdoc){ var d=el.srcdoc; el.srcdoc=''; el.srcdoc=d; } else if(el.src){ var s=el.src; el.src=''; el.src=s; } })();\n`;
        } else if (t === 'WebView %v stopLoading') {
          js += `${indent}(function(){ var el=document.getElementById(${JSON.stringify(v[0]||'webview1')}); try{ if(el && el.contentWindow) el.contentWindow.stop(); }catch(e){} })();\n`;
        } else if (t === 'WebView %v clearCache') {
          js += `${indent}if (window.caches) caches.keys().then(function(ks){ ks.forEach(function(k){ caches.delete(k); }); }).catch(function(){});\n`;
        }

        // === Component (Toast, Intent, Network, Firebase, AdSense) ===
        else if (t === 'Toast %s' || t === 'show toast %s') {
          js += `${indent}window.__swRuntimeToast(${JSON.stringify(v[0] || 'مرحباً')});\n`;
        } else if (t === 'Toast var %m') {
          js += `${indent}window.__swRuntimeToast(String(window.${sanitizeVarName(v[0], 'myVar')} ?? ''));\n`;
        } else if (t === 'AlertDialog %s' || t === 'show alert %s') {
          js += `${indent}alert(${JSON.stringify(v[0] || 'تنبيه')});\n`;
        } else if (t === 'Intent openUrl %s' || t === 'open url %s') {
          js += `${indent}window.open(${JSON.stringify(v[0] || 'https://google.com')}, '_blank');\n`;
        } else if (t === 'CopyToClipboard %s' || t === 'copy to clipboard %s') {
          js += `${indent}if (navigator.clipboard) navigator.clipboard.writeText(${JSON.stringify(v[0]||'')}).catch(function(){});\n`;
        } else if (t === 'Share text %s url %s' || t === 'share text %s url %s') {
          js += `${indent}if (navigator.share) navigator.share({ text: ${JSON.stringify(v[0]||'')}, url: ${JSON.stringify(v[1]||'')} }).catch(function(){});\n`;
        } else if (t === 'MediaPlayer play %s' || t === 'play sound %s') {
          js += `${indent}new Audio(window.__swResolveAsset(${JSON.stringify(v[0]||'')})).play().catch(function(){});\n`;
        } else if (t === 'Vibrator vibrate %n ms' || t === 'vibrate %n ms') {
          js += `${indent}if (navigator.vibrate) navigator.vibrate(${numExpr(v[0] || '200')});\n`;
        } else if (t === 'RequestNetwork GET %s into %v' || t === 'fetch GET %s into %v') {
          js += `${indent}fetch(${JSON.stringify(v[0]||'https://api.github.com')}).then(function(r){ return r.text(); }).then(function(txt){ var el=document.getElementById(${JSON.stringify(v[1]||'view1')}); if(el) el.innerText=txt; }).catch(function(e){ console.error(e); });\n`;
        } else if (t === 'RequestNetwork GET %s into %m' || t === 'fetch GET %s into var %s') {
          const vn = sanitizeVarName(v[1], 'apiData');
          js += `${indent}try { window.${vn} = await (await fetch(${JSON.stringify(v[0]||'https://api.github.com')})).text(); } catch(e) { console.error(e); }\n`;
        } else if (t === 'console.log %s' || t === 'console log %s') {
          js += `${indent}console.log(${JSON.stringify(v[0] || '')});\n`;
        } else if (t === 'FirebaseDB set %s value %s' || t === 'firebase save to %s value %s') {
          js += `${indent}if (window.firebase && firebase.database) firebase.database().ref(${JSON.stringify(v[0]||'data')}).set(${JSON.stringify(v[1]||'')});\n`;
        } else if (t === 'FirebaseDB set %s from %m' || t === 'firebase save to %s from var %s') {
          const vn = sanitizeVarName(v[1], 'myVar');
          js += `${indent}if (window.firebase && firebase.database) firebase.database().ref(${JSON.stringify(v[0]||'data')}).set(window.${vn} ?? '');\n`;
        } else if (t === 'FirebaseDB push %s value %s' || t === 'firebase push to %s value %s') {
          js += `${indent}if (window.firebase && firebase.database) firebase.database().ref(${JSON.stringify(v[0]||'items')}).push(${JSON.stringify(v[1]||'')});\n`;
        } else if (t === 'FirebaseDB get %s into %v' || t === 'firebase read from %s to %v') {
          js += `${indent}if (window.firebase && firebase.database) firebase.database().ref(${JSON.stringify(v[0]||'data')}).once('value').then(function(s){ var el=document.getElementById(${JSON.stringify(v[1]||'')}); if(el) el.innerText = String(s.val() ?? ''); });\n`;
        } else if (t === 'FirebaseDB delete %s' || t === 'firebase delete path %s') {
          js += `${indent}if (window.firebase && firebase.database) firebase.database().ref(${JSON.stringify(v[0]||'data')}).remove();\n`;
        } else if (t === 'Firestore set col %s doc %s value %s' || t === 'firestore set col %s doc %s value %s') {
          js += `${indent}if (window.firebase && firebase.firestore) firebase.firestore().collection(${JSON.stringify(v[0]||'items')}).doc(${JSON.stringify(v[1]||'doc1')}).set({ value: ${JSON.stringify(v[2]||'')}, updatedAt: Date.now() }, { merge: true });\n`;
        } else if (t === 'Firestore get col %s doc %s into %v' || t === 'firestore read col %s doc %s to %v') {
          js += `${indent}if (window.firebase && firebase.firestore) firebase.firestore().collection(${JSON.stringify(v[0]||'items')}).doc(${JSON.stringify(v[1]||'doc1')}).get().then(function(d){ var el=document.getElementById(${JSON.stringify(v[2]||'')}); if(el && d.exists) el.innerText = String((d.data() && d.data().value) ?? JSON.stringify(d.data())); });\n`;
        } else if (t === 'FirebaseAuth signIn %s %s' || t === 'firebase email login %s %s') {
          js += `${indent}if (window.firebase && firebase.auth) firebase.auth().signInWithEmailAndPassword(${JSON.stringify(v[0]||'')}, ${JSON.stringify(v[1]||'')}).catch(function(e){ window.__swRuntimeToast(e.message); });\n`;
        } else if (t === 'FirebaseAuth signOut' || t === 'firebase sign out') {
          js += `${indent}if (window.firebase && firebase.auth) firebase.auth().signOut();\n`;
        } else if (t === 'AdView %v loadAd' || t === 'refresh ad unit %v') {
          js += `${indent}(function(){ try { (window.adsbygoogle = window.adsbygoogle || []).push({}); } catch(e) {} })();\n`;
        } else if (t === 'AdView %v hide' || t === 'hide ad unit %v') {
          js += `${indent}(function(){ var el=document.getElementById(${JSON.stringify(v[0]||'adbanner1')}); if(el) el.style.display='none'; })();\n`;
        } else if (t === 'AdView %v show' || t === 'show ad unit %v') {
          js += `${indent}(function(){ var el=document.getElementById(${JSON.stringify(v[0]||'adbanner1')}); if(el) el.style.display='block'; })();\n`;
        }

        // === XML Strings ===
        else if (t === 'getString %s into %m') {
          js += `${indent}window.${sanitizeVarName(v[1],'strVal')} = (window.__swStrings && window.__swStrings[${JSON.stringify(v[0]||'app_name')}]) || '';\n`;
        } else if (t === 'setString %s value %s') {
          js += `${indent}window.__swStrings = window.__swStrings || {}; window.__swStrings[${JSON.stringify(v[0]||'key')}] = ${JSON.stringify(v[1]||'')};\n`;
        } else if (t === 'formatString %s with %s into %m') {
          js += `${indent}window.${sanitizeVarName(v[2],'formatted')} = String(${JSON.stringify(v[0]||'%s')}).replace(/%s/g, ${JSON.stringify(v[1]||'')});\n`;
        } else if (t === 'getAppTitle into %m') {
          js += `${indent}window.${sanitizeVarName(v[0],'appTitle')} = document.title || '';\n`;
        }

        // === More Block / Page ===
        else if (t === 'setTitle %s' || t === 'set title %s') {
          js += `${indent}document.title = ${JSON.stringify(v[0] || '')};\n`;
        } else if (t === 'navigateTo %s' || t === 'navigate to %s') {
          js += `${indent}window.location.href = ${JSON.stringify(v[0] || 'index.html')};\n`;
        } else if (t === 'scrollPageToTop' || t === 'scroll page to top') {
          js += `${indent}window.scrollTo({ top: 0, behavior: 'smooth' });\n`;
        } else if (t === 'toggleDarkMode' || t === 'toggle dark mode') {
          js += `${indent}document.body.classList.toggle('sw-dark-mode'); if(document.body.classList.contains('sw-dark-mode')){ document.body.style.backgroundColor='#0f172a'; document.body.style.color='#f8fafc'; } else { document.body.style.backgroundColor=''; document.body.style.color=''; }\n`;
        } else if (t === 'reloadPage' || t === 'reload page') {
          js += `${indent}location.reload();\n`;
        } else if (t === 'finishActivity') {
          js += `${indent}if (window.history.length > 1) window.history.back(); else window.close();\n`;
        } else if (t === 'Component %s openPage %s') {
          js += `${indent}if (window.__swComp && window.__swComp[${JSON.stringify(v[0]||'')}]) window.__swComp[${JSON.stringify(v[0]||'')}] .openPage(${JSON.stringify(v[1]||'index.html')}); else window.location.href=${JSON.stringify(v[1]||'index.html')};\n`;
        } else if (t === 'Component %s timer start %n ms') {
          js += `${indent}if (window.__swComp && window.__swComp[${JSON.stringify(v[0]||'')}]) window.__swComp[${JSON.stringify(v[0]||'')}] .start(${Number(v[1])||1000});\n`;
        } else if (t === 'Component %s timer stop') {
          js += `${indent}if (window.__swComp && window.__swComp[${JSON.stringify(v[0]||'')}]) window.__swComp[${JSON.stringify(v[0]||'')}] .stop();\n`;
        } else if (t === 'Component %s dialog title %s msg %s') {
          js += `${indent}if (window.__swComp && window.__swComp[${JSON.stringify(v[0]||'')}]) window.__swComp[${JSON.stringify(v[0]||'')}] .show(${JSON.stringify(v[1]||'تنبيه')}, ${JSON.stringify(v[2]||'')});\n`;
        } else if (t === 'Component %s progress show %s') {
          js += `${indent}if (window.__swComp && window.__swComp[${JSON.stringify(v[0]||'')}]) window.__swComp[${JSON.stringify(v[0]||'')}] .show(${JSON.stringify(v[1]||'جاري التحميل...')});\n`;
        } else if (t === 'Component %s progress hide') {
          js += `${indent}if (window.__swComp && window.__swComp[${JSON.stringify(v[0]||'')}]) window.__swComp[${JSON.stringify(v[0]||'')}] .hide();\n`;
        } else if (t === 'Component %s datePicker show') {
          js += `${indent}if (window.__swComp && window.__swComp[${JSON.stringify(v[0]||'')}]) window.__swComp[${JSON.stringify(v[0]||'')}] .show();\n`;
        } else if (t === 'Component %s timePicker show') {
          js += `${indent}if (window.__swComp && window.__swComp[${JSON.stringify(v[0]||'')}]) window.__swComp[${JSON.stringify(v[0]||'')}] .show();\n`;
        } else if (t === 'Component %s filePicker pick %s') {
          js += `${indent}if (window.__swComp && window.__swComp[${JSON.stringify(v[0]||'')}]) window.__swComp[${JSON.stringify(v[0]||'')}] .pick(${JSON.stringify(v[1]||'*/*')});\n`;
        } else if (t === 'Component %s request GET %s') {
          js += `${indent}if (window.__swComp && window.__swComp[${JSON.stringify(v[0]||'')}]) window.__swComp[${JSON.stringify(v[0]||'')}] .request('GET', ${JSON.stringify(v[1]||'')});\n`;
        } else if (t === 'Component %s beep %n Hz %n ms') {
          js += `${indent}if (window.__swComp && window.__swComp[${JSON.stringify(v[0]||'')}]) window.__swComp[${JSON.stringify(v[0]||'')}] .beep(${Number(v[1])||880}, ${Number(v[2])||120});\n`;
        } else if (t === 'Component %s animate %v alpha %n to %n') {
          js += `${indent}if (window.__swComp && window.__swComp[${JSON.stringify(v[0]||'')}]) window.__swComp[${JSON.stringify(v[0]||'')}] .animate(${JSON.stringify(v[1]||'')}, 'alpha', ${Number(v[2])||0}, ${Number(v[3])||1}, 400);\n`;
        } else if (t === 'Component %s asyncTask after %n ms') {
          js += `${indent}if (window.__swComp && window.__swComp[${JSON.stringify(v[0]||'')}]) window.__swComp[${JSON.stringify(v[0]||'')}] .runAfter(${Number(v[1])||500});\n`;
        }
      }
      return js;
    }

    function compileAllProjectBlocks(proj = currentProject) {
      if (!proj) return '';
      const eb = proj.eventBlocks || {};
      const hasBlocks = Object.values(eb).some(a => Array.isArray(a) && a.length > 0);
      if (!hasBlocks) return '';

      const assetMap = {}, textFileMap = {};
      (proj.assets || []).forEach(a => { assetMap[a.path] = a.dataUrl; assetMap[a.name] = a.dataUrl; });
      (proj.files || []).forEach(f => {
        if (f.name !== 'script.js') {
          textFileMap[f.name] = f.content || '';
          textFileMap['assets/' + f.name] = f.content || '';
        }
      });

      let fullJs = `window.__swAssets = ${JSON.stringify(assetMap)};\n`;
      fullJs += `window.__swTextFiles = ${JSON.stringify(textFileMap)};\n`;
      fullJs += `window.__swStrings = window.__swStrings || { app_name: ${JSON.stringify(proj.name || 'App')} };\n`;
      fullJs += `window.__swFs = { _k: function(p){ return 'sw_fs_' + String(p || ''); }, read: function(p){ return localStorage.getItem(this._k(p)) || ''; }, write: function(p, s){ localStorage.setItem(this._k(p), String(s ?? '')); }, copy: function(a, b){ this.write(b, this.read(a)); }, copyDir: function(a, b){ var p1=this._k(a), p2=this._k(b); Object.keys(localStorage).forEach(function(k){ if(k.indexOf(p1)===0) localStorage.setItem(p2+k.slice(p1.length), localStorage.getItem(k)||''); }); }, move: function(a, b){ this.copy(a, b); this.del(a); }, del: function(p){ localStorage.removeItem(this._k(p)); }, exists: function(p){ return localStorage.getItem(this._k(p)) !== null; }, mkdir: function(p){ localStorage.setItem(this._k(p)+'/.dir', '1'); } };\n`;
      fullJs += `window.__swResolveAsset = function(s){ var k=String(s||'').trim(); if(!k) return ''; if(k in window.__swAssets) return window.__swAssets[k]; var base=k.split('/').pop(); if(base in window.__swAssets) return window.__swAssets[base]; return k; };\n`;
      fullJs += `window.__swResolveAssetText = function(s){ var k=String(s||'').trim(); if(!k) return null; if(k in window.__swTextFiles) return window.__swTextFiles[k]; var clean=k.replace(/^file:\\/\\/\\/android_asset\\//i,'').replace(/^\\.?\\//,''); if(clean in window.__swTextFiles) return window.__swTextFiles[clean]; var base=clean.split('/').pop(); if(base in window.__swTextFiles) return window.__swTextFiles[base]; return null; };\n`;
      fullJs += `window.__swOnReady = function(fn){ if(typeof fn!=='function') return; if(document.readyState!=='loading'){ try{ fn(); }catch(e){ console.error(e); } } else { document.addEventListener('DOMContentLoaded', function(){ try{ fn(); }catch(e){ console.error(e); } }); } };\n`;
      fullJs += `window.__swIsEmbedBlocked = function(rawUrl){ try{ var u=new URL(rawUrl, window.location.href); var h=u.hostname.toLowerCase().replace(/^www\\./,''); var p=u.pathname.toLowerCase(); if(h==='google.com'||/^google\\.[a-z.]{2,6}$/.test(h)){ if(p.indexOf('/maps')===0 && u.search.indexOf('output=embed')>=0) return false; if(p.indexOf('/search')===0 && u.search.indexOf('igu=1')>=0) return false; return true; } if(h==='maps.google.com' && u.search.indexOf('output=embed')>=0) return false; if(h==='youtube.com'||h==='m.youtube.com'||h==='youtu.be'){ return p.indexOf('/embed/')!==0; } var blocked=['facebook.com','m.facebook.com','fb.com','instagram.com','twitter.com','x.com','tiktok.com','github.com','reddit.com','linkedin.com','web.whatsapp.com','telegram.org','web.telegram.org','netflix.com','amazon.com','yahoo.com','bing.com']; return blocked.some(function(b){ return h===b||h.endsWith('.'+b); }); }catch(e){ return false; } };\n`;
      fullJs += `window.__swOpenExternalUrl = function(url){ var t=String(url||'').trim(); if(!t) return; if(window.SketchWebNative && typeof window.SketchWebNative.openInApp==='function'){ window.SketchWebNative.openInApp(t); return; } if(window.SketchWebNative && typeof window.SketchWebNative.openUrl==='function'){ window.SketchWebNative.openUrl(t); return; } try{ var w=window.open(t,'_blank','noopener,noreferrer'); if(!w) window.top.location.href=t; }catch(e){ window.location.href=t; } };\n`;
      fullJs += `window.__swWebLoad = function(id, raw, mode, skipHist){ var el=document.getElementById(id); if(!el) return; var val=String(raw==null?'':raw).trim(); el.dataset.swUrl=val; if(mode==='html'){ el.removeAttribute('src'); el.srcdoc=val; return; } if(mode==='asset'){ var txt=window.__swResolveAssetText(val); if(txt!==null){ el.removeAttribute('src'); el.srcdoc=txt; return; } var aUrl=window.__swResolveAsset(val); el.removeAttribute('srcdoc'); el.src=aUrl; return; } var asText=window.__swResolveAssetText(val); if(asText!==null){ el.removeAttribute('src'); el.srcdoc=asText; return; } if(val in window.__swAssets){ el.removeAttribute('srcdoc'); el.src=window.__swAssets[val]; return; } if(val.charAt(0)==='<'){ el.removeAttribute('src'); el.srcdoc=val; return; } var finalUrl=val; if(/^(https?:|data:|blob:|about:|file:|\\/|\\.\\/)/i.test(val)){ finalUrl=val; } else if(/^[a-zA-Z0-9-]+(\\.[a-zA-Z0-9-]+)+([\\/?#].*)?$/.test(val)||/^localhost(:\\d+)?/i.test(val)){ finalUrl='https://'+val; } else if(val){ el.removeAttribute('src'); el.srcdoc='<div style="font-family:sans-serif;padding:24px;text-align:center;color:#334155;"><h3>Invalid URL</h3><p style="font-size:13px;color:#64748b;">"'+val.replace(/</g,'&lt;')+'" is not a valid URL or asset name.</p><p style="font-size:12px;">Example: <b>https://example.com</b></p></div>'; return; } if(!skipHist){ el._swHist=el._swHist||[]; el._swHist.push(finalUrl); } if(/^https?:/i.test(finalUrl) && window.__swIsEmbedBlocked(finalUrl)){ if(window.SketchWebNative && typeof window.SketchWebNative.openInApp==='function'){ window.SketchWebNative.openInApp(finalUrl); return; } var safeUrl=finalUrl.replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;'); var jsUrl=JSON.stringify(finalUrl).replace(/"/g,'&quot;'); var hostLbl=finalUrl.replace(/^https?:\\/\\//i,'').split('/')[0]; el.removeAttribute('src'); el.srcdoc='<!DOCTYPE html><html dir="rtl" lang="ar"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head><body style="margin:0;font-family:system-ui,sans-serif;background:#f8fafc;color:#0f172a;display:flex;align-items:center;justify-content:center;height:100vh;padding:12px;box-sizing:border-box;overflow:hidden;"><div style="width:100%;max-width:320px;background:#fff;border:1px solid #e2e8f0;border-radius:14px;padding:14px;text-align:center;box-sizing:border-box;"><div style="font-weight:700;font-size:14px;margin-bottom:4px;">'+hostLbl.replace(/</g,'&lt;')+'</div><div style="font-size:11.5px;color:#64748b;margin-bottom:12px;line-height:1.45;">هذا الموقع لا يدعم العرض المصغّر داخل الصفحة، اضغط لفتحه مباشرة.</div><a href="'+safeUrl+'" target="_top" rel="noopener noreferrer" onclick="try{if(parent&&parent.__swOpenExternalUrl){parent.__swOpenExternalUrl('+jsUrl+');return false;}}catch(e){}" style="display:inline-block;background:#2563eb;color:#fff;text-decoration:none;font-size:13px;font-weight:700;padding:10px 22px;border-radius:10px;">فتح الموقع ↗</a></div></body></html>'; el.dataset.swUrl=finalUrl; return; } el.removeAttribute('srcdoc'); el.src=finalUrl; el.dataset.swUrl=finalUrl; };\n`;
      fullJs += `window.__swRuntimeToast = function(msg){ var t=document.createElement('div'); t.textContent=String(msg||''); t.style.cssText='position:fixed;bottom:24px;left:50%;transform:translateX(-50%);background:#0f172a;color:#fff;padding:10px 18px;border-radius:999px;font-size:13px;z-index:99999;box-shadow:0 6px 20px rgba(0,0,0,.35);'; document.body.appendChild(t); setTimeout(function(){ t.remove(); }, 2500); };\n`;
      if (typeof buildComponentsRuntimeJS === 'function') {
        const compRt = buildComponentsRuntimeJS(proj);
        if (compRt) fullJs += compRt + '\n';
      }

      (proj.variables || []).forEach(v => {
        const vn = sanitizeVarName(v, 'myVar');
        fullJs += `window.${vn} = window.${vn} ?? "";\n`;
      });
      (proj.lists || []).forEach(l => {
        const ln = sanitizeVarName(l, 'myList');
        fullJs += `window.${ln} = window.${ln} || [];\n`;
      });

      fullJs += 'window.__swBlockEvents = window.__swBlockEvents || {};\n';

      const lifecycleOrder = ['onCreate', 'initializeLogic', 'onPostCreate', 'onStart', 'onResume'];
      lifecycleOrder.forEach(evKey => {
        const bList = eb[evKey];
        if (!Array.isArray(bList) || !bList.length) return;
        const code = compileBlocksToJS(bList);
        fullJs += `window.__swBlockEvents[${JSON.stringify(evKey)}] = async function() {\n${code}};\n`;
        fullJs += `window.__swOnReady(function() { window.__swBlockEvents[${JSON.stringify(evKey)}](); });\n`;
      });

      for (const [evKey, bList] of Object.entries(eb)) {
        if (!bList || !bList.length || lifecycleOrder.includes(evKey)) continue;
        const code = compileBlocksToJS(bList);
        fullJs += `window.__swBlockEvents[${JSON.stringify(evKey)}] = async function() {\n${code}};\n`;
        if (evKey === 'onBackPressed') {
          fullJs += `window.addEventListener("popstate", function() { window.__swBlockEvents[${JSON.stringify(evKey)}](); });\n`;
        } else if (evKey.startsWith('onClick:')) {
          const vid = evKey.slice('onClick:'.length);
          fullJs += `window.__swOnReady(function() { var el = document.getElementById(${JSON.stringify(vid)}); if (el) el.addEventListener("click", function() { window.__swBlockEvents[${JSON.stringify(evKey)}](); }); });\n`;
        } else if (evKey.startsWith('onInput:')) {
          const vid = evKey.slice('onInput:'.length);
          fullJs += `window.__swOnReady(function() { var el = document.getElementById(${JSON.stringify(vid)}); if (el) el.addEventListener("input", function() { window.__swBlockEvents[${JSON.stringify(evKey)}](); }); });\n`;
        } else if (evKey.startsWith('onChange:')) {
          const vid = evKey.slice('onChange:'.length);
          fullJs += `window.__swOnReady(function() { var el = document.getElementById(${JSON.stringify(vid)}); if (el) el.addEventListener("change", function() { window.__swBlockEvents[${JSON.stringify(evKey)}](); }); });\n`;
        } else if (evKey.startsWith('onLongClick:')) {
          const vid = evKey.slice('onLongClick:'.length);
          fullJs += `window.__swOnReady(function() { var el = document.getElementById(${JSON.stringify(vid)}); if (el) el.addEventListener("contextmenu", function(e) { e.preventDefault(); window.__swBlockEvents[${JSON.stringify(evKey)}](); }); });\n`;
        } else if (evKey.startsWith('onFocus:')) {
          const vid = evKey.slice('onFocus:'.length);
          fullJs += `window.__swOnReady(function() { var el = document.getElementById(${JSON.stringify(vid)}); if (el) el.addEventListener("focus", function() { window.__swBlockEvents[${JSON.stringify(evKey)}](); }); });\n`;
        }
      }
      return fullJs;
    }

    // مزامنة تلقائية للبلوكات داخل script.js بدون تكرار أو حذف كود المستخدم المخصص
    function syncBlocksToCodeFiles(proj = currentProject) {
      if (!proj) return;
      proj.files = proj.files || [];
      let jsFile = proj.files.find(f => f.name === 'script.js');
      if (!jsFile) {
        jsFile = { name: 'script.js', content: '' };
        proj.files.push(jsFile);
      }
      const compiled = compileAllProjectBlocks(proj);
      const current = jsFile.content || '';
      const escapedStart = SW_BLOCKS_START.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const escapedEnd = SW_BLOCKS_END.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const blockRegex = new RegExp(`\\n?${escapedStart}[\\s\\S]*?${escapedEnd}\\n?`, 'g');
      const userOnly = current.replace(blockRegex, '').trim();

      if (compiled.trim()) {
        const managedBlock = `${SW_BLOCKS_START}\n${compiled.trim()}\n${SW_BLOCKS_END}`;
        jsFile.content = userOnly ? `${userOnly}\n\n${managedBlock}\n` : `${managedBlock}\n`;
      } else {
        jsFile.content = userOnly;
      }

      updateBlocksTabBadge();
      const area = document.getElementById('liveCodeArea');
      if (typeof currentCodeFile !== 'undefined' && currentCodeFile === 'script.js' && typeof loadCodeAreaContent === 'function' && document.activeElement !== area) {
        loadCodeAreaContent();
      }
    }

    function showBlocksCodeModal() {
      syncBlocksToCodeFiles(currentProject);
      const code = compileAllProjectBlocks(currentProject);
      openModal('كود JavaScript المترجم من البلوكات', `
        <div style="font-size:0.78rem;color:#34d399;margin-bottom:8px;">✅ يتم تحديث هذا الكود تلقائياً داخل ملف <b>script.js</b> مع كل تعديل في البلوكات.</div>
        <pre style="background:#0f172a; color:#38bdf8; padding:12px; border-radius:8px; font-family:monospace; font-size:12px; max-height:52vh; overflow:auto; direction:ltr; text-align:left;"><code>${escapeHtml(code || '// لا توجد بلوكات حالياً')}</code></pre>
        <div style="display:flex; gap:8px; margin-top:10px;">
          <button class="sw-btn primary" style="flex:1;" onclick="closeModal(); openFileInCodeTab('script.js')">💻 فتح في محرر الأكواد (script.js)</button>
          <button class="sw-btn" onclick="closeModal()">إغلاق</button>
        </div>
      `, true);
    }

    function injectBlocksCodeToScriptFile() {
      syncBlocksToCodeFiles(currentProject);
      autoSaveCurrent();
      closeModal();
      openFileInCodeTab('script.js');
      showToast('تمت مزامنة البلوكات مع script.js ✅');
    }

    function addSwVariable(isCustom) {
      swPrompt(isCustom ? 'أدخل اسم المتغير المخصص:' : 'أدخل اسم المتغير (Variable):', 'myVar', (val) => {
        if (!val || !val.trim()) return;
        const clean = sanitizeVarName(val.trim(), 'myVar');
        currentProject.variables = currentProject.variables || [];
        if (!currentProject.variables.includes(clean)) currentProject.variables.push(clean);
        syncBlocksToCodeFiles(currentProject);
        autoSaveCurrent();
        renderBlocksTab();
      });
    }

    function removeSwVariable() {
      if (currentProject.variables?.length) {
        currentProject.variables.pop();
        syncBlocksToCodeFiles(currentProject);
        autoSaveCurrent();
        renderBlocksTab();
      }
    }

    function addSwList() {
      swPrompt('أدخل اسم القائمة (List):', 'myList', (val) => {
        if (!val || !val.trim()) return;
        const clean = sanitizeVarName(val.trim(), 'myList');
        currentProject.lists = currentProject.lists || [];
        if (!currentProject.lists.includes(clean)) currentProject.lists.push(clean);
        syncBlocksToCodeFiles(currentProject);
        autoSaveCurrent();
        renderBlocksTab();
      });
    }

    function removeSwList() {
      if (currentProject.lists?.length) {
        currentProject.lists.pop();
        syncBlocksToCodeFiles(currentProject);
        autoSaveCurrent();
        renderBlocksTab();
      }
    }
