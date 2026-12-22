(function () {
  const form = document.getElementById("predict-form");
  const result = document.getElementById("result");
  const errorBox = document.getElementById("form-error");
  const submit = document.getElementById("submit-btn");
  const inputs = [...form.querySelectorAll("input")];

  function applyPreset(preset) {
    inputs.forEach((input) => {
      const [first, second] = [Number(input.dataset.mean0), Number(input.dataset.mean1)];
      const values = { 0: first, 1: second, mid: (first + second) / 2 };
      input.value = preset === "clear" ? "" : Number(values[preset].toFixed(2));
      input.removeAttribute("aria-invalid");
    });
    errorBox.hidden = true;
  }

  function showError(message) {
    errorBox.textContent = message;
    errorBox.hidden = false;
  }

  function readValues() {
    const values = {};
    let firstInvalid = null;
    inputs.forEach((input) => {
      const value = parseFloat(input.value);
      const valid = Number.isFinite(value) && value > 0;
      input.setAttribute("aria-invalid", String(!valid));
      if (!valid && !firstInvalid) firstInvalid = input;
      values[input.name] = value;
    });
    return { values, firstInvalid };
  }

  async function onSubmit(event) {
    event.preventDefault();
    errorBox.hidden = true;
    const { values, firstInvalid } = readValues();
    if (firstInvalid) {
      showError("Semua kolom harus diisi dengan angka lebih besar dari 0.");
      firstInvalid.focus();
      return;
    }

    submit.disabled = true;
    submit.textContent = "Menghitung...";
    try {
      const response = await fetch(form.action, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      if (!response.ok) throw new Error((await response.json()).error || "Prediksi gagal.");
      result.innerHTML = await response.text();
      result.scrollIntoView({ behavior: "smooth", block: "start" });
    } catch (error) {
      showError(error.message || "Tidak dapat terhubung ke server.");
    } finally {
      submit.disabled = false;
      submit.textContent = "Prediksi sekarang";
    }
  }

  form.addEventListener("submit", onSubmit);
  form.querySelectorAll("[data-preset]").forEach((button) =>
    button.addEventListener("click", () => applyPreset(button.dataset.preset))
  );
})();
