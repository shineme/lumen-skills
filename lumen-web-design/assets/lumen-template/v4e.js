/* Lumen v4 — phase E (SPEC_V4.md 10–11). Vanilla JS, loaded after v4d.js; uses window.Lumen
   (place, toast, hot, wait, money, addOrder, clearFilters, custFilter, setDates, closeDialog, RM).
   10 React Hook Form: 新建订单 validates onTouched (first blur), then onChange; after a submit attempt every
      field re-validates on change. Errors slide down 150ms, invalid fields shake once on submit (3 × 4px,
      300ms), the first invalid field takes focus, the submit button shows a spinner then a check, and the
      order goes to the top of the table (Lumen.addOrder) with the accent wash and a sonner toast.
   11 React Markdown: the 更新日志 markdown string below renders into real elements (textContent only),
      with token highlighting and a copy button (Lumen.hot) on fenced code, and a sticky scroll-spy TOC. */
(() => {
  'use strict';
  const L = window.Lumen;
  if (!L) return;
  const { $, $$, h } = L;
  const RM = L.RM || matchMedia('(prefers-reduced-motion: reduce)');
  const reduced = () => RM.matches;
  const money = L.money || ((v) => '¥' + v.toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 }));
  const wait = L.wait || ((ms) => new Promise((r) => setTimeout(r, ms)));
  const raf2 = L.raf2 || ((f) => requestAnimationFrame(() => requestAnimationFrame(f)));
  const svgEl = (s) => { const t = document.createElement('template'); t.innerHTML = s; return t.content.firstElementChild; };

  /* =====================================================================
     10. 新建订单 — validated form
     ===================================================================== */
  (() => {
    const ov = $('#orderDlg'), box = ov && ov.querySelector('.dlg');
    if (!box || !$('#fMail')) return;
    const TODAY = '2025-06-18', WD = ['日', '一', '二', '三', '四', '五', '六'];
    const pad = (n) => String(n).padStart(2, '0');
    const iso = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
    const parse = (s) => new Date(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10));
    const addD = (s, n) => { const d = parse(s); d.setDate(d.getDate() + n); return iso(d); };
    const longDate = (s) => { const d = parse(s); return `${d.getFullYear()}年${d.getMonth() + 1}月${d.getDate()}日 周${WD[d.getDay()]}`; };
    const md = (s) => `${+s.slice(5, 7)}月${+s.slice(8, 10)}日`;
    const len = (s) => [...s].length;
    const rawAmt = (s) => s.replace(/[¥￥,，\s元]/g, '');

    const save = $('#fSave'), errAll = $('#fErr'), due = $('#fDue'), dueV = $('#fDueV'), note = $('#fNote'), noteN = $('#fNoteN');
    const S = { due: null, touched: new Set(), submitted: false, busy: false };

    // rules, in the order the fields sit in the form
    const F = {
      cust: { el: $('#fCust'), err: $('#fCustErr'), test: () => {
        const v = $('#fCust').value.trim();
        if (!v) return '请填写客户名称';
        if (len(v) < 2) return '客户名称至少 2 个字';
        if (len(v) > 40) return '客户名称最多 40 个字';
        return ''; } },
      amt: { el: $('#fAmt'), err: $('#fAmtErr'), test: () => {
        const v = rawAmt($('#fAmt').value);
        if (!v) return '请填写金额';
        if (!/^\d+(\.\d+)?$/.test(v)) return '金额只能包含数字和小数点';
        if (!/^\d+(\.\d{1,2})?$/.test(v)) return '金额最多保留两位小数';
        const n = parseFloat(v);
        if (!(n > 0)) return '金额需要大于 0';
        if (n > 1e6) return '单笔订单不超过 ¥1,000,000.00';
        return ''; } },
      mail: { el: $('#fMail'), err: $('#fMailErr'), test: () => {
        const v = $('#fMail').value.trim();
        if (!v) return '请填写客户邮箱，用于发送订单确认';
        if (!/^[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}$/.test(v)) return '邮箱格式不正确，例如 caigou@yunqi-tech.cn';
        return ''; } },
      due: { el: due, err: $('#fDueErr'), test: () => {
        if (!S.due) return '请选择交付日期';
        if (S.due < TODAY) return '交付日期不能早于今天（6月18日）';
        return ''; } },
      note: { el: note, err: $('#fNoteErr'), test: () => {
        const n = len(note.value);
        return n > 200 ? `备注最多 200 字，已超出 ${n - 200} 字` : ''; } },
    };
    const NAMES = Object.keys(F);
    const fieldBox = (k) => (k === 'due' ? due : F[k].el.closest('.field'));

    function show(k, msg) {
      const f = F[k], p = f.err, sp = p.firstElementChild, on = !!msg;
      fieldBox(k).classList.toggle('is-bad', on);
      f.el.setAttribute('aria-invalid', String(on));
      if (on) { sp.textContent = msg; p.classList.add('is-on'); }
      else if (p.classList.contains('is-on')) {
        p.classList.remove('is-on');
        // keep the old words while the message slides away, then empty it
        const done = () => { if (!p.classList.contains('is-on')) sp.textContent = ''; };
        if (reduced()) setTimeout(done, 110); else sp.addEventListener('transitionend', done, { once: true });
      }
      f.msg = msg;
    }
    const validate = (k) => { const m = F[k].test(); show(k, m); return m; };
    const live = (k) => S.touched.has(k) || S.submitted;
    function shake(k) {
      if (reduced()) return;
      const el = fieldBox(k);
      el.getAnimations().forEach((a) => a.id === 'v4e-shake' && a.cancel());
      const a = el.animate([0, -4, 4, -4, 4, -4, 4, 0].map((x) => ({ transform: `translateX(${x}px)` })), { duration: 300, easing: 'ease-in-out' });
      a.id = 'v4e-shake';
    }
    function count() {
      const n = len(note.value);
      noteN.textContent = `${n} / 200`;
      noteN.classList.toggle('is-over', n > 200);
    }

    // onTouched → onChange
    ['cust', 'amt', 'mail', 'note'].forEach((k) => {
      const el = F[k].el;
      el.addEventListener('input', () => { if (k === 'note') count(); if (live(k)) validate(k); if (errAll.textContent) errAll.textContent = ''; });
      el.addEventListener('blur', () => {
        if (S.busy) return;
        S.touched.add(k);
        const m = validate(k);
        if (k === 'amt' && !m) { const v = parseFloat(rawAmt(el.value)); el.value = money(Math.round(v * 100) / 100); }
      });
    });
    F.cust.el.addEventListener('change', () => { if (live('cust')) validate('cust'); });
    F.amt.el.addEventListener('focus', () => {
      // edit the bare number; ¥ and separators come back on blur
      const r = rawAmt(F.amt.el.value);
      if (F.amt.el.value && /^\d+(\.\d{1,2})?$/.test(r)) F.amt.el.value = r.replace(/\.00$/, '');
    });

    function reset() {
      S.due = null; S.touched.clear(); S.submitted = false; S.busy = false;
      ['fCust', 'fAmt', 'fMail', 'fNote'].forEach((id) => ($('#' + id).value = ''));
      $('#fChan').selectedIndex = 0;
      dueV.textContent = '选择日期'; dueV.classList.add('is-empty');
      NAMES.forEach((k) => {
        const p = F[k].err; p.classList.add('is-instant'); show(k, ''); p.firstElementChild.textContent = '';
        raf2(() => p.classList.remove('is-instant'));
      });
      errAll.textContent = ''; count();
      save.removeAttribute('data-state'); save.removeAttribute('aria-disabled'); ov.classList.remove('is-busy');
      setBusy(false);
      // known customers, so 客户 autocompletes and the 客户 filter finds the same name
      const dl = $('#fCustList'), names = [...new Set(L.orders().map((o) => o.cust))].sort((a, b) => a.localeCompare(b, 'zh-CN'));
      dl.replaceChildren(...names.map((n) => { const o = h('option'); o.value = n; return o; }));
    }
    function setBusy(on) {
      [F.cust.el, F.amt.el, F.mail.el, note, $('#fChan')].forEach((el) => (el.readOnly !== undefined && el.tagName !== 'SELECT' ? (el.readOnly = on) : (el.disabled = on)));
      due.setAttribute('aria-disabled', String(on));
    }
    // reset each time the dialog opens (the button, ⌘K 新建订单, or anything else that opens it)
    new MutationObserver(() => {
      if (!ov.hidden && !ov._v4eOpen) { ov._v4eOpen = true; reset(); }
      else if (ov.hidden) ov._v4eOpen = false;
      if (!ov.classList.contains('is-open')) closeCal(false, true);
    }).observe(ov, { attributes: true, attributeFilter: ['hidden', 'class'] });

    async function submit() {
      if (S.busy) return;
      closeCal(false, true);
      S.submitted = true;
      const bad = NAMES.filter((k) => validate(k));
      if (bad.length) {
        bad.forEach(shake);
        errAll.textContent = bad.length > 1 ? `还有 ${bad.length} 项需要修改` : '';
        F[bad[0]].el.focus({ preventScroll: false });
        return;
      }
      errAll.textContent = '';
      const o = {
        cust: F.cust.el.value.trim(), amt: Math.round(parseFloat(rawAmt(F.amt.el.value)) * 100) / 100,
        status: '待付款', date: TODAY, chan: $('#fChan').value,
        mail: F.mail.el.value.trim(), due: S.due, note: note.value.trim(),
      };
      S.busy = true; setBusy(true); ov.classList.add('is-busy');
      save.dataset.state = 'loading'; save.setAttribute('aria-disabled', 'true'); save.setAttribute('aria-label', '正在保存订单');
      save.focus({ preventScroll: true });
      await wait(900);
      save.dataset.state = 'done'; save.setAttribute('aria-label', '订单已保存');
      await wait(reduced() ? 250 : 520);
      save.removeAttribute('aria-label');
      if (!ov.hidden) L.closeDialog(ov);
      const made = L.addOrder ? L.addOrder(o) : o;
      const shown = !!document.querySelector(`#rows tr[data-row="${CSS.escape(made.id)}"]`);
      const desc = `${o.cust} · ${money(o.amt)} · ${md(o.due)}交付`;
      L.toast(`订单 ${made.id} 已创建`, {
        type: 'success',
        desc: shown ? desc : desc + ' · 被当前筛选隐藏',
        action: shown ? undefined : { label: '显示', onClick: () => clearAll(made.id) },
      });
      S.busy = false;
    }
    // filters (search, 状态, 客户, 日期) can hide the new row; 显示 clears them so it sits at the top
    function clearAll() {
      if (L.custFilter) L.custFilter.clear();
      if (L.setDates) { L.setDates(null); if (L.onDatesCleared) L.onDatesCleared(); }
      if (L.clearFilters) L.clearFilters();
      if (L.go) L.go('orders');
    }

    // take over v2's plain save: clicks and Enter on #fSave / inputs stop at the dialog box
    box.addEventListener('click', (e) => {
      if (!e.target.closest('#fSave')) return;
      e.stopPropagation(); submit();
    }, true);
    box.addEventListener('keydown', (e) => {
      if (e.key !== 'Enter' || e.isComposing || e.keyCode === 229 || !e.target.matches('input')) return;
      e.preventDefault(); e.stopPropagation(); submit();
    }, true);

    /* ---------- 交付日期: a day-picker popover (v2's calendar grid, floated with Lumen.place) ---------- */
    const cal = $('#fDueCal'), grid = $('#fDueGrid'), title = $('#fDueT'), prev = $('#fDuePrev'), next = $('#fDueNext');
    const MIN = TODAY, MAXM = '2026-06';
    let month = parse(TODAY.slice(0, 8) + '01'), focusD = TODAY, calOpen = false;

    function build() {
      title.textContent = `${month.getFullYear()}年${month.getMonth() + 1}月`;
      const ym = iso(month).slice(0, 7);
      prev.disabled = ym <= MIN.slice(0, 7); next.disabled = ym >= MAXM;
      const t = h('table', 'cal__grid'), hr = h('tr'), thead = h('thead'), tb = h('tbody');
      t.setAttribute('role', 'grid'); t.setAttribute('aria-labelledby', 'fDueT');
      ['一', '二', '三', '四', '五', '六', '日'].forEach((w) => { const th = h('th', null, w); th.scope = 'col'; th.setAttribute('aria-label', '星期' + w); hr.append(th); });
      thead.append(hr);
      const y = month.getFullYear(), m = month.getMonth(), lead = (new Date(y, m, 1).getDay() + 6) % 7, n = new Date(y, m + 1, 0).getDate();
      if (focusD.slice(0, 7) !== ym) focusD = ym < MIN.slice(0, 7) ? MIN : (ym === MIN.slice(0, 7) ? MIN : ym + '-01');
      let tr = h('tr');
      for (let i = 0; i < lead; i++) tr.append(h('td'));
      for (let d = 1; d <= n; d++) {
        const s = `${ym}-${pad(d)}`, td = h('td'), b = h('button', 'day', String(d));
        b.type = 'button'; b.dataset.d = s; b.tabIndex = s === focusD ? 0 : -1;
        b.setAttribute('aria-label', `${m + 1}月${d}日 星期${WD[new Date(y, m, d).getDay()]}${s === TODAY ? '，今天' : ''}`);
        if (s === TODAY) { b.classList.add('is-today'); b.setAttribute('aria-current', 'date'); }
        if (s < MIN) b.disabled = true;
        const sel = s === S.due;
        if (sel) b.classList.add('is-start', 'is-end');
        td.setAttribute('role', 'gridcell'); td.setAttribute('aria-selected', String(sel));
        td.append(b); tr.append(td);
        if (tr.children.length === 7) { tb.append(tr); tr = h('tr'); }
      }
      if (tr.children.length) { while (tr.children.length < 7) tr.append(h('td')); tb.append(tr); }
      t.append(thead, tb);
      grid.replaceChildren(t);
    }
    const dayBtn = (s) => grid.querySelector(`[data-d="${s}"]`);
    function focusDay(s) {
      if (s < MIN) s = MIN;
      if (s.slice(0, 7) > MAXM) return;
      focusD = s;
      if (s.slice(0, 7) !== iso(month).slice(0, 7)) { month = parse(s.slice(0, 8) + '01'); build(); }
      grid.querySelectorAll('.day').forEach((b) => (b.tabIndex = b.dataset.d === s ? 0 : -1));
      const b = dayBtn(s); if (b) b.focus({ preventScroll: true });
    }
    function openCal(instant) {
      if (calOpen || S.busy) return;
      calOpen = true;
      focusD = S.due || TODAY; month = parse(focusD.slice(0, 8) + '01');
      build();
      cal.classList.toggle('is-instant', !!instant || reduced());
      L.place(due, cal, 'bottom', 'start', 6);
      due.setAttribute('aria-expanded', 'true');
      if (instant) cal.classList.add('is-open'); else raf2(() => calOpen && cal.classList.add('is-open'));
      const b = dayBtn(focusD); if (b) b.focus({ preventScroll: true });
    }
    function closeCal(refocus = true, silent) {
      if (!calOpen) return;
      calOpen = false;
      cal.classList.remove('is-open');
      due.setAttribute('aria-expanded', 'false');
      if (refocus) due.focus({ preventScroll: true });
      if (!silent) { S.touched.add('due'); validate('due'); }
    }
    function pick(s) {
      if (s < MIN) return;
      S.due = s;
      dueV.textContent = longDate(s); dueV.classList.remove('is-empty');
      closeCal(true);
    }
    due.addEventListener('click', () => (calOpen ? closeCal() : openCal(false)));
    due.addEventListener('keydown', (e) => { if (e.key === 'ArrowDown' && !calOpen) { e.preventDefault(); openCal(true); } });
    grid.addEventListener('click', (e) => { const b = e.target.closest('.day'); if (b && !b.disabled) pick(b.dataset.d); });
    prev.addEventListener('click', () => { month = new Date(month.getFullYear(), month.getMonth() - 1, 1); build(); });
    next.addEventListener('click', () => { month = new Date(month.getFullYear(), month.getMonth() + 1, 1); build(); });
    $('#fDueToday').addEventListener('click', () => pick(TODAY));
    grid.addEventListener('keydown', (e) => {
      const b = e.target.closest('.day');
      if (!b) return;
      const d = b.dataset.d, dt = parse(d), steps = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 };
      let to = null;
      if (steps[e.key]) to = addD(d, steps[e.key]);
      else if (e.key === 'Home') to = addD(d, -((dt.getDay() + 6) % 7));
      else if (e.key === 'End') to = addD(d, 6 - ((dt.getDay() + 6) % 7));
      else if (e.key === 'PageUp' || e.key === 'PageDown') { const n = new Date(dt.getFullYear(), dt.getMonth() + (e.key === 'PageUp' ? -1 : 1), 1); to = iso(new Date(n.getFullYear(), n.getMonth(), Math.min(dt.getDate(), new Date(n.getFullYear(), n.getMonth() + 1, 0).getDate()))); }
      if (to) { e.preventDefault(); focusDay(to); }
    });
    cal.addEventListener('keydown', (e) => {
      if (e.key !== 'Tab') return;
      const f = [...cal.querySelectorAll('button')].filter((b) => !b.disabled && b.tabIndex !== -1);
      if (!f.length) return;
      e.preventDefault(); e.stopPropagation();
      const i = f.indexOf(document.activeElement), n = f.length;
      f[(i + (e.shiftKey ? -1 : 1) + n) % n].focus({ preventScroll: true });
    });
    // Esc closes the popover first, not the whole dialog
    addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && calOpen) { e.preventDefault(); e.stopPropagation(); closeCal(true); }
    }, true);
    document.addEventListener('pointerdown', (e) => {
      if (calOpen && !cal.contains(e.target) && !due.contains(e.target)) closeCal(false);
    }, true);
    addEventListener('resize', () => { if (calOpen) L.place(due, cal, 'bottom', 'start', 6); });
    box.addEventListener('scroll', () => { if (calOpen) L.place(due, cal, 'bottom', 'start', 6); }, { passive: true });
  })();

  /* =====================================================================
     11. 更新日志 — markdown → elements, code highlighting, scroll-spy TOC
     ===================================================================== */
  const CHANGELOG = [
    '本页记录 Lumen 预览版的每一次大改。四个版本都在 **2026-12-24** 这一天完成，按从新到旧排列。',
    '',
    '| 版本 | 日期 | 重点 |',
    '| --- | --- | --- |',
    '| 4.0 | 2026-12-24 | 十个新组件，全部接入真实页面行为 |',
    '| 3.0 | 2026-12-24 | 拟物材质、光与 11 个标志性交互 |',
    '| 2.1 | 2026-12-24 | 动效规范：曲线、时长与减少动态效果 |',
    '| 2.0 | 2026-12-24 | 推倒重做：十个 craft 组件 |',
    '',
    '## 4.0 · 十个新组件',
    '',
    '> 2026-12-24 · 在 v3 之上补齐后台常用组件。全部原生 JS 实现，不引入任何库。',
    '',
    '### 菜单、设置与表单',
    '',
    '- **DropdownMenu**：订单行的 `⋯` 菜单，「标记为」子菜单带安全三角，支持拼音首字母跳转。',
    '- **Tabs 与 Accordion**：设置分为 通用 / 通知 / 安全，下划线 250ms 滑动；常见问题用 `grid-template-rows` 展开。',
    '- **Switch 与 Listbox**：`紧凑模式` 把订单行高从 44px 收紧到 36px；时区与语言列表支持键盘和 `aria-activedescendant`。',
    '- **表单校验**：新建订单先按 `onTouched` 校验，之后改为 `onChange`；提交时聚焦第一个出错的字段。',
    '',
    '### 浮层、数据与内容',
    '',
    '- **Drawer**：订单详情在手机上是底部抽屉（50% / 92% 两档），桌面是右侧面板，背景缩到 0.96。',
    '- **Hot toast**：顶部居中的小胶囊，只用于复制、保存这类小确认。',
    '- **Resizable panels**：订单表与预览面板按 60 / 40 分栏，双击分隔条复位。',
    '- **Select**：客户多选筛选，模拟 300ms 异步加载，无匹配时可以「创建」。',
    '- **Chart**：营收趋势加入十字准线与图例开关，新增「渠道占比」环形图。',
    '- **Cards 轮播**：近期活动新增「报告封面」卡片堆叠轮播。',
    '- **Markdown**：就是你正在读的这一页，目录会跟随滚动。',
    '',
    '### 两种通知怎么选',
    '',
    '| 场景 | 组件 | 位置 | 时长 |',
    '| --- | --- | --- | --- |',
    '| 已复制订单号、已保存设置 | `Lumen.hot` | 顶部居中 | 2 秒 |',
    '| 删除、改状态（可撤销） | `Lumen.toast` | 右下角 | 4 秒 |',
    '| 导出、上传、二次验证 | `Lumen.toast.promise` | 右下角 | 完成后 4 秒 |',
    '',
    '```js',
    '// 小确认：已经发生，不需要再操作',
    "Lumen.hot('已复制订单号', { desc: 'LM-0618-4821' });",
    '',
    '// 重要或可撤销：留在右下角，带操作按钮',
    "Lumen.toast('已删除 1 条订单', {",
    "  type: 'success',",
    "  action: { label: '撤销', onClick: restore },",
    '});',
    '```',
    '',
    '---',
    '',
    '## 3.0 · 材质与 11 个交互',
    '',
    '> 2026-12-24 · 用户反馈 v2「缺少拟物和光」。v3 在 v2 的克制之上加入安静的材质，不用霓虹，也不用紫色。',
    '',
    '### 材质',
    '',
    '- `.mat-glass` 磨砂玻璃：模糊 20px、饱和 1.5、顶部内高光和 2% 噪点。',
    '- 卡片材质：圆角 14px，三层柔和阴影。',
    '- 按下的控件：内阴影加 `scale(.97)`。',
    '- 页面背景：左上角一束很淡的大面积光，让玻璃有东西可以折射。',
    '',
    '### 11 个标志性交互',
    '',
    '1. 侧边栏液态玻璃选中胶囊',
    '2. 总览卡片聚光与最多 4° 倾斜',
    '3. 营收卡片 Border Beam',
    '4. 转化率「查看详情」原地展开',
    '5. 毛玻璃 Dock 放大',
    '6. 首屏数据唤醒',
    '7. 模块自由拖拽',
    '8. 3D 悬停与翻转',
    '9. 今日任务空间展开',
    '10. 一键聚合',
    '11. 光波扫过与点击涟漪',
    '',
    '---',
    '',
    '## 2.1 · 动效规范',
    '',
    '> 2026-12-24 · 每个动画都要说明目的：反馈、空间一致、状态提示、避免突变，或者少量的愉悦。',
    '',
    '- 只动 `transform`、`opacity` 和 `clip-path`；从 `scale(.96)` 进入，绝不从 `scale(0)`。',
    '- 每天触发上百次或由键盘触发的操作不做动画，比如用 `⌘K` 打开命令面板。',
    '- 退出比进入快，时长约为进入的 0.65 倍。',
    '- 开启「减少动态效果」时，只保留 120ms 以内的透明度变化。',
    '',
    '```css',
    ':root {',
    '  --ease-out: cubic-bezier(.23, 1, .32, 1);',
    '  --ease-in-out: cubic-bezier(.77, 0, .175, 1);',
    '  --ease-drawer: cubic-bezier(.32, .72, 0, 1);',
    '  --d-pop: 180ms; /* 浮层 */',
    '  --d-dlg: 220ms; /* 对话框，退出 150ms */',
    '}',
    '```',
    '',
    '---',
    '',
    '## 2.0 · Craft 组件',
    '',
    '> 2026-12-24 · 用户对 v1 的评价是「AI 味太重」。v2 去掉玻璃、光晕、渐变和 WebGL，改用中性色、细线和排版。',
    '',
    '- 中性色阶，只有一个强调色 `#2F6BFF`，深色模式下为 `#4C82FF`。',
    '- 字体 Geist 与 Geist Mono，所有数字等宽。',
    '- 十个组件：sonner 通知、cmdk 命令面板、input-otp、number-flow、embla 轮播、dnd-kit 看板、day-picker 日历、dropzone 上传、TanStack 表格、floating-ui 浮层。',
  ].join('\n');

  (() => {
    const body = $('#clBody'), tocNav = $('#clToc');
    if (!body) return;

    /* ---------- inline: `code`, **strong**, [link](url) ---------- */
    function inline(el, s) {
      const re = /`([^`]+)`|\*\*([^*]+)\*\*|\[([^\]]+)\]\(([^)\s]+)\)/g;
      let i = 0, m;
      while ((m = re.exec(s))) {
        if (m.index > i) el.append(document.createTextNode(s.slice(i, m.index)));
        if (m[1] != null) el.append(h('code', null, m[1]));
        else if (m[2] != null) { const b = h('strong'); inline(b, m[2]); el.append(b); }
        else {
          const a = h('a', null, m[3]);
          if (/^(https?:|#)/.test(m[4])) a.href = m[4];
          if (/^https?:/.test(m[4])) { a.target = '_blank'; a.rel = 'noopener'; }
          el.append(a);
        }
        i = re.lastIndex;
      }
      if (i < s.length) el.append(document.createTextNode(s.slice(i)));
      return el;
    }

    /* ---------- simple token highlighting (comments, strings, keywords, numbers, calls, custom properties) ---------- */
    const TOK = /(\/\/[^\n]*|\/\*[\s\S]*?\*\/)|('(?:[^'\\\n]|\\.)*'|"(?:[^"\\\n]|\\.)*")|\b(const|let|var|function|return|if|else|new|true|false|null|undefined|await|async)\b|(--[\w-]+)|(#[0-9a-fA-F]{3,8}\b|\b\d*\.?\d+(?:ms|px|s|%|deg)?\b)|([A-Za-z_$][\w$-]*)(?=\()|([{}()[\];,:])/g;
    const CLS = ['', 'v4e-t-c', 'v4e-t-s', 'v4e-t-k', 'v4e-t-p', 'v4e-t-n', 'v4e-t-f', 'v4e-t-o'];
    function highlight(code, src) {
      let i = 0, m;
      TOK.lastIndex = 0;
      while ((m = TOK.exec(src))) {
        if (!m[0]) { TOK.lastIndex++; continue; }
        if (m.index > i) code.append(document.createTextNode(src.slice(i, m.index)));
        const g = m.findIndex((x, j) => j > 0 && x != null);
        code.append(h('span', CLS[g], m[0]));
        i = TOK.lastIndex;
      }
      if (i < src.length) code.append(document.createTextNode(src.slice(i)));
    }
    const COPY_IC = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" aria-hidden="true"><rect x="5.5" y="5.5" width="8" height="8" rx="1.5"/><path d="M10.5 5.5v-2a1 1 0 0 0-1-1h-6a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h2"/></svg>';
    const OK_IC = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m3.5 8.5 3 3 6-7"/></svg>';
    const LANG = { js: 'JavaScript', css: 'CSS', html: 'HTML', json: 'JSON', sh: 'Shell' };
    const copyText = (s) => (L.orderData && L.orderData.copyText ? L.orderData.copyText(s) : navigator.clipboard ? navigator.clipboard.writeText(s) : Promise.reject());
    function codeBlock(lang, src) {
      const wrap = h('figure', 'v4e-code'), bar = h('div', 'v4e-code__bar'), name = LANG[lang] || lang || '代码';
      const lab = h('span', 'v4e-code__lang', lang || 'text');
      const btn = h('button', 'v4e-code__copy'), txt = h('span', null, '复制');
      btn.type = 'button'; btn.setAttribute('aria-label', `复制 ${name} 代码`);
      btn.append(svgEl(COPY_IC), txt);
      let t = 0;
      btn.addEventListener('click', () => {
        const lines = src.split('\n').length;
        copyText(src).then(() => {
          (L.hot || L.toast)('已复制代码', { desc: `${name} · ${lines} 行` });
          btn.replaceChildren(svgEl(OK_IC), txt); txt.textContent = '已复制';
          clearTimeout(t);
          t = setTimeout(() => { btn.replaceChildren(svgEl(COPY_IC), txt); txt.textContent = '复制'; }, 1600);
        }, () => (L.hot || L.toast)('复制失败', { type: 'error', desc: '请手动选择代码复制' }));
      });
      bar.append(lab, btn);
      const pre = h('pre'), code = h('code');
      pre.tabIndex = 0; pre.setAttribute('aria-label', `${name} 代码`);
      highlight(code, src); pre.append(code);
      wrap.append(bar, pre);
      return wrap;
    }
    function table(rows) {
      const cells = (r) => r.trim().replace(/^\||\|$/g, '').split('|').map((c) => c.trim());
      const wrap = h('div', 'v4e-tbl'), t = h('table'), th = h('thead'), tb = h('tbody'), hr = h('tr');
      wrap.tabIndex = 0; wrap.setAttribute('role', 'region');
      const head = cells(rows[0]);
      wrap.setAttribute('aria-label', head.join(' / '));
      head.forEach((c) => { const e = inline(h('th'), c); e.scope = 'col'; hr.append(e); });
      th.append(hr);
      rows.slice(2).forEach((r) => {
        const tr = h('tr');
        cells(r).forEach((c, i) => { const e = inline(h(i ? 'td' : 'th'), c); if (!i) e.scope = 'row'; tr.append(e); });
        tb.append(tr);
      });
      t.append(th, tb); wrap.append(t);
      return wrap;
    }

    /* ---------- blocks ---------- */
    const heads = [];
    let hn = 0;
    function render(src) {
      const out = [], ln = src.split('\n');
      const isBlock = (s) => /^(#{2,3} |```|> ?|\||- |\d+\. |---\s*$)/.test(s);
      for (let i = 0; i < ln.length;) {
        const s = ln[i];
        if (!s.trim()) { i++; continue; }
        let m;
        if ((m = s.match(/^```(\w*)/))) {
          const buf = []; i++;
          while (i < ln.length && !/^```/.test(ln[i])) buf.push(ln[i++]);
          i++; out.push(codeBlock(m[1], buf.join('\n')));
        } else if ((m = s.match(/^(#{2,3}) (.+)$/))) {
          const lvl = m[1].length, e = inline(h(lvl === 2 ? 'h3' : 'h4'), m[2]);
          e.id = 'cl-' + (++hn);
          heads.push({ el: e, lvl, text: m[2].replace(/[`*]/g, '') });
          out.push(e); i++;
        } else if (/^---\s*$/.test(s)) { out.push(h('hr')); i++; }
        else if (/^> ?/.test(s)) {
          const q = h('blockquote'), paras = [[]];
          while (i < ln.length && /^> ?/.test(ln[i])) { const t = ln[i++].replace(/^> ?/, ''); t.trim() ? paras[paras.length - 1].push(t) : paras.push([]); }
          paras.filter((p) => p.length).forEach((p) => q.append(inline(h('p'), p.join(' '))));
          out.push(q);
        } else if (/^\|/.test(s)) {
          const rows = [];
          while (i < ln.length && /^\|/.test(ln[i])) rows.push(ln[i++]);
          out.push(table(rows));
        } else if ((m = s.match(/^(- |\d+\. )/))) {
          const ord = /\d/.test(m[1]), list = h(ord ? 'ol' : 'ul'), re = ord ? /^\d+\. / : /^- /;
          while (i < ln.length && re.test(ln[i])) list.append(inline(h('li'), ln[i++].replace(re, '')));
          out.push(list);
        } else {
          const buf = [];
          while (i < ln.length && ln[i].trim() && !isBlock(ln[i])) buf.push(ln[i++]);
          out.push(inline(h('p'), buf.join(' ')));
        }
      }
      return out;
    }
    body.replaceChildren(...render(CHANGELOG));

    /* ---------- TOC with scroll-spy; the active mark slides (250ms ease-in-out) ---------- */
    if (!tocNav || !heads.length) return;
    const track = h('div', 'v4e-toc__track'), ol = h('ol'), ind = h('span', 'v4e-toc__ind');
    ind.setAttribute('aria-hidden', 'true');
    const links = heads.map((x) => {
      const li = h('li', x.lvl === 3 ? 'is-sub' : null), a = h('a', null, x.text);
      a.href = '#' + x.el.id; li.append(a); ol.append(li);
      a.addEventListener('click', (e) => {
        e.preventDefault();
        lock = Date.now() + 900; setActive(links.indexOf(a));
        if (!(L && L.smoothTo && L.smoothTo(x.el))) x.el.scrollIntoView({ behavior: reduced() ? 'auto' : 'smooth', block: 'start' });
        history.replaceState(null, '', '#' + x.el.id);
      });
      return a;
    });
    track.append(ol, ind);
    tocNav.append(h('p', 'v4e-toc__t', '本页目录'), track);

    let act = -1, lock = 0, placed = false, ticking = false;
    function moveInd() {
      const a = links[act];
      if (!a || !a.offsetHeight) return;
      if (!placed) ind.classList.add('is-instant');
      ind.style.transform = `translateY(${a.offsetTop}px) scaleY(${a.offsetHeight / 100})`;
      if (!placed) { placed = true; void ind.offsetWidth; ind.classList.remove('is-instant'); }
    }
    function setActive(i) {
      if (i === act) return;
      act = i;
      links.forEach((a, j) => (j === i ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')));
      moveInd();
      const a = links[i];
      if (a && tocNav.scrollHeight > tocNav.clientHeight) {
        const top = a.offsetTop, vis = tocNav.scrollTop;
        if (top < vis || top > vis + tocNav.clientHeight - 32) tocNav.scrollTop = top - 40;
      }
    }
    function spy() {
      ticking = false;
      if (Date.now() < lock) return;
      const line = (parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--top')) || 56) + 40;
      let i = 0;
      heads.forEach((x, j) => { if (x.el.getBoundingClientRect().top - line <= 1) i = j; });
      const se = document.scrollingElement || document.documentElement;
      const last = heads[heads.length - 1].el.getBoundingClientRect();
      if (se.scrollTop + innerHeight >= se.scrollHeight - 2 && last.top < innerHeight) i = heads.length - 1;
      setActive(i);
    }
    const req = () => { if (!ticking) { ticking = true; requestAnimationFrame(spy); } };
    addEventListener('scroll', req, { passive: true });
    addEventListener('resize', () => { placed = false; moveInd(); req(); });
    addEventListener('scrollend', () => { lock = 0; req(); });
    if (document.fonts) document.fonts.ready.then(() => { placed = false; moveInd(); });
    spy();
  })();
})();
