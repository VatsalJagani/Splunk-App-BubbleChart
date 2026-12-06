/*
 * Bubble chart with time (or any category) on the X-axis.
 * Built with webpack into ../visualization.js as an AMD module for Splunk.
 */
import {
    Chart,
    LineController,
    LineElement,
    PointElement,
    CategoryScale,
    LinearScale,
    Legend,
    Tooltip
} from 'chart.js';

var SplunkVisualizationBase = require('api/SplunkVisualizationBase');
var vizUtils = require('api/SplunkVisualizationUtils');
var bubbleData = require('./bubble_data');

Chart.register(LineController, LineElement, PointElement, CategoryScale, LinearScale, Legend, Tooltip);

// Splunk's categorical palette, so colours stay the same between refreshes.
var PALETTE = [
    '#1e93c6', '#f2b827', '#d6563c', '#6a5c9e', '#31a35f',
    '#ed8440', '#3863a0', '#a2cc3e', '#cc5068', '#73427f'
];
var LEGEND_POSITIONS = ['bottom', 'top', 'right', 'left', 'none'];
var instanceCount = 0;

function withAlpha(hex, alpha) {
    var n = parseInt(hex.slice(1), 16);
    return 'rgba(' + ((n >> 16) & 255) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + alpha + ')';
}

function isDarkTheme() {
    try {
        return typeof vizUtils.getCurrentTheme === 'function' && vizUtils.getCurrentTheme() === 'dark';
    } catch (e) {
        return false;
    }
}

export default SplunkVisualizationBase.extend({

    initialize: function() {
        SplunkVisualizationBase.prototype.initialize.apply(this, arguments);
        instanceCount += 1;
        this.chart = null;
        this.el.classList.add('bubblechart-on-time');
        this.canvas = document.createElement('canvas');
        this.canvas.id = 'bubblechart-on-time-' + instanceCount;
        this.canvas.setAttribute('role', 'img');
        this.canvas.setAttribute('aria-label', 'Bubble chart');
        this.el.appendChild(this.canvas);
    },

    getInitialDataParams: function() {
        return {
            outputMode: SplunkVisualizationBase.ROW_MAJOR_OUTPUT_MODE,
            count: 10000
        };
    },

    _option: function(config, name, fallback) {
        var ns = this.getPropertyNamespaceInfo().propertyNamespace;
        var value = config[ns + name];
        return value === undefined || value === null || value === '' ? fallback : value;
    },

    formatData: function(data, config) {
        if (!data || !data.fields || data.fields.length === 0) {
            return data;
        }
        try {
            return bubbleData.buildChartData(data.fields, data.rows, {
                minRadius: this._option(config, 'minRadius', bubbleData.DEFAULT_MIN_RADIUS),
                maxRadius: this._option(config, 'maxRadius', bubbleData.DEFAULT_MAX_RADIUS)
            });
        } catch (e) {
            throw new SplunkVisualizationBase.VisualizationError(e.message);
        }
    },

    updateView: function(data, config) {
        if (!data || !data.datasets) {
            return;
        }
        var dark = isDarkTheme();
        var text = dark ? '#d6d9de' : '#3c444d';
        var grid = dark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.06)';
        var legend = this._option(config, 'legendPosition', 'bottom');
        if (LEGEND_POSITIONS.indexOf(legend) === -1) {
            legend = 'bottom';
        }
        var yLabel = this._option(config, 'yAxisLabel', 'No. of Devices');

        var datasets = data.datasets.map(function(series, i) {
            var color = PALETTE[i % PALETTE.length];
            return {
                label: series.label,
                data: series.data,
                pointRadius: series.radius,
                pointHoverRadius: series.radius.map(function(r) { return r === null ? null : r + 2; }),
                backgroundColor: withAlpha(color, 0.55),
                borderColor: color,
                borderWidth: 1,
                showLine: false
            };
        });

        if (this.chart) {
            this.chart.destroy();
        }
        this.chart = new Chart(this.canvas, {
            type: 'line',
            data: { labels: data.labels, datasets: datasets },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                animation: { duration: 300 },
                // Room so the biggest bubbles are not cut at the edges
                layout: { padding: Math.ceil(data.maxRadius) + 2 },
                interaction: { mode: 'index', intersect: false },
                color: text,
                plugins: {
                    legend: {
                        display: legend !== 'none',
                        position: legend === 'none' ? 'bottom' : legend,
                        labels: { color: text, usePointStyle: true }
                    },
                    tooltip: {
                        callbacks: {
                            label: function(item) {
                                return ' ' + item.dataset.label + ': ' + item.formattedValue;
                            }
                        }
                    }
                },
                scales: {
                    x: {
                        title: { display: true, text: data.xLabel, color: text },
                        offset: true,
                        ticks: { color: text, autoSkip: true, maxRotation: 0 },
                        grid: { color: grid }
                    },
                    y: {
                        grace: '5%',
                        title: { display: Boolean(yLabel), text: yLabel, color: text },
                        ticks: { color: text },
                        grid: { color: grid }
                    }
                }
            }
        });
    },

    reflow: function() {
        if (this.chart) {
            this.chart.resize();
        }
    },

    remove: function() {
        if (this.chart) {
            this.chart.destroy();
            this.chart = null;
        }
        return SplunkVisualizationBase.prototype.remove.apply(this, arguments);
    }
});
