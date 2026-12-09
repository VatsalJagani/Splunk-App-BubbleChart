'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const bd = require('../src/bubble_data');

const fields = [{ name: '_time' }, { name: 'web' }, { name: 'db' }];
const rows = [
    ['2027-01-01T00:00:00.000+05:30', '10', '4'],
    ['2027-01-01T01:00:00.000+05:30', '20', '4'],
    ['2027-01-01T02:00:00.000+05:30', '30', '4']
];

test('first column is the X-axis and each other column is a series', () => {
    const out = bd.buildChartData(fields, rows);
    assert.equal(out.xLabel, '_time');
    assert.deepEqual(out.labels, ['2027-01-01 00:00', '2027-01-01 01:00', '2027-01-01 02:00']);
    assert.deepEqual(out.datasets.map(d => d.label), ['web', 'db']);
    assert.deepEqual(out.datasets[0].data, [10, 20, 30]);
});

test('field names work as plain strings too', () => {
    const out = bd.buildChartData(['day', 'count'], [['Mon', 1]]);
    assert.equal(out.xLabel, 'day');
    assert.equal(out.datasets[0].label, 'count');
});

test('radius runs from min to max within each series', () => {
    const out = bd.buildChartData(fields, rows);
    assert.deepEqual(out.datasets[0].radius, [5, 15, 25]);
});

test('a flat series gets the middle radius, not NaN', () => {
    const out = bd.buildChartData(fields, rows);
    assert.deepEqual(out.datasets[1].radius, [15, 15, 15]);
});

test('empty and non-numeric values become gaps', () => {
    const out = bd.buildChartData(['t', 'v'], [['a', '5'], ['b', null], ['c', 'n/a'], ['d', '15']]);
    assert.deepEqual(out.datasets[0].data, [5, null, null, 15]);
    assert.deepEqual(out.datasets[0].radius, [5, null, null, 25]);
});

test('a series with no numbers has no bubbles', () => {
    const out = bd.buildChartData(['t', 'v'], [['a', ''], ['b', 'x']]);
    assert.deepEqual(out.datasets[0].radius, [null, null]);
});

test('Splunk internal columns like _span are skipped', () => {
    const out = bd.buildChartData(['_time', 'count', '_span'], [['a', 1, 3600]]);
    assert.deepEqual(out.datasets.map(d => d.label), ['count']);
});

test('custom radius range is used, swapped if reversed and clamped', () => {
    assert.deepEqual(bd.radiusRange('2', '40'), { min: 2, max: 40 });
    assert.deepEqual(bd.radiusRange('40', '2'), { min: 2, max: 40 });
    assert.deepEqual(bd.radiusRange('-5', '900'), { min: 1, max: 100 });
    assert.deepEqual(bd.radiusRange('abc', undefined), { min: 5, max: 25 });
    const out = bd.buildChartData(fields, rows, { minRadius: 2, maxRadius: 10 });
    assert.deepEqual(out.datasets[0].radius, [2, 6, 10]);
});

test('too few columns gives a clear error', () => {
    assert.throws(() => bd.buildChartData(['_time'], [['a']]), /at least two columns/);
    assert.throws(() => bd.buildChartData(['_time', '_span'], [['a', 1]]), /no columns to plot/);
});

test('no rows still builds empty series', () => {
    const out = bd.buildChartData(fields, []);
    assert.deepEqual(out.labels, []);
    assert.deepEqual(out.datasets[0].radius, []);
});

test('ISO timestamps are shortened, other labels kept', () => {
    assert.equal(bd.formatLabel('2027-03-04T09:15:00.000+05:30'), '2027-03-04 09:15');
    assert.equal(bd.formatLabel('2027-03-04T09:15:42.000Z'), '2027-03-04 09:15:42');
    assert.equal(bd.formatLabel('2027-03-04T09:15:00-0700'), '2027-03-04 09:15');
    assert.equal(bd.formatLabel('web-01'), 'web-01');
    assert.equal(bd.formatLabel('2027-03-04'), '2027-03-04');
    assert.equal(bd.formatLabel(42), 42);
});
