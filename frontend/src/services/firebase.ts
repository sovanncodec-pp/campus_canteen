import { getApp, getApps, initializeApp } from 'firebase/app';
import {
  createUserWithEmailAndPassword,
  getAuth,
  GoogleAuthProvider,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile as updateFirebaseProfile,
} from 'firebase/auth';
import firebaseConfig from '../../../firebase-applet-config.json';

const app = getApps().length ? getApp() : initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const googleAuthProvider = new GoogleAuthProvider();

export const signInWithGoogle = () => signInWithPopup(auth, googleAuthProvider);

export const signInWithEmail = (email: string, password: string) =>
  signInWithEmailAndPassword(auth, email.trim(), password);

export async function signUpWithEmail(params: {
  name: string;
  email: string;
  password: string;
}) {
  const credential = await createUserWithEmailAndPassword(
    auth,
    params.email.trim(),
    params.password,
  );
  const cleanName = params.name.trim();
  if (cleanName) {
    await updateFirebaseProfile(credential.user, { displayName: cleanName });
    // Force token refresh so the server reads the updated display name
    await credential.user.getIdToken(true);
  }
  return credential;
}

export const requestPasswordReset = (email: string) =>
  sendPasswordResetEmail(auth, email.trim());

export const logOut = () => signOut(auth);

export function friendlyAuthError(err: unknown, kh = false): string {
  const code =
    err && typeof err === 'object' && 'code' in err && typeof err.code === 'string'
      ? err.code
      : '';
  switch (code) {
    case 'auth/invalid-email':
      return kh
        ? 'សូមបញ្ចូលអាសយដ្ឋានអ៊ីមែលដែលត្រឹមត្រូវ។'
        : 'Enter a valid email address.';
    case 'auth/user-disabled':
      return kh
        ? 'គណនីនេះត្រូវបានផ្អាក។'
        : 'This account has been disabled.';
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return kh
        ? 'អ៊ីមែល ឬពាក្យសម្ងាត់មិនត្រឹមត្រូវទេ។'
        : 'Incorrect email or password.';
    case 'auth/email-already-in-use':
      return kh
        ? 'អ៊ីមែលនេះមានគណនីរួចហើយ។ សូមចូលប្រើ។'
        : 'An account with this email already exists. Try signing in instead.';
    case 'auth/weak-password':
      return kh
        ? 'ពាក្យសម្ងាត់ត្រូវមានយ៉ាងតិច ៦ តួអក្សរ។'
        : 'Use a password with at least 6 characters.';
    case 'auth/too-many-requests':
      return kh
        ? 'ព្យាយាមច្រើនដងពេក។ សូមរង់ចាំបន្តិចហើយសាកល្បងម្ដងទៀត។'
        : 'Too many attempts. Please wait a moment and try again.';
    case 'auth/popup-closed-by-user':
      return kh ? 'ការចូលប្រើ Google ត្រូវបានបោះបង់។' : 'Google sign-in was cancelled.';
    case 'auth/operation-not-allowed':
      return kh
        ? 'ការចូលប្រើដោយអ៊ីមែលមិនទាន់បានបើកទេ។ សូមប្រើ Google ឬបើក Email/Password នៅក្នុង Firebase Console។'
        : 'Email/password sign-in is not enabled yet. Enable Email/Password in your Firebase Console Authentication settings, or continue with Google.';
    default:
      return err instanceof Error && err.message
        ? err.message
        : kh
          ? 'មិនអាចចូលប្រើបានទេ។ សូមសាកល្បងម្ដងទៀត។'
          : 'Unable to sign in. Please try again.';
  }
}

export async function authFetch(input: string, init: RequestInit = {}): Promise<Response> {
  await auth.authStateReady();
  const user = auth.currentUser;
  if (!user) {
    throw new Error('Sign in to continue.');
  }
  const token = await user.getIdToken();
  const headers = new Headers(init.headers);
  headers.set('Authorization', `Bearer ${token}`);
  if (typeof init.body === 'string' && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  return fetch(input, { ...init, headers });
}
