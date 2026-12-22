(function () {
  const SVG_NS = "http://www.w3.org/2000/svg";
  const container = document.getElementById("error-chart");
  if (!container) return;

  const errors = JSON.parse(container.dataset.errors);
  const errorsRaw = JSON.parse(container.dataset.errorsRaw);
  const bestK = Number(container.dataset.bestK);

  const width = 640;
  const height = 320;
  const pad = { top: 16, right: 18, bottom: 42, left: 50 };
  const maxError = Math.ceil(Math.max(...errors, ...errorsRaw) * 20) / 20;
  const x = (k) => pad.left + ((k - 1) / (errors.length - 1)) * (width - pad.left - pad.right);
  const y = (value) => pad.top + (1 - value / maxError) * (height - pad.top - pad.bottom);
  const toPath = (values) => values.map((v, i) => `${i ? "L" : "M"}${x(i + 1)} ${y(v)}`).join(" ");

  function svg(tag, attrs, text) {
    const node = document.createElementNS(SVG_NS, tag);
    Object.entries(attrs).forEach(([key, value]) => node.setAttribute(key, value));
    if (text !== undefined) node.textContent = text;
    return node;
  }

  const chart = svg("svg", {
    viewBox: `0 0 ${width} ${height}`,
    role: "img",
    "aria-label": `Grafik error rate untuk K = 1 sampai ${errors.length}`,
  });

  for (let value = 0; value <= maxError + 1e-9; value += 0.05) {
    chart.append(
      svg("line", { class: "chart-axis", x1: pad.left, x2: width - pad.right, y1: y(value), y2: y(value) }),
      svg("text", { class: "chart-text", x: pad.left - 8, y: y(value) + 4, "text-anchor": "end" }, `${Math.round(value * 100)}%`)
    );
  }
  [1, 5, 10, 15, 20, 25, 30, 35, 40].forEach((k) =>
    chart.append(svg("text", { class: "chart-text", x: x(k), y: height - 22, "text-anchor": "middle" }, k))
  );
  chart.append(
    svg("text", { class: "chart-text", x: width / 2, y: height - 4, "text-anchor": "middle" }, "Nilai K"),
    svg("line", { class: "chart-axis chart-best", x1: x(bestK), x2: x(bestK), y1: pad.top, y2: height - pad.bottom }),
    svg("path", { class: "chart-line chart-line-raw", d: toPath(errorsRaw) }),
    svg("path", { class: "chart-line chart-line-main", d: toPath(errors) }),
    svg("circle", { class: "chart-dot", cx: x(bestK), cy: y(errors[bestK - 1]), r: 6 })
  );
  container.replaceChildren(chart);
})();
