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
    let blkInsertIdx = null; // فهرس الإدراج داخل بلوك C أو في نهاية السلسلة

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
      (function walk(list) {
        (list || []).forEach(n => {
          views.push(n);
          if (n.children) walk(n.children);
        });
      })(currentProject ? currentProject.tree : []);
      return views;
    }

    function collectEventChoices() {
      const choices = [
        { id: 'onCreate', title: 'onCreate', ar: 'عند بدء النشاط (onCreate)', subtitle: 'Activity • DOMContentLoaded' },
        { id: 'onBackPressed', title: 'onBackPressed', ar: 'عند زر الرجوع (onBackPressed)', subtitle: 'Activity • popstate' }
      ];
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
        return `<div class="swb-empty-drop">اسحب أي بلوك من الأسفل أو اضغط عليه لتركيبه هنا — يُترجم تلقائياً إلى <b>script.js</b></div>`;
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

      const eventChoices = collectEventChoices();
      if (!eventChoices.some(x => x.id === blkEventName)) blkEventName = 'onCreate';
      const curChoice = eventChoices.find(x => x.id === blkEventName) || eventChoices[0];
      const curBlocks = getCurEventBlocks();
      const c = BLK_CATS[blkCat] || BLK_CATS[0];
      const q = blkSearch.trim().toLowerCase();
      const filteredBlocks = q
        ? BLK_CATS.flatMap((cat, ci) => cat[2].filter(t => t.toLowerCase().includes(q)).map(t => ({ t, color: cat[1], ci })))
        : c[2].map(t => ({ t, color: c[1], ci: blkCat }));
      const projViews = collectProjectViews();
      const totalBlocks = countTotalProjectBlocks(currentProject);

      const renderedWorkspace = renderWorkspaceStackHtml(curBlocks);

      p.innerHTML = `<style>
        .swb-root{display:flex;flex-direction:column;flex:1;height:100%;background:#1e222a;color:#f1f5f9;position:relative;overflow:hidden;direction:ltr;font-family:'Roboto','Segoe UI',sans-serif}
        .swb-header{min-height:50px;background:#008DCD;color:#fff;display:flex;align-items:center;justify-content:space-between;padding:4px 8px;box-shadow:0 2px 6px rgba(0,0,0,0.35);flex-shrink:0;gap:6px;z-index:10}
        .swb-header .sw-icon-btn{color:#fff}
        .swb-ev-title{display:flex;flex-direction:column;line-height:1.15;min-width:0;flex:1}
        .swb-ev-title select{background:rgba(0,0,0,0.22);border:1px solid rgba(255,255,255,0.28);border-radius:6px;color:#fff;font-size:0.8rem;font-weight:700;outline:none;padding:4px 8px;max-width:100%}
        .swb-ev-title select option{background:#1e222a;color:#fff}
        .swb-ev-title span{font-size:0.65rem;color:rgba(255,255,255,0.88);margin-top:2px;display:flex;gap:6px;align-items:center;flex-wrap:wrap}
        .swb-sync-pill{background:rgba(16,185,129,0.28);color:#d1fae5;border:1px solid rgba(209,250,229,0.4);padding:1px 6px;border-radius:999px;font-size:0.62rem;font-weight:700}

        /* مساحة العمل على نمط Sketchware Pro */
        .swb-workspace{
          flex:1;overflow:auto;padding:18px 14px 96px;position:relative;
          background-color:#f4f6f9;
          background-image:radial-gradient(#cbd5e1 1px, transparent 1px);
          background-size:18px 18px;
          color:#1e293b;
        }
        .swb-workspace.drop-hot{outline:3px dashed #008DCD;outline-offset:-6px;background-color:#e0f2fe}
        .swb-stack{display:flex;flex-direction:column;align-items:flex-start;position:relative}

        /* بلوك الحدث العلوي (Hat Block) المطابق لسكتشوير */
        .swb-hat{
          position:relative;display:inline-flex;align-items:center;gap:7px;
          background:#E1A91A;color:#fff;font-size:13px;font-weight:700;
          padding:12px 16px 10px 14px;min-height:42px;
          border-radius:26px 26px 5px 5px;
          box-shadow:inset 0 2px 0 rgba(255,255,255,0.38), inset 0 -2px 0 rgba(0,0,0,0.22), 0 2px 4px rgba(0,0,0,0.22);
          margin-bottom:0;z-index:2;
        }
        .swb-hat::after{
          content:"";position:absolute;bottom:-5px;left:16px;width:18px;height:6px;
          background:#E1A91A;border-radius:0 0 4px 4px;
          box-shadow:inset 0 -2px 0 rgba(0,0,0,0.22);z-index:4;
        }

        /* البلوكات المترابطة بأسلوب سكتشوير (Jigsaw Interlocking) */
        .swb-piece{
          position:relative;background:var(--blk-bg,#4A6CD4);color:#fff;
          font-size:12px;font-weight:700;letter-spacing:0.1px;
          padding:7px 11px 7px 10px;min-height:36px;
          border-radius:4px;display:inline-flex;align-items:center;gap:5px;flex-wrap:wrap;
          width:max-content;max-width:100%;cursor:pointer;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;
          box-shadow:inset 0 1px 0 rgba(255,255,255,0.34), inset 0 -2px 0 rgba(0,0,0,0.24), 0 1px 2px rgba(0,0,0,0.2);
          margin:0 0 0 0;z-index:1;
        }
        /* تجويف علوي + لسان سفلي متشابك بلا فراغات */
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

        /* بلوكات التحكم C-Shaped المطابقة تماماً لـ Sketchware Pro */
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
          position:relative;
          box-shadow:inset 1px 0 0 rgba(0,0,0,0.14);
        }
        .swb-c-unclosed-hint{font-size:10px;color:#94a3b8;padding:4px 8px;font-style:italic}
        .swb-cap-lbl{font-size:11px;font-weight:700;opacity:0.95}
        .swb-asd-tag{background:#263238;color:#80cbc4;font-size:9px;font-weight:800;padding:2px 5px;border-radius:3px;letter-spacing:0.5px}

        /* الخانات المطابقة لسكتشوير: مستطيل للنص، بيضاوي للرقم، سداسي للشرط، قائمة منسدلة للمتغيرات والعناصر */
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
          box-shadow:inset 0 1px 0 rgba(255,255,255,0.35), 0 1px 3px rgba(0,0,0,0.25);
        }

        .swb-act-group{display:inline-flex;align-items:center;gap:2px;margin-left:6px}
        .swb-mini-btn{background:rgba(0,0,0,0.28);color:#fff;border:none;border-radius:3px;padding:2px 6px;font-size:10px;cursor:pointer;line-height:1.2}
        .swb-mini-btn.add-in{background:rgba(16,185,129,0.85)}
        .swb-mini-btn.del{background:rgba(220,38,38,0.88)}

        .swb-insert-marker{
          background:#0284c7;color:#fff;font-size:10.5px;font-weight:700;
          padding:3px 10px;border-radius:999px;margin:4px 0 2px 10px;direction:rtl;
        }
        .swb-empty-drop{
          margin-top:12px;padding:12px 14px;border:1.5px dashed #94a3b8;border-radius:8px;
          color:#475569;font-size:0.78rem;background:rgba(255,255,255,0.75);direction:rtl;text-align:right;max-width:340px;
        }

        /* زر فتح/إغلاق مكتبة البلوكات السفلي مثل Sketchware */
        .swb-fab{
          position:absolute;right:14px;bottom:${blkTrayOpen ? '47%' : '14px'};
          width:48px;height:48px;border-radius:50%;background:#008DCD;color:#fff;border:none;
          display:flex;align-items:center;justify-content:center;font-size:1.3rem;
          box-shadow:0 4px 12px rgba(0,0,0,0.42);cursor:pointer;z-index:25;
        }

        /* الدرج السفلي لمكتبة البلوكات المطابق لـ Sketchware Pro */
        .swb-tray{
          height:46%;min-height:235px;background:#ffffff;color:#1e293b;
          border-top:2px solid #cbd5e1;display:${blkTrayOpen ? 'flex' : 'none'};flex-shrink:0;
        }
        .swb-tray-left{
          flex:1;overflow-y:auto;padding:10px 10px 22px;display:flex;flex-direction:column;gap:4px;
          background:#f8fafc;border-right:1px solid #e2e8f0;
        }
        .swb-sw-btn{
          background:#e2e8f0;border:1px solid #cbd5e1;color:#0f172a;
          padding:7px 10px;border-radius:18px;font-size:0.74rem;font-weight:700;
          text-align:center;cursor:pointer;
        }
        .swb-sw-btn:active{background:#cbd5e1}
        .swb-sec-pill{
          background:#e2e8f0;color:#475569;font-size:0.68rem;padding:3px 9px;border-radius:10px;
          margin:6px 0 4px;width:max-content;font-weight:700;
        }
        .swb-view-chip{
          background:#4A6CD4;color:#fff;font-size:0.72rem;font-weight:700;padding:5px 10px;
          border-radius:4px;display:inline-flex;align-items:center;gap:5px;width:max-content;cursor:pointer;
          box-shadow:inset 0 -2px 0 rgba(0,0,0,0.2);
        }
        .swb-tray-right{
          width:118px;overflow-y:auto;background:#ffffff;display:flex;flex-direction:column;
          border-left:1px solid #e2e8f0;
        }
        .swb-search-box{padding:6px;border-bottom:1px solid #e2e8f0;background:#f8fafc}
        .swb-search-box input{
          width:100%;background:#ffffff;border:1px solid #cbd5e1;border-radius:6px;
          padding:5px 6px;color:#0f172a;font-size:0.72rem;outline:none;
        }
        .swb-cat-item{
          padding:9px 8px;font-size:0.75rem;border-left:6px solid;cursor:pointer;
          white-space:nowrap;font-weight:700;border-bottom:1px solid #f1f5f9;
        }
      </style>
      <div class="swb-root">
        <div class="swb-header">
          <div style="display:flex;align-items:center;gap:6px;flex:1;min-width:0;">
            <button class="sw-icon-btn" onclick="switchMainTab('view', document.querySelector('.sw-tab-btn[data-mtab=view]'))" title="رجوع للتصميم">←</button>
            <div class="swb-ev-title">
              <select onchange="blkEventName=this.value; blkInsertIdx=null; renderBlocksTab()">
                ${eventChoices.map(ec => {
                  const cnt = (currentProject.eventBlocks[ec.id] || []).length;
                  return `<option value="${escapeAttr(ec.id)}" ${ec.id === blkEventName ? 'selected' : ''}>${escapeHtml(ec.title)} — ${escapeHtml(ec.ar)}${cnt ? ` (${cnt})` : ''}</option>`;
                }).join('')}
              </select>
              <span>${escapeHtml(curChoice.subtitle)} <span class="swb-sync-pill">script.js (${totalBlocks})</span></span>
            </div>
          </div>
          <div style="display:flex;align-items:center;gap:2px;flex-shrink:0;">
            ${blkInsertIdx !== null ? `<button class="sw-icon-btn" onclick="blkInsertIdx=null; renderBlocksTab();" title="إلغاء الإدراج بالداخل">✖</button>` : ''}
            <button class="sw-icon-btn" onclick="showBlocksCodeModal()" title="عرض الكود المترجم">&lt;&gt;</button>
            <button class="sw-icon-btn" onclick="undoBlock()" title="تراجع">↶</button>
            <button class="sw-icon-btn" onclick="clearEventBlocks()" title="مسح بلوكات الحدث">🗑️</button>
          </div>
        </div>

        <div class="swb-workspace" id="swBlocksWorkspace">
          <div class="swb-stack">
            <div class="swb-hat"><span>⚡</span><span>${escapeHtml(curChoice.title)}</span></div>
            ${renderedWorkspace}
          </div>
        </div>

        <button class="swb-fab" onclick="blkTrayOpen=!blkTrayOpen; renderBlocksTab();" title="مكتبة البلوكات">🧩</button>

        <div class="swb-tray">
          <div class="swb-tray-left">
            ${blkCat === 0 && !q ? `
              <div style="display:flex;flex-direction:column;gap:5px;margin-bottom:6px;">
                <div style="display:flex;gap:6px;">
                  <button type="button" class="swb-sw-btn" style="flex:1;" onclick="addSwVariable(false)">Add variable</button>
                  <button type="button" class="swb-sw-btn" style="flex:1;" onclick="addSwVariable(true)">Add custom variable</button>
                </div>
                <button type="button" class="swb-sw-btn" onclick="removeSwVariable()">Remove variable</button>
              </div>
              ${currentProject.variables.length ? `<div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:6px;">
                ${currentProject.variables.map(v => `<div class="swb-var-pill" style="background:#EE7D16;" onclick="addBlock(0, 'set %m to %s', ['${escapeJs(sanitizeVarName(v))}',''])">${escapeHtml(v)}</div>`).join('')}
              </div>` : ''}
            ` : ''}

            ${blkCat === 1 && !q ? `
              <div style="display:flex;gap:6px;margin-bottom:4px;">
                <button type="button" class="swb-sw-btn" style="flex:1;" onclick="addSwList()">Add list</button>
                <button type="button" class="swb-sw-btn" style="flex:1;" onclick="removeSwList()">Remove list</button>
              </div>
              ${currentProject.lists.length ? `<div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:6px;">
                ${currentProject.lists.map(l => `<div class="swb-var-pill" style="background:#CC5B22;" onclick="addBlock(1, 'add %s to %l', ['item','${escapeJs(sanitizeVarName(l))}'])">${escapeHtml(l)}</div>`).join('')}
              </div>` : ''}
            ` : ''}

            <div class="swb-sec-pill">${q ? `Search (${filteredBlocks.length})` : (c[0] === 'File' ? `FileUtil Blocks (${filteredBlocks.length})` : `${c[0]} (${filteredBlocks.length})`)}</div>
            ${filteredBlocks.length
              ? filteredBlocks.map(item => {
                  const piece = renderBlockPiece(item.t, item.color, -1, false, 'tray-blk');
                  return `<div class="swb-tray-draggable" data-ci="${item.ci}" data-tpl="${escapeAttr(item.t)}" data-col="${escapeAttr(item.color)}">${piece}</div>`;
                }).join('')
              : '<div style="font-size:0.75rem;color:#64748b;">لا توجد نتائج مطابقة</div>'}

            <div class="swb-sec-pill">Views (${projViews.length})</div>
            <div style="display:flex;flex-direction:column;gap:5px;">
              ${projViews.length
                ? projViews.map(v => `<div class="swb-view-chip" onclick="selectViewQuickBlock('${escapeJs(v.id)}')"><span>${escapeHtml(getSwViewClassLabel(v))} : ${escapeHtml(v.id)}</span></div>`).join('')
                : `<div style="font-size:0.74rem;color:#64748b;direction:rtl;">اسحب عنصراً في شاشة التصميم ليظهر هنا تلقائياً</div>`}
            </div>
          </div>

          <div class="swb-tray-right">
            <div class="swb-search-box">
              <input placeholder="Search..." value="${escapeAttr(blkSearch)}" oninput="blkSearch=this.value; renderBlocksTab();">
            </div>
            ${BLK_CATS.map((x, i) => `<div class="swb-cat-item" style="border-left-color:${x[1]};background:${i === blkCat && !q ? x[1] : '#ffffff'};color:${i === blkCat && !q ? '#ffffff' : '#1e293b'};" onclick="blkSearch=''; blkCat=${i}; renderBlocksTab()">${x[0]}</div>`).join('')}
          </div>
        </div>
      </div>`;

      bindBlockTrayInteractions();
      updateBlocksTabBadge();
    }

    function bindBlockTrayInteractions() {
      const ws = document.getElementById('swBlocksWorkspace');
      document.querySelectorAll('.swb-tray-draggable').forEach(wrap => {
        const ci = Number(wrap.dataset.ci || 0);
        const tpl = wrap.dataset.tpl || '';
        const col = wrap.dataset.col || '#4A6CD4';
        let sx = 0, sy = 0, dragging = false, decided = false, ghost = null, touchHandled = false;

        function cleanupBlockDrag() {
          dragging = false;
          decided = false;
          if (ghost) { ghost.remove(); ghost = null; }
          if (ws) ws.classList.remove('drop-hot');
        }

        wrap.addEventListener('contextmenu', e => { e.preventDefault(); cleanupBlockDrag(); });
        wrap.addEventListener('touchstart', e => {
          if (e.touches.length !== 1) return;
          const t = e.touches[0];
          sx = t.clientX; sy = t.clientY;
          dragging = false; decided = false; touchHandled = true;
        }, { passive: true });

        wrap.addEventListener('touchmove', e => {
          const t = e.touches[0];
          const dx = t.clientX - sx, dy = t.clientY - sy;
          if (!decided) {
            if (Math.abs(dy) > 10 && dy < -8) {
              decided = true; dragging = true;
              ghost = document.createElement('div');
              ghost.className = 'touch-ghost';
              ghost.style.background = col;
              ghost.style.color = '#fff';
              ghost.textContent = tpl.replace(/%[sbnvlm]/g, '[ ]');
              ghost.style.left = t.clientX + 'px';
              ghost.style.top = t.clientY + 'px';
              document.body.appendChild(ghost);
            } else if (Math.abs(dx) > 10 || Math.abs(dy) > 10) {
              decided = true; dragging = false;
              return;
            }
          }
          if (dragging && ghost) {
            e.preventDefault();
            ghost.style.left = t.clientX + 'px';
            ghost.style.top = t.clientY + 'px';
            if (ws) {
              const r = ws.getBoundingClientRect();
              ws.classList.toggle('drop-hot', t.clientX >= r.left && t.clientX <= r.right && t.clientY >= r.top && t.clientY <= r.bottom);
            }
          }
        }, { passive: false });

        wrap.addEventListener('touchend', e => {
          const t = e.changedTouches[0];
          if (dragging) {
            let droppedInWs = false;
            if (ws) {
              const r = ws.getBoundingClientRect();
              droppedInWs = t.clientX >= r.left && t.clientX <= r.right && t.clientY >= r.top && t.clientY <= r.bottom;
            }
            cleanupBlockDrag();
            if (droppedInWs) addBlock(ci, tpl);
          } else if (!decided) {
            addBlock(ci, tpl);
          }
        });

        wrap.addEventListener('touchcancel', cleanupBlockDrag);
        wrap.addEventListener('click', () => {
          if (touchHandled) { touchHandled = false; return; }
          addBlock(ci, tpl);
        });
      });
    }

    function selectViewQuickBlock(viewId) {
      openModal(`View: ${viewId}`, `
        <div style="display:flex;flex-direction:column;gap:8px;">
          <button class="sw-btn primary" onclick="closeModal(); blkEventName='onClick:${escapeJs(viewId)}'; blkInsertIdx=null; renderBlocksTab(); showToast('when ${escapeJs(viewId)} onClick ⚡')">⚡ when ${escapeHtml(viewId)} onClick</button>
          <button class="sw-btn" onclick="closeModal(); addBlock(6, '%v setText %s', ['${escapeJs(viewId)}', 'نص جديد'])">📝 ${escapeHtml(viewId)} setText</button>
          <button class="sw-btn" onclick="closeModal(); addBlock(6, '%v toggleVisibility', ['${escapeJs(viewId)}'])">👁️ ${escapeHtml(viewId)} toggleVisibility</button>
          <button class="sw-btn" onclick="closeModal(); addBlock(6, '%v setBackgroundColor %s', ['${escapeJs(viewId)}', '#2563eb'])">🎨 ${escapeHtml(viewId)} setBackgroundColor</button>
        </div>
      `);
    }

    function buildDefaultSlots(t, presetValues, projViews) {
      const slots = [];
      const matches = t.match(/%([sbnvlm])/g) || [];
      const firstVar = (currentProject && currentProject.variables && currentProject.variables[0]) || 'myVar';
      const firstList = (currentProject && currentProject.lists && currentProject.lists[0]) || 'myList';
      matches.forEach((m, idx) => {
        if (presetValues && presetValues[idx] !== undefined) {
          slots.push(presetValues[idx]);
          return;
        }
        const k = m.charAt(1);
        if (k === 'v') slots.push(projViews[0] ? projViews[0].id : 'view1');
        else if (k === 'm') slots.push(firstVar);
        else if (k === 'l') slots.push(firstList);
        else if (k === 'n') slots.push(t.includes('ms') ? '1000' : (t.includes('repeat') ? '5' : '1'));
        else if (k === 'b') slots.push('true');
        else if (t === 'add source directly %s') slots.push('// اكتب كود JavaScript هنا');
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
      if (t.includes('%v') && !projViews.length) return showToast('⚠️ اسحب عنصراً إلى شاشة التصميم أولاً!');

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
      cur.pop();
      if (blkInsertIdx !== null && blkInsertIdx > cur.length) blkInsertIdx = null;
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
        const views = collectProjectViews();
        openModal('Select View', `<div style="display:flex;flex-direction:column;gap:6px;">${views.map(v => `<div class="sw-menu-row" style="background:var(--sw-surface-2);border:1px solid var(--sw-border);border-radius:8px;padding:8px 10px;" onclick="saveBlockSlotVal(${blockIdx}, ${slotIdx}, '${escapeJs(v.id)}')"><div class="sw-menu-txt"><strong>${escapeHtml(v.id)}</strong><span>${escapeHtml(v.type)}${v.name ? ' • ' + escapeHtml(v.name) : ''}</span></div></div>`).join('')}</div>`);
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
          js += `${indent}(function(){ var el=document.getElementById(${JSON.stringify(v[0]||'webview1')}); if(el){ el.removeAttribute('srcdoc'); el.src=${JSON.stringify(v[1]||'https://example.com')}; } })();\n`;
        } else if (t === 'WebView %v loadAsset %s' || t === 'webview %v load asset %s') {
          js += `${indent}(function(){ var el=document.getElementById(${JSON.stringify(v[0]||'webview1')}); if(el){ var c=window.__swResolveAssetText(${JSON.stringify(v[1]||'')}); if(c!==null){ el.srcdoc=c; } else { el.src=window.__swResolveAsset(${JSON.stringify(v[1]||'')}); } } })();\n`;
        } else if (t === 'WebView %v loadHtml %s' || t === 'webview %v load html %s') {
          js += `${indent}(function(){ var el=document.getElementById(${JSON.stringify(v[0]||'webview1')}); if(el) el.srcdoc=${JSON.stringify(v[1]||'<h1>Hello</h1>')}; })();\n`;
        } else if (t === 'WebView %v getUrl into %m') {
          js += `${indent}(function(){ var el=document.getElementById(${JSON.stringify(v[0]||'webview1')}); window.${sanitizeVarName(v[1],'url')} = el ? (el.src || '') : ''; })();\n`;
        } else if (t === 'WebView %v getProgress into %m') {
          js += `${indent}window.${sanitizeVarName(v[1],'progress')} = 100;\n`;
        } else if (t === 'WebView %v setCacheMode %s') {
          js += `${indent}(function(){ var el=document.getElementById(${JSON.stringify(v[0]||'webview1')}); if(el) el.dataset.cacheMode=${JSON.stringify(v[1]||'LOAD_DEFAULT')}; })();\n`;
        } else if (t === 'WebView %v canGoBack into %m') {
          js += `${indent}window.${sanitizeVarName(v[1],'canBack')} = window.history.length > 1;\n`;
        } else if (t === 'WebView %v canGoForward into %m') {
          js += `${indent}window.${sanitizeVarName(v[1],'canFwd')} = false;\n`;
        } else if (t === 'WebView %v goBack') {
          js += `${indent}(function(){ var el=document.getElementById(${JSON.stringify(v[0]||'webview1')}); try{ if(el && el.contentWindow) el.contentWindow.history.back(); }catch(e){} })();\n`;
        } else if (t === 'WebView %v goForward') {
          js += `${indent}(function(){ var el=document.getElementById(${JSON.stringify(v[0]||'webview1')}); try{ if(el && el.contentWindow) el.contentWindow.history.forward(); }catch(e){} })();\n`;
        } else if (t === 'WebView %v reload') {
          js += `${indent}(function(){ var el=document.getElementById(${JSON.stringify(v[0]||'webview1')}); if(el && el.src){ el.src = el.src; } })();\n`;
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
      fullJs += `window.__swResolveAsset = function(s){ return window.__swAssets[s] || s; };\n`;
      fullJs += `window.__swResolveAssetText = function(s){ return (s in window.__swTextFiles) ? window.__swTextFiles[s] : null; };\n`;
      fullJs += `window.__swRuntimeToast = function(msg){ var t=document.createElement('div'); t.textContent=String(msg||''); t.style.cssText='position:fixed;bottom:24px;left:50%;transform:translateX(-50%);background:#0f172a;color:#fff;padding:10px 18px;border-radius:999px;font-size:13px;z-index:99999;box-shadow:0 6px 20px rgba(0,0,0,.35);'; document.body.appendChild(t); setTimeout(function(){ t.remove(); }, 2500); };\n`;

      (proj.variables || []).forEach(v => {
        const vn = sanitizeVarName(v, 'myVar');
        fullJs += `window.${vn} = window.${vn} ?? "";\n`;
      });
      (proj.lists || []).forEach(l => {
        const ln = sanitizeVarName(l, 'myList');
        fullJs += `window.${ln} = window.${ln} || [];\n`;
      });

      fullJs += 'window.__swBlockEvents = window.__swBlockEvents || {};\n';

      for (const [evKey, bList] of Object.entries(eb)) {
        if (!bList || !bList.length) continue;
        const code = compileBlocksToJS(bList);
        if (evKey === 'onCreate') {
          fullJs += `document.addEventListener("DOMContentLoaded", async function() {\n${code}});\n`;
        } else if (evKey === 'onBackPressed') {
          fullJs += `window.addEventListener("popstate", async function() {\n${code}});\n`;
        } else if (evKey.startsWith('onClick:')) {
          const vid = evKey.slice('onClick:'.length);
          fullJs += `window.__swBlockEvents[${JSON.stringify(evKey)}] = async function() {\n${code}};\n`;
          fullJs += `document.addEventListener("DOMContentLoaded", function() { var el = document.getElementById(${JSON.stringify(vid)}); if (el) el.addEventListener("click", function() { window.__swBlockEvents[${JSON.stringify(evKey)}](); }); });\n`;
        } else if (evKey.startsWith('onInput:')) {
          const vid = evKey.slice('onInput:'.length);
          fullJs += `window.__swBlockEvents[${JSON.stringify(evKey)}] = async function() {\n${code}};\n`;
          fullJs += `document.addEventListener("DOMContentLoaded", function() { var el = document.getElementById(${JSON.stringify(vid)}); if (el) el.addEventListener("input", function() { window.__swBlockEvents[${JSON.stringify(evKey)}](); }); });\n`;
        } else if (evKey.startsWith('onChange:')) {
          const vid = evKey.slice('onChange:'.length);
          fullJs += `window.__swBlockEvents[${JSON.stringify(evKey)}] = async function() {\n${code}};\n`;
          fullJs += `document.addEventListener("DOMContentLoaded", function() { var el = document.getElementById(${JSON.stringify(vid)}); if (el) el.addEventListener("change", function() { window.__swBlockEvents[${JSON.stringify(evKey)}](); }); });\n`;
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
