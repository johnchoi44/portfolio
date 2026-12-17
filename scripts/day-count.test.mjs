import assert from 'node:assert/strict';
import test from 'node:test';
import { summarize, todayIso } from '../src/admin/lib/dayCount.js';

const p = (start_date, end_date = null) => ({ start_date, end_date });

test('the start day counts as day 1', () => {
    const s = summarize([p('2030-01-01')], 10, '2030-01-01');
    assert.deepEqual(s, { used: 1, left: 9, limitDate: '2030-01-10', running: true });
});

test('counts weekends, leap days and daylight-saving changes as single days', () => {
    assert.equal(summarize([p('2028-02-28')], 90, '2028-03-01').used, 3);
    assert.equal(summarize([p('2030-03-01')], 90, '2030-03-31').used, 31);
});

test('a closed period stops counting and a later one resumes', () => {
    const periods = [p('2030-01-01', '2030-01-05'), p('2030-02-01')];
    assert.deepEqual(summarize(periods, 10, '2030-01-20'), { used: 5, left: 5, limitDate: '2030-02-05', running: false });
    assert.equal(summarize(periods, 10, '2030-02-02').used, 7);
});

test('overlapping and duplicate periods never count a day twice', () => {
    const periods = [p('2030-01-03', '2030-01-08'), p('2030-01-01', '2030-01-05'), p('2030-01-01', '2030-01-05')];
    assert.equal(summarize(periods, 10, '2030-01-31').used, 8);
});

test('future periods are not used yet', () => {
    assert.deepEqual(summarize([p('2030-05-01')], 10, '2030-04-30'), { used: 0, left: 10, limitDate: '2030-05-10', running: false });
});

test('no limit date when the periods end before the limit', () => {
    assert.equal(summarize([p('2030-01-01', '2030-01-05')], 10, '2030-03-01').limitDate, null);
    assert.equal(summarize([], 10, '2030-03-01').limitDate, null);
});

test('left goes negative past the limit', () => {
    assert.equal(summarize([p('2030-01-01')], 10, '2030-01-12').left, -2);
});

test('today uses the local calendar', () => {
    assert.equal(todayIso(new Date(2030, 0, 5, 23, 59)), '2030-01-05');
});
