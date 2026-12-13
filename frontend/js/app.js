// Entry point: wires up events and loads data from each microservice

async function refreshServiceStatus() {
  for (const key of Object.keys(SERVICES)) {
    const badge = document.getElementById(`status-${key}`);
    badge.className = "badge text-bg-light border";
    badge.textContent = `${SERVICES[key].name}: checking…`;
    const up = await checkHealth(key);
    badge.className = `badge ${up ? "text-bg-success" : "text-bg-danger"}`;
    badge.textContent = `${SERVICES[key].name}: ${up ? "online" : "offline"}`;
  }
}

document.addEventListener("DOMContentLoaded", async () => {
  // Department dropdown
  document.getElementById("appointment-department").innerHTML =
    `<option value="">Select…</option>` + DEPARTMENTS.map((d) => `<option>${d}</option>`).join("");
  // Appointments cannot be booked in the past
  document.getElementById("appointment-date").min = new Date().toISOString().slice(0, 10);
  document.getElementById("patient-birthdate").max = new Date().toISOString().slice(0, 10);

  document.getElementById("patient-form").addEventListener("submit", submitPatientForm);
  document.getElementById("patient-cancel").addEventListener("click", resetPatientForm);
  document.getElementById("appointment-form").addEventListener("submit", submitAppointmentForm);
  document.getElementById("billing-filter").addEventListener("change", loadInvoices);
  document.getElementById("status-refresh").addEventListener("click", refreshServiceStatus);

  let searchTimer;
  document.getElementById("patient-search").addEventListener("input", (e) => {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(() => loadPatients(e.target.value.trim()), 300);
  });

  refreshServiceStatus();
  await loadPatients(); // patient names are needed by the other tabs
  loadAppointments();
  loadInvoices();
});
