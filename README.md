# Bubble chart on time for Splunk

A Splunk visualization that draws bubbles over time. Splunk's built-in bubble chart can't put time on the X-axis; this one can.

![Two bubble charts with time on the X-axis](docs/screenshot.png)

## ARCHIVAL NOTE

Given that Splunk is starting to deprioritize and start to deprecate Simple XML dashboards and start to migrate towards Dashboard Studio and Dashboard Studio also supports custom visualization of its own. So in future we can build a custom Viz for Bubble Chart over timechart for Dashboard Studio in a separate Repo if required. For that work we can even use [Splunk Skill - Custom Visualization Builder Skill](https://splunkbase.splunk.com/skill/custom-visualization-builder) to build that Viz faster with AI.


## Use it

1. Install the app from the `.tar.gz` package (Apps > Manage Apps > Install app from file).
2. Run a search whose first column is the X-axis and the rest are numbers, for example:

   ```
   index=_internal | timechart span=1h count by sourcetype
   ```

3. In the Visualization tab pick **Bubble chart on time**.

Each column becomes a series. A bubble's height and size both follow its value, scaled within that series. Splunk columns that start with `_` (such as `_span`) are ignored.

## Format options

| Option | Default |
| --- | --- |
| Y-axis title | No. of Devices |
| Smallest / largest bubble | 5 px / 25 px |
| Legend position | Bottom (or top, right, left, hidden) |

The chart follows Splunk's light or dark theme, and several charts can sit on one dashboard.

## Develop

```
cd BubbleChart-on-time_app_for_splunk/appserver/static/visualizations/bubblechart_on_time
npm ci
npm test          # unit tests for the data logic
npm run build     # writes visualization.js
python test/browser/check_render.py /tmp/shots   # headless render check (needs Playwright)
```

Package the app with `scripts/package.sh`. CI runs the tests, the render check and Splunk AppInspect on every pull request.

Built with [Chart.js](https://www.chartjs.org/) 4.
