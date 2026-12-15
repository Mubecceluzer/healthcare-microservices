const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type'
};
const DEPARTMENTS = ['Cardiology','Dermatology','Neurology','Orthopedics','Pediatrics','General Medicine'];

function json(value, status = 200) {
  return new Response(JSON.stringify(value), { status, headers: { ...CORS, 'Content-Type': 'application/json' } });
}
function error(message, status = 400) { return json({ success: false, error: message }, status); }
function positiveId(value) { return typeof value === 'number' && Number.isSafeInteger(value) && value > 0; }
function parseId(value) { return /^[1-9]\d*$/.test(value) && Number.isSafeInteger(Number(value)) ? Number(value) : null; }
function isValidDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(parsed.valueOf()) && parsed.toISOString().slice(0, 10) === value;
}
function isValidTime(value) { return typeof value === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(value); }
async function patientStatus(id, env) {
  if (!env.PATIENT_SERVICE_URL) return 503;
  try {
    const response = await fetch(`${env.PATIENT_SERVICE_URL.replace(/\/$/, '')}/patients/${id}`);
    if (response.status === 404) return 404;
    return response.ok ? 200 : 503;
  } catch { return 503; }
}
async function createInvoice(appointment, env) {
  if (!env.BILLING_SERVICE_URL) return { error: 'Billing Service is not configured', status: 503 };
  try {
    const response = await fetch(`${env.BILLING_SERVICE_URL.replace(/\/$/, '')}/invoices`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ patientId: appointment.patientId, appointmentId: appointment.id, department: appointment.department })
    });
    const result = await response.json().catch(() => null);
    if (response.status === 201) return { invoice: result?.invoice || null };
    if (response.status === 409) return { error: 'Invoice already exists for this appointment; reconcile the appointment status before retrying', status: 409 };
    if (response.status === 404 || response.status === 422) return { error: result?.error || 'Billing Service rejected the appointment', status: response.status };
    return { error: 'Billing Service is unavailable or returned an error', status: 503 };
  } catch { return { error: 'Billing Service is unavailable', status: 503 }; }
}

export default {
  async fetch(request, env) {
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS });
    const url = new URL(request.url);
    const path = url.pathname.replace(/\/$/, '') || '/';
    const method = request.method;
    try {
      if (method === 'GET' && path === '/health') return json({ success: true, service: 'Appointment Service', status: 'online' });

      if (method === 'GET' && path === '/appointments') {
        const filter = url.searchParams.get('patientId');
        if (filter !== null && parseId(filter) === null) return error('Invalid patient ID', 400);
        const rows = filter === null
          ? await env.DB.prepare('SELECT * FROM appointments ORDER BY id DESC').all()
          : await env.DB.prepare('SELECT * FROM appointments WHERE patientId = ? ORDER BY id DESC').bind(Number(filter)).all();
        // Frontend expects a JSON array, not {appointments: [...]}.
        return json(rows.results);
      }

      if (method === 'POST' && path === '/appointments') {
        let body;
        try { body = await request.json(); } catch { return error('Invalid JSON body', 400); }
        if (!body || typeof body !== 'object' || Array.isArray(body)) return error('Invalid JSON body', 400);
        const { patientId, doctorName, department, date, time } = body;
        if (!positiveId(patientId) || typeof doctorName !== 'string' || !doctorName.trim() || doctorName.trim().length > 120 || !isValidDate(date) || !isValidTime(time)) return error('Invalid appointment data', 400);
        if (!DEPARTMENTS.includes(department)) return error('Invalid department', 422);
        // The date is evaluated in UTC; appointment time remains a local display value.
        if (date < new Date().toISOString().slice(0, 10)) return error('Appointment date cannot be in the past', 422);
        const patient = await patientStatus(patientId, env);
        if (patient === 404) return error('Patient not found', 404);
        if (patient !== 200) return error('Patient Service is unavailable', 503);
        const inserted = await env.DB.prepare(`INSERT INTO appointments (patientId, doctorName, department, date, time, status)
          VALUES (?, ?, ?, ?, ?, 'scheduled')`).bind(patientId, doctorName.trim(), department, date, time).run();
        const appointment = await env.DB.prepare('SELECT * FROM appointments WHERE id = ?').bind(inserted.meta.last_row_id).first();
        // Frontend expects `created.id`, not `created.appointment.id`.
        return json(appointment, 201);
      }

      const match = path.match(/^\/appointments\/([^/]+)(?:\/(complete|cancel))?$/);
      if (match) {
        const id = parseId(match[1]);
        if (id === null) return error('Invalid appointment ID', 400);
        const appointment = await env.DB.prepare('SELECT * FROM appointments WHERE id = ?').bind(id).first();
        if (!appointment) return error('Appointment not found', 404);
        if (method === 'GET' && !match[2]) return json(appointment);

        if (method === 'PUT' && match[2] === 'cancel') {
          if (appointment.status !== 'scheduled') return error('Only scheduled appointments can be cancelled', 409);
          const updated = await env.DB.prepare(`UPDATE appointments SET status = 'cancelled' WHERE id = ? AND status = 'scheduled'`).bind(id).run();
          if (!updated.meta.changes) return error('Appointment status changed; try again', 409);
          return json(await env.DB.prepare('SELECT * FROM appointments WHERE id = ?').bind(id).first());
        }

        if (method === 'PUT' && match[2] === 'complete') {
          if (appointment.status !== 'scheduled') return error('Only scheduled appointments can be completed', 409);
          // Invoice creation must succeed before marking the appointment completed.
          const billing = await createInvoice(appointment, env);
          if (billing.error) return error(billing.error, billing.status);
          const updated = await env.DB.prepare(`UPDATE appointments SET status = 'completed' WHERE id = ? AND status = 'scheduled'`).bind(id).run();
          if (!updated.meta.changes) return error('Invoice created, but appointment status changed; manual reconciliation required', 409);
          const completed = await env.DB.prepare('SELECT * FROM appointments WHERE id = ?').bind(id).first();
          return json({ ...completed, invoice: billing.invoice });
        }
      }
      return error('Route not found', 404);
    } catch (err) {
      console.error('Appointment Service error:', err);
      return error('Internal server error', 500);
    }
  }
};
