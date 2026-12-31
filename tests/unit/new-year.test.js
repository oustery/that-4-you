import assert from 'node:assert/strict';
import test from 'node:test';
import { getNewYearCountdown, getNewYearTarget } from '../../src/data/newYear.js';

test('counts down to the next January 1 at local midnight', () => {
  const before = new Date(2026, 11, 31, 23, 59, 59);
  const countdown = getNewYearCountdown(before);
  assert.equal(countdown.year, 2027);
  assert.equal(countdown.celebrating, false);
  assert.equal(countdown.days, 0);
  assert.equal(countdown.hours, 0);
  assert.equal(countdown.minutes, 0);
  assert.equal(countdown.seconds, 1);
});

test('decomposes a multi-day remainder into days/hours/minutes/seconds', () => {
  const now = new Date(2026, 11, 30, 21, 58, 57);
  const countdown = getNewYearCountdown(now);
  assert.equal(countdown.year, 2027);
  assert.equal(countdown.days, 1);
  assert.equal(countdown.hours, 2);
  assert.equal(countdown.minutes, 1);
  assert.equal(countdown.seconds, 3);
});

test('celebrates during the first hour of January 1', () => {
  const countdown = getNewYearCountdown(new Date(2027, 0, 1, 0, 30, 0));
  assert.equal(countdown.year, 2027);
  assert.equal(countdown.celebrating, true);
  assert.deepEqual(
    [countdown.days, countdown.hours, countdown.minutes, countdown.seconds],
    [0, 0, 0, 0],
  );
});

test('after the first hour it counts down to the following year', () => {
  const countdown = getNewYearCountdown(new Date(2027, 0, 1, 1, 0, 0));
  assert.equal(countdown.year, 2028);
  assert.equal(countdown.celebrating, false);
  assert.equal(countdown.days, 364);
  assert.equal(countdown.hours, 23);
});

test('target is always local midnight on January 1', () => {
  const target = getNewYearTarget(new Date(2026, 5, 15, 12, 0, 0));
  assert.equal(target.getFullYear(), 2027);
  assert.equal(target.getMonth(), 0);
  assert.equal(target.getDate(), 1);
  assert.equal(target.getHours(), 0);
  assert.equal(target.getMinutes(), 0);
  assert.equal(target.getSeconds(), 0);
  assert.equal(target.getMilliseconds(), 0);
});
