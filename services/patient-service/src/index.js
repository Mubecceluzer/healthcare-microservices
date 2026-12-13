// Patient Records Service
// Bağımsız bir microservice: hasta kayıtlarını yönetir ve kendi veritabanına (D1) sahiptir.
// Diğer servisler (Appointment, Billing) hasta bilgisine yalnızca bu servisin REST API'si üzerinden erişir.

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
};

const BLOOD_TYPES = ["A+", "A-", "B+", "B-", "AB+", "AB-", "0+", "0-"];
const GENDERS = ["female", "male", "other"];

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json", ...CORS_HEADERS },
  });
}

function error(status, message, details) {
  return json({ error: message, ...(details ? { details } : {}) }, status);
}

// Girdi doğrulama: hatalı alanları liste olarak döner
function validatePatient(body, { partial = false } = {}) {
  const errors = [];
  const has = (k) => body[k] !== undefined && body[k] !== null && body[k] !== "";

  if (!partial || has("fullName")) {
    if (typeof body.fullName !== "string" || body.fullName.trim().length < 3)
      errors.push("fullName must be at least 3 characters");
  }
  if (!partial || has("birthDate")) {
    const d = new Date(body.birthDate);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(body.birthDate ?? "") || isNaN(d) || d > new Date())
      errors.push("birthDate must be a valid past date (YYYY-MM-DD)");
  }
  if (!partial || has("gender")) {
    if (!GENDERS.includes(body.gender)) errors.push(`gender must be one of: ${GENDERS.join(", ")}`);
  }
  if (has("phone") && !/^\+?[0-9 ]{10,15}$/.test(body.phone))
    errors.push("phone must contain 10-15 digits");
  if (has("email") && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(body.email))
    errors.push("email is not valid");
  if (has("bloodType") && !BLOOD_TYPES.includes(body.bloodType))
    errors.push(`bloodType must be one of: ${BLOOD_TYPES.join(", ")}`);

  return errors;
}

async function readJson(request) {
  try {
    return await request.json();
  } catch {
    return null;
  }
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const parts = url.pathname.split("/").filter(Boolean); // ["patients", "5"]
    const method = request.method;

    if (method === "OPTIONS") return new Response(null, { headers: CORS_HEADERS });

    try {
      if (parts[0] === "health") return json({ service: "patient-service", status: "ok" });

      if (parts[0] !== "patients") return error(404, "Route not found");

      const id = parts[1];
      if (id !== undefined && !/^\d+$/.test(id)) return error(400, "Patient id must be a number");

      // GET /patients  (opsiyonel ?search=)
      if (method === "GET" && !id) {
        const search = url.searchParams.get("search");
        const { results } = search
          ? await env.DB.prepare("SELECT * FROM patients WHERE fullName LIKE ? ORDER BY id DESC")
              .bind(`%${search}%`).all()
          : await env.DB.prepare("SELECT * FROM patients ORDER BY id DESC").all();
        return json(results);
      }

      // GET /patients/:id  (Appointment ve Billing servisleri hasta var mı diye bunu çağırır)
      if (method === "GET" && id) {
        const patient = await env.DB.prepare("SELECT * FROM patients WHERE id = ?").bind(id).first();
        return patient ? json(patient) : error(404, `Patient ${id} not found`);
      }

      // POST /patients
      if (method === "POST" && !id) {
        const body = await readJson(request);
        if (!body) return error(400, "Request body must be valid JSON");
        const errors = validatePatient(body);
        if (errors.length) return error(422, "Validation failed", errors);

        const result = await env.DB.prepare(
          `INSERT INTO patients (fullName, birthDate, gender, phone, email, bloodType, allergies)
           VALUES (?, ?, ?, ?, ?, ?, ?) RETURNING *`
        ).bind(
          body.fullName.trim(), body.birthDate, body.gender,
          body.phone ?? null, body.email ?? null, body.bloodType ?? null, body.allergies ?? null
        ).first();
        return json(result, 201);
      }

      // PUT /patients/:id
      if (method === "PUT" && id) {
        const body = await readJson(request);
        if (!body) return error(400, "Request body must be valid JSON");
        const errors = validatePatient(body, { partial: true });
        if (errors.length) return error(422, "Validation failed", errors);

        const existing = await env.DB.prepare("SELECT * FROM patients WHERE id = ?").bind(id).first();
        if (!existing) return error(404, `Patient ${id} not found`);

        const fields = ["fullName", "birthDate", "gender", "phone", "email", "bloodType", "allergies"];
        const merged = { ...existing };
        for (const f of fields) if (body[f] !== undefined) merged[f] = body[f];

        const updated = await env.DB.prepare(
          `UPDATE patients SET fullName=?, birthDate=?, gender=?, phone=?, email=?, bloodType=?, allergies=?
           WHERE id=? RETURNING *`
        ).bind(...fields.map((f) => merged[f]), id).first();
        return json(updated);
      }

      // DELETE /patients/:id
      if (method === "DELETE" && id) {
        const { meta } = await env.DB.prepare("DELETE FROM patients WHERE id = ?").bind(id).run();
        return meta.changes ? json({ deleted: Number(id) }) : error(404, `Patient ${id} not found`);
      }

      return error(405, "Method not allowed");
    } catch (err) {
      console.error(err);
      return error(500, "Internal server error");
    }
  },
};
