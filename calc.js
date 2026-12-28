'use strict';

(() => {
  const LAW_META = Object.freeze({
    region: 'AT',
    taxYear: '2025-2026',
    effectiveFrom: '2025-01-01',
    reviewDue: '2027-01-01',
    authority: 'RIS Austria (AngG § 20 / ABGB § 1159 / MRG § 29)',
    officialUrl: 'https://www.ris.bka.gv.at/'
  });

  const ANGG_TIERS = Object.freeze([
    Object.freeze({ id: 't0', minYears: 0, maxYears: 1, weeks: 6, months: 0, labelDe: '6 Wochen', labelEn: '6 weeks', rangeDe: '< 2 Jahre', rangeEn: '< 2 years' }),
    Object.freeze({ id: 't1', minYears: 2, maxYears: 4, weeks: 0, months: 2, labelDe: '2 Monate', labelEn: '2 months', rangeDe: 'ab 2 Jahren', rangeEn: '2–4 years' }),
    Object.freeze({ id: 't2', minYears: 5, maxYears: 14, weeks: 0, months: 3, labelDe: '3 Monate', labelEn: '3 months', rangeDe: 'ab 5 Jahren', rangeEn: '5–14 years' }),
    Object.freeze({ id: 't3', minYears: 15, maxYears: 24, weeks: 0, months: 4, labelDe: '4 Monate', labelEn: '4 months', rangeDe: 'ab 15 Jahren', rangeEn: '15–24 years' }),
    Object.freeze({ id: 't4', minYears: 25, maxYears: 999, weeks: 0, months: 5, labelDe: '5 Monate', labelEn: '5 months', rangeDe: 'ab 25 Jahren', rangeEn: '25+ years' })
  ]);

  const MS_PER_DAY = 86400000;

  function parseISODate(iso) {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso ?? '').trim());
    if (!m) return null;
    const y = Number(m[1]);
    const mo = Number(m[2]);
    const d = Number(m[3]);
    if (mo < 1 || mo > 12 || d < 1 || d > 31) return null;
    const utc = new Date(Date.UTC(y, mo - 1, d));
    if (utc.getUTCFullYear() !== y || utc.getUTCMonth() + 1 !== mo || utc.getUTCDate() !== d) return null;
    return { y, m: mo, d };
  }

  function formatISOParts(y, m, d) {
    return `${String(y).padStart(4, '0')}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
  }

  function toUTCms(iso) {
    const p = parseISODate(iso);
    if (!p) return NaN;
    return Date.UTC(p.y, p.m - 1, p.d);
  }

  function fromUTCms(ms) {
    const d = new Date(ms);
    return formatISOParts(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate());
  }

  function lastDayOfMonth(y, m) {
    return new Date(Date.UTC(y, m, 0)).getUTCDate();
  }

  function addDaysUTC(iso, days) {
    const ms = toUTCms(iso);
    if (!Number.isFinite(ms)) return null;
    return fromUTCms(ms + Math.trunc(days) * MS_PER_DAY);
  }

  function addMonthsClampedUTC(iso, months) {
    const p = parseISODate(iso);
    if (!p) return null;
    const total = p.y * 12 + (p.m - 1) + Math.trunc(months);
    const ny = Math.floor(total / 12);
    const nm = ((total % 12) + 12) % 12 + 1;
    const nd = Math.min(p.d, lastDayOfMonth(ny, nm));
    return formatISOParts(ny, nm, nd);
  }

  function diffDaysUTC(startIso, endIso) {
    const a = toUTCms(startIso);
    const b = toUTCms(endIso);
    if (!Number.isFinite(a) || !Number.isFinite(b)) return 0;
    return Math.round((b - a) / MS_PER_DAY);
  }

  function formatATDate(iso) {
    const p = parseISODate(iso);
    if (!p) return String(iso ?? '');
    return `${String(p.d).padStart(2, '0')}.${String(p.m).padStart(2, '0')}.${String(p.y).padStart(4, '0')}`;
  }

  function completedYearsBetween(startIso, refIso) {
    const s = parseISODate(startIso);
    const r = parseISODate(refIso);
    if (!s || !r) return 0;
    if (toUTCms(refIso) <= toUTCms(startIso)) return 0;
    let years = r.y - s.y;
    if (r.m < s.m || (r.m === s.m && r.d < s.d)) {
      years -= 1;
    }
    return Math.max(0, years);
  }

  function getAnggEmployerTier(tenureYears) {
    const yrs = Math.max(0, Math.floor(Number(tenureYears) || 0));
    for (let i = ANGG_TIERS.length - 1; i >= 0; i--) {
      if (yrs >= ANGG_TIERS[i].minYears) return ANGG_TIERS[i];
    }
    return ANGG_TIERS[0];
  }

  function nextAllowedTerminationDate(minIso, termRule) {
    const p = parseISODate(minIso);
    if (!p) return null;
    if (termRule === 'quarter') {
      const qMonths = [3, 6, 9, 12];
      for (const qm of qMonths) {
        const qd = lastDayOfMonth(p.y, qm);
        const cand = formatISOParts(p.y, qm, qd);
        if (cand >= minIso) return cand;
      }
      return formatISOParts(p.y + 1, 3, 31);
    }
    if (termRule === '15th_or_month_end') {
      if (p.d <= 15) return formatISOParts(p.y, p.m, 15);
      return formatISOParts(p.y, p.m, lastDayOfMonth(p.y, p.m));
    }
    // Default: month_end
    return formatISOParts(p.y, p.m, lastDayOfMonth(p.y, p.m));
  }

  function advanceByPeriod(iso, weeks, months) {
    if (weeks > 0) return addDaysUTC(iso, weeks * 7);
    if (months > 0) return addMonthsClampedUTC(iso, months);
    return iso;
  }

  function latestNoticeForTargetDate(targetIso, weeks, months) {
    if (!parseISODate(targetIso)) return null;
    if (weeks > 0) return addDaysUTC(targetIso, -weeks * 7);
    if (months > 0) {
      let cand = addMonthsClampedUTC(targetIso, -months);
      // Step forward up to 3 days to account for month-end clamping under § 902 Abs. 2 ABGB.
      for (let i = 0; i < 4; i++) {
        const next = addDaysUTC(cand, 1);
        const projected = addMonthsClampedUTC(next, months);
        if (projected && projected <= targetIso) cand = next;
        else break;
      }
      return cand;
    }
    return targetIso;
  }

  function validJobDates(entry, ref, notice) {
    return Boolean(parseISODate(entry) && parseISODate(ref) && entry <= ref &&
      (notice === undefined || (parseISODate(notice) && entry <= notice)));
  }

  function computeAnggNotice(opts) {
    const role = opts?.role === 'employee' ? 'employee' : 'employer';
    const direction = opts?.direction === 'reverse' ? 'reverse' : 'forward';
    const probation = Boolean(opts?.probation);
    const refDate = parseISODate(opts?.refDate) ? opts.refDate : '2026-06-01';
    const entryDate = parseISODate(opts?.entryDate) ? opts.entryDate : '2023-01-01';

    let termRule = 'month_end';
    if (role === 'employer') {
      termRule = opts?.employerTerm === '15th_or_month_end' ? '15th_or_month_end' : 'quarter';
    }

    const tenureYears = completedYearsBetween(entryDate, refDate);
    let weeks = 0;
    let months = 1;
    let tierId = 'employee_1m';

    if (probation) {
      weeks = 0;
      months = 0;
      tierId = 'probation';
    } else if (role === 'employer') {
      const tier = getAnggEmployerTier(tenureYears);
      weeks = tier.weeks;
      months = tier.months;
      tierId = tier.id;
    } else {
      const customMonths = Number(opts?.employeeMonths);
      months = Number.isInteger(customMonths) && customMonths >= 1 && customMonths <= 6 ? customMonths : 1;
      tierId = months === 1 ? 'employee_1m' : 'employee_custom';
    }

    if (direction === 'forward') {
      const noticeDate = refDate;
      let exitDate;
      if (probation) {
        exitDate = noticeDate;
      } else {
        const rawEnd = advanceByPeriod(noticeDate, weeks, months);
        exitDate = nextAllowedTerminationDate(rawEnd, termRule);
      }
      const totalWaitDays = diffDaysUTC(noticeDate, exitDate);
      return {
        domain: 'angg',
        role,
        direction,
        probation,
        termRule,
        entryDate,
        tenureYears,
        tierId,
        weeks,
        months,
        noticeDate,
        exitDate,
        targetAdjusted: false,
        totalWaitDays
      };
    }

    // Reverse: target exit date -> valid exit date & latest notice receipt date
    const requestedTarget = refDate;
    const validExitDate = probation ? requestedTarget : nextAllowedTerminationDate(requestedTarget, termRule);
    const targetAdjusted = validExitDate !== requestedTarget;
    const latestNoticeDate = probation ? validExitDate : latestNoticeForTargetDate(validExitDate, weeks, months);
    const totalWaitDays = diffDaysUTC(latestNoticeDate, validExitDate);

    return {
      domain: 'angg',
      role,
      direction,
      probation,
      termRule,
      entryDate,
      tenureYears,
      tierId,
      weeks,
      months,
      noticeDate: latestNoticeDate,
      exitDate: validExitDate,
      requestedTarget,
      targetAdjusted,
      totalWaitDays
    };
  }

  function computeMrgNotice(opts) {
    const leaseMode = ['fixed_mrg', 'open_mrg', 'abgb'].includes(opts?.leaseMode) ? opts.leaseMode : 'fixed_mrg';
    const direction = opts?.direction === 'reverse' ? 'reverse' : 'forward';
    const leaseStart = parseISODate(opts?.leaseStart) ? opts.leaseStart : '2025-01-01';
    const refDate = parseISODate(opts?.refDate) ? opts.refDate : '2026-06-01';
    const months = leaseMode === 'abgb' ? 1 : 3;

    // § 29 Abs. 2 MRG: 1 full year must elapse before tenant may give 3-month notice to month-end.
    const lockInEndDate = addMonthsClampedUTC(leaseStart, 12);
    const earliestExitDate = leaseMode === 'fixed_mrg'
      ? nextAllowedTerminationDate(addMonthsClampedUTC(lockInEndDate, 3), 'month_end')
      : nextAllowedTerminationDate(addMonthsClampedUTC(leaseStart, months), 'month_end');

    if (direction === 'forward') {
      const noticeDate = refDate;
      const inLockIn = leaseMode === 'fixed_mrg' && noticeDate < lockInEndDate;
      const effectiveNotice = inLockIn ? lockInEndDate : noticeDate;
      const rawEnd = addMonthsClampedUTC(effectiveNotice, months);
      const exitDate = nextAllowedTerminationDate(rawEnd, 'month_end');
      const totalWaitDays = diffDaysUTC(noticeDate, exitDate);

      return {
        domain: 'mrg',
        leaseMode,
        direction,
        leaseStart,
        lockInEndDate,
        earliestExitDate,
        inLockIn,
        months,
        noticeDate,
        effectiveNotice,
        exitDate,
        targetAdjusted: false,
        totalWaitDays
      };
    }

    // Reverse: desired exit date -> valid exit date & latest notice receipt date
    const requestedTarget = refDate;
    let validExitDate = nextAllowedTerminationDate(requestedTarget, 'month_end');
    let beforeEarliestExit = false;
    if (leaseMode === 'fixed_mrg' && validExitDate < earliestExitDate) {
      beforeEarliestExit = true;
      validExitDate = earliestExitDate;
    }
    const targetAdjusted = validExitDate !== requestedTarget;
    const latestNoticeDate = latestNoticeForTargetDate(validExitDate, 0, months);
    const inLockIn = leaseMode === 'fixed_mrg' && latestNoticeDate < lockInEndDate;
    const totalWaitDays = diffDaysUTC(latestNoticeDate, validExitDate);

    return {
      domain: 'mrg',
      leaseMode,
      direction,
      leaseStart,
      lockInEndDate,
      earliestExitDate,
      inLockIn,
      beforeEarliestExit,
      months,
      noticeDate: latestNoticeDate,
      effectiveNotice: latestNoticeDate,
      exitDate: validExitDate,
      requestedTarget,
      targetAdjusted,
      totalWaitDays
    };
  }

  function isLawReviewDue(todayIso, meta = LAW_META) {
    if (!parseISODate(todayIso) || !parseISODate(meta?.reviewDue)) return false;
    return todayIso > meta.reviewDue;
  }

  function buildFormalLetter(result, details = {}) {
    const clean = (v, fallback) => {
      const s = String(v ?? '').replace(/[\r\n\t]+/g, ' ').trim();
      return s || fallback;
    };
    const senderName = clean(details.senderName, '[Absender: Vor- und Nachname / Firma]');
    const senderAddr = clean(details.senderAddr, '[Straße, PLZ Ort]');
    const recipientName = clean(details.recipientName, '[Empfänger: Name / Hausverwaltung / Firma]');
    const recipientAddr = clean(details.recipientAddr, '[Straße, PLZ Ort]');
    const contractRef = clean(details.contractRef, '');
    const placeDate = clean(details.placeDate, `Wien, am ${formatATDate(result.noticeDate)}`);
    const exitStr = formatATDate(result.exitDate);
    const noticeStr = formatATDate(result.noticeDate);

    let subject;
    let bodyLines;
    let signName = senderName;

    if (result.domain === 'angg') {
      const isEmployer = result.role === 'employer';
      subject = isEmployer
        ? 'Kündigung des Dienstverhältnisses (Arbeitgeberkündigung)'
        : 'Kündigung des Dienstverhältnisses (Arbeitnehmerkündigung)';
      const ruleText = result.probation
        ? 'gemäß § 19 Abs. 2 AngG (Auflösung im Probemonat)'
        : isEmployer
          ? `gemäß § 20 Abs. ${result.termRule === '15th_or_month_end' ? '3' : '2'} AngG unter Einhaltung der gesetzlichen Kündigungsfrist`
          : 'gemäß § 20 Abs. 4 AngG unter Einhaltung der Kündigungsfrist zum Monatsletzten';
      bodyLines = [
        `Sehr geehrte Damen und Herren,`,
        ``,
        isEmployer
          ? `hiermit kündigen wir das bestehende Dienstverhältnis${contractRef ? ` (${contractRef})` : ''} ${ruleText} mit Wirkung zum ${exitStr}.`
          : `hiermit kündige ich mein bestehendes Dienstverhältnis${contractRef ? ` (${contractRef})` : ''} ${ruleText} mit Wirkung zum ${exitStr}.`,
        ``,
        `Das Kündigungsschreiben geht am ${noticeStr} zu. Bis zum Beendigungsdatum wird die ordnungsgemäße Übergabe sichergestellt.`,
        isEmployer
          ? `Bitte bestätigen Sie den Erhalt dieses Schreibens auf der beigefügten Kopie.`
          : `Ich ersuche um schriftliche Bestätigung des Erhalts sowie um zeitgerechte Ausstellung des Dienstzeugnisses und der Endabrechnung.`
      ];
    } else {
      const isFixed = result.leaseMode === 'fixed_mrg';
      const isAbgb = result.leaseMode === 'abgb';
      subject = isFixed
        ? 'Kündigung des Mietvertrages gemäß § 29 Abs. 2 MRG'
        : 'Kündigung des Mietvertrages';
      const ruleText = isFixed
        ? 'gemäß § 29 Abs. 2 MRG unter Einhaltung der dreimonatigen Kündigungsfrist zum Monatsletzten'
        : isAbgb
          ? 'gemäß § 1116 ABGB unter Einhaltung der einmonatigen Kündigungsfrist zum Monatsletzten'
          : 'unter Einhaltung der dreimonatigen Kündigungsfrist zum Monatsletzten';
      bodyLines = [
        `Sehr geehrte Damen und Herren,`,
        ``,
        `hiermit kündige ich das Mietverhältnis${contractRef ? ` für das Mietobjekt „${contractRef}“` : ' für die von mir gemietete Wohnung'} ${ruleText} mit Wirkung zum ${exitStr}.`,
        ``,
        `Die Kündigung erfolgt schriftlich (Zugang am ${noticeStr}). Ich bitte um schriftliche Eingangsbestätigung sowie um Terminvereinbarung für die Wohnungsübergabe und die Abrechnung der Kaution.`
      ];
    }

    return {
      senderName,
      senderAddr,
      recipientName,
      recipientAddr,
      contractRef,
      placeDate,
      subject,
      bodyLines,
      closing: 'Mit freundlichen Grüßen',
      signName,
      receiptNote: 'Eingang bestätigt am: _______________   Unterschrift: _______________'
    };
  }

  const api = {
    LAW_META,
    ANGG_TIERS,
    parseISODate,
    formatISOParts,
    toUTCms,
    fromUTCms,
    lastDayOfMonth,
    addDaysUTC,
    addMonthsClampedUTC,
    diffDaysUTC,
    formatATDate,
    completedYearsBetween,
    validJobDates,
    getAnggEmployerTier,
    nextAllowedTerminationDate,
    latestNoticeForTargetDate,
    computeAnggNotice,
    computeMrgNotice,
    isLawReviewDue,
    buildFormalLetter
  };

  if (typeof globalThis !== 'undefined') globalThis.AtKuendigungCalc = api;
  if (typeof module !== 'undefined') module.exports = api;
})();
