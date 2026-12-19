/* Pure domain calculation rules mirroring SMS-SQL_97010932.sql functions & triggers. */
(function (root) {
  'use strict';

  var ATTENDANCE_WEIGHTS = {
    P: 1.0,
    L: 1.0,
    OD: 1.0,
    H: 0.5,
    A: 0.0,
    E: null, // Excused: excluded from denominator
  };

  /**
   * Mirrors attendance.fn_student_attendance_pct.
   * Marks: array of codes ('P' | 'A' | 'L' | 'E' | 'H' | 'OD')
   * Returns percentage 0..100 rounded to 1 decimal, or null when no counted sessions.
   */
  function calcAttendancePct(marks) {
    if (!Array.isArray(marks) || marks.length === 0) return null;
    var numerator = 0;
    var denominator = 0;
    for (var i = 0; i < marks.length; i++) {
      var code = String(marks[i] || '').toUpperCase();
      if (!Object.prototype.hasOwnProperty.call(ATTENDANCE_WEIGHTS, code)) continue;
      var w = ATTENDANCE_WEIGHTS[code];
      if (w === null) continue;
      denominator += 1;
      numerator += w;
    }
    if (denominator === 0) return null;
    return Math.round((numerator / denominator) * 1000) / 10;
  }

  /**
   * Mirrors attendance.fn_low_attendance_students (default threshold 75%).
   */
  function isLowAttendance(pct, threshold) {
    var limit = typeof threshold === 'number' ? threshold : 75;
    if (pct === null || typeof pct !== 'number' || Number.isNaN(pct)) return false;
    return pct < limit;
  }

  var DEFAULT_GRADE_BANDS = [
    { min: 93, max: 100, letter: 'A', point: 4.0, status: 'pass' },
    { min: 90, max: 92.99, letter: 'A-', point: 3.7, status: 'pass' },
    { min: 87, max: 89.99, letter: 'B+', point: 3.3, status: 'pass' },
    { min: 83, max: 86.99, letter: 'B', point: 3.0, status: 'pass' },
    { min: 80, max: 82.99, letter: 'B-', point: 2.7, status: 'pass' },
    { min: 77, max: 79.99, letter: 'C+', point: 2.3, status: 'pass' },
    { min: 73, max: 76.99, letter: 'C', point: 2.0, status: 'pass' },
    { min: 70, max: 72.99, letter: 'C-', point: 1.7, status: 'pass' },
    { min: 60, max: 69.99, letter: 'D', point: 1.0, status: 'pass' },
    { min: 0, max: 59.99, letter: 'F', point: 0.0, status: 'fail' },
  ];

  /**
   * Mirrors exam.fn_grade_band.
   */
  function resolveGradeBand(percentage, bands) {
    var list = Array.isArray(bands) && bands.length > 0 ? bands : DEFAULT_GRADE_BANDS;
    var pct = Number(percentage);
    if (Number.isNaN(pct)) return null;
    var clamped = Math.max(0, Math.min(100, pct));
    for (var i = 0; i < list.length; i++) {
      var b = list[i];
      if (clamped >= b.min && clamped <= b.max) {
        return { letter: b.letter, point: b.point, status: b.status };
      }
    }
    return { letter: 'F', point: 0.0, status: 'fail' };
  }

  /**
   * Mirrors exam.fn_weighted_percentage.
   * items: [{ score, maxScore, weight }]
   */
  function calcWeightedPercentage(items) {
    if (!Array.isArray(items) || items.length === 0) return null;
    var totalWeight = 0;
    var weightedSum = 0;
    for (var i = 0; i < items.length; i++) {
      var it = items[i];
      if (!it || !(it.maxScore > 0) || !(it.weight > 0)) continue;
      var scorePct = (Math.max(0, Number(it.score)) / Number(it.maxScore)) * 100;
      weightedSum += scorePct * Number(it.weight);
      totalWeight += Number(it.weight);
    }
    if (totalWeight <= 0) return null;
    return Math.round((weightedSum / totalWeight) * 10) / 10;
  }

  /**
   * Mirrors exam.tg_assessment_weight_total (must not exceed 100%).
   */
  function validateAssessmentWeights(weights) {
    if (!Array.isArray(weights)) return { valid: false, total: 0, reason: 'Invalid weights list' };
    var total = 0;
    for (var i = 0; i < weights.length; i++) {
      var w = Number(weights[i]);
      if (Number.isNaN(w) || w < 0) return { valid: false, total: total, reason: 'Weights must be non-negative' };
      total += w;
    }
    total = Math.round(total * 100) / 100;
    if (total > 100) {
      return { valid: false, total: total, reason: 'Assessment weights sum to ' + total + '% (exceeds 100% cap)' };
    }
    return { valid: true, total: total, reason: null };
  }

  /**
   * Mirrors exam.fn_term_gpa (credit-weighted GPA).
   * results: [{ credits, gradePoint, status }]
   */
  function calcTermGpa(results) {
    if (!Array.isArray(results) || results.length === 0) return null;
    var totalCredits = 0;
    var qualityPoints = 0;
    for (var i = 0; i < results.length; i++) {
      var r = results[i];
      if (!r || r.status === 'withheld' || r.status === 'incomplete') continue;
      var credits = Number(r.credits);
      var gp = Number(r.gradePoint);
      if (Number.isNaN(credits) || credits <= 0 || Number.isNaN(gp)) continue;
      totalCredits += credits;
      qualityPoints += credits * gp;
    }
    if (totalCredits <= 0) return null;
    return Math.round((qualityPoints / totalCredits) * 100) / 100;
  }

  /**
   * Mirrors exam.fn_student_cgpa / partner.fn_student_cgpa across all published results.
   */
  function calcCgpa(allTermResults) {
    return calcTermGpa(allTermResults);
  }

  /**
   * Mirrors finance.fn_invoice_status.
   * invoice: { status, totalAmount, paidAmount, dueOn }
   */
  function deriveInvoiceStatus(invoice, asOfDate) {
    if (!invoice) return 'draft';
    var base = String(invoice.status || '').toLowerCase();
    if (base === 'draft' || base === 'cancelled') return base;
    var total = Math.max(0, Number(invoice.totalAmount || 0));
    var paid = Math.max(0, Number(invoice.paidAmount || 0));
    if (paid >= total && total > 0) return 'paid';
    if (paid > 0) return 'partially_paid';
    var today = asOfDate || new Date().toISOString().slice(0, 10);
    if (invoice.dueOn && String(invoice.dueOn) < String(today)) return 'overdue';
    return 'issued';
  }

  /**
   * Mirrors library.fn_loan_fine: max(returned - due, 0) * finePerDay.
   */
  function calcLibraryFine(dueOn, returnedOn, finePerDay) {
    if (!dueOn) return 0;
    var dueMs = Date.parse(String(dueOn) + 'T00:00:00Z');
    var retStr = returnedOn || new Date().toISOString().slice(0, 10);
    var retMs = Date.parse(String(retStr) + 'T00:00:00Z');
    if (Number.isNaN(dueMs) || Number.isNaN(retMs)) return 0;
    var daysLate = Math.max(0, Math.floor((retMs - dueMs) / 86400000));
    var rate = typeof finePerDay === 'number' && finePerDay >= 0 ? finePerDay : 0.5;
    return Math.round(daysLate * rate * 100) / 100;
  }

  /**
   * Mirrors canteen.tg_canteen_order_validate allergen guard:
   * - 'anaphylaxis' => HARD BLOCK (cannot be overridden)
   * - 'severe' | 'moderate' | 'mild' => WARNING (requires explicit override)
   */
  function checkAllergenConflict(itemAllergens, personAllergens) {
    var conflicts = [];
    var blocked = false;
    var requiresOverride = false;
    var itemList = Array.isArray(itemAllergens) ? itemAllergens : [];
    var personList = Array.isArray(personAllergens) ? personAllergens : [];
    for (var i = 0; i < itemList.length; i++) {
      var code = String(itemList[i]).toLowerCase();
      for (var j = 0; j < personList.length; j++) {
        var pa = personList[j];
        if (!pa || String(pa.allergen).toLowerCase() !== code) continue;
        var sev = String(pa.severity || 'mild').toLowerCase();
        conflicts.push({ allergen: pa.allergen, severity: sev, notes: pa.notes || '' });
        if (sev === 'anaphylaxis') {
          blocked = true;
        } else {
          requiresOverride = true;
        }
      }
    }
    return {
      safe: conflicts.length === 0,
      blocked: blocked,
      requiresOverride: !blocked && requiresOverride,
      conflicts: conflicts,
    };
  }

  /**
   * Mirrors canteen.tg_wallet_guard_balance & daily spend cap.
   */
  function validateWalletDebit(wallet, amount) {
    var amt = Number(amount);
    if (!wallet) return { ok: false, reason: 'Wallet account not found.' };
    if (String(wallet.status || '').toLowerCase() !== 'active') {
      return { ok: false, reason: 'Wallet is ' + wallet.status + '. Contact campus finance.' };
    }
    if (Number.isNaN(amt) || amt <= 0) return { ok: false, reason: 'Order amount must be greater than zero.' };
    var balance = Number(wallet.balance || 0);
    if (amt > balance) {
      return { ok: false, reason: 'Insufficient wallet balance ($' + balance.toFixed(2) + ' available).' };
    }
    var spentToday = Number(wallet.spentToday || 0);
    var dailyLimit = typeof wallet.dailyLimit === 'number' ? wallet.dailyLimit : null;
    if (dailyLimit !== null && spentToday + amt > dailyLimit) {
      return {
        ok: false,
        reason: 'Exceeds daily limit of $' + dailyLimit.toFixed(2) + ' ($' + (dailyLimit - spentToday).toFixed(2) + ' remaining).',
      };
    }
    return { ok: true, newBalance: Math.round((balance - amt) * 100) / 100, reason: null };
  }

  /**
   * Mirrors health.health_checkup BMI generated column.
   */
  function calcBmi(weightKg, heightCm) {
    var w = Number(weightKg);
    var h = Number(heightCm) / 100;
    if (!(w > 0) || !(h > 0)) return null;
    return Math.round((w / (h * h)) * 10) / 10;
  }

  var api = {
    ATTENDANCE_WEIGHTS: ATTENDANCE_WEIGHTS,
    DEFAULT_GRADE_BANDS: DEFAULT_GRADE_BANDS,
    calcAttendancePct: calcAttendancePct,
    isLowAttendance: isLowAttendance,
    resolveGradeBand: resolveGradeBand,
    calcWeightedPercentage: calcWeightedPercentage,
    validateAssessmentWeights: validateAssessmentWeights,
    calcTermGpa: calcTermGpa,
    calcCgpa: calcCgpa,
    deriveInvoiceStatus: deriveInvoiceStatus,
    calcLibraryFine: calcLibraryFine,
    checkAllergenConflict: checkAllergenConflict,
    validateWalletDebit: validateWalletDebit,
    calcBmi: calcBmi,
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
  if (root) {
    root.SchoolRules = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);
