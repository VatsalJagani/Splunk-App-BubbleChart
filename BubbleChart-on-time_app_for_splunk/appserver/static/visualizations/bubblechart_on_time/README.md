# bubblechart_on_time

Source of the visualization. Splunk loads the built `visualization.js`.

- `src/visualization_source.js`: the Splunk visualization (Chart.js 4).
- `src/bubble_data.js`: turns search results into series and bubble sizes. No DOM, unit tested.
- `formatter.html`: the Format menu.
- `test/`: unit tests (`npm test`) and a headless browser check (`test/browser/check_render.py`).

```
npm ci
npm test
npm run build
```

Commit the rebuilt `visualization.js` with any change to `src/`. CI fails if it is out of date.
