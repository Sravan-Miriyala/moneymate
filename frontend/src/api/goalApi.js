const API = (import.meta.env.VITE_API_BASE_URL || "http://localhost:5000").replace(/\/$/, "");

export async function fetchGoals(accessToken) {
  const res = await fetch(`${API}/api/goals`, {
    headers: { "Authorization": `Bearer ${accessToken}` }
  });
  if (!res.ok) throw new Error("Failed to load goals");
  const data = await res.json();
  return data.data || [];
}

export async function createGoal(accessToken, goalData) {
  const res = await fetch(`${API}/api/goals`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${accessToken}`
    },
    body: JSON.stringify(goalData)
  });
  if (!res.ok) throw new Error("Failed to create goal");
  const data = await res.json();
  return data.data;
}

export async function updateGoal(accessToken, goalKey, goalData) {
  const res = await fetch(`${API}/api/goals/${encodeURIComponent(goalKey)}`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${accessToken}`
    },
    body: JSON.stringify(goalData)
  });
  if (!res.ok) throw new Error("Failed to update goal");
  const data = await res.json();
  return data.data;
}

export async function deleteGoal(accessToken, goalKey) {
  const res = await fetch(`${API}/api/goals/${encodeURIComponent(goalKey)}`, {
    method: "DELETE",
    headers: { "Authorization": `Bearer ${accessToken}` }
  });
  if (!res.ok) throw new Error("Failed to delete goal");
}

export async function contributeToGoal(accessToken, goalKey, amountPaise) {
  const res = await fetch(`${API}/api/goals/${encodeURIComponent(goalKey)}/contribute`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${accessToken}`
    },
    body: JSON.stringify({ amountPaise })
  });
  if (!res.ok) throw new Error("Failed to add contribution");
  const data = await res.json();
  return data.data;
}