export const API_URL = "http://localhost:8000";
export const WS_URL = "ws://localhost:8000";

async function request(path, options) {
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
      status: "assigned",
      assigned_guardian_id: guardianId,
    }),
  });

export const getMessages = (chatId, userId, isGuardian) =>
  request(
    `/chats/${chatId}/messages?user_id=${encodeURIComponent(userId)}&isGuardian=${isGuardian}`,
  );
