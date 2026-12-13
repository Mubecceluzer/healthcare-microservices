// Base URLs of the independently deployed microservices.
// The UI talks to each service directly through its own REST API.
// Replace the Appointment and Billing URLs once Sena and Deniz deploy their services.
const SERVICES = {
  patient: {
    name: "Patient Records Service",
    url: "https://patient-service.mubeccel.workers.dev",
  },
  appointment: {
    name: "Appointment Service",
    url: "https://appointment-service.REPLACE_ME.workers.dev",
  },
  billing: {
    name: "Billing Service",
    url: "https://billing-service.REPLACE_ME.workers.dev",
  },
};

const DEPARTMENTS = ["Cardiology", "Dermatology", "Neurology", "Orthopedics", "Pediatrics", "General Medicine"];
