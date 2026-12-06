const path = require('path');
const TerserPlugin = require('terser-webpack-plugin');

module.exports = {
    entry: './src/visualization_source.js',
    output: {
        path: __dirname,
        filename: 'visualization.js',
        // Splunk loads visualization.js with RequireJS and expects the
        // module's value to be the visualization class.
        library: { type: 'amd', export: 'default' }
    },
    // Provided by Splunk at runtime
    externals: [
        'api/SplunkVisualizationBase',
        'api/SplunkVisualizationUtils'
    ],
    optimization: {
        minimizer: [new TerserPlugin({ extractComments: false })]
    },
    devtool: false,
    performance: { hints: false }
};
