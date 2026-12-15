# Appointment Service (Sena Zelzele)

## Overview

Appointment Service is an independent microservice responsible for managing patient appointments in the Healthcare Management System developed for SENG315 & SENG451 Homework III — Group 12.

The service owns its own Cloudflare D1 database and communicates with Patient Service and Billing Service through REST APIs.

**Deployment URL:**
https://appointment-service.senazelzele.workers.dev

**Health Check:**
https://appointment-service.senazelzele.workers.dev/health

## Implemented Features

- Create new appointments.
- Retrieve all appointments.
- Retrieve appointments by patient ID.
- Retrieve a specific appointment by ID.
- Complete scheduled appointments.
- Cancel scheduled appointments.
- Verify patient existence through Patient Service.
- Automatically create invoices through Billing Service.
- Validate input data and handle errors.
- Prevent repeated appointment completion.

## Database

The service uses an independent Cloudflare D1 database named `appointment-db`.

### Table: appointments

| Field | Type | Description |
|---|---|---|
| id | INTEGER PRIMARY KEY | Unique appointment ID |
| patientId | INTEGER | Patient identifier |
| doctorName | TEXT | Doctor's name |
| department | TEXT | Medical department |
| date | TEXT | Appointment date (YYYY-MM-DD) |
| time | TEXT | Appointment time (HH:MM) |
| status | TEXT | scheduled, completed or cancelled |

## API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| GET | /health | Check service availability |
| GET | /appointments | Retrieve all appointments |
| GET | /appointments?patientId=1 | Retrieve appointments by patient |
| GET | /appointments/:id | Retrieve a specific appointment |
| POST | /appointments | Create an appointment |
| PUT | /appointments/:id/complete | Complete an appointment and create an invoice |
| PUT | /appointments/:id/cancel | Cancel an appointment |

## Supported Departments

- Cardiology
- Dermatology
- Neurology
- Orthopedics
- Pediatrics
- General Medicine

Department names are compatible with the Billing Service pricing system.

## Patient Service Integration

Before creating an appointment, Appointment Service communicates with Patient Service to verify that the patient exists.

Patient Service URL:
https://patient-service.mubeccel.workers.dev

The service sends a GET request to `/patients/:id`.

If patient validation fails, appointment creation is rejected. If the external service is unavailable, an appropriate error response is returned.

## Billing Service Integration

When a scheduled appointment is completed, Appointment Service sends a POST request to `/invoices` in Billing Service.

Billing Service URL:
https://billing-service.denizak-ank.workers.dev

The request includes the patientId, appointmentId and department of the appointment.

Billing Service calculates the invoice amount according to the department and creates an invoice with the initial status `unpaid`.

Completed appointments cannot be completed again, preventing repeated invoice creation through the same appointment operation.

## Validation and Error Handling

The service includes validation and error handling for:

- Missing or invalid input data.
- Invalid patient identifiers.
- Unsupported departments.
- Invalid or past appointment dates.
- Invalid appointment times.
- Non-existing appointments.
- Invalid appointment status transitions.
- Unavailable external services.

## Testing

### Automated Testing

Automated tests are implemented in `tests/appointment.test.js`.

| Result | Count |
|---|---:|
| Total tests | 11 |
| Passed | 11 |
| Failed | 0 |
| Success rate | 100% |

Automated tests use simulated database and external service dependencies.

### Live Integration Testing

The following scenarios were successfully verified after deployment:

| Test Scenario | Result |
|---|---|
| Health check | Passed |
| Retrieve appointments | Passed |
| Create an appointment | Passed |
| Patient Service integration | Passed |
| Complete an appointment | Passed |
| Automatic invoice creation | Passed |
| Verify invoice through Billing Service | Passed |
| Retrieve a non-existing appointment | Passed |
| Reject repeated appointment completion | Passed |
| Cancel an appointment | Passed |

### Integration Test Result

A Cardiology appointment was successfully created for patient ID 1 and subsequently completed.

- Appointment ID: 1
- Appointment status: completed
- Invoice ID: 3
- Invoice amount: 1500
- Invoice status: unpaid

The invoice was independently verified through the Billing Service API.

A second appointment was created and successfully cancelled.

## Project Files

- `src/index.js`: REST API endpoints and business logic.
- `schema.sql`: Database schema.
- `wrangler.toml`: Cloudflare Worker configuration and service URLs.
- `package.json`: Dependencies and project commands.
- `package-lock.json`: Dependency versions.
- `tests/appointment.test.js`: Automated tests.
- `README.md`: Technical documentation.

## Technologies Used

- JavaScript
- Cloudflare Workers
- Cloudflare D1
- SQLite
- REST API
- Node.js
- Wrangler
- Git and GitHub

## Deployment

Appointment Service is deployed independently on Cloudflare Workers and uses Cloudflare D1 for persistent appointment storage.

The deployed service communicates with Patient Service and Billing Service through their public REST API endpoints.

The service is ready for frontend integration. Full frontend workflow and invoice payment testing remain part of the final group integration process.
