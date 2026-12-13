// Appointments tab — communicates with the Appointment Service.
// The Appointment Service itself verifies the patient (Patient Service)
// and creates the invoice when an appointment is completed (Billing Service).

async function loadAppointments() {
  try {
    const appointments = await apiRequest("appointment", "/appointments");
    if (!appointments.length) return emptyRow("appointments-body", 7, "No appointments yet.");
    document.getElementById("appointments-body").innerHTML = appointments
      .map(
        (a) => `
        <tr>
          <td>${a.id}</td>
          <td class="fw-semibold">${escapeHtml(patientName(a.patientId))}</td>
          <td>${escapeHtml(a.doctorName)}</td>
          <td>${escapeHtml(a.department)}</td>
          <td>${escapeHtml(a.date)} ${escapeHtml(a.time)}</td>
          <td>${statusBadge(a.status)}</td>
          <td class="text-end text-nowrap">
            ${
              a.status === "scheduled"
                ? `<button class="btn btn-sm btn-success" onclick="completeAppointment(${a.id})">Complete</button>
                   <button class="btn btn-sm btn-outline-secondary" onclick="cancelAppointment(${a.id})">Cancel</button>`
                : ""
            }
          </td>
        </tr>`
      )
      .join("");
  } catch (err) {
    emptyRow("appointments-body", 7, "Could not load appointments.");
    showError("appointments-msg", err);
  }
}

async function submitAppointmentForm(event) {
  event.preventDefault();
  clearMessage("appointments-msg");
  const f = event.target;
  const data = {
    patientId: Number(f.elements.patientId.value),
    doctorName: f.elements.doctorName.value.trim(),
    department: f.elements.department.value,
    date: f.elements.date.value,
    time: f.elements.time.value,
  };
  try {
    const created = await apiRequest("appointment", "/appointments", { method: "POST", body: data });
    showMessage("appointments-msg", "success", `Appointment #${created.id} created for ${patientName(created.patientId)}.`);
    f.reset();
    loadAppointments();
  } catch (err) {
    showError("appointments-msg", err);
  }
}

async function completeAppointment(id) {
  try {
    await apiRequest("appointment", `/appointments/${id}/complete`, { method: "PUT" });
    showMessage("appointments-msg", "success", `Appointment #${id} completed. An invoice was created by the Billing Service.`);
    loadAppointments();
    loadInvoices();
  } catch (err) {
    showError("appointments-msg", err);
  }
}

async function cancelAppointment(id) {
  if (!confirm(`Cancel appointment #${id}?`)) return;
  try {
    await apiRequest("appointment", `/appointments/${id}/cancel`, { method: "PUT" });
    showMessage("appointments-msg", "success", `Appointment #${id} cancelled.`);
    loadAppointments();
  } catch (err) {
    showError("appointments-msg", err);
  }
}
