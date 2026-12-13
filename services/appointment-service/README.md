# Appointment Service (Sena)

Randevuları yöneten bağımsız servis. Kendi D1 veritabanı (`appointment-db`) olacak.
Yapı olarak `services/patient-service` klasörünü örnek alabilirsin (src/index.js, schema.sql, wrangler.toml, package.json).

## Tablo: appointments
| Alan | Tip | Not |
|---|---|---|
| id | INTEGER PK | |
| patientId | INTEGER | Patient Service'teki hasta |
| doctorName | TEXT | |
| department | TEXT | örn. Cardiology, Dermatology |
| date | TEXT | YYYY-MM-DD, geçmiş tarih olamaz |
| time | TEXT | HH:MM |
| status | TEXT | scheduled / completed / cancelled |

## Endpoint'ler
- `GET /health`
- `GET /appointments` (opsiyonel `?patientId=`)
- `GET /appointments/:id`
- `POST /appointments` → **önce Patient Service'e `GET /patients/:id` atıp hasta var mı kontrol eder**, yoksa 404/422 döner
- `PUT /appointments/:id/complete` → durumu `completed` yapar ve **Billing Service'e `POST /invoices` atarak fatura oluşturur**
- `PUT /appointments/:id/cancel`

## Servisler arası iletişim
Diğer servislerin adreslerini `wrangler.toml` içinde değişken olarak tut:
```toml
[vars]
PATIENT_SERVICE_URL = "https://patient-service.<hesap>.workers.dev"
BILLING_SERVICE_URL = "https://billing-service.<hesap>.workers.dev"
```
Diğer servis cevap vermezse 503 dön (hata yönetimi demosu için önemli).
