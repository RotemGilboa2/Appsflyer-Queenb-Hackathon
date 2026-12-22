// MOCK auth service. Replace the inside of these functions with Firebase Auth later.
// Passwords are NOT saved or checked here.
const USERS_KEY = "mockUsers";
const CURRENT_KEY = "mockCurrentUser";

const wait = () => new Promise((resolve) => setTimeout(resolve, 600));
const read = (key, fallback) => JSON.parse(localStorage.getItem(key)) ?? fallback;
const normalize = (email) => email.trim().toLowerCase();

export async function signUp({ name, email }) {
  await wait();
  const users = read(USERS_KEY, []);
  if (users.some((u) => u.email === normalize(email))) {
    throw new Error("An account with this email already exists");
  }
  // "u1" is the guardian id that the chat already uses
  const user = { id: "u1", name: name.trim(), email: normalize(email), role: "guardian" };
  localStorage.setItem(USERS_KEY, JSON.stringify([...users, user]));
  localStorage.setItem(CURRENT_KEY, JSON.stringify(user));
  return user;
}

export async function signIn({ email }) {
  await wait();
  const user = read(USERS_KEY, []).find((u) => u.email === normalize(email));
  if (!user) throw new Error("No account found. Please sign up first");
  localStorage.setItem(CURRENT_KEY, JSON.stringify(user));
  return user;
}

export function getCurrentUser() {
  return read(CURRENT_KEY, null);
}

export function signOut() {
  localStorage.removeItem(CURRENT_KEY);
}
