DROP TABLE IF EXISTS patients;

CREATE TABLE patients (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  fullName   TEXT NOT NULL,
  birthDate  TEXT NOT NULL,
  gender     TEXT NOT NULL,
  phone      TEXT,
  email      TEXT,
  bloodType  TEXT,
  allergies  TEXT,
  createdAt  TEXT DEFAULT CURRENT_TIMESTAMP
);

INSERT INTO patients (fullName, birthDate, gender, phone, email, bloodType, allergies) VALUES
  ('Ayşe Yılmaz', '1990-04-12', 'female', '05321234567', 'ayse@example.com', 'A+', 'Penicillin'),
  ('Mehmet Demir', '1985-09-30', 'male', '05437654321', 'mehmet@example.com', '0-', NULL);
