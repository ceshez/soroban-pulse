const ttlScenarios = {
  healthy: {
    title: "Illustrative healthy contract",
    instance: {
      days: "24.8",
      ledgers: "≈ 42,800",
      state: "Healthy",
      width: "74%",
    },
    wasm: { days: "29.2", ledgers: "≈ 50,400", state: "Healthy", width: "88%" },
  },
  risk: {
    title: "Illustrative at-risk contract",
    instance: {
      days: "3.1",
      ledgers: "≈ 5,350",
      state: "At risk",
      width: "12%",
    },
    wasm: { days: "18.4", ledgers: "≈ 31,800", state: "Healthy", width: "56%" },
  },
};

if (document.body.dataset.page === "ttl") {
  const form = document.querySelector("#ttl-form");
  const hint = document.querySelector("#ttl-hint");
  function showScenario(name) {
    const scenario = ttlScenarios[name];
    document.querySelector("#scenario-name").textContent = scenario.title;
    document.querySelector("#network-ledger").textContent =
      `${form.network.value === "mainnet" ? "Mainnet" : "Testnet"} / sample ledger`;
    for (const key of ["instance", "wasm"]) {
      const value = scenario[key];
      document.querySelector(`#${key}-days`).innerHTML =
        `${value.days} <span>days</span>`;
      document.querySelector(`#${key}-ledgers`).textContent = value.ledgers;
      document.querySelector(`#${key}-state`).innerHTML =
        `<span class="state-dot"></span> ${value.state}`;
      document
        .querySelector(`#${key}-state`)
        .classList.toggle("at-risk", value.state === "At risk");
      document.querySelector(`#${key}-meter`).style.width = value.width;
      document
        .querySelector(`#${key}-meter`)
        .classList.toggle("risk-meter", value.state === "At risk");
    }
    hint.textContent = `${scenario.title} loaded. These values are illustrative, not a ledger reading.`;
    document
      .querySelector("#results")
      .scrollIntoView({ behavior: "smooth", block: "start" });
  }
  document
    .querySelectorAll("[data-example]")
    .forEach((button) =>
      button.addEventListener("click", () =>
        showScenario(button.dataset.example),
      ),
    );
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    hint.textContent =
      "This design preview is not connected to RPC. Choose an illustrative scenario to explore the layout.";
    hint.focus?.();
  });
  form.network.addEventListener("change", () => {
    document.querySelector("#network-ledger").textContent =
      `${form.network.value === "mainnet" ? "Mainnet" : "Testnet"} / sample ledger`;
  });
}

if (document.body.dataset.page === "debugger") {
  const form = document.querySelector("#debug-form");
  const hint = document.querySelector("#debug-hint");
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    hint.textContent =
      "This design preview is not connected to RPC. A real XDR or hash cannot be inspected here yet.";
  });
  form.addEventListener("change", () => {
    const kind = form.querySelector('input[name="kind"]:checked').value;
    document.querySelector("#debug-input").placeholder =
      kind === "hash"
        ? "Paste a 64-character transaction hash"
        : "Paste an envelope XDR";
  });
  document.querySelector("#failure-example").addEventListener("click", () => {
    document.querySelector("#report-outcome").textContent =
      "Authorization required";
    document.querySelector("#report-explanation").textContent =
      "The sample invocation needs a credential that was not provided.";
    document
      .querySelector("#report-title")
      .scrollIntoView({ behavior: "smooth", block: "start" });
  });
}
