// Запуск: node destiny-twin/tests/numerology.test.js
'use strict';
var assert = require('assert');
var N = require('../app/numerology.js');

var passed = 0;
function test(name, fn) { fn(); passed++; console.log('  ✓ ' + name); }

console.log('Нумерологический движок');

test('reduce: сведение и мастер-числа', function () {
  assert.strictEqual(N.reduce(1990), 1);
  assert.strictEqual(N.reduce(29, true), 11);
  assert.strictEqual(N.reduce(29, false), 2);
  assert.strictEqual(N.reduce(22, true), 22);
  assert.strictEqual(N.reduce(7), 7);
});

test('parseDate: проверка корректности', function () {
  assert.deepStrictEqual(N.parseDate('1990-07-15'), { d: 15, m: 7, y: 1990 });
  assert.strictEqual(N.parseDate('1990-02-30'), null);
  assert.strictEqual(N.parseDate('15.07.1990'), null);
  assert.strictEqual(N.parseDate('1850-01-01'), null);
});

var b = N.parseDate('1990-07-15');

test('Число жизненного пути 15.07.1990 = 5', function () {
  assert.strictEqual(N.lifePath(b), 5);
});

test('Сумма с мастер-числами сводится: 29.11.1985 -> 9', function () {
  // 29 -> 11, 11 -> 11, 1985 -> 23 -> 5; 11+11+5 = 27 -> 9
  assert.strictEqual(N.lifePath(N.parseDate('1985-11-29')), 9);
});

test('Месяц 11 участвует как мастер-число: 04.11.1990 -> 7, 11.11.1999 -> 5', function () {
  assert.strictEqual(N.lifePath(N.parseDate('1990-11-04')), 7);
  assert.strictEqual(N.lifePath(N.parseDate('1999-11-11')), 5);
});

test('Мастер-число 22: 1975-11-05 -> 5+11+22=38->11', function () {
  // 1975 -> 22 (master); 5 + 11 + 22 = 38 -> 11
  assert.strictEqual(N.lifePath(N.parseDate('1975-11-05')), 11);
});

test('Число рождения 15 -> 6, 29 -> 11', function () {
  assert.strictEqual(N.birthNumber(b), 6);
  assert.strictEqual(N.birthNumber(N.parseDate('1990-01-29')), 11);
});

test('Личный год/месяц/день на 09.12.2026', function () {
  assert.strictEqual(N.personalYear(b, 2026), 5);
  assert.strictEqual(N.personalMonth(b, 2026, 12), 8);
  assert.strictEqual(N.personalDay(b, 2026, 12, 9), 8);
});

test('Пиннаклы 15.07.1990', function () {
  var p = N.pinnacles(b);
  assert.deepStrictEqual(p.map(function (x) { return x.number; }), [4, 7, 11, 8]);
  assert.deepStrictEqual([p[0].toAge, p[1].fromAge, p[2].fromAge, p[3].fromAge], [31, 32, 41, 50]);
  assert.strictEqual(p[3].toAge, null);
});

test('Испытания 15.07.1990', function () {
  assert.deepStrictEqual(N.challenges(b).map(function (x) { return x.number; }), [1, 5, 4, 6]);
});

test('Психоматрица 15.07.1990 (классика)', function () {
  var pm = N.psychomatrix(b);
  assert.deepStrictEqual(pm.workingNumbers, [32, 5, 30, 3]);
  assert.deepStrictEqual(pm.counts, { 1: 2, 2: 1, 3: 3, 4: 0, 5: 2, 6: 0, 7: 1, 8: 0, 9: 2 });
  assert.strictEqual(pm.method, 'classic');
});

test('Психоматрица 03.05.2004 (после 2000)', function () {
  var pm = N.psychomatrix(N.parseDate('2004-05-03'));
  assert.deepStrictEqual(pm.workingNumbers, [14, 5, 33, 6]);
  assert.strictEqual(pm.method, 'post2000');
});

test('Ведическая: мулянк 6, бхагьянк 5', function () {
  assert.deepStrictEqual(N.vedic(b), { psychic: 6, destiny: 5 });
});

test('Профиль: возраст и текущий пиннакл', function () {
  var pr = N.profile('1990-07-15', new Date(2026, 11, 9));
  assert.strictEqual(pr.age, 36);
  assert.strictEqual(pr.currentPinnacle, 2);
  assert.strictEqual(N.profile('bad'), null);
});

console.log('\nПройдено: ' + passed);
