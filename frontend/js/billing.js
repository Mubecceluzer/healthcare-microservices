// Billing tab — communicates only with the Billing Service

async function loadInvoices() {
  const patientId = document.getElementById("billing-filter").value;
  try {
    const query = patientId ? `?patientId=${patientId}` : "";
    // Billing Service wraps the list: { success: true, invoices: [...] }
    const data = await apiRequest("billing", `/invoices${query}`);
    const invoices = Array.isArray(data) ? data : data?.invoices || [];
    if (!invoices.length) return emptyRow("invoices-body", 7, "No invoices yet.");
    document.getElementById("invoices-body").innerHTML = invoices
      .map(
        (i) => `
        <tr>
          <td>${i.id}</td>
          <td class="fw-semibold">${escapeHtml(patientName(i.patientId))}</td>
          <td>#${i.appointmentId}</td>
          <td>${escapeHtml(i.department)}</td>
          <td>${Number(i.amount).toFixed(2)} ₺</td>
          <td>${statusBadge(i.status)}</td>
          <td class="text-end">
            ${i.status === "unpaid" ? `<button class="btn btn-sm btn-success" onclick="payInvoice(${i.id})">Mark as paid</button>` : ""}
          </td>
        </tr>`
      )
      .join("");
  } catch (err) {
    emptyRow("invoices-body", 7, "Could not load invoices.");
    showError("billing-msg", err);
  }
}

async function payInvoice(id) {
  try {
    await apiRequest("billing", `/invoices/${id}/pay`, { method: "PUT" });
    showMessage("billing-msg", "success", `Invoice #${id} marked as paid.`);
    loadInvoices();
  } catch (err) {
    showError("billing-msg", err);
  }
}
