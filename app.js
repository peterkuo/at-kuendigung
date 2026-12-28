'use strict';

(() => {
  const Calc = globalThis.AtKuendigungCalc;
  const STORAGE_KEY = 'at-kuendigung.state.v1';
  const LANG_KEY = 'at-kuendigung.language';

  function localTodayISO() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  function defaultState() {
    const today = localTodayISO();
    const entryDefault = Calc.addMonthsClampedUTC(today, -36); // 3 completed years
    const leaseDefault = Calc.addMonthsClampedUTC(today, -14); // Past 1-year lock-in
    return {
      schemaVersion: 1,
      domain: 'angg',
      role: 'employer',
      jobDirection: 'forward',
      entryDate: entryDefault,
      jobRefDate: today,
      employerTerm: 'quarter',
      probation: false,
      employeeMonths: 1,
      leaseMode: 'fixed_mrg',
      mrgDirection: 'forward',
      leaseStart: leaseDefault,
      mrgRefDate: today,
      senderName: '',
      senderAddr: '',
      recipientName: '',
      recipientAddr: '',
      contractRef: ''
    };
  }

  function sanitizeState(raw) {
    const base = defaultState();
    if (!raw || typeof raw !== 'object') return base;
    return {
      schemaVersion: 1,
      domain: raw.domain === 'mrg' ? 'mrg' : 'angg',
      role: raw.role === 'employee' ? 'employee' : 'employer',
      jobDirection: raw.jobDirection === 'reverse' ? 'reverse' : 'forward',
      entryDate: raw.entryDate === '' || Calc.parseISODate(raw.entryDate) ? raw.entryDate : base.entryDate,
      jobRefDate: raw.jobRefDate === '' || Calc.parseISODate(raw.jobRefDate) ? raw.jobRefDate : base.jobRefDate,
      employerTerm: raw.employerTerm === '15th_or_month_end' ? '15th_or_month_end' : 'quarter',
      probation: Boolean(raw.probation),
      employeeMonths: [1, 2, 3, 6].includes(Number(raw.employeeMonths)) ? Number(raw.employeeMonths) : 1,
      leaseMode: ['fixed_mrg', 'open_mrg', 'abgb'].includes(raw.leaseMode) ? raw.leaseMode : 'fixed_mrg',
      mrgDirection: raw.mrgDirection === 'reverse' ? 'reverse' : 'forward',
      leaseStart: Calc.parseISODate(raw.leaseStart) ? raw.leaseStart : base.leaseStart,
      mrgRefDate: Calc.parseISODate(raw.mrgRefDate) ? raw.mrgRefDate : base.mrgRefDate,
      senderName: String(raw.senderName ?? '').slice(0, 120),
      senderAddr: String(raw.senderAddr ?? '').slice(0, 160),
      recipientName: String(raw.recipientName ?? '').slice(0, 120),
      recipientAddr: String(raw.recipientAddr ?? '').slice(0, 160),
      contractRef: String(raw.contractRef ?? '').slice(0, 120)
    };
  }

  function loadState() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (!saved) return defaultState();
      return sanitizeState(JSON.parse(saved));
    } catch {
      return defaultState();
    }
  }

  function saveState(st) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(st));
    } catch { /* Ignore quota or private mode failures */ }
  }

  let state = loadState();
  let mobileTab = state.domain === 'mrg' ? 'mrg' : 'job';
  let undoSnapshot = null;
  let toastTimer = null;

  globalThis.isCleanForUpdate = () =>
    !state.senderName && !state.senderAddr && !state.recipientName && !state.recipientAddr;

  const $ = id => document.getElementById(id);

  function currentLang() {
    return document.documentElement.lang === 'de' ? 'de' : 'en';
  }

  function t(key, vars = null) {
    const lang = currentLang();
    let str = messages[lang]?.[key] ?? messages.en[key] ?? '';
    if (vars) {
      for (const [k, v] of Object.entries(vars)) {
        str = str.replaceAll(`{${k}}`, String(v));
      }
    }
    return str;
  }

  async function copyTextSafe(text) {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
        return true;
      }
    } catch { /* fallback below */ }
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.append(ta);
      ta.select();
      const ok = document.execCommand('copy');
      ta.remove();
      return ok;
    } catch {
      return false;
    }
  }

  function showToast(text, undoFn = null) {
    const toast = $('toast');
    if (!toast) return;
    clearTimeout(toastTimer);
    toast.replaceChildren();
    const span = document.createElement('span');
    span.textContent = text;
    toast.append(span);
    if (undoFn) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.textContent = t('undo');
      btn.onclick = () => {
        undoFn();
        try { toast.hidePopover?.(); } catch { /* noop */ }
        showToast(t('restored'));
      };
      toast.append(btn);
    }
    try { toast.showPopover?.(); } catch { /* noop */ }
    toastTimer = setTimeout(() => {
      try { toast.hidePopover?.(); } catch { /* noop */ }
    }, undoFn ? 4200 : 2000);
  }

  function applyStaticTranslations() {
    const lang = currentLang();
    const dict = messages[lang];
    for (const el of document.querySelectorAll('[data-text]')) {
      const key = el.dataset.text;
      if (dict[key] !== undefined) el.textContent = dict[key];
    }
    $('help')?.setAttribute('aria-label', dict.help);
    $('close')?.setAttribute('aria-label', dict.close);
    $('moreApps')?.setAttribute('aria-label', dict.moreAppsAria);

    const fb = $('feedback');
    if (fb) {
      const url = new URL(fb.getAttribute('href'));
      url.searchParams.set('lang', lang);
      fb.setAttribute('href', url.href);
    }

    $('senderName').placeholder = dict.senderNamePh;
    $('senderAddr').placeholder = dict.senderAddrPh;
    $('recipientName').placeholder = dict.recipientNamePh;
    $('recipientAddr').placeholder = dict.recipientAddrPh;
    $('contractRef').placeholder = dict.contractRefPh;

    $('guideSec1').innerHTML = dict.guideSec1;
    $('guideSec2').innerHTML = dict.guideSec2;
    $('guideSec3').innerHTML = dict.guideSec3
      .replaceAll('{year}', Calc.LAW_META.taxYear)
      .replaceAll('{authority}', Calc.LAW_META.authority);
    $('disclaimerInline').textContent = t('disclaimer', {
      year: Calc.LAW_META.taxYear,
      authority: Calc.LAW_META.authority
    });
  }

  function setupLanguages() {
    const sel = $('language');
    if (!sel) return;
    const autoOpt = document.createElement('option');
    autoOpt.value = 'auto';
    autoOpt.dataset.text = 'auto';
    autoOpt.textContent = messages.en.auto;
    sel.append(autoOpt);

    for (const code of Object.keys(messages)) {
      const opt = document.createElement('option');
      opt.value = code;
      opt.textContent = messages[code].name;
      sel.append(opt);
    }

    let urlLang = null;
    try {
      const param = new URLSearchParams(location.search).get('lang');
      urlLang = matchLanguage(param);
    } catch { /* noop */ }

    let stored = null;
    try { stored = localStorage.getItem(LANG_KEY); } catch { /* noop */ }

    const resolved = urlLang || matchLanguage(stored) ||
      detectLanguage(typeof navigator !== 'undefined' ? navigator.languages : null, typeof navigator !== 'undefined' ? navigator.language : 'en');

    document.documentElement.lang = resolved;
    document.documentElement.dir = 'ltr';
    sel.value = urlLang ? resolved : (matchLanguage(stored) ? stored : 'auto');

    sel.addEventListener('change', () => {
      const val = sel.value;
      try {
        if (val === 'auto') localStorage.removeItem(LANG_KEY);
        else localStorage.setItem(LANG_KEY, val);
      } catch { /* noop */ }
      const next = val === 'auto'
        ? detectLanguage(navigator.languages, navigator.language)
        : (matchLanguage(val) || 'en');
      document.documentElement.lang = next;
      applyStaticTranslations();
      render();
    });
  }

  function syncTabs() {
    const isDesktop = typeof matchMedia === 'function' && matchMedia('(min-width: 960px)').matches;
    const ws = document.querySelector('.workspace');
    if (ws) ws.dataset.mobileTab = mobileTab;
    if (isDesktop) {
      $('panelJob').classList.toggle('is-active', state.domain === 'angg');
      $('panelMrg').classList.toggle('is-active', state.domain === 'mrg');
      $('panelLetter').classList.add('is-active');
    } else {
      $('panelJob').classList.toggle('is-active', mobileTab === 'job');
      $('panelMrg').classList.toggle('is-active', mobileTab === 'mrg');
      $('panelLetter').classList.toggle('is-active', mobileTab === 'letter');
    }
    $('tabJob').setAttribute('aria-selected', String(mobileTab === 'job'));
    $('tabMrg').setAttribute('aria-selected', String(mobileTab === 'mrg'));
    $('tabLetter').setAttribute('aria-selected', String(mobileTab === 'letter'));
    $('deskTabJob').classList.toggle('is-selected', state.domain === 'angg');
    $('deskTabMrg').classList.toggle('is-selected', state.domain === 'mrg');
  }

  function formatPeriod(result) {
    if (result.domain === 'angg' && result.probation) return t('resTermImmediate');
    if (result.weeks > 0) return t('weeksLabel', { n: result.weeks });
    return t('monthsLabel', { n: result.months });
  }

  function formatTermRule(result) {
    if (result.domain === 'angg') {
      if (result.probation) return t('badgeProbation');
      if (result.termRule === 'quarter') return t('resTermQuarter');
      if (result.termRule === '15th_or_month_end') return t('resTerm15OrEnd');
    }
    return t('resTermMonthEnd');
  }

  function render() {
    syncTabs();

    // Check LAW_META.reviewDue
    const today = localTodayISO();
    const overdue = Calc.isLawReviewDue(today, Calc.LAW_META);
    $('lawReviewBanner').hidden = !overdue;
    if (overdue) {
      $('lawReviewText').textContent = t('lawReviewWarning', { date: Calc.formatATDate(Calc.LAW_META.reviewDue) });
    }

    // Sync form values
    $('roleEmployerBtn').classList.toggle('is-selected', state.role === 'employer');
    $('roleEmployeeBtn').classList.toggle('is-selected', state.role === 'employee');
    $('jobDirForwardBtn').classList.toggle('is-selected', state.jobDirection === 'forward');
    $('jobDirReverseBtn').classList.toggle('is-selected', state.jobDirection === 'reverse');
    $('entryDate').value = state.entryDate;
    $('jobRefDate').value = state.jobRefDate;
    $('jobRefDateLabel').textContent = state.jobDirection === 'forward' ? t('noticeDateLabel') : t('targetDateLabel');
    $('employerTerm').value = state.employerTerm;
    $('employerTermField').hidden = state.role !== 'employer' || state.probation;
    $('probationCheck').checked = state.probation;
    $('empMonthsField').hidden = state.role !== 'employee' || state.probation;
    $('empMonths').value = String(state.employeeMonths);

    $('mrgFixedBtn').classList.toggle('is-selected', state.leaseMode === 'fixed_mrg');
    $('mrgOpenBtn').classList.toggle('is-selected', state.leaseMode === 'open_mrg');
    $('mrgAbgbBtn').classList.toggle('is-selected', state.leaseMode === 'abgb');
    $('mrgDirForwardBtn').classList.toggle('is-selected', state.mrgDirection === 'forward');
    $('mrgDirReverseBtn').classList.toggle('is-selected', state.mrgDirection === 'reverse');
    $('leaseStart').value = state.leaseStart;
    $('mrgRefDate').value = state.mrgRefDate;
    $('mrgRefDateLabel').textContent = state.mrgDirection === 'forward' ? t('mrgNoticeLabel') : t('mrgTargetLabel');

    $('senderName').value = state.senderName;
    $('senderAddr').value = state.senderAddr;
    $('recipientName').value = state.recipientName;
    $('recipientAddr').value = state.recipientAddr;
    $('contractRef').value = state.contractRef;

    const datesOK = Calc.validJobDates(state.entryDate, state.jobRefDate);
    const anggRes = datesOK && Calc.computeAnggNotice({
      role: state.role,
      direction: state.jobDirection,
      entryDate: state.entryDate,
      refDate: state.jobRefDate,
      employerTerm: state.employerTerm,
      probation: state.probation,
      employeeMonths: state.employeeMonths
    });

    const invalidJob = state.domain === 'angg' && (!datesOK ||
      !Calc.validJobDates(state.entryDate, state.jobRefDate, anggRes.noticeDate));
    document.body.classList.toggle('invalid-job', invalidJob);
    for (const id of ['printBtn','copyLetterBtn','tabLetter','mobileOpenLetterBtn']) $(id).disabled = invalidJob;
    if (invalidJob) {
      $('tenureReadout').textContent = currentLang() === 'de'
        ? 'Beide Daten eingeben. Der Zugang darf nicht vor dem Eintritt liegen.'
        : 'Enter both dates. Notice cannot precede employment.';
      for (const id of ['resStatusBadge','mobResBadge']) {
        $(id).className = 'status-badge is-warn';
        $(id).textContent = '';
      }
      for (const id of ['resMainDate','resNoticeDate','resExitDate','mobResMainDate','docBody','docSubject']) $(id).textContent = '';
      return;
    }
    const mrgRes = Calc.computeMrgNotice({
      leaseMode: state.leaseMode,
      direction: state.mrgDirection,
      leaseStart: state.leaseStart,
      refDate: state.mrgRefDate
    });

    if (anggRes) {
      // Tenure readout
      const tierObj = Calc.getAnggEmployerTier(anggRes.tenureYears);
      const tierLabel = currentLang() === 'de' ? tierObj.labelDe : tierObj.labelEn;
      $('tenureReadout').textContent = state.role === 'employer'
        ? t('tenureReadout', { years: anggRes.tenureYears, tier: tierLabel })
        : t('tenureReadout', { years: anggRes.tenureYears, tier: formatPeriod(anggRes) });
    }

    // MRG lock-in readout
    $('mrgLockInfo').textContent = state.leaseMode === 'fixed_mrg'
      ? t('mrgLockSummary', {
        lockEnd: Calc.formatATDate(mrgRes.lockInEndDate),
        earliestExit: Calc.formatATDate(mrgRes.earliestExitDate)
      })
      : `${formatPeriod(mrgRes)} · ${t('resTermMonthEnd')}`;

    const activeRes = state.domain === 'mrg' ? mrgRes : anggRes;
    const isReverse = activeRes.direction === 'reverse';
    const headlineText = isReverse ? t('resLatestNoticeHeadline') : t('resExitHeadline');
    const heroDateStr = isReverse ? Calc.formatATDate(activeRes.noticeDate) : Calc.formatATDate(activeRes.exitDate);
    const periodStr = formatPeriod(activeRes);
    const termStr = formatTermRule(activeRes);

    let badgeText = t('badgeValid');
    let badgeWarn = false;
    let warnMsg = '';

    if (activeRes.domain === 'angg') {
      if (activeRes.probation) {
        badgeText = t('badgeProbation');
      } else if (activeRes.targetAdjusted) {
        badgeText = t('badgeAdjusted');
        badgeWarn = true;
        warnMsg = t('warnTargetSnapped', { exit: Calc.formatATDate(activeRes.exitDate) });
      }
    } else {
      if (activeRes.inLockIn || activeRes.beforeEarliestExit) {
        badgeText = t('badgeLockIn');
        badgeWarn = true;
        warnMsg = activeRes.direction === 'forward'
          ? t('warnLockInForward', {
            lockEnd: Calc.formatATDate(activeRes.lockInEndDate),
            exit: Calc.formatATDate(activeRes.exitDate)
          })
          : t('warnLockInReverse', {
            lockEnd: Calc.formatATDate(activeRes.lockInEndDate),
            exit: Calc.formatATDate(activeRes.exitDate)
          });
      } else if (activeRes.targetAdjusted) {
        badgeText = t('badgeAdjusted');
        badgeWarn = true;
        warnMsg = t('warnTargetSnapped', { exit: Calc.formatATDate(activeRes.exitDate) });
      }
    }

    // Desktop / Tab 3 Result Card
    $('resDomainTag').textContent = activeRes.domain === 'mrg' ? t('resDomainMrg') : t('resDomainAngg');
    $('resHeadline').textContent = headlineText;
    $('resMainDate').textContent = heroDateStr;
    $('resNoticeDate').textContent = Calc.formatATDate(activeRes.noticeDate);
    $('resExitDate').textContent = Calc.formatATDate(activeRes.exitDate);
    $('resPeriod').textContent = periodStr;
    $('resCountdown').textContent = t('daysCount', { days: Math.max(0, activeRes.totalWaitDays) });
    $('resStatusBadge').textContent = badgeText;
    $('resStatusBadge').className = `status-badge ${badgeWarn ? 'is-warn' : 'is-valid'}`;
    $('resAlertBox').hidden = !warnMsg;
    $('resAlertBox').textContent = warnMsg;

    // Mobile Summary Card
    $('mobResHeadline').textContent = headlineText;
    $('mobResMainDate').textContent = heroDateStr;
    $('mobResBadge').textContent = badgeText;
    $('mobResBadge').className = `status-badge ${badgeWarn ? 'is-warn' : 'is-valid'}`;
    $('mobResPeriod').textContent = periodStr;
    $('mobResTerm').textContent = termStr;
    $('mobResWarn').hidden = !warnMsg;
    $('mobResWarn').textContent = warnMsg;

    // Tier strip vs MRG milestones
    const isAngg = activeRes.domain === 'angg';
    $('anggTierWrap').hidden = !isAngg;
    $('mrgMilestoneWrap').hidden = isAngg;
    if (isAngg) {
      $('anggTierLabel').textContent = t('tierHeader', { years: anggRes.tenureYears });
      const strip = $('anggTierStrip');
      strip.replaceChildren();
      for (const tier of Calc.ANGG_TIERS) {
        const div = document.createElement('div');
        div.className = 'tier-step' + (state.role === 'employer' && !state.probation && tier.id === anggRes.tierId ? ' is-active' : '');
        const r = document.createElement('span');
        r.textContent = currentLang() === 'de' ? tier.rangeDe : tier.rangeEn;
        const l = document.createElement('strong');
        l.textContent = currentLang() === 'de' ? tier.labelDe : tier.labelEn;
        div.append(r, l);
        strip.append(div);
      }
    } else {
      $('mileStart').textContent = Calc.formatATDate(mrgRes.leaseStart);
      $('mileLock').textContent = state.leaseMode === 'fixed_mrg' ? Calc.formatATDate(mrgRes.lockInEndDate) : '—';
      $('mileExit').textContent = Calc.formatATDate(mrgRes.earliestExitDate);
    }

    // Formal German Letter
    const letter = Calc.buildFormalLetter(activeRes, state);
    $('docSenderName').textContent = letter.senderName;
    $('docSenderAddr').textContent = letter.senderAddr;
    $('docRecipientName').textContent = letter.recipientName;
    $('docRecipientAddr').textContent = letter.recipientAddr;
    $('docPlaceDate').textContent = letter.placeDate;
    $('docSubject').textContent = letter.subject;

    const bodyEl = $('docBody');
    bodyEl.replaceChildren();
    for (const line of letter.bodyLines) {
      if (!line) continue;
      const p = document.createElement('p');
      p.textContent = line;
      bodyEl.append(p);
    }
    $('docClosing').textContent = letter.closing;
    $('docSignName').textContent = letter.signName;
    $('docReceipt').textContent = letter.receiptNote;
  }

  function updateState(patch) {
    state = sanitizeState({ ...state, ...patch });
    saveState(state);
    render();
  }

  function wireControls() {
    $('version').textContent = RELEASE;

    // Tabs
    $('tabJob').onclick = () => { mobileTab = 'job'; updateState({ domain: 'angg' }); };
    $('tabMrg').onclick = () => { mobileTab = 'mrg'; updateState({ domain: 'mrg' }); };
    $('tabLetter').onclick = () => { mobileTab = 'letter'; syncTabs(); };
    $('deskTabJob').onclick = () => { mobileTab = 'job'; updateState({ domain: 'angg' }); };
    $('deskTabMrg').onclick = () => { mobileTab = 'mrg'; updateState({ domain: 'mrg' }); };
    $('mobileOpenLetterBtn').onclick = () => { mobileTab = 'letter'; syncTabs(); };

    // AngG inputs
    $('roleEmployerBtn').onclick = () => updateState({ role: 'employer' });
    $('roleEmployeeBtn').onclick = () => updateState({ role: 'employee' });
    $('jobDirForwardBtn').onclick = () => updateState({ jobDirection: 'forward' });
    $('jobDirReverseBtn').onclick = () => updateState({ jobDirection: 'reverse' });
    $('entryDate').addEventListener('input', e => {
      updateState({ entryDate: e.target.value });
    });
    $('jobRefDate').addEventListener('input', e => {
      updateState({ jobRefDate: e.target.value });
    });
    $('employerTerm').addEventListener('change', e => updateState({ employerTerm: e.target.value }));
    $('probationCheck').addEventListener('change', e => updateState({ probation: e.target.checked }));
    $('empMonths').addEventListener('change', e => updateState({ employeeMonths: Number(e.target.value) }));

    // MRG inputs
    $('mrgFixedBtn').onclick = () => updateState({ leaseMode: 'fixed_mrg' });
    $('mrgOpenBtn').onclick = () => updateState({ leaseMode: 'open_mrg' });
    $('mrgAbgbBtn').onclick = () => updateState({ leaseMode: 'abgb' });
    $('mrgDirForwardBtn').onclick = () => updateState({ mrgDirection: 'forward' });
    $('mrgDirReverseBtn').onclick = () => updateState({ mrgDirection: 'reverse' });
    $('leaseStart').addEventListener('input', e => {
      if (Calc.parseISODate(e.target.value)) updateState({ leaseStart: e.target.value });
    });
    $('mrgRefDate').addEventListener('input', e => {
      if (Calc.parseISODate(e.target.value)) updateState({ mrgRefDate: e.target.value });
    });

    // Letter parties
    for (const id of ['senderName', 'senderAddr', 'recipientName', 'recipientAddr', 'contractRef']) {
      $(id).addEventListener('input', e => updateState({ [id]: e.target.value }));
    }

    // Sample & Reset with Undo
    $('loadSampleBtn').onclick = () => {
      const prev = { ...state };
      const today = localTodayISO();
      const sample = state.domain === 'mrg'
        ? {
          senderName: 'Anna Gruber',
          senderAddr: 'Mariahilfer Straße 84/12, 1070 Wien',
          recipientName: 'Alpenblick Hausverwaltung GmbH',
          recipientAddr: 'Schottenring 19, 1010 Wien',
          contractRef: 'Wohnung Top 12 (1070 Wien)',
          leaseStart: Calc.addMonthsClampedUTC(today, -15),
          mrgRefDate: today
        }
        : {
          senderName: 'Lukas Berger',
          senderAddr: 'Praterstraße 42/7, 1020 Wien',
          recipientName: 'Donau Tech GmbH',
          recipientAddr: 'Am Belvedere 4, 1100 Wien',
          contractRef: 'Personalnr. 2048',
          entryDate: Calc.addMonthsClampedUTC(today, -66), // 5.5 years -> 3 months
          jobRefDate: today
        };
      if (sample && $('letterDetails')) $('letterDetails').open = false;
      updateState(sample);
      showToast(t('sampleLoaded'), () => {
        state = sanitizeState(prev);
        saveState(state);
        render();
      });
    };

    $('resetBtn').onclick = () => {
      const prev = { ...state };
      const fresh = defaultState();
      fresh.domain = prev.domain;
      updateState(fresh);
      showToast(t('resetDone'), () => {
        state = sanitizeState(prev);
        saveState(state);
        render();
      });
    };

    // Print & Copy
    $('printBtn').onclick = () => {
      showToast(t('printToast'));
      if (typeof window.print === 'function') window.print();
    };

    $('copyLetterBtn').onclick = async () => {
      const activeRes = state.domain === 'mrg'
        ? Calc.computeMrgNotice({ leaseMode: state.leaseMode, direction: state.mrgDirection, leaseStart: state.leaseStart, refDate: state.mrgRefDate })
        : Calc.computeAnggNotice({ role: state.role, direction: state.jobDirection, entryDate: state.entryDate, refDate: state.jobRefDate, employerTerm: state.employerTerm, probation: state.probation, employeeMonths: state.employeeMonths });
      const letter = Calc.buildFormalLetter(activeRes, state);
      const plain = [
        letter.senderName,
        letter.senderAddr,
        '',
        letter.recipientName,
        letter.recipientAddr,
        '',
        letter.placeDate,
        '',
        letter.subject,
        '',
        ...letter.bodyLines,
        '',
        letter.closing,
        letter.signName,
        '',
        letter.receiptNote
      ].join('\n');
      const ok = await copyTextSafe(plain);
      showToast(ok ? t('letterCopied') : t('copyFailed'));
    };

    // Help dialog & Share
    const dialog = document.querySelector('dialog');
    $('help').onclick = () => dialog?.showModal();
    dialog?.addEventListener('click', e => {
      if (e.target === dialog) dialog.close();
    });

    $('share').onclick = async () => {
      const shareUrl = 'https://peterkuo.github.io/at-kuendigung/';
      const text = t('shareSummary');
      try {
        if (navigator.share) {
          await navigator.share({ title: t('appTitle'), text, url: shareUrl });
          showToast(t('shareDone'));
          return;
        }
      } catch (err) {
        if (err?.name === 'AbortError') return;
      }
      const ok = await copyTextSafe(`${text}\n${shareUrl}`);
      showToast(ok ? t('shareCopied') : t('shareFailed'));
    };

    if (typeof matchMedia === 'function') {
      matchMedia('(min-width: 960px)').addEventListener('change', syncTabs);
    }

    $('fatalRecoverBtn').onclick = () => {
      try { localStorage.removeItem(STORAGE_KEY); } catch { /* noop */ }
      state = defaultState();
      $('fatalBanner').hidden = true;
      render();
    };
  }

  function boot() {
    try {
      setupLanguages();
      applyStaticTranslations();
      wireControls();
      render();
    } catch {
      const banner = $('fatalBanner');
      if (banner) banner.hidden = false;
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot, { once: true });
  } else {
    boot();
  }
})();
