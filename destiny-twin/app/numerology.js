/*
 * COSMOLIS — нумерологический движок (MVP).
 * Чистые функции без побочных эффектов. Работает в браузере (window.Numerology)
 * и в Node.js (module.exports) — так его можно покрыть тестами.
 *
 * ВАЖНО: все результаты — символические. Движок ничего не утверждает
 * о здоровье, деньгах, интеллекте, отношениях или будущих событиях.
 */
(function (root) {
  'use strict';

  var MASTER = [11, 22, 33];

  function sumDigits(n) {
    return String(Math.abs(n)).split('').reduce(function (s, c) { return s + Number(c); }, 0);
  }

  /** Сводит число к 1–9. Если keepMaster, мастер-числа 11/22/33 не сводятся. */
  function reduce(n, keepMaster) {
    n = Math.abs(n);
    while (n > 9) {
      if (keepMaster && MASTER.indexOf(n) !== -1) return n;
      n = sumDigits(n);
    }
    return n;
  }

  /** Мастер-число -> базовая цифра (11->2, 22->4, 33->6). */
  function base(n) { return reduce(n, false); }

  /** Разбор и проверка даты "YYYY-MM-DD". Возвращает {d,m,y} или null. */
  function parseDate(iso) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso || ''));
    if (!m) return null;
    var y = +m[1], mo = +m[2], d = +m[3];
    var dt = new Date(Date.UTC(y, mo - 1, d));
    if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== mo - 1 || dt.getUTCDate() !== d) return null;
    if (y < 1900 || y > 2100) return null;
    return { d: d, m: mo, y: y };
  }

  /** Число жизненного пути: день, месяц и год сводятся по отдельности, затем сумма. */
  function lifePath(b) {
    return reduce(reduce(b.d, true) + reduce(b.m, true) + reduce(b.y, true), true);
  }

  /** Число рождения (дня рождения). */
  function birthNumber(b) { return reduce(b.d, true); }

  /** Личный год для календарного года year (1–9). */
  function personalYear(b, year) {
    return reduce(reduce(b.d) + reduce(b.m) + reduce(year), false);
  }

  /** Личный месяц (1–9). month: 1–12. */
  function personalMonth(b, year, month) {
    return reduce(personalYear(b, year) + reduce(month), false);
  }

  /** Личный день (1–9). */
  function personalDay(b, year, month, day) {
    return reduce(personalMonth(b, year, month) + reduce(day), false);
  }

  /** Четыре пиннакла (вершины) с возрастными границами. */
  function pinnacles(b) {
    var M = reduce(b.m), D = reduce(b.d), Y = reduce(b.y);
    var p1 = reduce(M + D, true);
    var p2 = reduce(D + Y, true);
    var p3 = reduce(base(p1) + base(p2), true);
    var p4 = reduce(M + Y, true);
    var end1 = 36 - base(lifePath(b));
    return [
      { index: 1, number: p1, fromAge: 0, toAge: end1 },
      { index: 2, number: p2, fromAge: end1 + 1, toAge: end1 + 9 },
      { index: 3, number: p3, fromAge: end1 + 10, toAge: end1 + 18 },
      { index: 4, number: p4, fromAge: end1 + 19, toAge: null }
    ];
  }

  /** Четыре числа испытаний (0–8). Периоды совпадают с пиннаклами. */
  function challenges(b) {
    var M = reduce(b.m), D = reduce(b.d), Y = reduce(b.y);
    var c1 = Math.abs(M - D), c2 = Math.abs(D - Y);
    return [
      { index: 1, number: c1 },
      { index: 2, number: c2 },
      { index: 3, number: Math.abs(c1 - c2) },
      { index: 4, number: Math.abs(M - Y) }
    ];
  }

  /**
   * Психоматрица Пифагора (квадрат Пифагора).
   * 1-е рабочее число — сумма всех цифр даты;
   * 2-е — сумма цифр 1-го;
   * 3-е — для лет до 2000: 1-е минус удвоенная первая ненулевая цифра дня;
   *        для лет с 2000: 1-е плюс 19;
   * 4-е — сумма цифр 3-го.
   * Затем считается, сколько раз каждая цифра 1–9 встречается в дате и рабочих числах.
   */
  function psychomatrix(b) {
    var dd = (b.d < 10 ? '0' : '') + b.d;
    var mm = (b.m < 10 ? '0' : '') + b.m;
    var dateDigits = dd + mm + String(b.y);
    var w1 = sumDigits(Number(dateDigits));
    var w2 = sumDigits(w1);
    var w3;
    if (b.y < 2000) {
      var firstDayDigit = Number(String(b.d).charAt(0));
      w3 = Math.abs(w1 - 2 * firstDayDigit);
    } else {
      w3 = w1 + 19;
    }
    var w4 = sumDigits(w3);
    var all = dateDigits + String(w1) + String(w2) + String(w3) + String(w4);
    var counts = {};
    for (var i = 1; i <= 9; i++) counts[i] = 0;
    all.split('').forEach(function (c) { var n = Number(c); if (n > 0) counts[n]++; });
    return { workingNumbers: [w1, w2, w3, w4], counts: counts, method: b.y < 2000 ? 'classic' : 'post2000' };
  }

  /** Ведическая нумерология (опционально): число души (мулянк) и число судьбы (бхагьянк). */
  function vedic(b) {
    var digits = String(b.d) + String(b.m) + String(b.y);
    return {
      psychic: reduce(b.d, false),
      destiny: reduce(digits.split('').reduce(function (s, c) { return s + Number(c); }, 0), false)
    };
  }

  /** Возраст на дату today ({y,m,d}). */
  function ageOn(b, today) {
    var age = today.y - b.y;
    if (today.m < b.m || (today.m === b.m && today.d < b.d)) age--;
    return age;
  }

  /** Полный символический профиль. today — объект Date (по умолчанию — сейчас). */
  function profile(iso, today) {
    var b = parseDate(iso);
    if (!b) return null;
    today = today || new Date();
    var t = { y: today.getFullYear(), m: today.getMonth() + 1, d: today.getDate() };
    var age = ageOn(b, t);
    var pins = pinnacles(b);
    var current = pins.filter(function (p) { return age >= p.fromAge && (p.toAge === null || age <= p.toAge); })[0] || pins[0];
    return {
      birth: b,
      age: age,
      lifePath: lifePath(b),
      birthNumber: birthNumber(b),
      personalYear: personalYear(b, t.y),
      personalMonth: personalMonth(b, t.y, t.m),
      personalDay: personalDay(b, t.y, t.m, t.d),
      pinnacles: pins,
      currentPinnacle: current.index,
      challenges: challenges(b),
      psychomatrix: psychomatrix(b),
      vedic: vedic(b)
    };
  }

  var api = {
    sumDigits: sumDigits, reduce: reduce, parseDate: parseDate,
    lifePath: lifePath, birthNumber: birthNumber,
    personalYear: personalYear, personalMonth: personalMonth, personalDay: personalDay,
    pinnacles: pinnacles, challenges: challenges, psychomatrix: psychomatrix,
    vedic: vedic, ageOn: ageOn, profile: profile
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Numerology = api;
})(this);
