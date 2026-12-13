# Healthcare Management System — Microservices

SENG315 & SENG451 Fall 2026 — Homework III — **Group 12**

A healthcare management system built with the Microservices architectural pattern. It consists of three independently deployed services, each owning its own database.

| Service | Owner | Responsibility | Database |
|---|---|---|---|
| Patient Records Service | Mübeccel | Patient records | patient-db (D1) |
| Appointment Service | Sena | Appointments | appointment-db (D1) |
| Billing Service | Deniz | Invoices and payments | billing-db (D1) |
| Frontend (UI) | Mübeccel | HTML/CSS/JS + Bootstrap | — |

**Technologies:** JavaScript, Cloudflare Workers (services), Cloudflare D1 (databases), Cloudflare Pages (UI), Bootstrap.

## Project structure
```
services/
  patient-service/      -> Cloudflare Worker
  appointment-service/  -> Cloudflare Worker
  billing-service/      -> Cloudflare Worker
frontend/               -> Cloudflare Pages
docs/                   -> architecture diagram, report, presentation
```

## Sample workflow
1. A patient is registered from the UI → Patient Service
2. An appointment is created → Appointment Service verifies the patient via Patient Service
3. The appointment is completed → Appointment Service asks Billing Service to create an invoice
4. The invoice is paid → Billing Service

## Running a service locally
```bash
cd services/patient-service
npm install
npm run db:init:local
npm run dev        # http://localhost:8787/patients
```

## Collaboration rules
- Each member works on a separate branch for their service (e.g. `feature/patient-service`) and merges into `main` through a Pull Request.
- Commit small and often, with meaningful messages (e.g. `Add validation to POST /patients`).
