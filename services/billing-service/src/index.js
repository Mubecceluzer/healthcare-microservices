
const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type"
};

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      ...corsHeaders,
      "Content-Type": "application/json"
    }
  });
}

function error(message, status = 400) {
  return json({ success: false, error: message }, status);
}

const departmentPrices = {
  "Cardiology": 1500,
  "Dermatology": 1200,
  "Neurology": 1400,
  "Orthopedics": 1600,
  "Pediatrics": 1000,
  "General Medicine": 800
};

async function readJson(request) {
  try {
    return await request.json();
  } catch {
    return null;
  }
}

async function verifyPatient(patientId, env) {
  try {
    if (!env.PATIENT_SERVICE_URL) {
      return { valid: false, unavailable: true };
    }

    const baseUrl = env.PATIENT_SERVICE_URL.replace(/\/$/, "");

    const response = await fetch(
      `${baseUrl}/patients/${patientId}`
    );

    if (response.status === 404) {
      return { valid: false, unavailable: false };
    }

    if (!response.ok) {
      return { valid: false, unavailable: true };
    }

    return { valid: true, unavailable: false };

  } catch {
    return { valid: false, unavailable: true };
  }
}

export default {
  async fetch(request, env) {
    if (request.method === "OPTIONS") {
      return new Response(null, {
        status: 204,
        headers: corsHeaders
      });
    }

    const url = new URL(request.url);
    const path = url.pathname;
    const method = request.method;

    try {

      // GET /health
      if (path === "/health" && method === "GET") {
        return json({
          success: true,
          service: "Billing Service",
          status: "online"
        });
      }

      // GET /invoices
      // GET /invoices?patientId=1
      if (path === "/invoices" && method === "GET") {
        const patientId = url.searchParams.get("patientId");

        let result;

        if (patientId !== null) {
          if (!/^[1-9]\d*$/.test(patientId)) {
            return error("Invalid patient ID", 400);
          }

          const numericPatientId = Number(patientId);

          if (!Number.isSafeInteger(numericPatientId)) {
            return error("Invalid patient ID", 400);
          }

          result = await env.DB.prepare(
            "SELECT * FROM invoices WHERE patientId = ? ORDER BY id DESC"
          ).bind(numericPatientId).all();

        } else {
          result = await env.DB.prepare(
            "SELECT * FROM invoices ORDER BY id DESC"
          ).all();
        }

        return json({
          success: true,
          invoices: result.results
        });
      }

      // GET /invoices/:id
      const invoiceMatch = path.match(/^\/invoices\/(\d+)$/);

      if (invoiceMatch && method === "GET") {
        const id = Number(invoiceMatch[1]);

        if (!Number.isSafeInteger(id) || id <= 0) {
          return error("Invalid invoice ID", 400);
        }

        const invoice = await env.DB.prepare(
          "SELECT * FROM invoices WHERE id = ?"
        ).bind(id).first();

        if (!invoice) {
          return error("Invoice not found", 404);
        }

        return json({
          success: true,
          invoice
        });
      }

      // POST /invoices
      if (path === "/invoices" && method === "POST") {
        const body = await readJson(request);

        if (!body || typeof body !== "object" || Array.isArray(body)) {
          return error("Invalid JSON body", 400);
        }

        const { patientId, appointmentId, department } = body;

        if (
          !Number.isSafeInteger(patientId) ||
          patientId <= 0 ||
          !Number.isSafeInteger(appointmentId) ||
          appointmentId <= 0 ||
          typeof department !== "string"
        ) {
          return error("Invalid invoice data", 400);
        }

        if (!Object.hasOwn(departmentPrices, department)) {
          return error("Invalid department", 422);
        }

        const patientCheck = await verifyPatient(patientId, env);

        if (patientCheck.unavailable) {
          return error("Patient Service is unavailable", 503);
        }

        if (!patientCheck.valid) {
          return error("Patient not found", 404);
        }

        const existingInvoice = await env.DB.prepare(
          "SELECT id FROM invoices WHERE appointmentId = ?"
        ).bind(appointmentId).first();

        if (existingInvoice) {
          return error(
            "An invoice already exists for this appointment",
            409
          );
        }

        const amount = departmentPrices[department];

        try {
          const result = await env.DB.prepare(
            `INSERT INTO invoices
             (patientId, appointmentId, department, amount, status)
             VALUES (?, ?, ?, ?, 'unpaid')`
          ).bind(
            patientId,
            appointmentId,
            department,
            amount
          ).run();

          const invoice = await env.DB.prepare(
            "SELECT * FROM invoices WHERE id = ?"
          ).bind(result.meta.last_row_id).first();

          return json({
            success: true,
            message: "Invoice created successfully",
            invoice
          }, 201);

        } catch (err) {
          if (String(err.message).includes("UNIQUE")) {
            return error(
              "An invoice already exists for this appointment",
              409
            );
          }

          throw err;
        }
      }

      // PUT /invoices/:id/pay
      const payMatch = path.match(/^\/invoices\/(\d+)\/pay$/);

      if (payMatch && method === "PUT") {
        const id = Number(payMatch[1]);

        if (!Number.isSafeInteger(id) || id <= 0) {
          return error("Invalid invoice ID", 400);
        }

        const invoice = await env.DB.prepare(
          "SELECT * FROM invoices WHERE id = ?"
        ).bind(id).first();

        if (!invoice) {
          return error("Invoice not found", 404);
        }

        if (invoice.status === "paid") {
          return error("Invoice has already been paid", 409);
        }

        const updateResult = await env.DB.prepare(
          `UPDATE invoices
           SET status = 'paid'
           WHERE id = ? AND status = 'unpaid'`
        ).bind(id).run();

        if (updateResult.meta.changes === 0) {
          return error("Invoice has already been paid", 409);
        }

        const updatedInvoice = await env.DB.prepare(
          "SELECT * FROM invoices WHERE id = ?"
        ).bind(id).first();

        return json({
          success: true,
          message: "Payment completed successfully",
          invoice: updatedInvoice
        });
      }

      return error("Route not found", 404);

    } catch (err) {
      console.error("Billing Service error:", err);
      return error("Internal server error", 500);
    }
  }
};
