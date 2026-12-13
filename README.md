# Healthcare Management System — Microservices

SENG315 & SENG451 Fall 2026 — Homework III — **Group 12**

Hastane yönetim sistemi; her biri bağımsız olarak deploy edilen ve kendi veritabanına sahip üç microservice'ten oluşur.

| Servis | Sorumlu | Görev | Veritabanı |
|---|---|---|---|
| Patient Records Service | Mübeccel | Hasta kayıtları | patient-db (D1) |
| Appointment Service | Sena | Randevular | appointment-db (D1) |
| Billing Service | Deniz | Faturalar | billing-db (D1) |
| Frontend (UI) | Mübeccel | HTML/CSS/JS + Bootstrap | — |

**Teknolojiler:** JavaScript, Cloudflare Workers (servisler), Cloudflare D1 (veritabanları), Cloudflare Pages (arayüz), Bootstrap.

## Klasör yapısı
```
services/
  patient-service/      -> Cloudflare Worker
  appointment-service/  -> Cloudflare Worker
  billing-service/      -> Cloudflare Worker
frontend/               -> Cloudflare Pages
docs/                   -> mimari diyagram, rapor, sunum
```

## Örnek akış
1. UI'dan hasta eklenir → Patient Service
2. Randevu oluşturulur → Appointment Service, Patient Service'ten hastayı doğrular
3. Randevu tamamlanır → Appointment Service, Billing Service'e fatura oluşturma isteği atar
4. Fatura ödenir → Billing Service

## Bir servisi yerelde çalıştırma
```bash
cd services/patient-service
npm install
npm run db:init:local
npm run dev        # http://localhost:8787/patients
```

## Çalışma kuralları
- Herkes kendi servisi için ayrı branch açar (`feature/patient-service` gibi), bitince Pull Request ile `main`'e birleştirir.
- Küçük ve sık commit atın, mesajlar anlamlı olsun (`Add validation to POST /patients`).
