import type { FirebaseOptions } from 'firebase/app';

/**
 * From the Firebase console: Project settings → General → Your apps.
 *
 * These values are meant to be public: they say which project to talk to, and
 * grant nothing. Access is decided by firestore.rules. Never put a service
 * account key in this repo. Setup steps are in docs/tichu.md.
 */
export const firebaseConfig: FirebaseOptions = {
  apiKey: 'AIzaSyAOI-mf-dAOZ6mFgbpPyYiIsTpQZELK4d8',
  authDomain: 'jake-tichu.firebaseapp.com',
  projectId: 'jake-tichu',
  appId: '1:580609106725:web:edec51c97605da109970cc',
};
