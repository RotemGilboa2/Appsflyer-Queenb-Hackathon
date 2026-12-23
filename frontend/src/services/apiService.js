export const API_URL = "http://localhost:8000";
export const WS_URL = "ws://localhost:8000";

async function request(path, options) {
  console.log("API request:", path, options);
  const res = await fetch(API_URL + path, {
    headers: { "Content-Type": "application/json" },
    ...options,
  });
  if (!res.ok) throw new Error(`Server error ${res.status}`);
  return res.json();
}

export const getHelpRequests = () => request("/help-requests");

export const takeHelpRequest = (requestId, guardianId) =>
  request(`/help-requests/${requestId}`, {
    method: "PATCH",
    body: JSON.stringify({
      status: "in_progress",
      guardian_id: guardianId,
    }),
  });

export const getMessages = (chatId, userId, role) => {
  const params = new URLSearchParams();
  if (userId) params.set("user_id", userId);
  if (role) params.set("role", role);
  const query = params.toString() ? `?${params.toString()}` : "";
  return request(`/chats/${chatId}/messages${query}`);
};

export const getActiveHelpRequest = (userId) =>
  request(`/help-requests/active?user_id=${encodeURIComponent(userId)}`);

export const reopenHelpRequest = (requestId) =>
  request(`/help-requests/${encodeURIComponent(requestId)}`, {
    method: "PATCH",
    body: JSON.stringify({
      status: "new",
      guardian_id: null,
    }),
  });

export const closeHelpRequest = (requestId) =>
  request(`/help-requests/${encodeURIComponent(requestId)}`, {
    method: "PATCH",
    body: JSON.stringify({
      status: "closed",
      guardian_id: null,
    }),
  });

export const sendLearningMessage = (message, history) =>
  request("/learning-chat", {
    method: "POST",
    body: JSON.stringify({
      message,
      history,
    }),
  });
