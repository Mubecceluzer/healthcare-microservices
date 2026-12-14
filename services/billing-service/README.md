# Billing Service (Deniz)

## Overview

Billing Service is an independent microservice responsible for managing patient invoices and payments in the Healthcare Management System.

It owns its own Cloudflare D1 database (`billing-db`) and communicates with Patient Service to verify patient information before creating an invoice.

The service is designed to receive invoice creation requests from Appointment Service after an appointment is completed.

**Deployed Service URL:**  
https://billing-service.denizak-ank.workers.dev

**Health Check URL:**  
https://billing-service.denizak-ank.workers.dev/health

## Database

Billing Service uses a Cloudflare D1 database named `billing-db`.

### Table: invoices

| Field | Type | Description |
|---|---|---|
| id | INTEGER PRIMARY KEY | Unique invoice ID |
| patientId | INTEGER | ID of the patient |
| appointmentId | INTEGER | Appointment ID; only one invoice per appointment |
| department | TEXT | Department associated with the appointment |
| amount | REAL | Invoice amount; must be greater than zero |
| status | TEXT | Payment status: `unpaid` or `paid` |
| createdAt | TEXT | Invoice creation timestamp |

The database enforces a unique constraint on `appointmentId`, preventing multiple invoices from being created for the same appointment.

## Department-Based Pricing

The invoice amount is calculated automatically according to the department.

| Department | Amount |
|---|---:|
| Cardiology | 1500 |
| Dermatology | 1200 |
| Neurology | 1400 |
| Orthopedics | 1600 |
| Pediatrics | 1000 |
| General Medicine | 800 |

These amounts are sample prices used for the project.

## API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| GET | `/health` | Checks service availability |
| GET | `/invoices` | Retrieves all invoices |
| GET | `/invoices?patientId=1` | Retrieves invoices for a specific patient |
| GET | `/invoices/:id` | Retrieves a specific invoice |
| POST | `/invoices` | Creates a new invoice |
| PUT | `/invoices/:id/pay` | Marks an invoice as paid |

### 1. Health Check

`GET /health`

Returns the current service status.

### 2. Get All Invoices

`GET /invoices`

Returns all invoices, ordered by their IDs in descending order.

An optional `patientId` query parameter can be used to filter invoices.

Example:

`GET /invoices?patientId=1`

### 3. Get Invoice by ID

`GET /invoices/:id`

Retrieves an invoice using its unique ID.

Returns `404 Not Found` if the invoice does not exist.

### 4. Create Invoice

`POST /invoices`

Creates a new invoice.

Example request body:

```json
{
  "patientId": 1,
  "appointmentId": 10001,
  "department": "Cardiology"
}
```

Before creating an invoice, Billing Service:

1. Validates the request data.
2. Checks whether the department is supported.
3. Verifies the patient by calling Patient Service.
4. Checks whether an invoice already exists for the appointment.
5. Calculates the invoice amount based on the department.
6. Saves the invoice with the initial status `unpaid`.

The endpoint returns `201 Created` when the invoice is successfully created.

### 5. Pay Invoice

`PUT /invoices/:id/pay`

Marks an existing unpaid invoice as paid.

Example:

`PUT /invoices/1/pay`

When payment is successful, the invoice status changes from `unpaid` to `paid`.

If the invoice has already been paid, the service returns `409 Conflict`.

If the invoice does not exist, the service returns `404 Not Found`.

## Validation and Error Handling

Billing Service validates incoming requests and returns appropriate HTTP status codes.

| HTTP Status | Description |
|---|---|
| 201 Created | Invoice successfully created |
| 200 OK | Request successfully completed |
| 400 Bad Request | Invalid request data or JSON |
| 404 Not Found | Patient or invoice does not exist |
| 409 Conflict | Duplicate invoice or invoice already paid |
| 422 Unprocessable Entity | Unsupported department |
| 503 Service Unavailable | Patient Service is unavailable |
| 500 Internal Server Error | Unexpected server error |

The service prevents duplicate invoices for the same appointment and prevents an invoice from being paid more than once.

## Patient Service Integration

Before creating an invoice, Billing Service communicates with Patient Service through its REST API.

It sends a request to:

`GET /patients/:id`

If the patient exists, invoice creation continues. If the patient does not exist, the service returns `404 Not Found`.

If Patient Service is unavailable, Billing Service returns `503 Service Unavailable`.

## Testing

The Billing Service API was tested using Postman.

The following scenarios were tested:

| Test Scenario | Expected Result |
|---|---|
| Check Billing Service health | 200 OK |
| Retrieve all invoices | 200 OK |
| Retrieve invoices by patient ID | 200 OK |
| Retrieve invoice by ID | 200 OK |
| Create a valid invoice | 201 Created |
| Pay an unpaid invoice | 200 OK |
| Pay an already paid invoice | 409 Conflict |
| Create a duplicate invoice | 409 Conflict |
| Retrieve a non-existing invoice | 404 Not Found |
| Create an invoice with an invalid department | 422 Unprocessable Entity |
| Create an invoice for a non-existing patient | 404 Not Found |

Both successful requests and invalid request scenarios were tested to verify the service's functionality and error handling.

## Deployment

Billing Service is deployed using Cloudflare Workers.

It uses Cloudflare D1 for persistent invoice storage and communicates with the deployed Patient Service.

The service is accessible through its deployed URL and provides a health endpoint to check availability.

## Technologies Used

- JavaScript
- Cloudflare Workers
- Cloudflare D1
- SQLite
- REST API
- Wrangler
- Postman
- Git and GitHub