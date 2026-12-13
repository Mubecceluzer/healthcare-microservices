# Billing Service (Deniz)

An independent service that manages invoices. It owns its own D1 database (`billing-db`).
Use `services/patient-service` as a reference for the structure (src/index.js, schema.sql, wrangler.toml, package.json).

## Table: invoices
| Field | Type | Notes |
|---|---|---|
| id | INTEGER PK | |
| patientId | INTEGER | |
| appointmentId | INTEGER | only one invoice per appointment |
| department | TEXT | the fee depends on the department |
| amount | REAL | > 0 |
| status | TEXT | unpaid / paid |
| createdAt | TEXT | |

## Endpoints
- `GET /health`
- `GET /invoices` (optional `?patientId=`)
- `GET /invoices/:id`
- `POST /invoices` → called by Appointment Service; **verifies the patient by calling `GET /patients/:id` on Patient Service** and calculates the fee by department
- `PUT /invoices/:id/pay` → sets status to `paid`; returns 409 if it is already paid

## Inter-service communication
```toml
[vars]
PATIENT_SERVICE_URL = "https://patient-service.<account>.workers.dev"
```
