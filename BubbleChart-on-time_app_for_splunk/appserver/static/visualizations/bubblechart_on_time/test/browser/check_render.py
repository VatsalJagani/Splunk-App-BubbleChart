"""Render the built visualization.js in headless Chromium and check it.

Usage: python check_render.py [screenshot_dir]
Needs: pip install playwright && python -m playwright install chromium
(or set CHROMIUM_PATH to an existing Chromium binary)
"""
import os
import pathlib
import sys

from playwright.sync_api import sync_playwright

HERE = pathlib.Path(__file__).resolve().parent
NS = "display.visualizations.custom.BubbleChart-on-time_app_for_splunk.bubblechart_on_time."

SCRIPT = """
([ns]) => {
  const fields = [{name: '_time'}, {name: 'web'}, {name: 'db'}, {name: '_span'}];
  const rows = [];
  for (let h = 0; h < 12; h++) {
    rows.push(['2027-01-01T' + String(h).padStart(2, '0') + ':00:00.000+05:30', String(10 + h * 7 % 40), String(5 + (h % 3)), '3600']);
  }
  const one = new window.BubbleViz(document.getElementById('one'));
  const two = new window.BubbleViz(document.getElementById('two'));
  const cfgOne = {};
  const cfgTwo = {};
  cfgTwo[ns + 'yAxisLabel'] = 'Requests';
  cfgTwo[ns + 'legendPosition'] = 'right';
  cfgTwo[ns + 'maxRadius'] = '12';
  const d1 = one.formatData({fields, rows}, cfgOne);
  const d2 = two.formatData({fields, rows}, cfgTwo);
  one.updateView(d1, cfgOne);
  one.updateView(d1, cfgOne);   // a refresh must replace, not stack, the chart
  two.updateView(d2, cfgTwo);
  let error = null;
  try { one.formatData({fields: [{name: '_time'}], rows: [['x']]}, {}); }
  catch (e) { error = e.message; }
  const canvases = Array.from(document.querySelectorAll('canvas'));
  return {
    canvasIds: canvases.map(c => c.id),
    canvasSizes: canvases.map(c => [c.clientWidth, c.clientHeight]),
    series: d1.datasets.map(d => d.label),
    firstLabel: d1.labels[0],
    yTitleTwo: two.chart.options.scales.y.title.text,
    yTitleOne: one.chart.options.scales.y.title.text,
    legendTwo: two.chart.options.plugins.legend.position,
    maxRadiusTwo: Math.max(...d2.datasets[0].radius),
    error,
  };
}
"""


def main():
    out_dir = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else None
    url = (HERE / "harness.html").as_uri()
    failures = []
    with sync_playwright() as p:
        browser = p.chromium.launch(executable_path=os.environ.get("CHROMIUM_PATH") or None)
        for theme in ("light", "dark"):
            page = browser.new_page(viewport={"width": 1000, "height": 760})
            errors = []
            page.on("pageerror", lambda e: errors.append(str(e)))
            page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
            page.goto(url + "?theme=" + theme)
            if theme == "dark":
                page.evaluate("document.body.classList.add('dark')")
            result = page.evaluate(SCRIPT, [NS])
            page.wait_for_timeout(500)
            chart_count = page.evaluate(
                "() => Array.from(document.querySelectorAll('canvas')).filter(c => c.getContext('2d') && c.width > 0).length"
            )
            print(theme, result, "drawn canvases:", chart_count)
            checks = {
                "two canvases with unique ids": len(set(result["canvasIds"])) == 2,
                "canvases fit their panels": all(100 < w <= 970 and 100 < h <= 340 for w, h in result["canvasSizes"]),
                "_span column skipped": result["series"] == ["web", "db"],
                "short time labels": result["firstLabel"] == "2027-01-01 00:00",
                "default y label": result["yTitleOne"] == "No. of Devices",
                "custom y label": result["yTitleTwo"] == "Requests",
                "custom legend position": result["legendTwo"] == "right",
                "custom max radius": result["maxRadiusTwo"] == 12,
                "clear error for one column": "at least two columns" in (result["error"] or ""),
                "no console errors": not errors,
            }
            for name, ok in checks.items():
                if not ok:
                    failures.append(f"{theme}: {name} {errors if name == 'no console errors' else ''}")
            if out_dir:
                out_dir.mkdir(parents=True, exist_ok=True)
                page.screenshot(path=str(out_dir / f"bubblechart-{theme}.png"), full_page=True)
            page.close()
        browser.close()
    if failures:
        print("FAILED:\n  " + "\n  ".join(failures))
        return 1
    print("All render checks passed.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
