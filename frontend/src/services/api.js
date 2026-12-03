
const API_BASE_URL = "http://localhost:5000/api";

export async function getDashboardSummary() {
  const response = await fetch(
    `${API_BASE_URL}/dashboard/summary`
  );

  if (!response.ok) {
    throw new Error("Unable to fetch dashboard data");
  }

  return response.json();
}
