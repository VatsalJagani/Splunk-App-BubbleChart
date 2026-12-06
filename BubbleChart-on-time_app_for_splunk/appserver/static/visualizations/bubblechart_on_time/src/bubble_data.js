'use strict';

// Pure data helpers for the bubble chart. No DOM, no Splunk, no Chart.js,
// so they run under `node --test`.

var DEFAULT_MIN_RADIUS = 5;
var DEFAULT_MAX_RADIUS = 25;
var RADIUS_LIMIT = 100;

function fieldName(field) {
    if (field && typeof field === 'object') {
        return String(field.name);
    }
    return String(field);
}

function toNumber(value) {
    if (value === null || value === undefined || value === '') {
        return null;
    }
    var n = Number(value);
    return isFinite(n) ? n : null;
}

function toRadius(value, fallback) {
    var n = toNumber(value);
    if (n === null) {
        return fallback;
    }
    return Math.min(Math.max(n, 1), RADIUS_LIMIT);
}

// Splunk sends _time as ISO 8601, e.g. 2027-01-01T05:00:00.000+05:30, already
// in the user's time zone. Show it as 2027-01-01 05:00 (seconds kept only
// when they are not zero). Anything else is returned unchanged.
var ISO_TIME = /^(\d{4}-\d{2}-\d{2})T(\d{2}:\d{2})(?::(\d{2}))?(?:\.\d+)?(?:Z|[+-]\d{2}:?\d{2})?$/;

function formatLabel(value) {
    if (typeof value !== 'string') {
        return value;
    }
    var m = ISO_TIME.exec(value);
    if (!m) {
        return value;
    }
    var label = m[1] + ' ' + m[2];
    if (m[3] && m[3] !== '00') {
        label += ':' + m[3];
    }
    return label;
}

// Returns {min, max} radius in pixels, always 1..100 and min <= max.
function radiusRange(minValue, maxValue) {
    var min = toRadius(minValue, DEFAULT_MIN_RADIUS);
    var max = toRadius(maxValue, DEFAULT_MAX_RADIUS);
    if (min > max) {
        var t = min;
        min = max;
        max = t;
    }
    return { min: min, max: max };
}

// Maps each value of one series to a bubble radius. Empty values stay null.
// When every value is the same, all bubbles get the middle size.
function normalizeRadii(values, range) {
    var numbers = values.filter(function(v) { return v !== null; });
    if (numbers.length === 0) {
        return values.map(function() { return null; });
    }
    var lo = Math.min.apply(Math, numbers);
    var hi = Math.max.apply(Math, numbers);
    var span = hi - lo;
    return values.map(function(v) {
        if (v === null) {
            return null;
        }
        if (span === 0) {
            return (range.min + range.max) / 2;
        }
        return ((v - lo) / span) * (range.max - range.min) + range.min;
    });
}

// fields: search result fields (strings or {name}); rows: row-major values.
// The first column is the X-axis (usually _time); every other column that
// does not start with "_" becomes one series.
function buildChartData(fields, rows, options) {
    options = options || {};
    fields = fields || [];
    rows = rows || [];
    if (fields.length < 2) {
        throw new Error('Bubble chart needs at least two columns: the X-axis (for example _time) and one numeric column.');
    }
    var range = radiusRange(options.minRadius, options.maxRadius);
    var names = fields.map(fieldName);
    var labels = rows.map(function(row) { return formatLabel(row[0]); });

    var datasets = [];
    for (var col = 1; col < names.length; col++) {
        if (names[col].charAt(0) === '_') {
            continue; // Splunk internal columns such as _span
        }
        var values = rows.map(function(row) { return toNumber(row[col]); });
        datasets.push({
            label: names[col],
            data: values,
            radius: normalizeRadii(values, range)
        });
    }
    if (datasets.length === 0) {
        throw new Error('Bubble chart found no columns to plot after the X-axis.');
    }
    return { xLabel: names[0], labels: labels, datasets: datasets, maxRadius: range.max };
}

module.exports = {
    DEFAULT_MIN_RADIUS: DEFAULT_MIN_RADIUS,
    DEFAULT_MAX_RADIUS: DEFAULT_MAX_RADIUS,
    buildChartData: buildChartData,
    formatLabel: formatLabel,
    normalizeRadii: normalizeRadii,
    radiusRange: radiusRange,
    toNumber: toNumber
};
