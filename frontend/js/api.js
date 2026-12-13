// Small HTTP client shared by all UI modules.
// Every call targets one microservice; failures are converted into ApiError objects
// so the UI can show a clear message (e.g. validation errors or an unavailable service).

class ApiError extends Error {
  constructor(status, message, details = []) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

async function apiRequest(serviceKey, path, { method = "GET", body } = {}) {
  const service = SERVICES[serviceKey];
  let response;
  try {
    response = await fetch(service.url + path, {
      method,
      headers: body ? { "Content-Type": "application/json" } : undefined,
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    // Network error: the service is down or unreachable
    throw new ApiError(0, `${service.name} is unreachable. Please try again later.`);
  }

  let data = null;
  try {
    data = await response.json();
  } catch {
    /* empty or non-JSON body */
  }

  if (!response.ok) {
    throw new ApiError(
      response.status,
      data?.error || `${service.name} returned an error (${response.status})`,
      data?.details || []
    );
  }
  return data;
}

// Checks the /health endpoint of a service (used for the status badges in the navbar)
async function checkHealth(serviceKey) {
  try {
    await apiRequest(serviceKey, "/health");
    return true;
  } catch {
    return false;
  }
}
