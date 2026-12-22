const els = {
  fields: document.getElementById("fields"),
  form: document.getElementById("predict-form"),
  error: document.getElementById("form-error"),
  submit: document.getElementById("submit-btn"),
  result: document.getElementById("result"),
};

let summary = null;

const emptyResult = () =>
  create(
    "div",
    { class: "result-empty" },
    create(
      "svg:svg",
      { viewBox: "0 0 64 64", "aria-hidden": "true" },
      create("svg:ellipse", { cx: "25", cy: "34", rx: "8", ry: "20", transform: "rotate(-26 25 34)", fill: "var(--cammeo)" }),
      create("svg:ellipse", { cx: "40", cy: "32", rx: "8", ry: "20", transform: "rotate(24 40 32)", fill: "var(--osmancik)" })
    ),
    create("h3", {}, "Belum ada hasil"),
    create("p", {}, "Isi ukuran butir lalu tekan Prediksi sekarang. Hasil dan tetangga terdekatnya muncul di sini.")
  );

function setupTheme() {
  document.getElementById("theme-toggle").addEventListener("click", () => {
    const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
    document.documentElement.dataset.theme = next;
    try {
      localStorage.setItem("theme", next);
    } catch (error) {
      /* penyimpanan tidak tersedia */
    }
  });
}

function setupNav() {
  const links = document.getElementById("nav-links");
  const toggle = document.getElementById("menu-toggle");
  toggle.addEventListener("click", () => {
    const open = links.classList.toggle("open");
    toggle.setAttribute("aria-expanded", String(open));
  });
  links.addEventListener("click", (event) => {
    if (event.target.closest("a")) {
      links.classList.remove("open");
      toggle.setAttribute("aria-expanded", "false");
    }
  });

  if (!("IntersectionObserver" in window)) return;
  const spy = new IntersectionObserver(
    (entries) =>
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        links.querySelectorAll("a").forEach((a) => a.classList.toggle("active", a.hash === `#${entry.target.id}`));
      }),
    { rootMargin: "-45% 0px -50% 0px" }
  );
  document.querySelectorAll("main section[id]").forEach((section) => spy.observe(section));
}

function setupReveal() {
  const items = document.querySelectorAll(".reveal");
  if (!("IntersectionObserver" in window)) {
    items.forEach((item) => item.classList.add("visible"));
    return;
  }
  const observer = new IntersectionObserver(
    (entries) =>
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("visible");
        observer.unobserve(entry.target);
      }),
    { threshold: 0.12 }
  );
  items.forEach((item) => observer.observe(item));
}

function renderStats() {
  const items = [
    [formatPercent(summary.accuracy), "Akurasi data uji"],
    [`K = ${summary.k}`, "Tetangga terbaik"],
    [formatNumber(summary.n_data, 0), "Butir beras"],
    [summary.features.length, "Ciri bentuk"],
  ];
  document.getElementById("hero-stats").replaceChildren(
    ...items.map(([value, label]) => create("div", { class: "stat" }, create("dt", {}, label), create("dd", {}, value)))
  );
}

function renderFields() {
  els.fields.replaceChildren(
    ...summary.features.map((feature) =>
      create(
        "div",
        { class: "field" },
        create("label", { for: feature.name }, feature.label),
        create("input", {
          id: feature.name,
          name: feature.name,
          type: "number",
          step: "any",
          min: "0",
          inputmode: "decimal",
          placeholder: formatNumber(feature.means[0], 2),
          autocomplete: "off",
          "aria-describedby": `${feature.name}-hint`,
        }),
        create("small", { id: `${feature.name}-hint` }, `${feature.description}. Rentang data: ${formatNumber(feature.min)} – ${formatNumber(feature.max)}`)
      )
    )
  );
}

function applyPreset(preset) {
  summary.features.forEach((feature) => {
    const input = document.getElementById(feature.name);
    input.value = preset === "clear" ? "" : Number(feature.means[Number(preset)].toFixed(2));
    input.removeAttribute("aria-invalid");
  });
  els.error.hidden = true;
}

function readForm() {
  const values = {};
  let firstInvalid = null;
  summary.features.forEach((feature) => {
    const input = document.getElementById(feature.name);
    const value = parseFloat(input.value);
    const valid = Number.isFinite(value) && value > 0;
    input.setAttribute("aria-invalid", String(!valid));
    if (!valid && !firstInvalid) firstInvalid = input;
    values[feature.name] = value;
  });
  return { values, firstInvalid };
}

function showError(message) {
  els.error.textContent = message;
  els.error.hidden = false;
}

function renderResult(data) {
  const names = summary.classes;
  const confidence = data.probabilities[data.index];
  const bars = names.map((name, i) =>
    create(
      "div",
      { class: "bar-row" },
      create("div", { class: "bar-label" }, create("span", {}, name), create("span", {}, formatPercent(data.probabilities[i], 1))),
      create("div", { class: "bar-track" }, create("div", { class: `bar-fill fill-${i}`, "data-width": data.probabilities[i] * 100 }))
    )
  );
  const neighbors = data.neighbors.map((n) => {
    const tone = names.indexOf(n.label);
    return create("span", { class: `neighbor tone-${tone}`, title: `Jarak ${formatNumber(n.distance, 3)}` }, create("i"), `${n.label} · ${formatNumber(n.distance, 2)}`);
  });
  const warning = data.outside_range.length
    ? create("p", { class: "warning" }, `Nilai ${data.outside_range.join(", ")} berada di luar rentang data latih, jadi hasilnya kurang bisa diandalkan.`)
    : null;

  const content = [
    create(
      "div",
      { class: "verdict" },
      create("span", { class: `verdict-dot fill-${data.index}` }),
      create("div", {}, create("small", {}, "Hasil prediksi"), create("strong", {}, data.label))
    ),
    ...bars,
    create("h4", {}, `${data.votes[data.index]} dari ${data.neighbors.length} tetangga terdekat berjenis ${data.label}`),
    create("div", { class: "neighbors" }, neighbors),
    create("p", { class: "note" }, `Keyakinan model ${formatPercent(confidence, 1)}. Angka di tiap label adalah jarak Euclidean setelah scaling.`),
    warning,
  ];
  els.result.replaceChildren(...content.filter(Boolean));
  requestAnimationFrame(() =>
    els.result.querySelectorAll(".bar-fill").forEach((bar) => (bar.style.width = `${bar.dataset.width}%`))
  );
}

async function submitForm(event) {
  event.preventDefault();
  els.error.hidden = true;
  const { values, firstInvalid } = readForm();
  if (firstInvalid) {
    showError("Semua kolom harus diisi dengan angka lebih besar dari 0.");
    firstInvalid.focus();
    return;
  }

  els.submit.disabled = true;
  els.submit.textContent = "Menghitung...";
  try {
    const response = await fetch("api/predict", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(values),
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Prediksi gagal.");
    renderResult(data);
    if (window.matchMedia("(max-width: 960px)").matches) els.result.scrollIntoView({ behavior: "smooth", block: "start" });
  } catch (error) {
    showError(error.message || "Tidak dapat terhubung ke server.");
  } finally {
    els.submit.disabled = false;
    els.submit.textContent = "Prediksi sekarang";
  }
}

function renderPerformance() {
  const { accuracy, errors, errors_raw: errorsRaw, k, classes, confusion, report, n_test: nTest } = summary;
  const minRaw = Math.min(...errorsRaw);
  const kRaw = errorsRaw.indexOf(minRaw) + 1;

  document.getElementById("metrics").replaceChildren(
    ...[
      [formatPercent(accuracy), "Akurasi"],
      [formatPercent(errors[k - 1]), "Error rate"],
      [`K = ${k}`, "Nilai K terbaik"],
      [formatNumber(nTest, 0), "Data uji"],
    ].map(([value, label]) => create("div", { class: "metric" }, create("strong", {}, value), create("span", {}, label)))
  );

  renderErrorChart(document.getElementById("error-chart"), errors, errorsRaw, k);
  document.getElementById("error-note").textContent =
    `Error rate terendah ${formatPercent(errors[k - 1])} pada K = ${k}. Tanpa penyamaan skala, error rate terbaik hanya ${formatPercent(minRaw)} (K = ${kRaw}), sehingga StandardScaler terbukti penting.`;

  renderMatrix(document.getElementById("matrix"), confusion, classes);
  const correct = confusion.reduce((sum, row, i) => sum + row[i], 0);
  document.getElementById("matrix-note").textContent =
    `${formatNumber(correct, 0)} dari ${formatNumber(nTest, 0)} butir uji diprediksi benar. Kesalahan paling sering terjadi pada butir yang ukurannya berada di antara kedua jenis.`;

  const head = create("thead", {}, create("tr", {}, create("th", {}, "Kelas"), ...["Precision", "Recall", "F1-score", "Data"].map((t) => create("th", { class: "num" }, t))));
  const body = create(
    "tbody",
    {},
    ...classes.map((name) => {
      const row = report[name];
      return create(
        "tr",
        {},
        create("td", {}, name),
        ...[row.precision, row.recall, row["f1-score"]].map((v) => create("td", { class: "num" }, formatPercent(v))),
        create("td", { class: "num" }, formatNumber(row.support, 0))
      );
    })
  );
  document.getElementById("report-table").replaceChildren(head, body);
}

function renderDataset() {
  const [cammeo, osmancik] = summary.class_counts;
  document.getElementById("dataset-text").textContent =
    `${formatNumber(summary.n_data, 0)} butir beras (${formatNumber(cammeo, 0)} Cammeo dan ${formatNumber(osmancik, 0)} Osmancik) dengan ${summary.features.length} ciri bentuk. Tidak ada data yang kosong.`;
  renderBars(document.getElementById("class-bars"), summary.classes, summary.class_counts, ["fill-0", "fill-1"]);

  const head = create(
    "thead",
    {},
    create("tr", {}, ...["Ciri", "Arti", "Rentang", `Rata-rata ${summary.classes[0]}`, `Rata-rata ${summary.classes[1]}`].map((t, i) => create("th", { class: i > 1 ? "num" : "" }, t)))
  );
  const body = create(
    "tbody",
    {},
    ...summary.features.map((f) =>
      create(
        "tr",
        {},
        create("td", {}, create("strong", {}, f.label), create("br"), create("small", {}, f.name)),
        create("td", {}, f.description),
        create("td", {}, `${formatNumber(f.min)} – ${formatNumber(f.max)}`),
        create("td", { class: "num" }, formatNumber(f.means[0])),
        create("td", { class: "num" }, formatNumber(f.means[1]))
      )
    )
  );
  document.getElementById("feature-table").replaceChildren(head, body);
}

async function init() {
  setupTheme();
  setupNav();
  setupReveal();
  els.result.replaceChildren(emptyResult());

  try {
    const response = await fetch("api/summary");
    summary = await response.json();
  } catch (error) {
    showError("Data model gagal dimuat. Muat ulang halaman.");
    return;
  }

  renderStats();
  renderFields();
  renderPerformance();
  renderDataset();
  els.form.addEventListener("submit", submitForm);
  document.querySelectorAll("[data-preset]").forEach((button) =>
    button.addEventListener("click", () => applyPreset(button.dataset.preset))
  );
}

init();
