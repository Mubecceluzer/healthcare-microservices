// UI helpers shared by all tabs

function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

// Shows a success or error message inside the given alert container
function showMessage(containerId, type, message, details = []) {
  const box = document.getElementById(containerId);
  const list = details.length ? `<ul class="mb-0 mt-1">${details.map((d) => `<li>${escapeHtml(d)}</li>`).join("")}</ul>` : "";
  box.innerHTML = `
    <div class="alert alert-${type} alert-dismissible fade show" role="alert">
      ${escapeHtml(message)}${list}
      <button type="button" class="btn-close" data-bs-dismiss="alert" aria-label="Close"></button>
    </div>`;
}

function showError(containerId, err) {
  showMessage(containerId, "danger", err.message, err.details || []);
}

function clearMessage(containerId) {
  document.getElementById(containerId).innerHTML = "";
}

function statusBadge(status) {
  const colors = { scheduled: "primary", completed: "success", cancelled: "secondary", unpaid: "warning", paid: "success" };
  return `<span class="badge text-bg-${colors[status] || "light"}">${escapeHtml(status)}</span>`;
}

// Renders a message row inside an empty table body
function emptyRow(tbodyId, colspan, text) {
  document.getElementById(tbodyId).innerHTML = `<tr><td colspan="${colspan}" class="text-center text-muted py-4">${escapeHtml(text)}</td></tr>`;
}
