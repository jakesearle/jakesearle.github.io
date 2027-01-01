/** Checks firestore.rules against the emulator. Run with `npm run test:rules`. */
import { readFileSync } from 'node:fs';
import { afterAll, beforeAll, beforeEach, describe, it } from 'vitest';
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
  type RulesTestEnvironment,
} from '@firebase/rules-unit-testing';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
  type Firestore,
} from 'firebase/firestore';

const GAME = {
  teamA: ['p1', 'p2'],
  teamB: ['p3', 'p4'],
  target: 1000,
  rounds: [],
  createdAt: 1,
};

let env: RulesTestEnvironment;
/** Shaped like a real Firebase user ID. */
const NEW_ID = 'abcdefghijklmnopqrstuvwxyz12';

let owner: Firestore;
let member: Firestore;
let stranger: Firestore;
let anonymous: Firestore;

beforeAll(async () => {
  env = await initializeTestEnvironment({
    projectId: 'demo-tichu',
    firestore: { rules: readFileSync('firestore.rules', 'utf8') },
  });
  const as = (uid: string) => env.authenticatedContext(uid).firestore() as unknown as Firestore;
  owner = as('owner');
  member = as('member');
  stranger = as('stranger');
  anonymous = env.unauthenticatedContext().firestore() as unknown as Firestore;
});

beforeEach(async () => {
  await env.clearFirestore();
  await env.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore() as unknown as Firestore;
    await setDoc(doc(db, 'members/owner'), { owner: true });
    await setDoc(doc(db, 'members/member'), {});
    await setDoc(doc(db, 'players/p1'), { name: 'Ann' });
    await setDoc(doc(db, 'games/g1'), GAME);
  });
});

afterAll(() => env.cleanup());

describe('people who are not approved', () => {
  it('cannot read or write anything, signed in or not', async () => {
    for (const db of [stranger, anonymous]) {
      await assertFails(getDocs(collection(db, 'players')));
      await assertFails(getDocs(collection(db, 'games')));
      await assertFails(getDoc(doc(db, 'games/g1')));
      await assertFails(setDoc(doc(db, 'players/p9'), { name: 'Eve' }));
      await assertFails(setDoc(doc(db, 'games/g9'), GAME));
      await assertFails(updateDoc(doc(db, 'games/g1'), { rounds: [{}] }));
      await assertFails(deleteDoc(doc(db, 'games/g1')));
    }
  });

  it('can check their own approval, but not grant it or see others', async () => {
    await assertSucceeds(getDoc(doc(stranger, 'members/stranger')));
    await assertFails(setDoc(doc(stranger, 'members/stranger'), {}));
    await assertFails(getDoc(doc(stranger, 'members/member')));
    await assertFails(getDocs(collection(stranger, 'members')));
  });
});

describe('approved scorekeepers', () => {
  it('can read and write players and games', async () => {
    await assertSucceeds(getDocs(collection(member, 'players')));
    await assertSucceeds(getDocs(collection(member, 'games')));
    await assertSucceeds(setDoc(doc(member, 'players/p2'), { name: 'Bob' }));
    await assertSucceeds(setDoc(doc(member, 'games/g2'), GAME));
    await assertSucceeds(updateDoc(doc(member, 'games/g1'), { rounds: [{ first: 'p1' }] }));
    await assertSucceeds(deleteDoc(doc(member, 'games/g1')));
    await assertSucceeds(deleteDoc(doc(member, 'players/p1')));
  });

  it('cannot approve other people, see the list, or make themselves owner', async () => {
    await assertFails(setDoc(doc(member, `members/${NEW_ID}`), { name: 'Eve' }));
    await assertFails(getDocs(collection(member, 'members')));
    await assertFails(updateDoc(doc(member, 'members/member'), { owner: true }));
    await assertFails(setDoc(doc(member, 'members/member'), { owner: true }));
    await assertFails(setDoc(doc(member, 'members/stranger'), {}));
    await assertFails(deleteDoc(doc(member, 'members/member')));
  });

  it('can give a player an emoji, or clear it', async () => {
    await assertSucceeds(updateDoc(doc(member, 'players/p1'), { name: 'Ann', icon: '🐉' }));
    await assertSucceeds(updateDoc(doc(member, 'players/p1'), { icon: '👩🏽‍❤️‍💋‍👨🏽' }));
    await assertSucceeds(updateDoc(doc(member, 'players/p1'), { icon: '' }));
    await assertFails(updateDoc(doc(member, 'players/p1'), { icon: 'x'.repeat(17) }));
    await assertFails(updateDoc(doc(member, 'players/p1'), { icon: 7 }));
    await assertFails(updateDoc(doc(stranger, 'players/p1'), { icon: '🐉' }));
  });

  it('cannot store extra details about a player', async () => {
    await assertFails(setDoc(doc(member, 'players/p2'), { name: 'Bob', email: 'b@example.com' }));
    await assertFails(setDoc(doc(member, 'players/p2'), { name: '' }));
    await assertFails(setDoc(doc(member, 'players/p2'), { name: 'x'.repeat(31) }));
  });

  it('cannot save a malformed game or swap the teams of an existing one', async () => {
    await assertFails(setDoc(doc(member, 'games/g2'), { ...GAME, teamB: ['p1', 'p4'] }));
    await assertFails(setDoc(doc(member, 'games/g2'), { ...GAME, teamA: ['p1'] }));
    await assertFails(setDoc(doc(member, 'games/g2'), { ...GAME, note: 'hi' }));
    await assertFails(updateDoc(doc(member, 'games/g1'), { teamA: ['p5', 'p6'] }));
  });

  it('cannot use collections the rules do not mention', async () => {
    await assertFails(setDoc(doc(member, 'other/x'), {}));
  });
});

describe('the owner', () => {
  it('can list, add and remove scorekeepers', async () => {
    await assertSucceeds(getDocs(collection(owner, 'members')));
    await assertSucceeds(setDoc(doc(owner, `members/${NEW_ID}`), { name: 'Bea' }));
    await assertSucceeds(
      getDocs(
        collection(env.authenticatedContext(NEW_ID).firestore() as unknown as Firestore, 'games')
      )
    );
    await assertSucceeds(deleteDoc(doc(owner, `members/${NEW_ID}`)));
    await assertSucceeds(deleteDoc(doc(owner, 'members/member')));
  });

  it('cannot make more owners, remove an owner, or add a malformed entry', async () => {
    await assertFails(setDoc(doc(owner, `members/${NEW_ID}`), { name: 'Bea', owner: true }));
    await assertFails(updateDoc(doc(owner, 'members/member'), { owner: true }));
    await assertFails(deleteDoc(doc(owner, 'members/owner')));
    await assertFails(setDoc(doc(owner, 'members/too-short'), { name: 'Bea' }));
    await assertFails(setDoc(doc(owner, `members/${NEW_ID}`), {}));
  });

  it('loses those powers when removed', async () => {
    await env.withSecurityRulesDisabled((ctx) =>
      deleteDoc(doc(ctx.firestore() as unknown as Firestore, 'members/owner'))
    );
    await assertFails(getDocs(collection(owner, 'members')));
    await assertFails(setDoc(doc(owner, `members/${NEW_ID}`), { name: 'Bea' }));
  });
});
