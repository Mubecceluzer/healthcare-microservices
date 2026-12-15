CREATE TABLE IF NOT EXISTS appointments (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  patientId INTEGER NOT NULL CHECK (patientId > 0),
  doctorName TEXT NOT NULL CHECK (length(trim(doctorName)) > 0),
  department TEXT NOT NULL CHECK (department IN ('Cardiology','Dermatology','Neurology','Orthopedics','Pediatrics','General Medicine')),
  date TEXT NOT NULL,
  time TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'scheduled' CHECK (status IN ('scheduled','completed','cancelled'))
);
CREATE INDEX IF NOT EXISTS idx_appointments_patientId ON appointments(patientId);
