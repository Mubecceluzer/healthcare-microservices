// Patients tab — communicates only with the Patient Records Service

let patientsCache = [];
let editingPatientId = null;

async function loadPatients(search = "") {
  try {
    const query = search ? `?search=${encodeURIComponent(search)}` : "";
    patientsCache = await apiRequest("patient", `/patients${query}`);
    renderPatients();
    if (!search) refreshPatientSelects();
  } catch (err) {
    emptyRow("patients-body", 7, "Could not load patients.");
    showError("patients-msg", err);
  }
}

function renderPatients() {
  if (!patientsCache.length) return emptyRow("patients-body", 7, "No patients found.");
  document.getElementById("patients-body").innerHTML = patientsCache
    .map(
      (p) => `
      <tr>
        <td>${p.id}</td>
        <td class="fw-semibold">${escapeHtml(p.fullName)}</td>
        <td>${escapeHtml(p.birthDate)}</td>
        <td class="text-capitalize">${escapeHtml(p.gender)}</td>
        <td>${escapeHtml(p.bloodType || "—")}</td>
        <td>${escapeHtml(p.phone || "—")}</td>
        <td class="text-end text-nowrap">
          <button class="btn btn-sm btn-outline-primary" onclick="startEditPatient(${p.id})">Edit</button>
          <button class="btn btn-sm btn-outline-danger" onclick="deletePatient(${p.id})">Delete</button>
        </td>
      </tr>`
    )
    .join("");
}

function readPatientForm() {
  const f = document.getElementById("patient-form");
  const value = (name) => f.elements[name].value.trim();
  return {
    fullName: value("fullName"),
    birthDate: value("birthDate"),
    gender: value("gender"),
    bloodType: value("bloodType") || null,
    phone: value("phone") || null,
    email: value("email") || null,
    allergies: value("allergies") || null,
  };
}

async function submitPatientForm(event) {
  event.preventDefault();
  clearMessage("patients-msg");
  const data = readPatientForm();
  try {
    if (editingPatientId) {
      await apiRequest("patient", `/patients/${editingPatientId}`, { method: "PUT", body: data });
      showMessage("patients-msg", "success", `Patient #${editingPatientId} updated.`);
    } else {
      const created = await apiRequest("patient", "/patients", { method: "POST", body: data });
      showMessage("patients-msg", "success", `Patient "${created.fullName}" registered with id #${created.id}.`);
    }
    resetPatientForm();
    loadPatients();
  } catch (err) {
    showError("patients-msg", err);
  }
}

function startEditPatient(id) {
  const p = patientsCache.find((x) => x.id === id);
  if (!p) return;
  editingPatientId = id;
  const f = document.getElementById("patient-form");
  for (const key of ["fullName", "birthDate", "gender", "bloodType", "phone", "email", "allergies"]) {
    f.elements[key].value = p[key] ?? "";
  }
  document.getElementById("patient-form-title").textContent = `Edit patient #${id}`;
  document.getElementById("patient-submit").textContent = "Save changes";
  document.getElementById("patient-cancel").classList.remove("d-none");
  f.scrollIntoView({ behavior: "smooth" });
}

function resetPatientForm() {
  editingPatientId = null;
  document.getElementById("patient-form").reset();
  document.getElementById("patient-form-title").textContent = "Register new patient";
  document.getElementById("patient-submit").textContent = "Register patient";
  document.getElementById("patient-cancel").classList.add("d-none");
}

async function deletePatient(id) {
  if (!confirm(`Delete patient #${id}?`)) return;
  try {
    await apiRequest("patient", `/patients/${id}`, { method: "DELETE" });
    showMessage("patients-msg", "success", `Patient #${id} deleted.`);
    loadPatients();
  } catch (err) {
    showError("patients-msg", err);
  }
}

// Fills the patient dropdowns used by the Appointments and Billing tabs
function refreshPatientSelects() {
  const options = patientsCache.map((p) => `<option value="${p.id}">#${p.id} — ${escapeHtml(p.fullName)}</option>`).join("");
  document.getElementById("appointment-patient").innerHTML = `<option value="">Select a patient…</option>${options}`;
  document.getElementById("billing-filter").innerHTML = `<option value="">All patients</option>${options}`;
}

function patientName(id) {
  return patientsCache.find((p) => p.id === Number(id))?.fullName || `Patient #${id}`;
}
