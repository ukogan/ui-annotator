(function () {
  'use strict';

  // Prevent double-injection
  if (window.__annotatorActive) return;
  window.__annotatorActive = true;

  // ── State ──────────────────────────────────────────────────────────────
  var annotations = [];
  var annotationCounter = 0;
  var activeCommentBox = null;
  var hoveredEl = null;

  var Z = 2147483647;
  var PREFIX = '__annotator-';

  // ── Style injection ────────────────────────────────────────────────────
  var style = document.createElement('style');
  style.textContent = [
    '.' + PREFIX + 'highlight {',
    '  outline: 2px solid #3b82f6 !important;',
    '  outline-offset: 1px !important;',
    '  background: rgba(59,130,246,0.08) !important;',
    '  cursor: crosshair !important;',
    '}',
    '.' + PREFIX + 'badge {',
    '  position: absolute;',
    '  z-index: ' + Z + ';',
    '  width: 22px; height: 22px;',
    '  border-radius: 50%;',
    '  background: #ef4444;',
    '  color: #fff;',
    '  font: bold 12px/22px system-ui, sans-serif;',
    '  text-align: center;',
    '  pointer-events: none;',
    '  box-shadow: 0 1px 4px rgba(0,0,0,0.3);',
    '}',
    '.' + PREFIX + 'comment-box {',
    '  position: absolute;',
    '  z-index: ' + Z + ';',
    '  background: #1e293b;',
    '  border: 1px solid #334155;',
    '  border-radius: 8px;',
    '  padding: 8px;',
    '  box-shadow: 0 4px 16px rgba(0,0,0,0.3);',
    '  display: flex;',
    '  gap: 6px;',
    '  align-items: flex-start;',
    '  font-family: system-ui, sans-serif;',
    '}',
    '.' + PREFIX + 'comment-box textarea {',
    '  width: 260px; height: 56px;',
    '  resize: vertical;',
    '  background: #0f172a;',
    '  color: #e2e8f0;',
    '  border: 1px solid #475569;',
    '  border-radius: 4px;',
    '  padding: 6px 8px;',
    '  font: 13px/1.4 system-ui, sans-serif;',
    '  outline: none;',
    '}',
    '.' + PREFIX + 'comment-box textarea:focus {',
    '  border-color: #3b82f6;',
    '}',
    '.' + PREFIX + 'comment-box button {',
    '  background: #3b82f6;',
    '  color: #fff;',
    '  border: none;',
    '  border-radius: 4px;',
    '  padding: 6px 12px;',
    '  font: 600 12px system-ui, sans-serif;',
    '  cursor: pointer;',
    '  white-space: nowrap;',
    '}',
    '.' + PREFIX + 'comment-box button:hover {',
    '  background: #2563eb;',
    '}',
    '.' + PREFIX + 'panel {',
    '  position: fixed;',
    '  bottom: 16px; right: 16px;',
    '  z-index: ' + Z + ';',
    '  background: #1e293b;',
    '  border: 1px solid #334155;',
    '  border-radius: 10px;',
    '  padding: 12px 14px;',
    '  font: 13px system-ui, sans-serif;',
    '  color: #e2e8f0;',
    '  box-shadow: 0 4px 20px rgba(0,0,0,0.4);',
    '  display: flex;',
    '  flex-direction: column;',
    '  gap: 8px;',
    '  min-width: 180px;',
    '}',
    '.' + PREFIX + 'panel-title {',
    '  font-weight: 700;',
    '  font-size: 14px;',
    '  display: flex;',
    '  align-items: center;',
    '  gap: 6px;',
    '}',
    '.' + PREFIX + 'panel-count {',
    '  background: #3b82f6;',
    '  color: #fff;',
    '  border-radius: 10px;',
    '  padding: 0 7px;',
    '  font-size: 11px;',
    '  line-height: 20px;',
    '}',
    '.' + PREFIX + 'panel-buttons {',
    '  display: flex;',
    '  flex-wrap: wrap;',
    '  gap: 4px;',
    '}',
    '.' + PREFIX + 'panel button {',
    '  background: #334155;',
    '  color: #e2e8f0;',
    '  border: none;',
    '  border-radius: 4px;',
    '  padding: 5px 10px;',
    '  font: 600 11px system-ui, sans-serif;',
    '  cursor: pointer;',
    '}',
    '.' + PREFIX + 'panel button:hover {',
    '  background: #475569;',
    '}',
    '.' + PREFIX + 'panel button.' + PREFIX + 'btn-primary {',
    '  background: #3b82f6;',
    '}',
    '.' + PREFIX + 'panel button.' + PREFIX + 'btn-primary:hover {',
    '  background: #2563eb;',
    '}',
    '.' + PREFIX + 'panel button.' + PREFIX + 'btn-danger {',
    '  background: #dc2626;',
    '}',
    '.' + PREFIX + 'panel button.' + PREFIX + 'btn-danger:hover {',
    '  background: #b91c1c;',
    '}',
    '.' + PREFIX + 'toast {',
    '  position: fixed;',
    '  bottom: 80px; right: 16px;',
    '  z-index: ' + Z + ';',
    '  background: #065f46;',
    '  color: #d1fae5;',
    '  border-radius: 6px;',
    '  padding: 8px 14px;',
    '  font: 600 12px system-ui, sans-serif;',
    '  box-shadow: 0 2px 8px rgba(0,0,0,0.3);',
    '  opacity: 0;',
    '  transition: opacity 0.2s;',
    '  pointer-events: none;',
    '}',
    // crosshair cursor on body while active
    'body.' + PREFIX + 'active, body.' + PREFIX + 'active * {',
    '  cursor: crosshair !important;',
    '}',
  ].join('\n');
  document.head.appendChild(style);

  // ── Selector generator ─────────────────────────────────────────────────
  function getSelector(el) {
    // 1) ID
    if (el.id) {
      var byId = '#' + CSS.escape(el.id);
      if (document.querySelectorAll(byId).length === 1) return byId;
    }

    // 2) data-testid
    var testId = el.getAttribute('data-testid');
    if (testId) {
      var sel = '[data-testid="' + testId + '"]';
      if (document.querySelectorAll(sel).length === 1) return sel;
    }

    // 3) Build path climbing up
    var parts = [];
    var current = el;
    while (current && current !== document.body && current !== document.documentElement) {
      var segment = selectorSegment(current);
      parts.unshift(segment);
      // Check uniqueness of current path
      var candidate = parts.join(' > ');
      if (document.querySelectorAll(candidate).length === 1) return candidate;
      current = current.parentElement;
    }

    return parts.join(' > ');
  }

  function selectorSegment(el) {
    var tag = el.tagName.toLowerCase();

    // Try id
    if (el.id) return '#' + CSS.escape(el.id);

    // Try tag + distinguishing class
    var classes = Array.from(el.classList).filter(function (c) {
      return !/^__annotator-/.test(c) && c.length < 40;
    });
    if (classes.length > 0) {
      for (var i = 0; i < classes.length; i++) {
        var sel = tag + '.' + CSS.escape(classes[i]);
        var parent = el.parentElement;
        if (parent && parent.querySelectorAll(':scope > ' + sel).length === 1) {
          return sel;
        }
      }
      // Use first class anyway
      return tag + '.' + CSS.escape(classes[0]);
    }

    // nth-child fallback
    var parent = el.parentElement;
    if (parent) {
      var siblings = Array.from(parent.children);
      var idx = siblings.indexOf(el) + 1;
      return tag + ':nth-child(' + idx + ')';
    }
    return tag;
  }

  // ── Computed styles ────────────────────────────────────────────────────
  function getComputedStyleSubset(el) {
    var cs = window.getComputedStyle(el);
    return {
      fontSize: cs.fontSize,
      color: cs.color,
      backgroundColor: cs.backgroundColor,
      padding: cs.padding,
      margin: cs.margin,
    };
  }

  // ── Badge placement ────────────────────────────────────────────────────
  function placeBadge(el, index) {
    var badge = document.createElement('div');
    badge.className = PREFIX + 'badge';
    badge.textContent = index;
    badge.setAttribute('data-' + PREFIX + 'index', index);
    positionBadge(badge, el);
    document.body.appendChild(badge);

    // Reposition on scroll/resize
    var reposition = function () {
      positionBadge(badge, el);
    };
    window.addEventListener('scroll', reposition, true);
    window.addEventListener('resize', reposition);
    badge._cleanup = function () {
      window.removeEventListener('scroll', reposition, true);
      window.removeEventListener('resize', reposition);
      badge.remove();
    };
    return badge;
  }

  function positionBadge(badge, el) {
    var rect = el.getBoundingClientRect();
    badge.style.left = (rect.left + window.scrollX - 8) + 'px';
    badge.style.top = (rect.top + window.scrollY - 8) + 'px';
  }

  // ── Toast notification ─────────────────────────────────────────────────
  var toastEl = document.createElement('div');
  toastEl.className = PREFIX + 'toast';
  document.body.appendChild(toastEl);

  function showToast(msg) {
    toastEl.textContent = msg;
    toastEl.style.opacity = '1';
    clearTimeout(toastEl._timer);
    toastEl._timer = setTimeout(function () {
      toastEl.style.opacity = '0';
    }, 1800);
  }

  // ── Comment box ────────────────────────────────────────────────────────
  function openCommentBox(el, rect) {
    closeCommentBox();
    var box = document.createElement('div');
    box.className = PREFIX + 'comment-box';

    var ta = document.createElement('textarea');
    ta.placeholder = 'Describe the issue...';
    ta.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        save();
      }
      if (e.key === 'Escape') {
        closeCommentBox();
      }
    }, true);

    var btnWrap = document.createElement('div');
    btnWrap.style.display = 'flex';
    btnWrap.style.flexDirection = 'column';
    btnWrap.style.gap = '4px';

    var saveBtn = document.createElement('button');
    saveBtn.textContent = 'Save';
    saveBtn.addEventListener('click', save, true);

    var cancelBtn = document.createElement('button');
    cancelBtn.textContent = 'Cancel';
    cancelBtn.style.background = '#475569';
    cancelBtn.addEventListener('click', function () {
      closeCommentBox();
    }, true);

    btnWrap.appendChild(saveBtn);
    btnWrap.appendChild(cancelBtn);
    box.appendChild(ta);
    box.appendChild(btnWrap);

    // Position near the element
    var top = rect.bottom + window.scrollY + 6;
    var left = rect.left + window.scrollX;
    // Keep within viewport width
    if (left + 300 > window.innerWidth + window.scrollX) {
      left = window.innerWidth + window.scrollX - 310;
    }
    box.style.left = left + 'px';
    box.style.top = top + 'px';

    document.body.appendChild(box);
    ta.focus();
    activeCommentBox = box;

    function save() {
      var comment = ta.value.trim();
      if (!comment) return;
      addAnnotation(el, comment);
      closeCommentBox();
    }
  }

  function closeCommentBox() {
    if (activeCommentBox) {
      activeCommentBox.remove();
      activeCommentBox = null;
    }
  }

  // ── Add annotation ─────────────────────────────────────────────────────
  function addAnnotation(el, comment) {
    annotationCounter++;
    var rect = el.getBoundingClientRect();
    var entry = {
      index: annotationCounter,
      selector: getSelector(el),
      tag: el.tagName.toLowerCase(),
      classes: Array.from(el.classList).filter(function (c) {
        return c.indexOf(PREFIX) !== 0;
      }),
      id: el.id || null,
      textContent: (el.textContent || '').trim().substring(0, 80),
      comment: comment,
      rect: {
        x: Math.round(rect.x),
        y: Math.round(rect.y),
        width: Math.round(rect.width),
        height: Math.round(rect.height),
      },
      computedStyles: getComputedStyleSubset(el),
    };
    var badge = placeBadge(el, annotationCounter);
    entry._badge = badge;
    annotations.push(entry);
    updatePanel();
    showToast('Annotation #' + annotationCounter + ' saved');
  }

  // ── Hover highlight ────────────────────────────────────────────────────
  function onMouseMove(e) {
    var target = e.target;
    // Skip our own UI elements
    if (isAnnotatorElement(target)) return;

    if (hoveredEl && hoveredEl !== target) {
      hoveredEl.classList.remove(PREFIX + 'highlight');
    }
    hoveredEl = target;
    hoveredEl.classList.add(PREFIX + 'highlight');
  }

  function onMouseOut(e) {
    if (hoveredEl) {
      hoveredEl.classList.remove(PREFIX + 'highlight');
      hoveredEl = null;
    }
  }

  // ── Click handler ──────────────────────────────────────────────────────
  function onClick(e) {
    var target = e.target;
    if (isAnnotatorElement(target)) return;

    e.preventDefault();
    e.stopPropagation();
    e.stopImmediatePropagation();

    // Remove highlight before opening comment
    if (hoveredEl) {
      hoveredEl.classList.remove(PREFIX + 'highlight');
    }

    var rect = target.getBoundingClientRect();
    openCommentBox(target, rect);
  }

  function isAnnotatorElement(el) {
    var uiClasses = [
      PREFIX + 'badge',
      PREFIX + 'comment-box',
      PREFIX + 'panel',
      PREFIX + 'toast',
    ];
    while (el) {
      if (el.className && typeof el.className === 'string') {
        for (var i = 0; i < uiClasses.length; i++) {
          if (el.className.indexOf(uiClasses[i]) !== -1) return true;
        }
      }
      el = el.parentElement;
    }
    return false;
  }

  // ── JSON / Markdown generation ─────────────────────────────────────────
  function toJSON() {
    return JSON.stringify(
      annotations.map(function (a) {
        return {
          index: a.index,
          selector: a.selector,
          tag: a.tag,
          classes: a.classes,
          id: a.id,
          textContent: a.textContent,
          comment: a.comment,
          rect: a.rect,
          computedStyles: a.computedStyles,
        };
      }),
      null,
      2
    );
  }

  function toMarkdown() {
    var lines = ['## UI Annotations', ''];
    annotations.forEach(function (a) {
      lines.push(
        '### ' + a.index + '. `' + a.selector + '` (' + a.tag + ')'
      );
      lines.push('- **Comment:** ' + a.comment);
      if (a.textContent) {
        lines.push('- **Current text:** "' + a.textContent + '"');
      }
      var s = a.computedStyles;
      lines.push(
        '- **Styles:** font-size: ' +
          s.fontSize +
          ', color: ' +
          s.color +
          ', bg: ' +
          s.backgroundColor +
          ', padding: ' +
          s.padding
      );
      lines.push(
        '- **Bounding box:** ' +
          a.rect.width +
          '\u00d7' +
          a.rect.height +
          ' at (' +
          a.rect.x +
          ', ' +
          a.rect.y +
          ')'
      );
      lines.push('');
    });
    return lines.join('\n');
  }

  // ── Control panel ──────────────────────────────────────────────────────
  var panel = document.createElement('div');
  panel.className = PREFIX + 'panel';
  document.body.appendChild(panel);

  function updatePanel() {
    panel.innerHTML = '';

    var title = document.createElement('div');
    title.className = PREFIX + 'panel-title';
    title.textContent = 'Annotator ';
    var count = document.createElement('span');
    count.className = PREFIX + 'panel-count';
    count.textContent = annotations.length;
    title.appendChild(count);
    panel.appendChild(title);

    var buttons = document.createElement('div');
    buttons.className = PREFIX + 'panel-buttons';

    var copyJsonBtn = makeButton('Copy JSON', PREFIX + 'btn-primary', function () {
      copyToClipboard(toJSON(), 'JSON copied');
    });

    var copyMdBtn = makeButton('Copy Markdown', PREFIX + 'btn-primary', function () {
      copyToClipboard(toMarkdown(), 'Markdown copied');
    });

    var clearBtn = makeButton('Clear All', PREFIX + 'btn-danger', function () {
      clearAnnotations();
    });

    var exitBtn = makeButton('Exit', '', function () {
      teardown();
    });

    buttons.appendChild(copyJsonBtn);
    buttons.appendChild(copyMdBtn);
    buttons.appendChild(clearBtn);
    buttons.appendChild(exitBtn);
    panel.appendChild(buttons);
  }

  function makeButton(text, cls, handler) {
    var btn = document.createElement('button');
    btn.textContent = text;
    if (cls) btn.className = cls;
    btn.addEventListener('click', handler, true);
    return btn;
  }

  function copyToClipboard(text, msg) {
    navigator.clipboard.writeText(text).then(
      function () {
        showToast(msg);
      },
      function () {
        // Fallback for file:// or older browsers
        var ta = document.createElement('textarea');
        ta.value = text;
        ta.style.cssText =
          'position:fixed;left:-9999px;top:-9999px;opacity:0';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        ta.remove();
        showToast(msg);
      }
    );
  }

  // ── Clear ──────────────────────────────────────────────────────────────
  function clearAnnotations() {
    annotations.forEach(function (a) {
      if (a._badge && a._badge._cleanup) a._badge._cleanup();
    });
    annotations = [];
    annotationCounter = 0;
    updatePanel();
    showToast('Cleared');
  }

  // ── Activate / Teardown ────────────────────────────────────────────────
  function activate() {
    document.body.classList.add(PREFIX + 'active');
    document.addEventListener('mousemove', onMouseMove, true);
    document.addEventListener('mouseout', onMouseOut, true);
    document.addEventListener('click', onClick, true);
    updatePanel();
  }

  function teardown() {
    document.body.classList.remove(PREFIX + 'active');
    document.removeEventListener('mousemove', onMouseMove, true);
    document.removeEventListener('mouseout', onMouseOut, true);
    document.removeEventListener('click', onClick, true);

    if (hoveredEl) {
      hoveredEl.classList.remove(PREFIX + 'highlight');
      hoveredEl = null;
    }
    closeCommentBox();
    clearAnnotations();

    panel.remove();
    toastEl.remove();
    style.remove();
    window.__annotatorActive = false;
  }

  // ── Keyboard shortcut: Escape to exit ──────────────────────────────────
  function onKeyDown(e) {
    if (e.key === 'Escape' && !activeCommentBox) {
      teardown();
      document.removeEventListener('keydown', onKeyDown, true);
    }
  }
  document.addEventListener('keydown', onKeyDown, true);

  // Go
  activate();
})();
