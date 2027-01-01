/**
 * Login and data for the Tichu scorecard. Import this lazily and only in the
 * browser: it pulls in the Firebase SDK.
 *
 * Writes aren't awaited. Firestore applies them locally at once and syncs when
 * it can, and its promises don't settle while the phone is offline.
 */
import { computed, ref, shallowRef } from 'vue';
import { initializeApp } from 'firebase/app';
import {
  connectAuthEmulator,
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithCredential,
  signInWithPopup,
  signOut as authSignOut,
} from 'firebase/auth';
import {
  clearIndexedDbPersistence,
  collection,
  connectFirestoreEmulator,
  deleteDoc,
  doc,
  initializeFirestore,
  onSnapshot,
  persistentLocalCache,
  persistentMultipleTabManager,
  setDoc,
  terminate,
  updateDoc,
  type FirestoreError,
} from 'firebase/firestore';
import { firebaseConfig } from './tichu-firebase-config';
import type { Game, Player, Round } from './tichu';

export type Status =
  'not-configured' | 'loading' | 'signed-out' | 'not-approved' | 'offline' | 'ready';

/** Someone who can open the scorecard. Only an owner can add or remove them. */
export interface Scorekeeper {
  id: string;
  name: string;
  owner: boolean;
}

/** `VITE_TICHU_EMULATOR=1 npm run dev` uses local emulators and a fake login. */
const useEmulator = import.meta.env.DEV && !!import.meta.env.VITE_TICHU_EMULATOR;

export function createTichuStore() {
  const status = ref<Status>('loading');
  const error = ref('');
  const uid = ref('');
  const players = shallowRef<Player[]>([]);
  const games = shallowRef<Game[]>([]);
  const isOwner = ref(false);
  const scorekeepers = shallowRef<Scorekeeper[]>([]);
  const unsyncedPlayers = ref(false);
  const unsyncedGames = ref(false);
  const unsynced = computed(() => unsyncedPlayers.value || unsyncedGames.value);

  const config = useEmulator ? { apiKey: 'demo', projectId: 'demo-tichu' } : firebaseConfig;
  if (!config.apiKey) status.value = 'not-configured';

  const app = initializeApp(config.apiKey ? config : { apiKey: 'unset', projectId: 'unset' });
  const auth = getAuth(app);
  const db = initializeFirestore(app, {
    localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }),
  });
  if (useEmulator) {
    connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
    connectFirestoreEmulator(db, '127.0.0.1', 8080);
  }

  let stopMember = () => {};
  let stopData = () => {};
  let stopScorekeepers = () => {};

  function fail(e: unknown) {
    console.error(e);
    const code = (e as FirestoreError).code;
    error.value =
      code === 'permission-denied'
        ? "The database turned that down. You may no longer have access, or the change wasn't valid."
        : 'Something went wrong. Check your connection and try again.';
  }

  function listenToData() {
    stopData();
    const meta = { includeMetadataChanges: true };
    const stopPlayers = onSnapshot(
      collection(db, 'players'),
      meta,
      (snap) => {
        unsyncedPlayers.value = snap.metadata.hasPendingWrites;
        players.value = snap.docs
          .map((d): Player => ({ id: d.id, name: d.data().name, icon: d.data().icon ?? '' }))
          .sort((a, b) => a.name.localeCompare(b.name));
      },
      fail
    );
    const stopGames = onSnapshot(
      collection(db, 'games'),
      meta,
      (snap) => {
        unsyncedGames.value = snap.metadata.hasPendingWrites;
        games.value = snap.docs
          .map((d) => ({ ...d.data(), id: d.id }) as Game)
          .sort((a, b) => b.createdAt - a.createdAt);
      },
      fail
    );
    stopData = () => {
      stopPlayers();
      stopGames();
      stopData = () => {};
    };
  }

  function listenToScorekeepers() {
    const stop = onSnapshot(
      collection(db, 'members'),
      (snap) => {
        scorekeepers.value = snap.docs
          .map((d) => ({ id: d.id, name: d.data().name ?? '', owner: d.data().owner === true }))
          .sort((a, b) => Number(b.owner) - Number(a.owner) || a.name.localeCompare(b.name));
      },
      fail
    );
    stopScorekeepers = () => {
      stop();
      scorekeepers.value = [];
      stopScorekeepers = () => {};
    };
  }

  if (config.apiKey) {
    onAuthStateChanged(auth, (user) => {
      stopMember();
      stopData();
      stopScorekeepers();
      isOwner.value = false;
      uid.value = user?.uid ?? '';
      if (!user) {
        status.value = 'signed-out';
        return;
      }
      status.value = 'loading';
      // Live, so the app opens by itself the moment someone is approved.
      stopMember = onSnapshot(
        doc(db, 'members', user.uid),
        { includeMetadataChanges: true },
        (snap) => {
          const owner = snap.data()?.owner === true;
          if (owner !== isOwner.value) {
            isOwner.value = owner;
            if (owner) listenToScorekeepers();
            else stopScorekeepers();
          }
          if (snap.exists()) {
            if (status.value !== 'ready') listenToData();
            status.value = 'ready';
          } else {
            stopData();
            status.value = snap.metadata.fromCache ? 'offline' : 'not-approved';
          }
        },
        fail
      );
    });
  }

  async function signIn() {
    error.value = '';
    try {
      if (useEmulator) {
        const fake = JSON.stringify({ sub: 'dev-scorekeeper', email: 'dev@example.com' });
        await signInWithCredential(auth, GoogleAuthProvider.credential(fake));
      } else {
        await signInWithPopup(auth, new GoogleAuthProvider());
      }
    } catch (e) {
      const code = (e as { code?: string }).code;
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') return;
      console.error(e);
      error.value =
        code === 'auth/popup-blocked'
          ? 'Your browser blocked the sign-in window. Allow pop-ups for this site and try again.'
          : code === 'auth/unauthorized-domain'
            ? "This address isn't on Firebase's list of authorized domains yet."
            : "Couldn't sign in. Check your connection and try again.";
    }
  }

  /** Signs out and wipes this device's copy of the scores, so warn first if any are `unsynced`. */
  async function signOut() {
    error.value = '';
    stopMember();
    stopData();
    stopScorekeepers();
    await authSignOut(auth);
    try {
      await terminate(db);
      await clearIndexedDbPersistence(db);
    } catch (e) {
      // Another open tab can hold the cache. It's wiped when that tab signs out.
      console.warn(e);
    }
    // A terminated database can't be reused, so start fresh.
    location.reload();
  }

  function addScorekeeper(id: string, name: string) {
    setDoc(doc(db, 'members', id), { name }).catch(fail);
  }

  function removeScorekeeper(id: string) {
    deleteDoc(doc(db, 'members', id)).catch(fail);
  }

  function addPlayer(name: string): string {
    const ref = doc(collection(db, 'players'));
    setDoc(ref, { name }).catch(fail);
    return ref.id;
  }

  function updatePlayer(id: string, name: string, icon: string) {
    updateDoc(doc(db, 'players', id), { name, icon }).catch(fail);
  }

  function deletePlayer(id: string) {
    deleteDoc(doc(db, 'players', id)).catch(fail);
  }

  function addGame(game: Pick<Game, 'teamA' | 'teamB' | 'target'>): string {
    const ref = doc(collection(db, 'games'));
    setDoc(ref, { ...game, rounds: [], createdAt: Date.now() }).catch(fail);
    return ref.id;
  }

  function saveRounds(id: string, rounds: Round[]) {
    updateDoc(doc(db, 'games', id), { rounds }).catch(fail);
  }

  function deleteGame(id: string) {
    deleteDoc(doc(db, 'games', id)).catch(fail);
  }

  return {
    status,
    error,
    uid,
    players,
    games,
    unsynced,
    isOwner,
    scorekeepers,
    addScorekeeper,
    removeScorekeeper,
    signIn,
    signOut,
    addPlayer,
    updatePlayer,
    deletePlayer,
    addGame,
    saveRounds,
    deleteGame,
  };
}

export type TichuStore = ReturnType<typeof createTichuStore>;
