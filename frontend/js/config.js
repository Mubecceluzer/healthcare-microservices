// Base URLs of the independently deployed microservices.
// The UI talks to each service directly through its own REST API.
const SERVICES = {
  patient: {
    name: "Patient Records Service",
    url: "https://patient-service.mubeccel.workers.dev",
  },
  appointment: {
    name: "Appointment Service",
    url: "https://appointment-service.senazelzele.workers.dev",
  },
  billing: {
    name: "Billing Service",
    url: "https://billing-service.denizak-ank.workers.dev",
  },
};

const DEPARTMENTS = ["Cardiology", "Dermatology", "Neurology", "Orthopedics", "Pediatrics", "General Medicine"];
