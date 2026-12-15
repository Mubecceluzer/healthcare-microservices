import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../src/index.js';

function setup({ patientStatus = 200, billingStatus = 201 } = {}) {
  const records = [];
  const calls = [];
  const db = {
    prepare(sql) {
      let values = [];
      return {
        bind(...args) { values = args; return this; },
        async all() {
          if (sql.includes('WHERE patientId')) return { results: records.filter(r => r.patientId === values[0]).reverse() };
          return { results: [...records].reverse() };
        },
        async first() { return records.find(r => r.id === values[0]) ?? null; },
        async run() {
          if (sql.includes('INSERT INTO')) {
            const [patientId, doctorName, department, date, time] = values;
            const id = records.length + 1;
            records.push({ id, patientId, doctorName, department, date, time, status: 'scheduled' });
            return { meta: { last_row_id: id, changes: 1 } };
          }
          const found = records.find(r => r.id === values[0] && r.status === 'scheduled');
          if (found) found.status = sql.includes("'cancelled'") ? 'cancelled' : 'completed';
          return { meta: { changes: found ? 1 : 0 } };
        }
      };
    }
  };
  const env = { DB: db, PATIENT_SERVICE_URL: 'https://patient.test', BILLING_SERVICE_URL: 'https://billing.test' };
  const fetchMock = async (url, options) => {
    calls.push({ url: String(url), options });
    if (String(url).startsWith('https://patient.test')) return new Response('{}', { status: patientStatus });
    return new Response(JSON.stringify(billingStatus === 201 ? { invoice: { id: 20, amount: 1500, status: 'unpaid' } } : { error: 'Unavailable' }), { status: billingStatus });
  };
  async function request(path, method = 'GET', body) {
    const previous = globalThis.fetch;
    globalThis.fetch = fetchMock;
    try {
      const response = await worker.fetch(new Request('https://appointment.test' + path, {
        method, headers: body !== undefined ? { 'Content-Type': 'application/json' } : {},
        body: body === undefined ? undefined : typeof body === 'string' ? body : JSON.stringify(body)
      }), env);
      return { status: response.status, data: await response.json() };
    } finally { globalThis.fetch = previous; }
  }
  const valid = { patientId: 1, doctorName: 'Dr. Smith', department: 'Cardiology', date: '2099-01-20', time: '10:30' };
  return { request, records, calls, env, valid };
}

test('health is online', async () => { const x = setup(); assert.equal((await x.request('/health')).data.status, 'online'); });
test('creates appointment after patient lookup', async () => {
  const x = setup(); const r = await x.request('/appointments', 'POST', x.valid);
  assert.equal(r.status, 201); assert.equal(r.data.id, 1); assert.equal(r.data.status, 'scheduled');
  assert.equal(x.calls[0].url, 'https://patient.test/patients/1');
});
test('rejects malformed JSON', async () => { const x = setup(); assert.equal((await x.request('/appointments', 'POST', '{oops')).status, 400); });
test('unknown patient returns 404', async () => { const x = setup({ patientStatus: 404 }); assert.equal((await x.request('/appointments', 'POST', x.valid)).status, 404); });
test('unavailable patient service returns 503', async () => { const x = setup({ patientStatus: 500 }); assert.equal((await x.request('/appointments', 'POST', x.valid)).status, 503); });
test('invalid department returns 422', async () => { const x = setup(); assert.equal((await x.request('/appointments', 'POST', { ...x.valid, department: 'Dentistry' })).status, 422); });
test('past date returns 422', async () => { const x = setup(); assert.equal((await x.request('/appointments', 'POST', { ...x.valid, date: '2000-01-01' })).status, 422); });
test('appointment list and filter return arrays', async () => {
  const x = setup(); await x.request('/appointments', 'POST', x.valid);
  assert.equal((await x.request('/appointments')).data.length, 1);
  assert.equal((await x.request('/appointments?patientId=2')).data.length, 0);
  assert.equal((await x.request('/appointments/1')).data.id, 1);
});
test('completion creates invoice using stored appointment data', async () => {
  const x = setup(); await x.request('/appointments', 'POST', x.valid);
  const r = await x.request('/appointments/1/complete', 'PUT');
  assert.equal(r.status, 200); assert.equal(r.data.status, 'completed');
  assert.equal(x.calls[1].url, 'https://billing.test/invoices');
  assert.deepEqual(JSON.parse(x.calls[1].options.body), { patientId: 1, appointmentId: 1, department: 'Cardiology' });
  assert.equal((await x.request('/appointments/1/complete', 'PUT')).status, 409);
});
test('Billing Service failure does not mark appointment completed', async () => {
  const x = setup({ billingStatus: 503 }); await x.request('/appointments', 'POST', x.valid);
  assert.equal((await x.request('/appointments/1/complete', 'PUT')).status, 503);
  assert.equal(x.records[0].status, 'scheduled');
});
test('cancel changes status and cannot complete afterwards', async () => {
  const x = setup(); await x.request('/appointments', 'POST', x.valid);
  assert.equal((await x.request('/appointments/1/cancel', 'PUT')).data.status, 'cancelled');
  assert.equal((await x.request('/appointments/1/complete', 'PUT')).status, 409);
});
