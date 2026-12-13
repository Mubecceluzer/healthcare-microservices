# Billing Service (Deniz)

Faturaları yöneten bağımsız servis. Kendi D1 veritabanı (`billing-db`) olacak.
Yapı olarak `services/patient-service` klasörünü örnek alabilirsin (src/index.js, schema.sql, wrangler.toml, package.json).

## Tablo: invoices
| Alan | Tip | Not |
|---|---|---|
| id | INTEGER PK | |
| patientId | INTEGER | |
| appointmentId | INTEGER | aynı randevuya iki fatura kesilmemeli |
| department | TEXT | ücret bölüme göre belirlenir |
| amount | REAL | > 0 |
| status | TEXT | unpaid / paid |
| createdAt | TEXT | |

## Endpoint'ler
- `GET /health`
- `GET /invoices` (opsiyonel `?patientId=`)
- `GET /invoices/:id`
- `POST /invoices` → Appointment Service tarafından çağrılır; **Patient Service'e `GET /patients/:id` atıp hastayı doğrular**, ücreti bölüme göre hesaplar
- `PUT /invoices/:id/pay` → `paid` yapar; zaten ödenmişse 409 döner

## Servisler arası iletişim
```toml
[vars]
PATIENT_SERVICE_URL = "https://patient-service.<hesap>.workers.dev"
```
