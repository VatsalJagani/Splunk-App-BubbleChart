# Bubble chart on time

Bubble chart visualization for Splunk with time on the X-axis.

Run a search whose first column is the X-axis (usually `_time`) and whose other columns are numbers, then pick **Bubble chart on time** in the Visualization tab:

```
index=_internal | timechart span=1h count by sourcetype
```

Each column becomes a series. A bubble's height and size follow its value, scaled within that series. Columns that start with `_` are ignored.

Format options: Y-axis title, smallest and largest bubble size, and legend position. Formatting settings are listed in `README/savedsearches.conf.spec`.

Version 1.1.0 · Author: Vatsal Jagani
