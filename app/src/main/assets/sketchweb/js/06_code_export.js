    // ===== محرر الأكواد الاحترافي (Pro Code Editor) =====
    const SW_AC_DICT = [
      { label: '<div></div>', type: 'HTML', cursorOffset: 5 },
      { label: '<section></section>', type: 'HTML', cursorOffset: 9 },
      { label: '<header></header>', type: 'HTML', cursorOffset: 8 },
      { label: '<button type="button"></button>', type: 'HTML', cursorOffset: 22 },
      { label: '<input type="text" placeholder="" />', type: 'HTML', cursorOffset: 33 },
      { label: '<img src="" alt="" />', type: 'HTML', cursorOffset: 10 },
      { label: '<a href=""></a>', type: 'HTML', cursorOffset: 9 },
      { label: '<video src="" controls></video>', type: 'HTML', cursorOffset: 12 },
      { label: '<audio src="" controls></audio>', type: 'HTML', cursorOffset: 12 },
      { label: '<style></style>', type: 'HTML', cursorOffset: 7 },
      { label: '<script><\/script>', type: 'HTML', cursorOffset: 8 },
      { label: 'display: flex;', type: 'CSS' },
      { label: 'flex-direction: column;', type: 'CSS' },
      { label: 'justify-content: center;', type: 'CSS' },
      { label: 'align-items: center;', type: 'CSS' },
      { label: 'grid-template-columns: 1fr 1fr;', type: 'CSS' },
      { label: 'background-color: ', type: 'CSS' },
      { label: 'border-radius: 12px;', type: 'CSS' },
      { label: 'box-shadow: 0 4px 14px rgba(0,0,0,0.12);', type: 'CSS' },
      { label: 'transition: all 0.2s ease;', type: 'CSS' },
      { label: 'function name() {\n  \n}', type: 'JS', cursorOffset: 9 },
      { label: 'const  = ;', type: 'JS', cursorOffset: 6 },
      { label: 'document.getElementById("")', type: 'DOM', cursorOffset: 25 },
      { label: 'document.querySelector("")', type: 'DOM', cursorOffset: 24 },
      { label: 'addEventListener("click", () => {\n  \n});', type: 'DOM', cursorOffset: 36 },
      { label: 'localStorage.setItem("", "");', type: 'WEB', cursorOffset: 22 },
      { label: 'localStorage.getItem("")', type: 'WEB', cursorOffset: 22 },
      { label: 'fetch("").then(r => r.json())', type: 'NET', cursorOffset: 7 },
      { label: 'firebase.database().ref("")', type: 'FB', cursorOffset: 25 },
      { label: 'firebase.firestore().collection("")', type: 'FB', cursorOffset: 33 },
      { label: 'console.log()', type: 'JS', cursorOffset: 12 },
      { label: 'alert("")', type: 'JS', cursorOffset: 7 }
    ];

    let acMatches = [], acPrefixStart = 0, codeHistoryMap = {}, codeFindIndex = -1;

    function getCodeHist() {
      if (!codeHistoryMap[currentCodeFile]) codeHistoryMap[currentCodeFile] = { undo: [], redo: [], last: '' };
      return codeHistoryMap[currentCodeFile];
    }

    function updateCodeUndoRedoUI() {
      const h = getCodeHist();
      const bu = document.getElementById('btnCodeUndo'), br = document.getElementById('btnCodeRedo');
      if (bu) bu.disabled = h.undo.length === 0;
      if (br) br.disabled = h.redo.length === 0;
    }

    function pushCodeHistory(newVal) {
      const h = getCodeHist();
      if (h.last === newVal) return;
      h.undo.push(h.last);
      if (h.undo.length > 80) h.undo.shift();
      h.redo = [];
      h.last = newVal;
      updateCodeUndoRedoUI();
    }

    function codeUndo() {
      const area = document.getElementById('liveCodeArea'), h = getCodeHist();
      if (!area || !h.undo.length) return;
      h.redo.push(area.value);
      const prev = h.undo.pop();
      h.last = prev;
      area.value = prev;
      updateCodeHighlight();
      updateCodeUndoRedoUI();
      updateCodeCursorStatus();
      hideAutocompleteBox();
    }

    function codeRedo() {
      const area = document.getElementById('liveCodeArea'), h = getCodeHist();
      if (!area || !h.redo.length) return;
      h.undo.push(area.value);
      const next = h.redo.pop();
      h.last = next;
      area.value = next;
      updateCodeHighlight();
      updateCodeUndoRedoUI();
      updateCodeCursorStatus();
      hideAutocompleteBox();
    }

    function applyCodeEditorPrefs() {
      const shell = document.getElementById('proEditorShell');
      const wrapBtn = document.getElementById('btnCodeWrap');
      const synBtn = document.getElementById('btnCodeSyntax');
      const fs = Math.max(10, Math.min(22, Number(appPrefs.codeFontSize || 13)));
      const lh = Math.round(fs * 1.6);
      const syntaxOn = Boolean(appPrefs.codeSyntaxHighlight);
      if (shell) {
        shell.style.setProperty('--ed-fs', fs + 'px');
        shell.style.setProperty('--ed-lh', lh + 'px');
        shell.classList.toggle('wrap-on', !!appPrefs.codeWordWrap);
        shell.classList.toggle('syntax-on', syntaxOn);
      }
      if (wrapBtn) wrapBtn.classList.toggle('active-state', !!appPrefs.codeWordWrap);
      if (synBtn) synBtn.classList.toggle('active-state', syntaxOn);
    }

    function changeCodeFontSize(delta) {
      appPrefs.codeFontSize = Math.max(10, Math.min(22, Number(appPrefs.codeFontSize || 13) + delta));
      saveAppPrefs();
      applyCodeEditorPrefs();
      updateCodeCursorStatus();
    }

    function toggleCodeWrap() {
      appPrefs.codeWordWrap = !appPrefs.codeWordWrap;
      saveAppPrefs();
      applyCodeEditorPrefs();
      showToast(appPrefs.codeWordWrap ? 'تم تفعيل التفاف النص ↩' : 'تم تعطيل التفاف النص');
    }

    function toggleCodeSyntax() {
      appPrefs.codeSyntaxHighlight = !appPrefs.codeSyntaxHighlight;
      saveAppPrefs();
      applyCodeEditorPrefs();
      updateCodeHighlight();
      showToast(appPrefs.codeSyntaxHighlight ? 'تم تفعيل تلوين الأكواد 🎨' : 'الوضع الدقيق للمؤشر (نص مباشر) ✅');
    }

    function moveCodeCursor(dir) {
      const area = document.getElementById('liveCodeArea');
      if (!area) return;
      const val = area.value || '';
      let pos = area.selectionStart || 0;
      const lineStart = val.lastIndexOf('\n', pos - 1) + 1;
      let lineEnd = val.indexOf('\n', pos);
      if (lineEnd === -1) lineEnd = val.length;
      const col = pos - lineStart;

      if (dir === 'left') {
        pos = Math.max(0, pos - 1);
      } else if (dir === 'right') {
        pos = Math.min(val.length, pos + 1);
      } else if (dir === 'home') {
        pos = lineStart;
      } else if (dir === 'end') {
        pos = lineEnd;
      } else if (dir === 'up') {
        if (lineStart > 0) {
          const prevEnd = lineStart - 1;
          const prevStart = val.lastIndexOf('\n', prevEnd - 1) + 1;
          pos = Math.min(prevEnd, prevStart + col);
        } else {
          pos = 0;
        }
      } else if (dir === 'down') {
        if (lineEnd < val.length) {
          const nextStart = lineEnd + 1;
          let nextEnd = val.indexOf('\n', nextStart);
          if (nextEnd === -1) nextEnd = val.length;
          pos = Math.min(nextEnd, nextStart + col);
        } else {
          pos = val.length;
        }
      }
      area.focus();
      area.setSelectionRange(pos, pos);
      updateCodeCursorStatus();
    }

    function highlightCodeSyntax(rawCode) {
      let esc = escapeHtml(rawCode || '');
      const tokens = [];
      const saveTok = (cls, str) => {
        const id = `__SWTOK_${tokens.length}__`;
        tokens.push(`<span class="${cls}">${str}</span>`);
        return id;
      };
      esc = esc
        .replace(/(&lt;!--[\s\S]*?--&gt;|\/\*[\s\S]*?\*\/|\/\/[^\n]*)/g, m => saveTok('tok-comment', m))
        .replace(/(&quot;[^&]*?&quot;|&#39;[^&]*?&#39;|`[^`]*?`)/g, m => saveTok('tok-string', m))
        .replace(/(&lt;\/?)([a-zA-Z0-9-]+)([\s\S]*?)(\/?&gt;)/g, (_, o, t, a, c) =>
          `<span class="tok-tag">${o}${t}</span>${a.replace(/\b([a-zA-Z-:]+)(?==)/g, '<span class="tok-attr">$1</span>')}<span class="tok-tag">${c}</span>`)
        .replace(/\b(function|const|let|var|return|if|else|for|while|switch|case|break|async|await|try|catch|new|class|true|false|null|undefined|document|window|firebase|console|localStorage|fetch)\b/g, '<span class="tok-keyword">$1</span>')
        .replace(/\b(\d+(?:\.\d+)?(?:px|em|rem|%|vh|vw|s|ms)?)\b/g, '<span class="tok-number">$1</span>')
        .replace(/__SWTOK_(\d+)__/g, (_, idx) => tokens[Number(idx)] || '');
      return esc + '\n';
    }

    function updateCodeLineGutter() {
      const area = document.getElementById('liveCodeArea');
      const gutter = document.getElementById('codeLineGutter');
      if (!area || !gutter) return;
      const lines = (area.value || '').split('\n').length;
      let nums = '';
      for (let i = 1; i <= lines; i++) nums += i + '\n';
      gutter.textContent = nums;
    }

    function updateCodeCursorStatus() {
      const area = document.getElementById('liveCodeArea');
      const posEl = document.getElementById('codeStatusPos');
      const metaEl = document.getElementById('codeStatusMeta');
      const activeBar = document.getElementById('codeActiveLineBar');
      if (!area) return;
      const pos = area.selectionStart || 0;
      const before = area.value.slice(0, pos);
      const lineIdx = before.split('\n').length - 1;
      const col = pos - before.lastIndexOf('\n');
      const totalLines = (area.value || '').split('\n').length;
      const ext = (currentCodeFile.split('.').pop() || 'TXT').toUpperCase();
      if (posEl) posEl.textContent = `Ln ${lineIdx + 1}, Col ${col}`;
      if (metaEl) metaEl.textContent = `${ext} • ${totalLines} سطر • ${area.value.length} حرف`;
      if (activeBar) {
        const lh = Math.round(Math.max(10, Math.min(22, Number(appPrefs.codeFontSize || 13))) * 1.6);
        activeBar.style.top = (12 + lineIdx * lh - area.scrollTop) + 'px';
      }
    }

    function updateCodeHighlight() {
      const area = document.getElementById('liveCodeArea');
      const backdrop = document.getElementById('codeHighlightBackdrop');
      if (area) {
        if (backdrop && appPrefs.codeSyntaxHighlight) {
          backdrop.innerHTML = highlightCodeSyntax(area.value);
        } else if (backdrop) {
          backdrop.textContent = '';
        }
        updateCodeLineGutter();
        syncCodeScroll();
        updateCodeCursorStatus();
      }
    }

    function syncCodeScroll() {
      const area = document.getElementById('liveCodeArea');
      const backdrop = document.getElementById('codeHighlightBackdrop');
      const gutter = document.getElementById('codeLineGutter');
      if (!area) return;
      if (backdrop) { backdrop.scrollTop = area.scrollTop; backdrop.scrollLeft = area.scrollLeft; }
      if (gutter) gutter.scrollTop = area.scrollTop;
      updateCodeCursorStatus();
    }

    function insertCodeSnippet(snippet) {
      const area = document.getElementById('liveCodeArea');
      if (!area) return;
      const start = area.selectionStart || 0, end = area.selectionEnd || 0, val = area.value;
      area.value = val.slice(0, start) + snippet + val.slice(end);
      pushCodeHistory(area.value);
      let newPos = start + snippet.length;
      if (snippet === '""' || snippet === '{}' || snippet === '()' || snippet === '[]' || snippet.endsWith('""') || snippet.endsWith('()')) newPos -= 1;
      else if (snippet === '<div></div>') newPos = start + 5;
      else if (snippet.startsWith('function ()')) newPos = start + 9;
      else if (snippet === 'const  = ;') newPos = start + 6;
      area.focus();
      area.setSelectionRange(newPos, newPos);
      hideAutocompleteBox();
      updateCodeHighlight();
    }

    function hideAutocompleteBox() {
      const box = document.getElementById('codeAutocompleteBox');
      if (box) box.classList.remove('open');
      acMatches = [];
    }

    function renderAutocompleteBox() {
      const box = document.getElementById('codeAutocompleteBox');
      if (!box || !acMatches.length) { hideAutocompleteBox(); return; }
      box.innerHTML = acMatches.map((item, idx) =>
        `<button type="button" class="sw-ac-item" onmousedown="event.preventDefault(); applyAutocompleteItem(${idx})"><span>${escapeHtml(item.label)}</span><span class="sw-ac-badge">${escapeHtml(item.type)}</span></button>`
      ).join('');
      box.classList.add('open');
    }

    function applyAutocompleteItem(idx) {
      const area = document.getElementById('liveCodeArea'), item = acMatches[idx];
      if (!area || !item) return;
      const curEnd = area.selectionStart || 0, val = area.value;
      area.value = val.slice(0, acPrefixStart) + item.label + val.slice(curEnd);
      pushCodeHistory(area.value);
      const pos = acPrefixStart + (item.cursorOffset !== undefined ? item.cursorOffset : item.label.length);
      area.focus();
      area.setSelectionRange(pos, pos);
      hideAutocompleteBox();
      updateCodeHighlight();
    }

    function onCodeAreaInput() {
      const area = document.getElementById('liveCodeArea');
      if (!area) return;
      pushCodeHistory(area.value);
      updateCodeHighlight();
      if (document.getElementById('codeFindBar')?.classList.contains('open')) updateFindCount();
      const pos = area.selectionStart || 0, before = area.value.slice(0, pos);
      const m = before.match(/([<a-zA-Z_$][a-zA-Z0-9_.$-]*)$/);
      if (!m || m[1].length < 2) { hideAutocompleteBox(); return; }
      const query = m[1].toLowerCase();
      acPrefixStart = pos - m[1].length;
      const dynamicIds = (typeof collectProjectViews === 'function' ? collectProjectViews() : []).map(v => ({
        label: `document.getElementById("${v.id}")`,
        type: 'VIEW'
      }));
      acMatches = [...dynamicIds, ...SW_AC_DICT].filter(x => x.label.toLowerCase().includes(query)).slice(0, 8);
      renderAutocompleteBox();
    }

    function onCodeAreaKeydown(e) {
      const area = document.getElementById('liveCodeArea');
      if (!area) return;
      if (e.key === 'Escape') { hideAutocompleteBox(); toggleCodeFindBar(false); return; }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'f') { e.preventDefault(); toggleCodeFindBar(true); return; }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') { e.preventDefault(); saveCodeChanges(); return; }
      if (e.key === 'Tab') { e.preventDefault(); insertCodeSnippet('  '); return; }
      const pairs = { '(': ')', '{': '}', '[': ']', '"': '"', "'": "'" };
      if (pairs[e.key] && area.selectionStart === area.selectionEnd) {
        e.preventDefault();
        const s = area.selectionStart, val = area.value;
        area.value = val.slice(0, s) + e.key + pairs[e.key] + val.slice(s);
        area.setSelectionRange(s + 1, s + 1);
        pushCodeHistory(area.value);
        updateCodeHighlight();
        return;
      }
      if (e.key === 'Enter') {
        e.preventDefault();
        const s = area.selectionStart, val = area.value;
        const lineStart = val.lastIndexOf('\n', s - 1) + 1;
        const curLine = val.slice(lineStart, s);
        const baseIndent = (curLine.match(/^\s*/) || [''])[0];
        const extra = /[\{\(\[]\s*$/.test(curLine) || /<[a-zA-Z][^/>]*>\s*$/.test(curLine) ? '  ' : '';
        const ins = '\n' + baseIndent + extra;
        area.value = val.slice(0, s) + ins + val.slice(area.selectionEnd);
        area.setSelectionRange(s + ins.length, s + ins.length);
        pushCodeHistory(area.value);
        updateCodeHighlight();
      }
    }

    function toggleCodeFindBar(forceState) {
      const bar = document.getElementById('codeFindBar');
      const btn = document.getElementById('btnCodeFind');
      if (!bar) return;
      const next = (typeof forceState === 'boolean') ? forceState : !bar.classList.contains('open');
      bar.classList.toggle('open', next);
      if (btn) btn.classList.toggle('active-state', next);
      if (next) {
        const inp = document.getElementById('codeFindInput');
        if (inp) { inp.focus(); inp.select(); }
        updateFindCount();
      }
    }

    function updateFindCount() {
      const area = document.getElementById('liveCodeArea');
      const q = document.getElementById('codeFindInput')?.value || '';
      const cntEl = document.getElementById('codeFindCount');
      if (!area || !cntEl) return;
      if (!q) { cntEl.textContent = '0'; codeFindIndex = -1; return; }
      const lower = area.value.toLowerCase(), lq = q.toLowerCase();
      let count = 0, pos = 0;
      while ((pos = lower.indexOf(lq, pos)) !== -1) { count++; pos += lq.length; }
      cntEl.textContent = String(count);
    }

    function findNextInCode() {
      const area = document.getElementById('liveCodeArea');
      const q = document.getElementById('codeFindInput')?.value || '';
      if (!area || !q) return;
      const lower = area.value.toLowerCase(), lq = q.toLowerCase();
      let start = Math.max(area.selectionEnd || 0, codeFindIndex + 1);
      let idx = lower.indexOf(lq, start);
      if (idx === -1) idx = lower.indexOf(lq, 0);
      if (idx === -1) return showToast('لا توجد نتائج مطابقة');
      codeFindIndex = idx;
      area.focus();
      area.setSelectionRange(idx, idx + q.length);
      updateCodeCursorStatus();
    }

    function replaceOneInCode() {
      const area = document.getElementById('liveCodeArea');
      const q = document.getElementById('codeFindInput')?.value || '';
      const rep = document.getElementById('codeReplaceInput')?.value ?? '';
      if (!area || !q) return;
      const sel = area.value.slice(area.selectionStart, area.selectionEnd);
      if (sel.toLowerCase() === q.toLowerCase()) {
        const s = area.selectionStart;
        area.value = area.value.slice(0, s) + rep + area.value.slice(area.selectionEnd);
        area.setSelectionRange(s + rep.length, s + rep.length);
        pushCodeHistory(area.value);
        updateCodeHighlight();
        updateFindCount();
      }
      findNextInCode();
    }

    function replaceAllInCode() {
      const area = document.getElementById('liveCodeArea');
      const q = document.getElementById('codeFindInput')?.value || '';
      const rep = document.getElementById('codeReplaceInput')?.value ?? '';
      if (!area || !q) return;
      const escaped = q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const next = area.value.replace(new RegExp(escaped, 'gi'), rep);
      if (next === area.value) return showToast('لم يتم العثور على النص');
      area.value = next;
      pushCodeHistory(area.value);
      updateCodeHighlight();
      updateFindCount();
      showToast('تم الاستبدال بالكامل ✅');
    }

    function formatCurrentCode() {
      const area = document.getElementById('liveCodeArea');
      if (!area) return;
      const raw = area.value;
      let formatted = raw;
      if (/\.html?$/i.test(currentCodeFile)) {
        const lines = raw.replace(/>\s+</g, '>\n<').split('\n');
        let depth = 0;
        formatted = lines.map(l => {
          const t = l.trim();
          if (!t) return '';
          if (/^<\//.test(t)) depth = Math.max(0, depth - 1);
          const out = '  '.repeat(depth) + t;
          if (/^<[a-zA-Z][^>]*[^/]>$/.test(t) && !/^<(meta|link|img|input|hr|br|!DOCTYPE)/i.test(t) && !t.includes('</')) depth++;
          return out;
        }).filter(Boolean).join('\n');
      } else {
        const lines = raw.split('\n');
        let depth = 0;
        formatted = lines.map(l => {
          const t = l.trim();
          if (!t) return '';
          if (/^[}\])]/.test(t)) depth = Math.max(0, depth - 1);
          const out = '  '.repeat(depth) + t;
          if (/[\{\(\[]\s*$/.test(t)) depth++;
          return out;
        }).join('\n');
      }
      area.value = formatted;
      pushCodeHistory(area.value);
      updateCodeHighlight();
      showToast('تم تنسيق الكود ✨');
    }

    function mapNodeTypeToAndroidTag(type) {
      switch (type) {
        case 'linear_v':
        case 'linear_h':
        case 'centerbox': return 'LinearLayout';
        case 'scroll_v': return 'ScrollView';
        case 'scroll_h': return 'HorizontalScrollView';
        case 'card': return 'androidx.cardview.widget.CardView';
        case 'relativelayout': return 'RelativeLayout';
        case 'swiperefresh': return 'androidx.swiperefreshlayout.widget.SwipeRefreshLayout';
        case 'textview':
        case 'heading':
        case 'badge': return 'TextView';
        case 'button':
        case 'outline_btn': return 'Button';
        case 'edittext':
        case 'textarea': return 'EditText';
        case 'autocomplete': return 'AutoCompleteTextView';
        case 'imageview':
        case 'avatar': return 'ImageView';
        case 'checkbox': return 'CheckBox';
        case 'radiobutton': return 'RadioButton';
        case 'switch': return 'Switch';
        case 'progressbar': return 'ProgressBar';
        case 'seekbar': return 'SeekBar';
        case 'spinner': return 'Spinner';
        case 'listview': return 'ListView';
        case 'recyclerview': return 'androidx.recyclerview.widget.RecyclerView';
        case 'webview': return 'WebView';
        case 'ad_banner':
        case 'ad_infeed':
        case 'ad_inarticle':
        case 'ad_multiplex': return 'com.google.android.gms.ads.AdView';
        default: return 'View';
      }
    }

    function cssSizeToAndroidDimen(val, fallback) {
      if (!val) return fallback;
      const v = String(val).trim();
      if (v === '100%') return 'match_parent';
      if (v === 'auto') return 'wrap_content';
      if (/^(\d+(\.\d+)?)px$/i.test(v)) return v.replace(/px$/i, 'dp');
      return v;
    }

    function generateAndroidNodeXml(node, indent = '\t') {
      const tag = mapNodeTypeToAndroidTag(node.type);
      const attrs = [];
      attrs.push(`android:id="@+id/${escapeAttr(node.id)}"`);
      attrs.push(`android:layout_width="${cssSizeToAndroidDimen(node.style?.width, isContainerType(node.type) ? 'match_parent' : 'wrap_content')}"`);
      attrs.push(`android:layout_height="${cssSizeToAndroidDimen(node.style?.height, 'wrap_content')}"`);
      if (node.style?.padding && node.style.padding !== '0px') attrs.push(`android:padding="${cssSizeToAndroidDimen(node.style.padding, '8dp')}"`);
      if (node.style?.margin && node.style.margin !== '0px') attrs.push(`android:layout_margin="${cssSizeToAndroidDimen(node.style.margin, '0dp')}"`);
      if (node.type === 'linear_h') attrs.push(`android:orientation="horizontal"`);
      else if (node.type === 'linear_v' || node.type === 'centerbox') attrs.push(`android:orientation="vertical"`);
      if (node.style?.backgroundColor && node.style.backgroundColor !== 'transparent') attrs.push(`android:background="${escapeAttr(node.style.backgroundColor)}"`);
      if (node.props?.text && !isContainerType(node.type)) attrs.push(`android:text="${escapeAttr(node.props.text)}"`);
      if (node.props?.placeholder) attrs.push(`android:hint="${escapeAttr(node.props.placeholder)}"`);
      if (node.style?.fontSize) attrs.push(`android:textSize="${String(node.style.fontSize).replace(/px$/i, 'sp')}"`);
      if (node.style?.color) attrs.push(`android:textColor="${escapeAttr(node.style.color)}"`);
      const children = Array.isArray(node.children) ? node.children : [];
      if (children.length) {
        const inner = children.map(ch => generateAndroidNodeXml(ch, indent + '\t')).join('\n');
        return `${indent}<${tag}\n${attrs.map(a => indent + '\t' + a).join('\n')}>\n${inner}\n${indent}</${tag}>`;
      }
      return `${indent}<${tag}\n${attrs.map(a => indent + '\t' + a).join('\n')} />`;
    }

    function generateAndroidLayoutXml(proj = currentProject) {
      if (!proj) return '';
      const tree = proj.tree || [];
      const body = tree.map(n => generateAndroidNodeXml(n, '\t')).join('\n');
      return `<LinearLayout\n\txmlns:android="http://schemas.android.com/apk/res/android"\n\txmlns:app="http://schemas.android.com/apk/res-auto"\n\txmlns:tools="http://schemas.android.com/tools"\n\tandroid:layout_width="match_parent"\n\tandroid:layout_height="match_parent"\n\tandroid:orientation="vertical">\n${body || '\t<!-- Empty layout -->'}\n</LinearLayout>`;
    }

    function refreshCodeFileSelector(forceReload = false) {
      if (!currentProject) return;
      const sel = document.getElementById('codeFileSelector');
      const area = document.getElementById('liveCodeArea');
      const all = ['index.html', 'layout.xml', ...(currentProject.files || []).map(f => f.name)];
      if (!all.includes(currentCodeFile)) currentCodeFile = 'index.html';
      sel.innerHTML = all.map(name => `<option value="${escapeAttr(name)}" ${name === currentCodeFile ? 'selected' : ''}>${escapeHtml(name)}</option>`).join('');
      applyCodeEditorPrefs();
      if (!forceReload && area && document.activeElement === area) return;
      loadCodeAreaContent();
    }

    function switchCodeFile(fileName) {
      currentCodeFile = fileName;
      hideAutocompleteBox();
      loadCodeAreaContent();
    }

    function loadCodeAreaContent() {
      const area = document.getElementById('liveCodeArea');
      const applyBtn = document.getElementById('btnApplyHtmlToView');
      if (!area || !currentProject) return;
      if (currentCodeFile === 'index.html') {
        area.value = generateFullHTML(false);
        if (applyBtn) applyBtn.style.display = 'inline-flex';
      } else if (currentCodeFile === 'layout.xml') {
        area.value = generateAndroidLayoutXml(currentProject);
        if (applyBtn) applyBtn.style.display = 'none';
      } else {
        const f = (currentProject.files || []).find(x => x.name === currentCodeFile);
        area.value = f ? f.content : '';
        if (applyBtn) applyBtn.style.display = /\.html?$/i.test(currentCodeFile) ? 'inline-flex' : 'none';
      }
      const h = getCodeHist();
      if (!h.last && h.undo.length === 0) h.last = area.value;
      updateCodeUndoRedoUI();
      updateCodeHighlight();
    }

    function saveCodeChanges() {
      if (!currentProject) return;
      const code = document.getElementById('liveCodeArea').value;
      if (currentCodeFile === 'index.html') {
        parseHtmlIntoCurrentProject(code);
        renderCanvas();
        showToast('تم حفظ index.html وتحديث التصميم ✅');
      } else if (currentCodeFile === 'layout.xml') {
        showToast('ملف layout.xml يتحدث تلقائياً مع شاشة التصميم 📋');
      } else {
        const f = currentProject.files.find(x => x.name === currentCodeFile);
        if (f) f.content = code;
        autoSaveCurrent();
        if (currentCodeFile === 'styles.css') renderCanvas();
        showToast(`تم حفظ ${currentCodeFile} ✅`);
      }
    }

    function applyHtmlCodeToView() {
      saveHistory();
      parseHtmlIntoCurrentProject(document.getElementById('liveCodeArea').value);
      renderCanvas();
      switchMainTab('view', document.querySelector('.sw-tab-btn[data-mtab="view"]'));
      showToast('تم تطبيق الكود على شاشة التصميم ✨');
    }

    function copyCurrentCode() {
      const ta = document.getElementById('liveCodeArea');
      ta.select();
      if (navigator.clipboard) navigator.clipboard.writeText(ta.value).then(() => showToast('تم نسخ الكود 📋'));
      else { document.execCommand('copy'); showToast('تم نسخ الكود 📋'); }
    }

    // ===== الاستيراد (ZIP / HTML / JSON / كود ملصق) =====
    let importTargetMode = 'newProject';

    async function handleDirectProjectImport(inputEl) {
      const file = inputEl.files && inputEl.files[0];
      if (!file) return;
      const name = file.name || 'project';
      try {
        if (/\.zip$/i.test(name)) {
          await handleImportedZipEntries(name.replace(/\.zip$/i, ''), await readZipBuffer(await file.arrayBuffer()));
        } else {
          const text = await file.text();
          if (/\.json$/i.test(name)) {
            const parsed = JSON.parse(text);
            if (Array.isArray(parsed.projects)) {
              for (const bp of parsed.projects) {
                const idx = projectsList.findIndex(x => x.id === bp.id);
                if (idx >= 0) projectsList[idx] = bp; else projectsList.push(bp);
                await dbSaveProject(bp, true);
              }
              renderHomeProjects();
              showToast('تمت الاستعادة بنجاح ✅');
            } else if (parsed.id && Array.isArray(parsed.tree)) {
              const idx = projectsList.findIndex(x => x.id === parsed.id);
              if (idx >= 0) projectsList[idx] = parsed; else projectsList.push(parsed);
              await dbSaveProject(parsed);
              renderHomeProjects();
              openProject(parsed.id);
              showToast('تم استيراد المشروع ✅');
            }
          } else {
            await importHtmlCodeString(text, name);
          }
        }
        closeModal();
      } catch (e) {
        alert('تعذر استيراد الملف: ' + e.message);
      }
      inputEl.value = '';
    }

    function openImportModal(mode) {
      importTargetMode = mode;
      openModal('استيراد مشروع أو ملفات', `
        <div style="display:flex; flex-direction:column; gap:9px;">
          <button type="button" class="sw-btn primary" style="padding:12px; width:100%;" onclick="window.SketchWebBridge.pickFile('project')">📂 اختيار مشروع من الجهاز (ZIP / HTML / JSON)</button>
          <label class="sw-btn" style="padding:10px; width:100%; cursor:pointer;">📄 اختيار عبر متصفح الملفات البديل
            <input type="file" accept=".zip,.html,.htm,.json,text/html,application/zip,application/json" style="display:none;" onchange="handleDirectProjectImport(this);">
          </label>
          <label style="font-size:0.78rem; color:var(--sw-muted); margin-top:4px;">أو الصق كود HTML مباشرة هنا:</label>
          <textarea id="pasteHtmlInput" class="sw-textarea" rows="5" placeholder="<html>...</html>" style="direction:ltr; font-family:monospace;"></textarea>
          <button class="sw-btn primary" onclick="importFromPastedHtml()">استيراد الكود الملصق ✨</button>
        </div>
      `);
    }

    async function importHtmlCodeString(code, fileName = 'مشروع مستورد') {
      if (importTargetMode === 'newProject' || !currentProject) {
        const proj = createEmptyProject(fileName.replace(/\.html?$/i, ''), 'mobile', 'rtl', '#ffffff');
        currentProject = proj;
        parseHtmlIntoCurrentProject(code);
        projectsList.push(proj);
        await dbSaveProject(proj);
        openProject(proj.id);
      } else {
        saveHistory();
        parseHtmlIntoCurrentProject(code);
        renderCanvas();
      }
      showToast('تم الاستيراد بنجاح ✅');
    }

    function importFromPastedHtml() {
      const code = document.getElementById('pasteHtmlInput').value.trim();
      if (!code) return alert('الصق كود HTML أولاً');
      closeModal();
      importHtmlCodeString(code, 'مشروع مستورد');
    }

    async function handleImportedZipEntries(projName, entries) {
      const dec = new TextDecoder('utf-8');
      const createNew = importTargetMode === 'newProject' || !currentProject;
      let proj = createNew ? createEmptyProject(projName, 'mobile', 'rtl', '#ffffff') : currentProject;
      if (createNew) { proj.files = []; proj.assets = []; }
      let mainHtmlText = null, swProjJson = null;

      for (const entry of entries) {
        const cleanPath = entry.path.replace(/^[^/]+\//, '');
        const fileName = entry.path.split('/').pop();
        if (!fileName || fileName.endsWith('/')) continue;
        if (fileName === 'project.swproj.json') {
          try { swProjJson = JSON.parse(dec.decode(entry.data)); } catch (_) {}
          continue;
        }
        if (isTextFileName(fileName)) {
          const text = dec.decode(entry.data);
          if (fileName.toLowerCase() === 'index.html' && !mainHtmlText) mainHtmlText = text;
          else if (/\.html?$/i.test(fileName) && !mainHtmlText) mainHtmlText = text;
          else {
            const idx = proj.files.findIndex(f => f.name === fileName);
            if (idx >= 0) proj.files[idx].content = text;
            else proj.files.push({ name: fileName, content: text });
          }
        } else {
          const mime = guessMime(fileName);
          const assetPath = cleanPath.startsWith('assets/') ? cleanPath : ('assets/' + fileName);
          const idx = proj.assets.findIndex(a => a.name === fileName);
          const assetItem = { id: 'as_' + Date.now() + Math.random().toString(36).slice(2, 6), name: fileName, path: assetPath, mime, dataUrl: uint8ToDataUrl(entry.data, mime) };
          if (idx >= 0) proj.assets[idx] = assetItem; else proj.assets.push(assetItem);
        }
      }

      if (swProjJson && Array.isArray(swProjJson.tree) && createNew) {
        swProjJson.id = 'sw_' + Date.now();
        swProjJson.assets = (swProjJson.assets && swProjJson.assets.length) ? swProjJson.assets : proj.assets;
        proj = swProjJson;
      } else if (mainHtmlText) {
        currentProject = proj;
        parseHtmlIntoCurrentProject(mainHtmlText);
      }

      currentProject = proj;
      if (createNew) {
        projectsList.push(proj);
        await dbSaveProject(proj);
        openProject(proj.id);
      } else {
        await dbSaveProject(proj);
        renderCanvas();
      }
      showToast(`تم استيراد ZIP "${projName}" وجميع أصوله بنجاح ✅`);
    }

    function parseHtmlIntoCurrentProject(htmlStr) {
      const doc = new DOMParser().parseFromString(htmlStr, 'text/html');
      if (doc.title) currentProject.title = doc.title;
      const htmlDir = doc.documentElement.getAttribute('dir');
      if (htmlDir) currentProject.dir = htmlDir;
      const styles = Array.from(doc.querySelectorAll('style')).map(s => s.textContent).join('\n').trim();
      if (styles) {
        const cf = currentProject.files.find(f => f.name === 'styles.css');
        if (cf) cf.content = styles; else currentProject.files.push({ name: 'styles.css', content: styles });
      }
      const scripts = Array.from(doc.querySelectorAll('script:not([src])')).map(s => s.textContent).join('\n').trim();
      if (scripts && !scripts.includes('data-sw-clock')) {
        const jf = currentProject.files.find(f => f.name === 'script.js');
        if (jf) jf.content = scripts; else currentProject.files.push({ name: 'script.js', content: scripts });
      }
      window._swImportUsedIds = new Set();
      function domToNode(el) {
        if (el.nodeType !== 1) return null;
        const tag = el.tagName.toLowerCase();
        if (['script','style','meta','link'].includes(tag)) return null;
        const hasElementChildren = el.children.length > 0 && !['svg','button','a','h1','h2','h3','p','span','label'].includes(tag);
        let type = hasElementChildren ? 'container_tag' : 'textview';
        if (tag === 'button') type = 'button';
        else if (tag === 'a') type = 'link';
        else if (tag === 'img') type = 'imageview';
        else if (tag === 'video') type = 'video';
        else if (tag === 'audio') type = 'audio';
        else if (tag === 'input') type = 'edittext';
        else if (tag === 'textarea') type = 'textarea';
        else if (tag === 'select') type = 'spinner';
        else if (tag === 'hr') type = 'divider';
        const usedImp = window._swImportUsedIds || (window._swImportUsedIds = new Set());
        const rawImpId = el.id ? String(el.id).trim() : '';
        const impId = (rawImpId && !usedImp.has(rawImpId))
          ? rawImpId
          : (typeof generateUniqueNodeId === 'function' ? generateUniqueNodeId(type, currentProject, usedImp) : ('imp_' + (idCounter++)));
        usedImp.add(impId);
        const node = { id: impId, name: '', type, tag, className: el.getAttribute('class') || '', attrs: {}, props: {}, style: {}, event: { type: 'none', value: '' }, children: [] };
        for (const attr of Array.from(el.attributes)) if (!['id','class','style','onclick'].includes(attr.name)) node.attrs[attr.name] = attr.value;
        (el.getAttribute('style') || '').split(';').forEach(rule => {
          const idx = rule.indexOf(':');
          if (idx > 0) {
            const prop = rule.slice(0, idx).trim().replace(/-([a-z])/g, (_, c) => c.toUpperCase());
            const val = rule.slice(idx + 1).trim();
            if (prop && val) node.style[prop] = val;
          }
        });
        if (hasElementChildren) node.children = Array.from(el.children).map(domToNode).filter(Boolean);
        else { if (el.children.length > 0) node.props.rawHtml = el.innerHTML; node.props.text = el.textContent.trim(); }
        if (tag === 'img' || tag === 'video' || tag === 'audio') node.props.src = el.getAttribute('src') || '';
        const oc = el.getAttribute('onclick');
        if (oc) node.event = { type: 'js', value: oc };
        return node;
      }
      currentProject.tree = Array.from(doc.body.children).map(domToNode).filter(Boolean);
    }

    // ===== مولّد HTML الكامل لجميع الـ 55+ مكوناً =====
    function treeHasType(list, predicate) { return (list || []).some(n => predicate(n) || (n.children && treeHasType(n.children, predicate))); }
    function styleToString(st, nodeType = '') {
      const obj = {};
      const txParts = [];
      for (const [k, rawV] of Object.entries(st || {})) {
        if (rawV === undefined || rawV === null || rawV === '') continue;
        if (k === 'translationX') { txParts.push(`translateX(${normalizeCssUnit('left', rawV)})`); continue; }
        if (k === 'translationY') { txParts.push(`translateY(${normalizeCssUnit('top', rawV)})`); continue; }
        if (k === 'scaleX') { txParts.push(`scaleX(${rawV})`); continue; }
        if (k === 'scaleY') { txParts.push(`scaleY(${rawV})`); continue; }
        if (k === 'rotation') { txParts.push(`rotate(${parseFloat(rawV) || 0}deg)`); continue; }
        obj[k] = typeof normalizeCssUnit === 'function' ? normalizeCssUnit(k, rawV) : rawV;
      }
      if (txParts.length) obj.transform = txParts.join(' ');
      if (obj.width === '100%') { obj.width = '100%'; obj.alignSelf = obj.alignSelf || 'stretch'; }
      if (obj.height === '100%') { obj.flex = '1 1 0%'; obj.minHeight = '100%'; obj.height = '100%'; }
      if (nodeType === 'linear_v') { obj.display = 'flex'; obj.flexDirection = obj.flexDirection || 'column'; obj.overflow = 'hidden'; }
      else if (nodeType === 'linear_h') { obj.display = 'flex'; obj.flexDirection = obj.flexDirection || 'row'; obj.overflow = 'hidden'; }
      else if (nodeType === 'scroll_v') { obj.display = 'flex'; obj.flexDirection = 'column'; obj.overflowY = 'auto'; obj.overflowX = 'hidden'; }
      else if (nodeType === 'scroll_h') { obj.display = 'flex'; obj.flexDirection = 'row'; obj.overflowX = 'auto'; obj.overflowY = 'hidden'; }
      else if (nodeType === 'relativelayout') { obj.position = 'relative'; obj.overflow = 'hidden'; }
      else if (nodeType === 'imageview' || nodeType === 'avatar') {
        obj.display = 'block';
        obj.flex = 'none';
        obj.flexShrink = '0';
        obj.maxWidth = '100%';
        obj.objectFit = obj.objectFit || 'cover';
        if (obj.width && obj.width !== '100%') obj.alignSelf = obj.alignSelf || (nodeType === 'avatar' ? 'center' : 'flex-start');
      }
      return Object.entries(obj).map(([k, v]) => `${k.replace(/([A-Z])/g, '-$1').toLowerCase()}: ${v}`).join('; ');
    }
    function buildEventAttr(node) { if (!node.event || node.event.type === 'none') return ''; if (node.event.type === 'alert') return ` onclick="alert('${escapeJs(node.event.value)}')"`; if (node.event.type === 'url') return ` onclick="window.open('${escapeJs(node.event.value)}', '_blank')"`; if (node.event.type === 'changeText') return ` onclick="this.innerText='${escapeJs(node.event.value)}'"`; if (node.event.type === 'toggleHide') return ` onclick="var el=document.getElementById('${escapeJs(node.event.value)}'); if(el) el.style.display='none';"`; if (node.event.type === 'js') return ` onclick="${escapeAttr(node.event.value)}"`; return ''; }
    function buildCustomAttrsString(node) {
      const ca = node.customAttrs || {};
      return Object.entries(ca).filter(([k]) => k && !['id','style'].includes(k.toLowerCase())).map(([k, v]) => ` ${escapeAttr(k)}="${escapeAttr(v)}"`).join('');
    }

    function resolveEffectiveAdsensePub(proj = currentProject) {
      const projPub = proj && proj.adsensePubId ? normalizeAdsensePubId(proj.adsensePubId) : '';
      if (projPub) return projPub;
      const accPub = appPrefs.account && appPrefs.account.pubId ? normalizeAdsensePubId(appPrefs.account.pubId) : '';
      if (accPub && (proj?.adsEnabled || (!appPrefs.account.manualMode && proj?.adsManualOnly !== true))) {
        return accPub;
      }
      return '';
    }

    function resolveEffectiveAdUnits(proj = currentProject) {
      const projUnits = Array.isArray(proj?.adUnits) ? proj.adUnits.filter(u => u && u.enabled !== false && String(u.slotId || '').trim()) : [];
      if (projUnits.length) return projUnits;
      const accUnits = Array.isArray(appPrefs.account?.adUnits) ? appPrefs.account.adUnits.filter(u => u && u.enabled !== false && String(u.slotId || '').trim()) : [];
      return accUnits;
    }

    function generateNodeHTML(node, indent = '  ', inlineAssets = false) {
      const st = styleToString(node.style, node.type);
      const ev = buildEventAttr(node);
      const customA = buildCustomAttrsString(node);
      const idAttr = `id="${escapeAttr(node.id)}"`;
      const clsAttr = node.className ? ` class="${escapeAttr(node.className)}"` : '';
      const stAttr = st ? ` style="${escapeAttr(st)}"` : '';
      const getSrc = (s) => inlineAssets ? resolveAssetUrl(s) : s;

      if (isAdType(node.type)) {
        const pub = normalizeAdsensePubId(node.props?.pubId || '') || resolveEffectiveAdsensePub(currentProject);
        let slot = (node.props.slotId || '').trim();
        if (!slot && typeof pickDefaultAdSlotForType === 'function') {
          slot = pickDefaultAdSlotForType(node.type);
        }
        const unitType = node.type === 'ad_inarticle' ? 'ARTICLE' : node.type === 'ad_infeed' ? 'FEED' : node.type === 'ad_multiplex' ? 'MATCHED_CONTENT' : 'DISPLAY';
        const matchedUnit = resolveEffectiveAdUnits(currentProject).find(u => normalizeAdUnitType(u.type) === unitType);
        if (!slot && matchedUnit) slot = matchedUnit.slotId;
        const lKey = (node.props.layoutKey || matchedUnit?.layoutKey || '').trim();
        if (inlineAssets) {
          return `${indent}<div ${idAttr} style="${escapeAttr(st)};width:100%;max-width:100%;box-sizing:border-box;margin:6px 0;background:#fef3c7;border:2px dashed #d97706;color:#92400e;border-radius:8px;padding:12px 10px;text-align:center;font-size:12px;">📢 ${escapeHtml(node.props.adLabel || 'Google AdSense')}<br><small style="direction:ltr;display:inline-block;margin-top:3px;">${pub ? escapeHtml(pub + (slot ? ' • Slot: ' + slot : '')) : 'أضف معرّف ناشر AdSense صالح (pub-... أو ca-pub-...)'}</small><div style="font-size:10.5px;opacity:0.8;margin-top:4px;">معاينة الإعلان — يظهر الإعلان الحقيقي تلقائياً عند النشر على نطاق HTTPS معتمد في AdSense</div></div>`;
        }
        const clientVal = pub || 'ca-pub-XXXXXXXXXXXXXXXX';
        const slotAttr = slot ? ` data-ad-slot="${escapeAttr(slot)}"` : '';
        const pendingNote = pub ? '' : `${indent}<!-- ⚠️ تم حقن كود ${escapeHtml(node.props.adLabel || 'Google AdSense')} تلقائياً — استبدل ca-pub-XXXXXXXXXXXXXXXX بمعرّفك من إعدادات Google AdSense -->\n`;
        if (unitType === 'ARTICLE') {
          return `${pendingNote}${indent}<div ${idAttr}${customA}${stAttr}>\n${indent}  <ins class="adsbygoogle" style="display:block; text-align:center;" data-ad-layout="in-article" data-ad-format="fluid" data-ad-client="${escapeAttr(clientVal)}"${slotAttr}></ins>\n${indent}  <script>(adsbygoogle = window.adsbygoogle || []).push({});<\/script>\n${indent}</div>`;
        }
        if (unitType === 'FEED') {
          return `${pendingNote}${indent}<div ${idAttr}${customA}${stAttr}>\n${indent}  <ins class="adsbygoogle" style="display:block" data-ad-format="fluid"${lKey ? ` data-ad-layout-key="${escapeAttr(lKey)}"` : ''} data-ad-client="${escapeAttr(clientVal)}"${slotAttr}></ins>\n${indent}  <script>(adsbygoogle = window.adsbygoogle || []).push({});<\/script>\n${indent}</div>`;
        }
        if (unitType === 'MATCHED_CONTENT') {
          return `${pendingNote}${indent}<div ${idAttr}${customA}${stAttr}>\n${indent}  <ins class="adsbygoogle" style="display:block" data-ad-format="autorelaxed" data-ad-client="${escapeAttr(clientVal)}"${slotAttr}></ins>\n${indent}  <script>(adsbygoogle = window.adsbygoogle || []).push({});<\/script>\n${indent}</div>`;
        }
        return `${pendingNote}${indent}<div ${idAttr}${customA}${stAttr}>\n${indent}  <ins class="adsbygoogle" style="display:block" data-ad-client="${escapeAttr(clientVal)}"${slotAttr} data-ad-format="auto" data-full-width-responsive="true"></ins>\n${indent}  <script>(adsbygoogle = window.adsbygoogle || []).push({});<\/script>\n${indent}</div>`;
      }

      if (node.tag) {
        let extra = customA;
        for (const [k, v] of Object.entries(node.attrs || {})) extra += ` ${k}="${escapeAttr(k === 'src' ? getSrc(v) : v)}"`;
        if (['img','input','hr','br'].includes(node.tag)) return `${indent}<${node.tag} ${idAttr}${clsAttr}${extra}${stAttr}${ev} />`;
        if (isContainerType(node.type)) return `${indent}<${node.tag} ${idAttr}${clsAttr}${extra}${stAttr}${ev}>\n${(node.children||[]).map(c=>generateNodeHTML(c,indent+'  ',inlineAssets)).join('\n')}\n${indent}</${node.tag}>`;
        return `${indent}<${node.tag} ${idAttr}${clsAttr}${extra}${stAttr}${ev}>${node.props.rawHtml !== undefined ? node.props.rawHtml : escapeHtml(node.props.text || '')}</${node.tag}>`;
      }

      if (isContainerType(node.type)) {
        return `${indent}<div ${idAttr}${customA}${stAttr}${ev}>\n${(node.children || []).map(c => generateNodeHTML(c, indent + '  ', inlineAssets)).join('\n')}\n${indent}</div>`;
      }

      switch (node.type) {
        case 'spacer': return `${indent}<div ${idAttr}${stAttr}></div>`;
        case 'textview': return `${indent}<p ${idAttr}${stAttr}${ev}>${escapeHtml(node.props.text || '')}</p>`;
        case 'heading': return `${indent}<h1 ${idAttr}${stAttr}${ev}>${escapeHtml(node.props.text || '')}</h1>`;
        case 'button': case 'outline_btn': {
          const btnEv = (node.isDrawerToggle || node.id === 'tb_menu_btn') ? ' onclick="window.__swToggleDrawer()"' : ev;
          return `${indent}<button ${idAttr} type="button"${stAttr}${btnEv}>${escapeHtml(node.props.text || '')}</button>`;
        }
        case 'link': return `${indent}<a ${idAttr} href="${escapeAttr(getSrc(node.props.href || '#'))}"${stAttr}${ev}>${escapeHtml(node.props.text || '')}</a>`;
        case 'divider': return `${indent}<hr ${idAttr}${stAttr} />`;
        case 'edittext': return `${indent}<input ${idAttr} type="${escapeAttr(node.props.inputType || 'text')}" placeholder="${escapeAttr(node.props.placeholder || '')}"${stAttr}${ev} />`;
        case 'textarea': return `${indent}<textarea ${idAttr} placeholder="${escapeAttr(node.props.placeholder || '')}"${stAttr}${ev}></textarea>`;
        case 'imageview': case 'avatar': return `${indent}<img ${idAttr} src="${escapeAttr(getSrc(node.props.src || ''))}" alt="${escapeAttr(node.name || node.id)}"${stAttr}${ev} />`;
        case 'video': return `${indent}<video ${idAttr} src="${escapeAttr(getSrc(node.props.src || ''))}" controls playsinline${stAttr}></video>`;
        case 'audio': return `${indent}<audio ${idAttr} src="${escapeAttr(getSrc(node.props.src || ''))}" controls${stAttr}></audio>`;
        case 'webview': return `${indent}<iframe ${idAttr} data-sw-webview="1" src="${escapeAttr(node.props.src || 'about:blank')}" allow="autoplay; fullscreen; camera; microphone; geolocation" referrerpolicy="no-referrer-when-downgrade" allowfullscreen${stAttr}></iframe>`;
        case 'mapview': case 'youtube': return `${indent}<iframe ${idAttr} src="${escapeAttr(node.props.src || '')}" allowfullscreen${stAttr}></iframe>`;
        case 'navbarpro': {
          const links = (node.props.items || '').split(',').map(s => `<a href="#" style="color:inherit;text-decoration:none;font-size:13px;">${escapeHtml(s.trim())}</a>`).join('');
          return `${indent}<header ${idAttr}${stAttr}${ev}><strong>${escapeHtml(node.props.text || '')}</strong><nav style="display:flex;gap:12px;">${links}</nav></header>`;
        }
        case 'herosection': {
          const [h, sub, btn] = (node.props.text || '').split('|');
          return `${indent}<section ${idAttr}${stAttr}${ev}><h2 style="margin:0;font-size:22px;">${escapeHtml(h||'')}</h2><p style="margin:0;opacity:0.9;">${escapeHtml(sub||'')}</p><button type="button" style="background:#f59e0b;color:#111;border:none;padding:9px 18px;border-radius:8px;font-weight:bold;cursor:pointer;">${escapeHtml(btn||'ابدأ')}</button></section>`;
        }
        case 'pricingcard': {
          const [t, p, feats, b] = (node.props.text || '').split('|');
          const featHtml = (feats || '').split(',').map(x => `<div style="margin:4px 0;">✔ ${escapeHtml(x.trim())}</div>`).join('');
          return `${indent}<div ${idAttr}${stAttr}${ev}><h3 style="margin:0;">${escapeHtml(t||'')}</h3><div style="font-size:24px;font-weight:bold;color:#2563eb;margin:8px 0;">${escapeHtml(p||'')}</div><div style="font-size:13px;color:#475569;margin-bottom:12px;">${featHtml}</div><button type="button" style="width:100%;background:#2563eb;color:#fff;border:none;padding:9px;border-radius:8px;font-weight:bold;">${escapeHtml(b||'اشترك')}</button></div>`;
        }
        case 'statscard': {
          const [num, lbl] = (node.props.text || '').split('|');
          return `${indent}<div ${idAttr}${stAttr}${ev}><div style="font-size:26px;font-weight:bold;color:#2563eb;">${escapeHtml(num||'')}</div><div style="font-size:12px;color:#64748b;">${escapeHtml(lbl||'')}</div></div>`;
        }
        case 'testimonial': {
          const [q, au] = (node.props.text || '').split('|');
          return `${indent}<blockquote ${idAttr}${stAttr}${ev}><p style="margin:0 0 6px;">"${escapeHtml(q||'')}"</p><footer style="color:#10b981;font-weight:bold;">— ${escapeHtml(au||'')}</footer></blockquote>`;
        }
        case 'faq': {
          const [q, a] = (node.props.text || '').split('|');
          return `${indent}<details ${idAttr}${stAttr}><summary style="font-weight:bold;cursor:pointer;">${escapeHtml(q||'')}</summary><p style="margin:6px 0 0;">${escapeHtml(a||'')}</p></details>`;
        }
        case 'contactform': {
          const [t, b] = (node.props.text || '').split('|');
          return `${indent}<form ${idAttr}${stAttr} onsubmit="event.preventDefault();window.__swRuntimeToast&&window.__swRuntimeToast('تم إرسال الرسالة ✅');"><strong style="font-size:15px;">${escapeHtml(t||'تواصل معنا')}</strong><input type="text" placeholder="الاسم" required style="padding:8px;border:1px solid #cbd5e1;border-radius:6px;" /><input type="email" placeholder="البريد الإلكتروني" required style="padding:8px;border:1px solid #cbd5e1;border-radius:6px;" /><textarea placeholder="الرسالة" rows="3" required style="padding:8px;border:1px solid #cbd5e1;border-radius:6px;"></textarea><button type="submit" style="background:#2563eb;color:#fff;border:none;padding:10px;border-radius:6px;font-weight:bold;">${escapeHtml(b||'إرسال')}</button></form>`;
        }
        case 'footerpro': return `${indent}<footer ${idAttr}${stAttr}${ev}>${escapeHtml(node.props.text || '')}</footer>`;
        case 'bottomnav': {
          const items = (node.props.items || '').split(',').map(it => `<button type="button" style="background:none;border:none;color:inherit;font-size:13px;cursor:pointer;">${escapeHtml(it.trim())}</button>`).join('');
          return `${indent}<nav ${idAttr}${stAttr}>${items}</nav>`;
        }
        case 'tabs': {
          const items = (node.props.items || '').split(',').map((it, idx) => `<button type="button" data-sw-tab="${idx}" style="flex:1;background:none;border:none;padding:8px;cursor:pointer;${idx===0?'border-bottom:2px solid #2563eb;font-weight:bold;color:#2563eb;':'color:#64748b;'}">${escapeHtml(it.trim())}</button>`).join('');
          return `${indent}<div ${idAttr} data-sw-tabs="1"${stAttr}>${items}</div>`;
        }
        case 'alertbox': return `${indent}<div ${idAttr} role="alert"${stAttr}${ev}>${escapeHtml(node.props.text || '')}</div>`;
        case 'badge': return `${indent}<span ${idAttr}${stAttr}${ev}>${escapeHtml(node.props.text || '')}</span>`;
        case 'socialicons': {
          const items = (node.props.items || '').split(',').map(s => `<a href="#" style="background:#f1f5f9;color:#1e293b;padding:6px 12px;border-radius:20px;text-decoration:none;">${escapeHtml(s.trim())}</a>`).join('');
          return `${indent}<div ${idAttr}${stAttr}>${items}</div>`;
        }
        case 'checkbox': case 'switch':
          return `${indent}<label ${idAttr}${stAttr}><input type="checkbox"${ev} /> <span>${escapeHtml(node.props.text || '')}</span></label>`;
        case 'radiogroup': {
          const opts = (node.props.items || '').split(',').map((it, idx) => `<label style="display:flex;align-items:center;gap:6px;"><input type="radio" name="${escapeAttr(node.id)}" value="${escapeAttr(it.trim())}" ${idx===0?'checked':''} /><span>${escapeHtml(it.trim())}</span></label>`).join('');
          return `${indent}<div ${idAttr}${stAttr}>${opts}</div>`;
        }
        case 'seekbar': return `${indent}<input ${idAttr} type="range" min="0" max="100" value="50"${stAttr}${ev} />`;
        case 'progressbar': {
          const val = parseInt(node.props.value || '65', 10);
          return `${indent}<div ${idAttr} style="width:${escapeAttr(node.style.width||'100%')};height:${escapeAttr(node.style.height||'14px')};background:#e2e8f0;border-radius:999px;overflow:hidden;"><div style="width:${val}%;height:100%;background:linear-gradient(90deg,#2563eb,#60a5fa);"></div></div>`;
        }
        case 'ratingbar': {
          const val = Math.max(0, Math.min(5, parseInt(node.props.value || '4', 10)));
          return `${indent}<div ${idAttr} data-sw-rating="${val}"${stAttr}${ev}>${'★'.repeat(val)}${'☆'.repeat(5 - val)}</div>`;
        }
        case 'searchview': return `${indent}<div ${idAttr}${stAttr}><span>🔍</span><input type="search" placeholder="${escapeAttr(node.props.placeholder || 'بحث...')}" style="border:none;background:transparent;outline:none;width:100%;padding:0 6px;" /></div>`;
        case 'fileupload': return `${indent}<label ${idAttr}${stAttr}><span>${escapeHtml(node.props.text || '📎 اختر ملفاً للرفع')}</span><input type="file" style="display:none;" /></label>`;
        case 'listview': {
          const lis = (node.props.items || '').split(',').map(it => `<li style="padding:5px 0;">${escapeHtml(it.trim())}</li>`).join('');
          return `${indent}<ul ${idAttr}${stAttr}>${lis}</ul>`;
        }
        case 'gridview': {
          const cards = (node.props.items || '').split(',').map(it => `<div style="background:#f8fafc;border:1px solid #e2e8f0;padding:12px;border-radius:8px;text-align:center;">${escapeHtml(it.trim())}</div>`).join('');
          return `${indent}<div ${idAttr}${stAttr}>${cards}</div>`;
        }
        case 'recyclerview': {
          const rows = (node.props.items || '').split(',').map(it => { const [t, d] = it.split('|'); return `<div style="background:#fff;border:1px solid #e2e8f0;padding:10px;border-radius:8px;"><strong>${escapeHtml((t||'').trim())}</strong><div style="font-size:12px;color:#64748b;">${escapeHtml((d||'').trim())}</div></div>`; }).join('');
          return `${indent}<div ${idAttr}${stAttr}>${rows}</div>`;
        }
        case 'spinner': {
          const opts = (node.props.items || '').split(',').map(it => `<option value="${escapeAttr(it.trim())}">${escapeHtml(it.trim())}</option>`).join('');
          return `${indent}<select ${idAttr}${stAttr}${ev}>${opts}</select>`;
        }
        case 'viewpager': {
          const slides = (node.props.items || '').split(',').map(it => `<div style="min-width:85%;background:#eff6ff;border:1px solid #bfdbfe;padding:28px 12px;border-radius:10px;text-align:center;flex-shrink:0;">${escapeHtml(it.trim())}</div>`).join('');
          return `${indent}<div ${idAttr}${stAttr}>${slides}</div>`;
        }
        case 'table': {
          const rows = (node.props.items || '').split('\n').map((r, ri) => `<tr>${r.split('|').map(cell => `<${ri===0?'th':'td'} style="border:1px solid #cbd5e1;padding:6px;text-align:center;">${escapeHtml(cell.trim())}</${ri===0?'th':'td'}>`).join('')}</tr>`).join('');
          return `${indent}<table ${idAttr}${stAttr}>${rows}</table>`;
        }
        case 'lottie': return `${indent}<lottie-player ${idAttr} src="${escapeAttr(getSrc(node.props.src || ''))}" background="transparent" speed="1" loop autoplay${stAttr}></lottie-player>`;
        case 'wavesidebar': {
          const letters = (node.props.items || '').split(',').map(it => `<span>${escapeHtml(it.trim())}</span>`).join('');
          return `${indent}<aside ${idAttr}${stAttr}>${letters}</aside>`;
        }
        case 'patternlock': return `${indent}<div ${idAttr}${stAttr}>${Array.from({length:9},()=>'<span style="width:12px;height:12px;border-radius:50%;background:#60a5fa;display:block;"></span>').join('')}</div>`;
        case 'codeview': return `${indent}<pre ${idAttr}${stAttr}><code>${escapeHtml(node.props.text || '')}</code></pre>`;
        case 'otpview': return `${indent}<div ${idAttr} data-sw-otp="1"${stAttr}>${Array.from({length:4},()=>'<input maxlength="1" inputmode="numeric" style="width:40px;height:44px;text-align:center;font-size:18px;border:1px solid #cbd5e1;border-radius:8px;" />').join('')}</div>`;
        case 'signinbtn': return `${indent}<button ${idAttr} type="button"${stAttr}${ev}>G &nbsp; ${escapeHtml(node.props.text || 'تسجيل الدخول باستخدام Google')}</button>`;
        case 'analogclock': return `${indent}<div ${idAttr} data-sw-analog="1"${stAttr}><div data-hand="h" style="position:absolute;left:50%;top:24%;width:3px;height:26%;background:#1e293b;transform-origin:bottom center;"></div><div data-hand="m" style="position:absolute;left:50%;top:16%;width:2px;height:34%;background:#2563eb;transform-origin:bottom center;"></div></div>`;
        case 'digitalclock': return `${indent}<div ${idAttr} data-sw-clock="1"${stAttr}>12:00:00</div>`;
        case 'countdown': return `${indent}<div ${idAttr} data-sw-countdown="1"${stAttr}>${escapeHtml(node.props.text || '02:14:55')}</div>`;
        case 'timepicker': return `${indent}<input ${idAttr} type="time"${stAttr}${ev} />`;
        case 'datepicker': return `${indent}<input ${idAttr} type="date"${stAttr}${ev} />`;
        case 'calendar': return `${indent}<div ${idAttr}${stAttr}><div style="text-align:center;font-weight:bold;margin-bottom:6px;">التقويم</div><div style="display:grid;grid-template-columns:repeat(7,1fr);gap:3px;text-align:center;">${Array.from({length:30},(_,i)=>`<span style="padding:4px;background:#f1f5f9;border-radius:4px;">${i+1}</span>`).join('')}</div></div>`;
        case 'collapsingtoolbar': return `${indent}<header ${idAttr}${customA}${stAttr}${ev}><div style="font-size:12px;opacity:0.8;">Toolbar</div><h2 style="margin:6px 0 0;font-size:20px;">${escapeHtml(node.props.text || 'CollapsingToolbar')}</h2></header>`;
        case 'textinputlayout': return `${indent}<div ${idAttr}${customA}${stAttr}><label style="font-size:11px;color:#2563eb;display:block;margin-bottom:4px;">${escapeHtml(node.props.text || 'العنوان')}</label><input type="text" placeholder="${escapeAttr(node.props.placeholder || 'أدخل القيمة...')}" style="width:100%;padding:9px;border:1px solid #94a3b8;border-radius:8px;" /></div>`;
        case 'autocomplete': {
          const dlId = node.id + '_list';
          const opts = (node.props.items || 'خيار 1, خيار 2, خيار 3').split(',').map(it => `<option value="${escapeAttr(it.trim())}">`).join('');
          return `${indent}<input ${idAttr}${customA} list="${dlId}" placeholder="${escapeAttr(node.props.placeholder || 'ابدأ الكتابة...')}"${stAttr}${ev} /><datalist id="${dlId}">${opts}</datalist>`;
        }
        case 'radiobutton': return `${indent}<label ${idAttr}${customA}${stAttr}><input type="radio" name="sw_radio"${ev} /> <span>${escapeHtml(node.props.text || 'RadioButton')}</span></label>`;
        default: return `${indent}<div ${idAttr}${customA}${stAttr}${ev}>${escapeHtml(node.props.text || '')}</div>`;
      }
    }

    function generateFullHTML(inlineForPreview = false, targetProj = currentProject, overrideTree = null, overrideTitle = null, explicitPage = null) {
      if (!targetProj) return '';
      const pages = Array.isArray(targetProj.pages) ? targetProj.pages : [];
      const fallbackMainPage = pages.find(p => p && (p.id === 'main' || p.id === 'index.html')) || pages[0] || {};
      const activePg = explicitPage
        || (targetProj.activeIsCustomView ? fallbackMainPage : (pages.find(p => p && p.id === (targetProj.activePageId || 'main')) || fallbackMainPage));
      const activeTree = overrideTree !== null
        ? (Array.isArray(overrideTree) ? overrideTree : [])
        : ((targetProj.activeIsCustomView && !explicitPage)
            ? (Array.isArray(activePg?.tree) ? activePg.tree : [])
            : (Array.isArray(targetProj.tree) ? targetProj.tree : (Array.isArray(activePg?.tree) ? activePg.tree : [])));

      const activeBase = String(activePg?.name || 'main').replace(/\.(html|htm|xml)$/i, '').toLowerCase();
      const drawerView = (activePg && activePg.drawer === true && !activePg.isDrawer)
        ? (typeof getDrawerViewForPage === 'function'
            ? getDrawerViewForPage(targetProj, activePg)
            : (targetProj.customViews || []).find(cv => cv && (
                cv.id === 'drawer_' + activePg.id ||
                (cv.isDrawer && cv.forPageId === activePg.id) ||
                (cv.isDrawer && String(cv.name || '').toLowerCase() === `_drawer_${activeBase}.xml`)
              )))
        : null;
      const drawerTree = Array.isArray(drawerView?.tree) ? drawerView.tree : [];

      const prev = currentProject;
      currentProject = targetProj;
      const bodyHtml = activeTree.map(n => generateNodeHTML(n, '  ', inlineForPreview)).join('\n');
      const drawerInnerHtml = drawerTree.map(n => generateNodeHTML(n, '    ', inlineForPreview)).join('\n');
      currentProject = prev;

      const effectivePubId = resolveEffectiveAdsensePub(targetProj);
      const hasAdWidgets = treeHasType(activeTree, n => isAdType(n.type)) || treeHasType(drawerTree, n => isAdType(n.type));
      const allowAutoScript = Boolean(targetProj.adsEnabled) && targetProj.adsManualOnly !== true;
      const hasAds = Boolean(effectivePubId) && (hasAdWidgets || allowAutoScript);
      const adsHeadScript = (!inlineForPreview && hasAds)
        ? `\n  <script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${escapeAttr(effectivePubId)}" crossorigin="anonymous"><\/script>`
        : '';

      // دمج جميع الوحدات الإعلانية المفعّلة (صورية، ضمن الخلاصة، داخل المقالة، متعددة) تلقائياً
      let autoMergedAdsHtml = '';
      if (allowAutoScript && effectivePubId) {
        const usedSlots = new Set();
        (function collectSlots(list) {
          (list || []).forEach(n => {
            if (isAdType(n.type) && n.props?.slotId) usedSlots.add(String(n.props.slotId).trim());
            if (n.children) collectSlots(n.children);
          });
        })(activeTree);
        const unitsToMerge = resolveEffectiveAdUnits(targetProj).filter(u => u && u.enabled !== false && u.slotId && !usedSlots.has(String(u.slotId).trim()));
        if (unitsToMerge.length) {
          if (inlineForPreview) {
            autoMergedAdsHtml = '\n  <div class="sw-auto-ads-container" style="width:100%;max-width:100%;box-sizing:border-box;margin-top:10px;display:flex;flex-direction:column;gap:8px;padding:8px;">\n' +
              unitsToMerge.map(u => `    <div style="width:100%;max-width:100%;box-sizing:border-box;background:#fef3c7;border:2px dashed #d97706;color:#92400e;border-radius:8px;padding:10px 8px;text-align:center;font-size:12px;">📢 ${escapeHtml(u.displayName || u.type)} (دمج تلقائي)<br><small style="direction:ltr;display:inline-block;margin-top:2px;">${escapeHtml(effectivePubId)} • Slot: ${escapeHtml(u.slotId)}</small><div style="font-size:10.5px;opacity:0.8;margin-top:3px;">كود AdSense مدمج — يعمل الإعلان الحقيقي عند النشر على دومين HTTPS معتمد</div></div>`).join('\n') +
              '\n  </div>';
          } else {
            autoMergedAdsHtml = '\n  <!-- وحدات Google AdSense المدمجة تلقائياً -->\n  <div class="sw-auto-ads-container" style="width:100%;display:flex;flex-direction:column;gap:10px;margin:10px 0;">\n' +
              unitsToMerge.map(u => {
                const snip = typeof buildSingleAdUnitSnippet === 'function' ? buildSingleAdUnitSnippet(effectivePubId, u) : '';
                return snip ? snip.split('\n').map(line => '    ' + line).join('\n') : '';
              }).filter(Boolean).join('\n') +
              '\n  </div>';
          }
        }
      }

      const hasLottie = treeHasType(activeTree, n => n.type === 'lottie');
      const lottieHeadScript = hasLottie ? `\n  <script src="https://unpkg.com/@lottiefiles/lottie-player@latest/dist/lottie-player.js"><\/script>` : '';

      const fb = targetProj.firebase;
      let fbHeadScript = '';
      if (fb && fb.enabled && fb.apiKey && fb.projectId) {
        const fbCfg = { apiKey: fb.apiKey, projectId: fb.projectId };
        if (fb.authDomain) fbCfg.authDomain = fb.authDomain;
        if (fb.databaseURL) fbCfg.databaseURL = fb.databaseURL;
        if (fb.storageBucket) fbCfg.storageBucket = fb.storageBucket;
        if (fb.messagingSenderId) fbCfg.messagingSenderId = fb.messagingSenderId;
        if (fb.appId) fbCfg.appId = fb.appId;
        fbHeadScript = `\n  <script src="https://www.gstatic.com/firebasejs/10.12.2/firebase-app-compat.js"><\/script>\n  <script src="https://www.gstatic.com/firebasejs/10.12.2/firebase-auth-compat.js"><\/script>\n  <script src="https://www.gstatic.com/firebasejs/10.12.2/firebase-database-compat.js"><\/script>\n  <script src="https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore-compat.js"><\/script>\n  <script src="https://www.gstatic.com/firebasejs/10.12.2/firebase-storage-compat.js"><\/script>\n  <script>if (!firebase.apps.length) { firebase.initializeApp(${JSON.stringify(fbCfg)}); }<\/script>`;
      }

      const cssFile = (targetProj.files || []).find(f => f.name === 'styles.css');
      const jsFile = (targetProj.files || []).find(f => f.name === 'script.js');
      const extraCss = inlineForPreview
        ? (cssFile && cssFile.content ? `<style>\n${cssFile.content}\n  </style>` : '')
        : (cssFile ? `<link rel="stylesheet" href="styles.css" />` : '');

      // منع تشغيل البلوكات مرتين إذا كانت مزامنة بالفعل داخل script.js
      const jsAlreadyHasBlocks = Boolean(jsFile && jsFile.content && jsFile.content.includes(SW_BLOCKS_START));
      const blocksJs = jsAlreadyHasBlocks ? '' : compileAllProjectBlocks(targetProj);
      const blocksScript = blocksJs ? `\n  <script>\n${blocksJs}\n  <\/script>` : '';
      const extraJs = inlineForPreview
        ? (jsFile && jsFile.content ? `\n  <script>\n${jsFile.content}\n  <\/script>` : '')
        : (jsFile ? `\n  <script src="script.js"><\/script>` : '');

      const runtimeWidgetsScript = `\n  <script>(function(){window.__swRuntimeToast=window.__swRuntimeToast||function(m){var t=document.createElement('div');t.textContent=String(m||'');t.style.cssText='position:fixed;bottom:24px;left:50%;transform:translateX(-50%);background:#0f172a;color:#fff;padding:10px 18px;border-radius:999px;font-size:13px;z-index:99999;';document.body.appendChild(t);setTimeout(function(){t.remove();},2500);};function tc(){var d=new Date(),n=d.toLocaleTimeString('en-US',{hour12:false});document.querySelectorAll('[data-sw-clock]').forEach(function(e){e.textContent=n;});document.querySelectorAll('[data-sw-analog]').forEach(function(a){var h=a.querySelector('[data-hand=h]'),m=a.querySelector('[data-hand=m]');if(h)h.style.transform='rotate('+((d.getHours()%12)*30+d.getMinutes()*0.5)+'deg)';if(m)m.style.transform='rotate('+(d.getMinutes()*6)+'deg)';});}tc();setInterval(tc,1000);document.querySelectorAll('[data-sw-countdown]').forEach(function(el){var p=(el.textContent||'02:14:55').replace(/[^0-9:]/g,'').split(':').map(Number);var s=(p[0]||0)*3600+(p[1]||0)*60+(p[2]||10);setInterval(function(){if(s<=0)return;s--;el.textContent='⏳ '+String(Math.floor(s/3600)).padStart(2,'0')+':'+String(Math.floor((s%3600)/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0');},1000);});document.querySelectorAll('[data-sw-tabs]').forEach(function(box){box.querySelectorAll('button').forEach(function(b){b.addEventListener('click',function(){box.querySelectorAll('button').forEach(function(x){x.style.borderBottom='none';x.style.color='#64748b';x.style.fontWeight='normal';});b.style.borderBottom='2px solid #2563eb';b.style.color='#2563eb';b.style.fontWeight='bold';});});});document.querySelectorAll('[data-sw-otp] input').forEach(function(inp,i,arr){inp.addEventListener('input',function(){if(inp.value&&arr[i+1])arr[i+1].focus();});});})();<\/script>`;

      const customFontsCss = (Array.isArray(targetProj.fonts) ? targetProj.fonts : []).map(fn =>
        `@font-face{font-family:'${String(fn.name || 'CustomFont').replace(/'/g, '')}';src:url('${inlineForPreview ? (fn.dataUrl || fn.path) : (fn.path || fn.dataUrl)}');}`
      ).join('');
      const defaultFontFamily = (Array.isArray(targetProj.fonts) && targetProj.fonts.length)
        ? `'${String(targetProj.fonts[0].name).replace(/'/g, '')}',system-ui,-apple-system,sans-serif`
        : 'system-ui,-apple-system,sans-serif';

      // إظهار شريط الأدوات أو القائمة الجانبية القابلة للتخصيص أو زر FAB إذا كانت مفعّلة في إعدادات الصفحة
      const hasDrawer = Boolean(activePg.drawer === true && !activePg.isDrawer);
      const isRtl = targetProj.dir === 'rtl';
      const defaultSide = isRtl ? 'right' : 'left';
      const drawerSide = (drawerView?.drawerSide === 'left' || drawerView?.drawerSide === 'right') ? drawerView.drawerSide : defaultSide;
      const iconSide = (activePg.drawerIconSide === 'left' || activePg.drawerIconSide === 'right')
        ? activePg.drawerIconSide
        : ((drawerView?.drawerIconSide === 'left' || drawerView?.drawerIconSide === 'right') ? drawerView.drawerIconSide : defaultSide);
      const drawerClosedTransform = drawerSide === 'right' ? 'translateX(104%)' : 'translateX(-104%)';
      const drawerSideStyle = drawerSide === 'right'
        ? `right:0;left:auto;transform:${drawerClosedTransform};box-shadow:-4px 0 22px rgba(0,0,0,.28);`
        : `left:0;right:auto;transform:${drawerClosedTransform};box-shadow:4px 0 22px rgba(0,0,0,.28);`;
      const drawerWidth = drawerView?.drawerWidth || '80%';
      const drawerHeight = drawerView?.drawerHeight || '100%';
      const drawerBottom = drawerHeight === '100%' ? 'bottom:0;' : 'bottom:auto;';
      const drawerBg = drawerView?.drawerBg || '#f3f4f6';
      const tbNode = (activePg.toolbar === true && activePg.toolbarNode && typeof activePg.toolbarNode === 'object') ? activePg.toolbarNode : null;
      const tbSt = tbNode?.style || {};
      const tbBg = tbSt.backgroundColor || activePg.toolbarBg || '#1e3a8a';
      const tbColor = tbSt.color || activePg.toolbarColor || '#ffffff';
      const tbHeight = tbSt.height || activePg.toolbarHeight || '52px';
      const tbPadding = tbSt.padding || '0px 8px';
      const tbGap = tbSt.gap || '6px';
      const tbRadius = tbSt.borderRadius || '0px';
      const tbJustify = tbSt.justifyContent || 'flex-start';
      const tbAlign = tbSt.alignItems || 'center';
      const tbFontSize = tbSt.fontSize || '16px';
      const tbIcon = activePg.toolbarIcon || '☰';
      const tbIconColor = activePg.toolbarIconColor || tbColor;
      const tbTitle = overrideTitle || (tbNode?.props?.text) || activePg.toolbarTitle || activePg.title || targetProj.title;
      const tbChildren = Array.isArray(tbNode?.children) ? tbNode.children : [];
      const tbHasRealChildren = tbChildren.length > 0 || Boolean(tbNode?._seeded);
      const tbFlexDir = tbHasRealChildren ? (tbSt.flexDirection || 'row') : (iconSide === 'right' ? 'row-reverse' : 'row');
      const tbTitleAlign = iconSide === 'right' ? 'right' : 'left';
      const tbHasToggleChild = tbChildren.some(c => c && (c.isDrawerToggle || c.id === 'tb_menu_btn'));
      let tbInnerHtml = '';
      if (tbChildren.length > 0) {
        const prevTbProj = currentProject;
        currentProject = targetProj;
        tbInnerHtml = tbChildren.map(ch => generateNodeHTML(ch, '    ', inlineForPreview)).join('');
        currentProject = prevTbProj;
      } else if (!tbNode?._seeded) {
        tbInnerHtml = `<span style="flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;text-align:${tbTitleAlign};font-size:${escapeAttr(tbFontSize)};color:${escapeAttr(tbColor)};direction:${isRtl ? 'rtl' : 'ltr'};">${escapeHtml(tbTitle)}</span>`;
      }
      const tbFallbackToggle = (hasDrawer && !tbHasToggleChild && !tbNode?._seeded)
        ? `<button type="button" id="swDrawerToggleBtn" aria-label="Menu" onclick="window.__swToggleDrawer()" style="background:transparent;border:none;color:${escapeAttr(tbIconColor)};font-size:22px;line-height:1;width:40px;height:40px;border-radius:999px;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;padding:0;flex-shrink:0;">${escapeHtml(tbIcon)}</button>`
        : '';
      const pageChromeToolbar = activePg.toolbar === true
        ? `  <header data-sw-toolbar="1" style="position:relative;width:100%;height:${escapeAttr(tbHeight)};background:${escapeAttr(tbBg)};color:${escapeAttr(tbColor)};display:flex;flex-direction:${tbFlexDir};align-items:${escapeAttr(tbAlign)};justify-content:${escapeAttr(tbJustify)};gap:${escapeAttr(tbGap)};padding:${escapeAttr(tbPadding)};margin:0;border-radius:${escapeAttr(tbRadius)};font-weight:600;font-size:${escapeAttr(tbFontSize)};box-shadow:0 2px 6px rgba(0,0,0,.18);flex-shrink:0;direction:ltr;user-select:none;-webkit-user-select:none;box-sizing:border-box;overflow:hidden;">${tbFallbackToggle}${tbInnerHtml}</header>\n`
        : '';
      const pageChromeDrawer = hasDrawer
        ? `\n  <div id="swAppDrawerBackdrop" onclick="window.__swCloseDrawer()" style="position:fixed;inset:0;background:rgba(0,0,0,.45);z-index:9990;opacity:0;pointer-events:none;transition:opacity .22s ease;"></div>\n  <aside id="swAppDrawer" style="position:fixed;top:0;${drawerBottom}${drawerSideStyle}width:${escapeAttr(drawerWidth)};height:${escapeAttr(drawerHeight)};max-width:92vw;max-height:100vh;background:${escapeAttr(drawerBg)};z-index:9991;transition:transform .24s cubic-bezier(.22,1,.36,1);display:flex;flex-direction:column;align-items:stretch;overflow-y:auto;overflow-x:hidden;box-sizing:border-box;padding:0;margin:0;">\n${drawerInnerHtml}\n  </aside>\n  <script>(function(){window.__swOpenDrawer=function(){var b=document.getElementById('swAppDrawerBackdrop'),d=document.getElementById('swAppDrawer');if(!b||!d)return;b.style.opacity='1';b.style.pointerEvents='auto';d.style.transform='translateX(0)';try{if(window.__swBlockEvents&&window.__swBlockEvents.onDrawerOpened)window.__swBlockEvents.onDrawerOpened();}catch(e){}};window.__swCloseDrawer=function(){var b=document.getElementById('swAppDrawerBackdrop'),d=document.getElementById('swAppDrawer');if(!b||!d)return;b.style.opacity='0';b.style.pointerEvents='none';d.style.transform='${drawerClosedTransform}';try{if(window.__swBlockEvents&&window.__swBlockEvents.onDrawerClosed)window.__swBlockEvents.onDrawerClosed();}catch(e){}};window.__swToggleDrawer=function(){var d=document.getElementById('swAppDrawer');if(!d)return;if(d.style.transform==='translateX(0px)'||d.style.transform==='translateX(0)')window.__swCloseDrawer();else window.__swOpenDrawer();};document.addEventListener('keydown',function(e){if(e.key==='Escape')window.__swCloseDrawer();});})();<\/script>`
        : '';
      const pageChromeFab = activePg.fab === true
        ? `\n  <button type="button" data-sw-fab="1" style="position:fixed;bottom:20px;${isRtl ? 'left' : 'right'}:20px;width:54px;height:54px;border-radius:16px;border:none;background:#2563eb;color:#fff;font-size:24px;box-shadow:0 6px 18px rgba(37,99,235,.4);z-index:999;cursor:pointer;">+</button>`
        : '';
      const webviewGuardScript = `\n  <script>(function(){window.__swIsEmbedBlocked=window.__swIsEmbedBlocked||function(u){try{var x=new URL(u,location.href),h=x.hostname.toLowerCase().replace(/^www\\./,''),p=x.pathname.toLowerCase();if(h==='google.com'||/^google\\.[a-z.]{2,6}$/.test(h)){if(p.indexOf('/maps')===0&&x.search.indexOf('output=embed')>=0)return false;if(p.indexOf('/search')===0&&x.search.indexOf('igu=1')>=0)return false;return true;}if(h==='youtube.com'||h==='m.youtube.com'||h==='youtu.be')return p.indexOf('/embed/')!==0;return ['facebook.com','m.facebook.com','instagram.com','twitter.com','x.com','tiktok.com','github.com','reddit.com','linkedin.com','web.whatsapp.com','telegram.org','netflix.com'].some(function(b){return h===b||h.endsWith('.'+b);});}catch(e){return false;}};window.__swOpenExternalUrl=window.__swOpenExternalUrl||function(url){var t=String(url||'').trim();if(!t)return;if(window.SketchWebNative&&typeof window.SketchWebNative.openInApp==='function'){window.SketchWebNative.openInApp(t);return;}if(window.SketchWebNative&&typeof window.SketchWebNative.openUrl==='function'){window.SketchWebNative.openUrl(t);return;}try{var w=window.open(t,'_blank','noopener,noreferrer');if(!w)window.top.location.href=t;}catch(e){window.location.href=t;}};document.addEventListener('DOMContentLoaded',function(){document.querySelectorAll('iframe[data-sw-webview]').forEach(function(el){var s=el.getAttribute('src')||'';if(/^https?:/i.test(s)&&window.__swIsEmbedBlocked(s)){if(window.SketchWebNative&&typeof window.SketchWebNative.openInApp==='function'){window.SketchWebNative.openInApp(s);return;}var safe=s.replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;'),js=JSON.stringify(s).replace(/"/g,'&quot;'),hostLbl=s.replace(/^https?:\\/\\//i,'').split('/')[0];el.removeAttribute('src');el.srcdoc='<!DOCTYPE html><html dir="rtl" lang="ar"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head><body style="margin:0;font-family:system-ui,sans-serif;background:#f8fafc;color:#0f172a;display:flex;align-items:center;justify-content:center;height:100vh;padding:12px;box-sizing:border-box;overflow:hidden;"><div style="width:100%;max-width:320px;background:#fff;border:1px solid #e2e8f0;border-radius:14px;padding:14px;text-align:center;box-sizing:border-box;"><div style="font-weight:700;font-size:14px;margin-bottom:4px;">'+hostLbl.replace(/</g,'&lt;')+'</div><div style="font-size:11.5px;color:#64748b;margin-bottom:12px;line-height:1.45;">هذا الموقع لا يدعم العرض المصغّر داخل الصفحة، اضغط لفتحه مباشرة.</div><a href="'+safe+'" target="_top" rel="noopener noreferrer" onclick="try{if(parent&&parent.__swOpenExternalUrl){parent.__swOpenExternalUrl('+js+');return false;}}catch(e){}" style="display:inline-block;background:#2563eb;color:#fff;text-decoration:none;font-size:13px;font-weight:700;padding:10px 22px;border-radius:10px;">فتح الموقع ↗</a></div></body></html>';}});});})();<\/script>`;

      const compRuntimeJs = (typeof buildComponentsRuntimeJS === 'function' && (!blocksJs || !blocksJs.includes('window.__swComp = window.__swComp')))
        ? buildComponentsRuntimeJS(targetProj)
        : '';
      const componentsScript = compRuntimeJs ? `\n  <script>\n${compRuntimeJs}\n  <\/script>` : '';
      const hasFullBleedRoot = Array.isArray(activePg.tree) && activePg.tree.some(n => n && n.style && n.style.width === '100%' && n.style.height === '100%');
      const exportBodyPad = hasFullBleedRoot ? '0px' : (targetProj.padding || '0px');
      return `<!DOCTYPE html>\n<html lang="${isRtl ? 'ar' : 'en'}" dir="${targetProj.dir}">\n<head>\n  <meta charset="UTF-8" />\n  <meta name="viewport" content="width=device-width, initial-scale=1.0" />\n  <title>${escapeHtml(overrideTitle || activePg.title || targetProj.title)}</title>${adsHeadScript}${lottieHeadScript}${fbHeadScript}\n  <style>${customFontsCss}*{box-sizing:border-box;font-family:${defaultFontFamily};}html,body{margin:0;padding:${exportBodyPad};width:100%;min-height:100vh;background-color:${targetProj.bgColor||'#ffffff'};display:flex;flex-direction:column;align-items:stretch;}@keyframes swSpin{0%{transform:rotate(0deg);}100%{transform:rotate(360deg);}}</style>\n  ${extraCss}\n</head>\n<body>\n${pageChromeToolbar}${bodyHtml}${autoMergedAdsHtml}${pageChromeDrawer}${pageChromeFab}${webviewGuardScript}${runtimeWidgetsScript}${componentsScript}${blocksScript}${extraJs}\n</body>\n</html>`;
    }

    // ===== نافذة الاستخراج (Android Studio / APK / AAB) + بناء التطبيق =====
    let _buildTargetProjectId = null;

    function slugifyPackageSegment(name) {
      const ascii = String(name || 'myapp').toLowerCase().replace(/[^a-z0-9]+/g, '');
      return (ascii && /^[a-z]/.test(ascii)) ? ascii.slice(0, 18) : 'app' + Math.abs(String(name || '').split('').reduce((a, c) => ((a << 5) - a + c.charCodeAt(0)) | 0, 0)).toString(36).slice(0, 6);
    }

    function resolveTargetProject(projectId) {
      if (projectId) {
        if (currentProject && currentProject.id === projectId) return currentProject;
        const found = projectsList.find(p => p.id === projectId);
        if (found) return found;
      }
      if (currentProject) return currentProject;
      if (projectsList && projectsList.length) {
        return [...projectsList].sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0))[0];
      }
      return null;
    }

    function openExtractDialog(projectId) {
      const proj = resolveTargetProject(projectId);
      if (!proj) {
        showToast('أنشئ مشروعاً أولاً للاستخراج');
        return;
      }
      if (typeof runWithRewardedVideoAd === 'function') {
        runWithRewardedVideoAd(() => showExtractDialogModal(proj.id));
        return;
      }
      showExtractDialogModal(proj.id);
    }

    function showExtractDialogModal(projectId) {
      const proj = resolveTargetProject(projectId);
      if (!proj) {
        showToast('أنشئ مشروعاً أولاً للاستخراج');
        return;
      }
      _buildTargetProjectId = proj.id;
      const projPickerHtml = (!projectId && !currentProject && projectsList.length > 1)
        ? `<label style="font-size:0.78rem;color:var(--sw-muted);">المشروع المراد استخراجه:</label>
           <select id="extractProjSel" class="sw-select" onchange="_buildTargetProjectId=this.value" style="margin-bottom:10px;">
             ${projectsList.map(p => `<option value="${escapeAttr(p.id)}" ${p.id===proj.id?'selected':''}>${escapeHtml(p.name)} (v${escapeHtml(p.version||'1.0')})</option>`).join('')}
           </select>`
        : `<div style="font-size:0.84rem;color:var(--sw-accent);margin-bottom:12px;">المشروع: <b>${escapeHtml(proj.name)}</b></div>`;

      openModal('📦 استخراج المشروع', `
        ${projPickerHtml}
        <div style="display:flex;flex-direction:column;gap:10px;">
          <button type="button" class="sw-btn primary" style="padding:13px 12px;justify-content:flex-start;text-align:right;gap:10px;" onclick="openBuildAndroidModal('APK', _buildTargetProjectId)">
            <span style="font-size:1.35rem;">📱</span>
            <span style="display:flex;flex-direction:column;align-items:flex-start;">
              <strong>استخراج كـ APK</strong>
              <small style="opacity:0.85;font-weight:normal;">ملف .apk حقيقي موقّع وجاهز للتثبيت المباشر على أندرويد</small>
            </span>
          </button>
          <button type="button" class="sw-btn primary" style="padding:13px 12px;justify-content:flex-start;text-align:right;gap:10px;background:linear-gradient(135deg,#0ea5e9,#2563eb);" onclick="openBuildAndroidModal('AAB', _buildTargetProjectId)">
            <span style="font-size:1.35rem;">📦</span>
            <span style="display:flex;flex-direction:column;align-items:flex-start;">
              <strong>استخراج كـ AAB</strong>
              <small style="opacity:0.85;font-weight:normal;">حزمة .aab موقّعة بصيغة Android App Bundle لمتجر Google Play</small>
            </span>
          </button>
          <button type="button" class="sw-btn primary" style="padding:13px 12px;justify-content:flex-start;text-align:right;gap:10px;background:linear-gradient(135deg,#10b981,#059669);" onclick="openBuildAndroidModal('CODEONTHEGO', _buildTargetProjectId)">
            <span style="font-size:1.35rem;">🚀</span>
            <span style="display:flex;flex-direction:column;align-items:flex-start;">
              <strong>تثبيت وبناء عبر Code on the Go</strong>
              <small style="opacity:0.9;font-weight:normal;">تجهيز مجلد Gradle مفتوح جاهز للفتح والبناء والتثبيت مباشرة في Code on the Go</small>
            </span>
          </button>
          <button type="button" class="sw-btn" style="padding:13px 12px;justify-content:flex-start;text-align:right;gap:10px;border-color:var(--sw-accent);" onclick="openBuildAndroidModal('STUDIO', _buildTargetProjectId)">
            <span style="font-size:1.35rem;">💻</span>
            <span style="display:flex;flex-direction:column;align-items:flex-start;">
              <strong>استخراج كمشروع أندرويد ستوديو</strong>
              <small style="color:var(--sw-muted);font-weight:normal;">مشروع Gradle + Kotlin كامل (.zip) جاهز للفتح في Android Studio</small>
            </span>
          </button>
          <button type="button" class="sw-btn" style="padding:13px 12px;justify-content:flex-start;text-align:right;gap:10px;" onclick="closeModal(); openExportZipModalFor(_buildTargetProjectId);">
            <span style="font-size:1.35rem;">📁</span>
            <span style="display:flex;flex-direction:column;align-items:flex-start;">
              <strong>تصدير وحفظ المشروع في SW</strong>
              <small style="color:var(--sw-muted);font-weight:normal;">حفظ ملفات الموقع والأصول وملف ZIP داخل مجلد /Download/SW/</small>
            </span>
          </button>
        </div>
      `);
    }

    function openBuildAndroidModal(preselectedFormat = 'APK', projectId = null) {
      const inEditor = document.getElementById('editorScreen')?.classList.contains('active');
      const requestedId = projectId || (inEditor && currentProject ? currentProject.id : _buildTargetProjectId);
      const target = resolveTargetProject(requestedId);
      if (!target) {
        showToast('لا يوجد مشروع محدد للبناء');
        return;
      }
      _buildTargetProjectId = target.id;
      if (currentProject && currentProject.id === target.id && typeof syncActivePageToStore === 'function') {
        syncActivePageToStore();
      }
      if (typeof syncBlocksToCodeFiles === 'function') syncBlocksToCodeFiles(target);

      const defaultPkg = target.androidPackageId || target.packageName || `com.sketchweb.${slugifyPackageSegment(target.name)}`;
      const defaultVer = target.androidVersionName || '1.0.0';
      const defaultCode = target.androidVersionCode || 1;
      const defaultFmt = String(preselectedFormat || target.androidBuildFormat || 'APK').toUpperCase();
      const hasLogo = Boolean(target.logo);
      const modalTitle = defaultFmt === 'AAB'
        ? '📦 استخراج وبناء ملف AAB'
        : defaultFmt === 'CODEONTHEGO'
          ? '🚀 تجهيز المشروع لتطبيق Code on the Go'
          : defaultFmt === 'STUDIO'
            ? '💻 استخراج كمشروع Android Studio'
            : '📱 استخراج وبناء ملف APK';

      openModal(modalTitle, `
        <div style="font-size:0.84rem;color:var(--sw-accent);margin-bottom:8px;">المشروع المحدد للبناء: <b>${escapeHtml(target.name || 'MyApp')}</b></div>
        <div style="background:rgba(96,165,250,0.1);border:1px solid rgba(96,165,250,0.3);border-radius:10px;padding:10px;margin-bottom:12px;font-size:0.78rem;line-height:1.6;">
          ${defaultFmt === 'CODEONTHEGO'
            ? 'يتم إنشاء مجلد مشروع Gradle كامل ومفكوك الضغط مع <b>gradle-wrapper</b> وإعدادات الذاكرة المناسبة للهاتف داخل <b>Download/SW</b>، مع زر لفتح <b>Code on the Go</b> مباشرة لبناء وتثبيت التطبيق.'
            : 'يتم تجميع مشروعك بالكامل (التصميم، الأكواد، البلوكات، الوسائط، وإعدادات Firebase و AdSense) وتوقيعه رقمياً لإخراج ملف <b>.apk</b> أو <b>.aab</b> حقيقي مباشرة في مجلد <b>Download/SW</b> أو مشروع <b>Code on the Go</b> / <b>Android Studio</b> كامل.'}
        </div>
        <label style="font-size:0.78rem;color:var(--sw-muted);">اسم التطبيق على الأندرويد:</label>
        <input id="abAppName" class="sw-input" value="${escapeAttr(target.name || 'تطبيقي')}">
        <label style="font-size:0.78rem;color:var(--sw-muted);display:block;margin-top:8px;">معرّف الحزمة (Package ID):</label>
        <input id="abPkgId" class="sw-input" value="${escapeAttr(defaultPkg)}" style="direction:ltr;" placeholder="com.company.myapp">
        <div style="display:flex;gap:8px;margin-top:8px;">
          <div style="flex:1;">
            <label style="font-size:0.78rem;color:var(--sw-muted);">الإصدار (Version Name):</label>
            <input id="abVerName" class="sw-input" value="${escapeAttr(defaultVer)}" style="direction:ltr;">
          </div>
          <div style="flex:1;">
            <label style="font-size:0.78rem;color:var(--sw-muted);">رقم البناء (Version Code):</label>
            <input id="abVerCode" type="text" inputmode="numeric" lang="en" dir="ltr" data-en-num="1" class="sw-input" value="${escapeAttr(toAsciiDigits(String(defaultCode)))}" style="direction:ltr;">
          </div>
        </div>
        <label style="font-size:0.78rem;color:var(--sw-muted);display:block;margin-top:8px;">صيغة الاستخراج والبناء:</label>
        <select id="abFormat" class="sw-select">
          <option value="APK" ${defaultFmt==='APK'?'selected':''}>📱 ملف APK حقيقي (.apk) — موقّع وجاهز للتثبيت</option>
          <option value="AAB" ${defaultFmt==='AAB'?'selected':''}>📦 ملف AAB حقيقي (.aab) — موقّع لمتجر Google Play</option>
          <option value="CODEONTHEGO" ${defaultFmt==='CODEONTHEGO'?'selected':''}>🚀 مشروع Code on the Go — مجلد جاهز للفتح والبناء مباشرة</option>
          <option value="STUDIO" ${defaultFmt==='STUDIO'?'selected':''}>💻 مشروع Android Studio (.zip) — Gradle + Kotlin</option>
        </select>
        <div style="display:flex;gap:8px;margin-top:8px;">
          <div style="flex:1;">
            <label style="font-size:0.78rem;color:var(--sw-muted);">اتجاه الشاشة:</label>
            <select id="abOrient" class="sw-select">
              <option value="unspecified">تلقائي</option>
              <option value="portrait">عمودي (Portrait)</option>
              <option value="landscape">أفقي (Landscape)</option>
            </select>
          </div>
          <div style="flex:1;display:flex;align-items:center;padding-top:18px;">
            <label style="display:flex;align-items:center;gap:6px;font-size:0.8rem;cursor:pointer;">
              <input id="abFullscreen" type="checkbox"> ملء الشاشة
            </label>
          </div>
        </div>
        <div style="margin-top:8px;font-size:0.74rem;color:var(--sw-muted);">
          الأصول المضمّنة: <b>${(target.assets||[]).length}</b> ملف • الشعار: <b>${hasLogo ? 'مرفق ✅' : 'افتراضي'}</b>
        </div>
        <div id="abStatusArea" style="margin-top:10px;"></div>
        <div style="display:flex;gap:8px;margin-top:14px;">
          <button class="sw-btn" onclick="closeModal()">إغلاق</button>
          <button id="btnStartAndroidBuild" class="sw-btn primary" style="flex:1;padding:11px;" onclick="startAndroidAppBuild()">🔨 بدء البناء والاستخراج الآن</button>
        </div>
      `);
    }

    let _liveBuildTimer = null;
    let _liveBuildCancelled = false;
    let _lastBuildFormat = 'APK';
    let _lastBuildAppName = '';
    let _swBuildLogs = [];

    function appendBuildOverlayLog(line) {
      _swBuildLogs.push(line);
      const logBox = document.getElementById('swBpLogBox');
      if (logBox) {
        logBox.textContent = _swBuildLogs.join('\n');
        logBox.scrollTop = logBox.scrollHeight;
      }
    }

    function openBuildProgressOverlay(appName, fmt) {
      _lastBuildFormat = fmt;
      _lastBuildAppName = appName;
      _swBuildLogs = [];
      let ov = document.getElementById('swBuildProgressOverlay');
      if (!ov) {
        ov = document.createElement('div');
        ov.id = 'swBuildProgressOverlay';
        ov.className = 'sw-bp-overlay';
        document.body.appendChild(ov);
      }
      const steps = [
        'تجهيز الموارد وملفات التصميم (Resources)...',
        'ترجمة الأكواد والبلوكات (HTML / JS / Blocks)...',
        'دمج الوسائط والملفات والأيقونة...',
        `بناء وتوقيع ${fmt}...`
      ];
      ov.innerHTML = `
        <div class="sw-bp-card">
          <div class="sw-bp-head">
            <div class="sw-bp-icon" id="swBpIcon">🔨</div>
            <div style="flex:1;min-width:0;">
              <div class="sw-bp-title" id="swBpTitle">جاري بناء ${escapeHtml(appName)}</div>
              <div class="sw-bp-sub" id="swBpSub">${escapeHtml(fmt)} • يرجى الانتظار...</div>
            </div>
          </div>
          <div class="sw-bp-track"><div class="sw-bp-fill" id="swBpFill" style="width:18%;"></div></div>
          <div class="sw-bp-steps" id="swBpSteps">
            ${steps.map((s, i) => `<div class="sw-bp-step${i === 0 ? ' active' : ''}" data-bstep="${i}"><span class="dot">●</span><span>${s}</span></div>`).join('')}
          </div>
          <details class="sw-bp-log-wrap">
            <summary>عرض سجل البناء (Build Log)</summary>
            <pre class="sw-bp-log" id="swBpLogBox"></pre>
          </details>
          <div id="swBpResultBox"></div>
          <div class="sw-bp-actions" id="swBpActions">
            <button type="button" class="sw-btn danger" style="width:100%;" onclick="stopLiveAndroidBuild()">■ إلغاء البناء</button>
          </div>
        </div>
      `;
      ov.classList.add('open');
      appendBuildOverlayLog(`[0%] Started building "${appName}" as ${fmt}...`);
    }

    function closeBuildProgressOverlay() {
      const ov = document.getElementById('swBuildProgressOverlay');
      if (ov) ov.classList.remove('open');
    }

    function startLiveBuildStrip(fmt) {
      _liveBuildCancelled = false;
      const strip = document.getElementById('liveBuildStrip');
      const txt = document.getElementById('liveBuildText');
      const fill = document.getElementById('liveBuildFill');
      if (strip) strip.classList.add('open');
      const steps = [
        ['Linking resources with AAPT2...', 22],
        ['Java / HTML & Blocks compiling...', 52],
        ['Merging assets & AdSense / Firebase...', 76],
        [`Packaging & signing ${fmt}...`, 92]
      ];
      let idx = 0;
      if (txt) txt.textContent = steps[0][0];
      if (fill) fill.style.width = steps[0][1] + '%';
      clearInterval(_liveBuildTimer);
      _liveBuildTimer = setInterval(() => {
        idx++;
        if (idx < steps.length) {
          if (txt) txt.textContent = steps[idx][0];
          if (fill) fill.style.width = steps[idx][1] + '%';
          const bpFill = document.getElementById('swBpFill');
          const bpSub = document.getElementById('swBpSub');
          if (bpFill) bpFill.style.width = steps[idx][1] + '%';
          if (bpSub) bpSub.textContent = `${fmt} • ${steps[idx][1]}%`;
          document.querySelectorAll('#swBpSteps .sw-bp-step').forEach((el, si) => {
            el.classList.toggle('done', si < idx);
            el.classList.toggle('active', si === idx);
          });
          appendBuildOverlayLog(`[${steps[idx][1]}%] ${steps[idx][0]}`);
        }
      }, 650);
    }

    function stopLiveAndroidBuild() {
      _liveBuildCancelled = true;
      clearInterval(_liveBuildTimer);
      const strip = document.getElementById('liveBuildStrip');
      if (strip) strip.classList.remove('open');
      closeBuildProgressOverlay();
      const btn = document.getElementById('btnStartAndroidBuild');
      if (btn) { btn.disabled = false; btn.textContent = '🔨 بدء البناء والاستخراج الآن'; }
      showToast('تم إيقاف البناء ⏹️');
    }

    function finishLiveBuildStrip(success) {
      clearInterval(_liveBuildTimer);
      const strip = document.getElementById('liveBuildStrip');
      const txt = document.getElementById('liveBuildText');
      const fill = document.getElementById('liveBuildFill');
      if (fill) fill.style.width = success ? '100%' : '0%';
      if (txt) txt.textContent = success ? 'Build succeeded ✅' : 'Build failed ❌';
      setTimeout(() => { if (strip) strip.classList.remove('open'); }, 900);
    }

    function triggerApkInstall(fileName) {
      if (window.SketchWebBridge && typeof window.SketchWebBridge.installApk === 'function') {
        window.SketchWebBridge.installApk(fileName);
      } else {
        showToast('التثبيت المباشر متوفر داخل تطبيق Android');
      }
    }

    function startAndroidAppBuild() {
      const target = resolveTargetProject(_buildTargetProjectId);
      if (!target) return;
      const appName = (document.getElementById('abAppName')?.value || target.name || 'MyApp').trim();
      const packageId = (document.getElementById('abPkgId')?.value || '').trim();
      const versionName = toAsciiDigits((document.getElementById('abVerName')?.value || '1.0.0').trim());
      const versionCode = Math.max(1, parseInt(toAsciiDigits(document.getElementById('abVerCode')?.value || '1'), 10) || 1);
      const buildFormat = (document.getElementById('abFormat')?.value || 'APK').toUpperCase();
      const orientation = document.getElementById('abOrient')?.value || 'unspecified';
      const fullscreen = Boolean(document.getElementById('abFullscreen')?.checked);

      if (!/^[a-zA-Z][a-zA-Z0-9_]*(\.[a-zA-Z][a-zA-Z0-9_]*)+$/.test(packageId)) {
        return showToast('⚠️ معرّف الحزمة غير صحيح (مثال: com.myapp.demo)');
      }

      target.androidPackageId = packageId;
      target.androidVersionName = versionName;
      target.androidVersionCode = versionCode;
      target.androidBuildFormat = buildFormat;
      if (currentProject && currentProject.id === target.id) {
        currentProject = target;
        autoSaveCurrent();
      } else {
        dbSaveProject(target);
      }

      if (typeof runWithRewardedVideoAd === 'function') {
        runWithRewardedVideoAd(() => executeAndroidAppBuild(target, appName, packageId, versionName, versionCode, buildFormat, orientation, fullscreen));
        return;
      }
      executeAndroidAppBuild(target, appName, packageId, versionName, versionCode, buildFormat, orientation, fullscreen);
    }

    function executeAndroidAppBuild(target, appName, packageId, versionName, versionCode, buildFormat, orientation, fullscreen) {
      const btn = document.getElementById('btnStartAndroidBuild');
      const status = document.getElementById('abStatusArea');
      const fmtDesc = buildFormat === 'APK'
        ? 'ملف APK الموقّع'
        : buildFormat === 'AAB'
          ? 'حزمة AAB الموقّعة'
          : buildFormat === 'CODEONTHEGO'
            ? 'مشروع Code on the Go الجاهز للفتح'
            : 'مشروع Android Studio';
      if (btn) { btn.disabled = true; btn.textContent = '⏳ جارٍ البناء والتوقيع...'; }
      if (status) status.innerHTML = `<div style="padding:10px;border-radius:8px;background:var(--sw-surface-2);font-size:0.78rem;color:var(--sw-accent);">⏳ جارٍ إنشاء ${fmtDesc} وتضمين ملفات المشروع...</div>`;
      openBuildProgressOverlay(appName, buildFormat);
      startLiveBuildStrip(buildFormat);

      // مزامنة الصفحة النشطة لضمان بناء أحدث تعديلات المشروع الداخل عليه
      if (currentProject && currentProject.id === target.id && typeof syncActivePageToStore === 'function') {
        syncActivePageToStore();
      }
      if (typeof syncBlocksToCodeFiles === 'function') syncBlocksToCodeFiles(target);

      // تضمين جميع الصفحات الإضافية في المشروع (Multi-Page Views)
      const allFiles = (target.files || []).map(f => ({ name: f.name, content: f.content || '' }));
      const mainPage = (target.pages || []).find(pg => pg && (pg.id === 'main' || pg.id === 'index.html')) || (target.pages || [])[0] || null;
      const mainTree = mainPage ? (Array.isArray(mainPage.tree) ? mainPage.tree : []) : (target.activeIsCustomView ? [] : (target.tree || []));
      const mainIndexHtml = generateFullHTML(false, target, mainTree, mainPage ? (mainPage.toolbarTitle || mainPage.title) : target.title, mainPage);
      (target.pages || []).forEach(pg => {
        if (pg.id && pg.id !== 'main' && pg.id !== 'index.html' && !pg.isCustom) {
          const fname = pg.name ? (pg.name.endsWith('.html') ? pg.name : pg.name + '.html') : (pg.id.endsWith('.html') ? pg.id : pg.id + '.html');
          const html = generateFullHTML(false, target, pg.tree || [], pg.title || fname, pg);
          const idx = allFiles.findIndex(f => f.name === fname);
          if (idx >= 0) allFiles[idx].content = html;
          else allFiles.push({ name: fname, content: html });
        }
      });

      const payload = {
        appName,
        packageId,
        packageName: packageId,
        versionName,
        versionCode,
        buildFormat: buildFormat.toLowerCase(),
        format: buildFormat.toLowerCase(),
        orientation,
        fullscreen,
        indexHtml: mainIndexHtml,
        iconBase64: (target.logo && target.logo.startsWith('data:')) ? target.logo : '',
        files: allFiles,
        assets: (target.assets || []).filter(a => a.dataUrl && a.dataUrl.startsWith('data:')).map(a => ({ path: a.path, dataUrl: a.dataUrl }))
      };

      appendBuildOverlayLog(`Bundling ${allFiles.length} code files and ${payload.assets.length} assets...`);

      if (window.SketchWebBridge && typeof window.SketchWebBridge.buildAndroidApp === 'function') {
        window.SketchWebBridge.buildAndroidApp(JSON.stringify(payload));
      } else {
        window.onAndroidBuildResult(false, '', 'ميزة بناء APK / AAB متوفرة داخل تطبيق SketchWeb Pro على أندرويد.');
      }
    }

    window.onAndroidBuildResult = function(success, fileName, message) {
      finishLiveBuildStrip(success);
      if (_liveBuildCancelled) return;
      const btn = document.getElementById('btnStartAndroidBuild');
      const status = document.getElementById('abStatusArea');
      if (btn) { btn.disabled = false; btn.textContent = '🔨 إعادة البناء'; }

      const bpFill = document.getElementById('swBpFill');
      const bpIcon = document.getElementById('swBpIcon');
      const bpTitle = document.getElementById('swBpTitle');
      const bpSub = document.getElementById('swBpSub');
      const bpResult = document.getElementById('swBpResultBox');
      const bpActions = document.getElementById('swBpActions');

      if (success) {
        const lower = String(fileName || '').toLowerCase();
        const isApk = lower.endsWith('.apk');
        const isCodeOnTheGo = lower.includes('codeonthego');
        const heading = isApk
          ? 'تم بناء وتوقيع ملف APK بنجاح!'
          : lower.endsWith('.aab')
            ? 'تم بناء وتوقيع حزمة AAB بنجاح!'
            : isCodeOnTheGo
              ? 'تم تجهيز المشروع لتطبيق Code on the Go!'
              : 'تم استخراج مشروع Android Studio بنجاح!';
        const pathTxt = `Download/SW/${fileName || ''}${isCodeOnTheGo ? '/' : ''}`;

        document.querySelectorAll('#swBpSteps .sw-bp-step').forEach(el => {
          el.classList.remove('active');
          el.classList.add('done');
        });
        if (bpFill) { bpFill.style.width = '100%'; bpFill.style.background = '#10b981'; }
        if (bpIcon) bpIcon.textContent = '✅';
        if (bpTitle) bpTitle.textContent = heading;
        if (bpSub) bpSub.textContent = isApk ? '100% • جاهز للتثبيت' : '100% • اكتمل البناء';
        appendBuildOverlayLog(`[100%] SUCCESS: ${pathTxt}`);

        const installApkBtn = isApk
          ? `<button type="button" class="sw-btn primary" style="width:100%;padding:12px;font-size:0.9rem;background:linear-gradient(135deg,#10b981,#059669);" onclick="triggerApkInstall('${escapeJs(fileName || '')}')">📲 تثبيت التطبيق الآن (Install APK)</button>`
          : '';
        const launchCogoBtn = isCodeOnTheGo
          ? `<button type="button" class="sw-btn primary" style="width:100%;background:linear-gradient(135deg,#10b981,#059669);" onclick="window.SketchWebBridge && window.SketchWebBridge.launchCodeOnTheGo && window.SketchWebBridge.launchCodeOnTheGo('${escapeJs(fileName || '')}');">🚀 فتح تطبيق Code on the Go الآن</button>`
          : '';
        const cogoSteps = isCodeOnTheGo
          ? `<div style="font-size:0.73rem;color:var(--sw-muted);margin-top:6px;">افتح <b>Code on the Go</b> ← اختر <b>Open Existing Project</b> ← انتقل إلى <b>${escapeHtml(pathTxt)}</b> ثم اضغط زر التشغيل (▶).</div>`
          : '';

        if (bpResult) {
          bpResult.innerHTML = `<div class="sw-bp-res-ok"><div>${escapeHtml(message || '')}</div><div dir="ltr" class="sw-bp-path">${escapeHtml(pathTxt)}</div>${cogoSteps}</div>`;
        }
        if (bpActions) {
          bpActions.innerHTML = `
            ${installApkBtn}
            ${launchCogoBtn}
            <div style="display:flex;gap:8px;width:100%;">
              <button type="button" class="sw-btn" style="flex:1;" onclick="closeBuildProgressOverlay()">إغلاق</button>
              <button type="button" class="sw-btn primary" style="flex:1;" onclick="closeBuildProgressOverlay(); closeModal(); window.SketchWebBridge && window.SketchWebBridge.openExportsTab && window.SketchWebBridge.openExportsTab();">📁 مجلد SW</button>
            </div>
          `;
        }
        if (status) {
          status.innerHTML = `
            <div style="padding:12px;border-radius:10px;background:rgba(16,185,129,0.12);border:1px solid rgba(16,185,129,0.35);font-size:0.8rem;line-height:1.6;">
              <div style="color:#34d399;font-weight:bold;margin-bottom:4px;">✅ ${heading}</div>
              <div style="font-size:0.75rem;">${escapeHtml(message || '')}</div>
              <div style="font-size:0.74rem;direction:ltr;color:var(--sw-accent);margin-top:4px;">${escapeHtml(pathTxt)}</div>
              ${installApkBtn ? `<div style="margin-top:8px;">${installApkBtn}</div>` : ''}
              ${launchCogoBtn ? `<div style="margin-top:8px;">${launchCogoBtn}</div>` : ''}
              <button type="button" class="sw-btn" style="width:100%;margin-top:8px;" onclick="closeBuildProgressOverlay(); closeModal(); window.SketchWebBridge && window.SketchWebBridge.openExportsTab && window.SketchWebBridge.openExportsTab();">📁 فتح مجلد SW ومشاركة الملف</button>
            </div>
          `;
        }
        showToast(`تم إنشاء ${fileName} وحفظه في مجلد SW ✅`);
        // عند الانتهاء من بناء APK فقط، افتح نافذة تثبيت التطبيق تلقائياً مثل Sketchware
        if (isApk && fileName) {
          setTimeout(() => triggerApkInstall(fileName), 450);
        }
      } else {
        if (bpFill) { bpFill.style.width = '100%'; bpFill.style.background = '#ef4444'; }
        if (bpIcon) bpIcon.textContent = '❌';
        if (bpTitle) bpTitle.textContent = 'تعذر إكمال البناء';
        if (bpSub) bpSub.textContent = 'تحقق من سجل البناء أدناه';
        appendBuildOverlayLog(`[ERROR] ${message || 'Build failed'}`);
        if (bpResult) bpResult.innerHTML = `<div class="sw-bp-res-err">⚠️ ${escapeHtml(message || 'فشلت عملية البناء')}</div>`;
        if (bpActions) bpActions.innerHTML = `<button type="button" class="sw-btn primary" style="width:100%;" onclick="closeBuildProgressOverlay()">إغلاق</button>`;
        if (status) {
          status.innerHTML = `<div style="padding:10px;border-radius:8px;background:rgba(239,68,68,0.14);border:1px solid rgba(239,68,68,0.35);color:#fca5a5;font-size:0.78rem;">⚠️ ${escapeHtml(message || 'فشلت عملية البناء')}</div>`;
        }
        showToast('تعذر إكمال البناء ⚠️');
      }
    };

    // ===== إعدادات الصفحة والمعاينة الحية والتصدير =====
    function openPageSettingsModal() { openModal('إعدادات الصفحة الحالية', `<label style="font-size:0.8rem;color:var(--sw-muted);">عنوان الصفحة:</label><input id="pgTitle" class="sw-input" value="${escapeAttr(currentProject.title)}"><label style="font-size:0.8rem;color:var(--sw-muted);display:block;margin-top:8px;">الاتجاه:</label><select id="pgDir" class="sw-select"><option value="rtl" ${currentProject.dir==='rtl'?'selected':''}>عربي (RTL)</option><option value="ltr" ${currentProject.dir==='ltr'?'selected':''}>إنجليزي (LTR)</option></select><label style="font-size:0.8rem;color:var(--sw-muted);display:block;margin-top:8px;">لون الخلفية:</label><input id="pgBg" type="color" value="${currentProject.bgColor||'#ffffff'}" style="width:100%;height:36px;border:none;margin-top:4px;"><label style="font-size:0.8rem;color:var(--sw-muted);display:block;margin-top:8px;">هوامش الصفحة:</label><input id="pgPad" class="sw-input" value="${escapeAttr(currentProject.padding||'0px')}" style="direction:ltr;"><div style="margin-top:14px;display:flex;justify-content:flex-end;gap:8px;"><button class="sw-btn" onclick="closeModal()">إلغاء</button><button class="sw-btn primary" onclick="savePageSettings()">حفظ</button></div>`); }
    function savePageSettings() { currentProject.title = document.getElementById('pgTitle').value; currentProject.dir = document.getElementById('pgDir').value; currentProject.bgColor = document.getElementById('pgBg').value; currentProject.padding = document.getElementById('pgPad').value || '0px'; closeModal(); renderCanvas(); showToast('تم الحفظ ✅'); }

    function runPreview() {
      if (!currentProject) return;
      syncBlocksToCodeFiles(currentProject);
      const html = generateFullHTML(true);
      const effectivePubId = resolveEffectiveAdsensePub(currentProject);
      const hasAds = Boolean(effectivePubId) && (treeHasType(currentProject.tree || [], n => isAdType(n.type)) || (currentProject.adsEnabled && currentProject.adsManualOnly !== true));
      const adNote = hasAds
        ? `<div style="background:rgba(245,158,11,0.14);border-bottom:1px solid rgba(245,158,11,0.35);color:#fcd34d;font-size:0.72rem;padding:6px 10px;text-align:center;flex-shrink:0;">ℹ️ المعاينة الحية محلية؛ Google AdSense يعرض الإعلانات الفعلية فقط بعد نشر الموقع على دومين HTTPS معتمد (أكواد الإعلانات مدمجة جاهزة عند التصدير).</div>`
        : '';
      openModal(`👁️ معاينة حية: ${currentProject.name}`, `${adNote}<iframe id="livePreviewFrame" sandbox="allow-scripts allow-forms allow-modals allow-popups allow-same-origin" style="flex:1;width:100%;height:100%;min-height:0;border:none;background:#fff;display:block;"></iframe>`, true);
      const ov = document.getElementById('modalOverlay');
      if (ov) ov.classList.add('preview-full');
      const iframe = document.getElementById('livePreviewFrame');
      if (iframe) iframe.srcdoc = html;
    }

    function getZipEntriesForProject(proj) {
      const enc = new TextEncoder(), folder = proj.name.replace(/[\\/:*?"<>|]/g, '_'), entries = [];
      entries.push({ path: `${folder}/index.html`, data: enc.encode(generateFullHTML(false, proj)) }, { path: `${folder}/project.swproj.json`, data: enc.encode(JSON.stringify(proj)) });
      (proj.files || []).forEach(f => entries.push({ path: `${folder}/${f.name}`, data: enc.encode(f.content || '') }));
      (proj.assets || []).forEach(a => { if (a.dataUrl && a.dataUrl.startsWith('data:')) entries.push({ path: `${folder}/${a.path}`, data: dataUrlToUint8(a.dataUrl) }); });
      return { folder, entries };
    }

    function openExportZipModal() { openExportZipModalFor(currentProject.id); }
    function openExportZipModalFor(id) {
      const proj = projectsList.find(p => p.id === id) || currentProject;
      if (!proj) return;
      const { folder, entries } = getZipEntriesForProject(proj), zipBytes = createZipUint8(entries), zipName = `${folder}.zip`;
      syncSingleProjectFolderToSW(proj);
      if (window.SketchWebBridge?.saveZipToDownloads) window.SketchWebBridge.saveZipToDownloads(uint8ToBase64(zipBytes), zipName);
      const url = URL.createObjectURL(new Blob([zipBytes], { type: 'application/zip' }));
      openModal('حفظ وتصدير المشروع', `<div style="font-size:0.84rem;color:var(--sw-accent);margin-bottom:10px;line-height:1.5;">✅ تم حفظ مجلد المشروع تلقائياً في:<br><b dir="ltr">/storage/emulated/0/Download/SW/${escapeHtml(folder)}/</b></div><a href="${url}" download="${escapeAttr(zipName)}" class="sw-btn primary" style="text-decoration:none;width:100%;padding:11px;font-size:0.86rem;">⬇️ تنزيل كملف ZIP (${zipName})</a>`);
    }

    function switchMainTab(tabName, btnEl, silent = false) {
      if (typeof clearAllTouchGhosts === 'function') clearAllTouchGhosts();
      if (tabName === 'event') tabName = 'view';
      document.querySelectorAll('.sw-tab-btn').forEach(b => b.classList.remove('active'));
      if (btnEl) btnEl.classList.add('active');
      document.querySelectorAll('.sw-tab-panel').forEach(p => p.classList.remove('active'));
      if (tabName === 'view') document.getElementById('panelView').classList.add('active');
      if (tabName === 'blocks') {
        document.getElementById('panelBlocks').classList.add('active');
        if (typeof blkViewMode !== 'undefined' && !silent) blkViewMode = 'hub';
        renderBlocksTab();
      }
      if (tabName === 'components') {
        document.getElementById('panelComponents')?.classList.add('active');
        if (typeof renderComponentsTab === 'function') renderComponentsTab();
      }
      if (tabName === 'code') {
        document.getElementById('panelCode').classList.add('active');
        if (typeof syncBlocksToCodeFiles === 'function') syncBlocksToCodeFiles(currentProject);
        refreshCodeFileSelector(true);
      }
      if (!silent) { appPrefs.activeMainTab = tabName; saveAppPrefs(); }
    }

    function toggleLeftDrawer() {
      const d = document.getElementById('leftDrawer');
      d.classList.toggle('collapsed');
      appPrefs.leftDrawerCollapsed = d.classList.contains('collapsed');
      saveAppPrefs();
      document.getElementById('btnToggleLeft')?.classList.toggle('active-state', !appPrefs.leftDrawerCollapsed);
    }

    function toggleGuides() {
      appPrefs.showGuides = !appPrefs.showGuides;
      saveAppPrefs();
      const btnGuides = document.getElementById('btnGuides');
      if (btnGuides) btnGuides.classList.toggle('active-state', appPrefs.showGuides);
      renderCanvas();
      showToast(appPrefs.showGuides ? 'تم إظهار حدود الحاويات 📐' : 'تم إخفاء حدود الحاويات');
    }

    function clearCanvas() { swConfirm('مسح جميع العناصر من الصفحة؟', () => { saveHistory(); currentProject.tree = []; selectedId = null; renderCanvas(); }, 'مسح'); }
    function escapeHtml(s) { return String(s ?? '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }
    function escapeAttr(s) { return escapeHtml(s).replace(/'/g, '&#39;'); }
    function escapeJs(s) { return String(s ?? '').replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/\n/g, '\\n'); }

    initApp();
