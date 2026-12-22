import { getAuth, signInAnonymously } from "firebase/auth";
import "../firebaseConfig.js";

const auth = getAuth();
let pendingSignIn = null;

export async function getAnonymousUid() {
  await auth.authStateReady();

  if (auth.currentUser) {
    if (!auth.currentUser.isAnonymous) {
      throw new Error("An anonymous user is required");
    }

    return auth.currentUser.uid;
  }

  if (!pendingSignIn) {
    pendingSignIn = signInAnonymously(auth)
      .then((credential) => credential.user.uid)
      .finally(() => {
        pendingSignIn = null;
      });
  }

  return pendingSignIn;
}
