import assert from 'node:assert/strict';
import { test } from 'node:test';
import { distance, moveOnCampus, nearbyStop, walkable } from '../apps/web/app/k-campus-navigation';
import { afterGreetingPaint, istanbulGreeting, sessionDisplayName } from '../apps/web/lib/session-greeting';

test('Four directions and diagonal travel cover the same distance per second', () => {
  const start = { x: 10.5, z: 2.25 };
  for (const direction of [{ x: 1, z: 0 }, { x: -1, z: 0 }, { x: 0, z: -1 }, { x: 0, z: 1 }, { x: 1, z: 1 }]) {
    const end = moveOnCampus(start, direction, .05);
    assert.ok(Math.abs(distance(start, end) - .175) < 1e-8);
    if (direction.x === 0) assert.equal(end.x, start.x);
    if (direction.z === 0) assert.equal(end.z, start.z);
  }
});

test('Touch targets retain both coordinates and stop at their exact destination', () => {
  let position = { x: 10.5, z: 2.25 };
  const target = { x: 11.2, z: 1.5 };
  for (let i = 0; i < 60; i++) position = moveOnCampus(position, { x: target.x-position.x, z: target.z-position.z }, .016);
  assert.deepEqual(position, target);
});

test('Buildings stop K, walls allow sliding, and campus edges remain solid', () => {
  let position = { x: 2.7, z: 2.25 };
  for (let i = 0; i < 200; i++) position = moveOnCampus(position, { x: 0, z: -1 }, .05);
  assert.ok(position.z >= .85 && position.z < 1.03);
  const wall = {x:position.x,z:.85};
  const sliding = moveOnCampus(wall, { x: 1, z: -1 }, .05);
  assert.ok(sliding.x > wall.x);
  assert.equal(sliding.z, wall.z);
  for (const [start, direction] of [
    [{ x: -.79, z: 2 }, { x: -1, z: 0 }], [{ x: 31.99, z: 2 }, { x: 1, z: 0 }],
    [{ x: 10.5, z: -4.29 }, { x: 0, z: -1 }], [{ x: 10.5, z: 4.19 }, { x: 0, z: 1 }],
  ]) assert.deepEqual(moveOnCampus(start, direction, .05), start);
  assert.equal(walkable({ x: 29.2, z: -1.2 }), false);
});

test('Station cards require depth proximity and the main route remains walkable', () => {
  let position = { x: 1.7, z: 2.25 };
  const stops = new Set<number>();
  for (let i=0; i<170; i++) {
    position=moveOnCampus(position,{x:1,z:0},.05);
    assert.equal(walkable(position),true);
    const stop=nearbyStop(position); if(stop!==null)stops.add(stop);
  }
  assert.deepEqual([...stops],[0,1,2,3]);
  assert.equal(nearbyStop({x:29.2,z:-4.2}),null);
  assert.equal(nearbyStop({x:16.5,z:-4.2}),null);
  assert.equal(nearbyStop({x:29.2,z:2.25}),3);
});

test('Both successful roles supply a human name, without falling back to an email', () => {
  for(const role of ['DEALER','SUPER_ADMIN']) {
    const user={role,firstName:'  Test ',lastName:' Kullanıcısı ',email:'test@example.invalid'};
    assert.equal(sessionDisplayName(user),'Test Kullanıcısı');
  }
  assert.equal(sessionDisplayName({firstName:'test@example.invalid'}),'');
  assert.equal(sessionDisplayName(null),'');
});

test('Istanbul greetings use Turkey time across day boundaries', () => {
  for(const [utc,expected] of [
    ['2026-12-01T23:00:00Z','İyi geceler'], ['2026-12-02T02:00:00Z','Günaydın'],
    ['2026-12-02T08:00:00Z','İyi günler'], ['2026-12-02T15:00:00Z','İyi akşamlar'],
    ['2026-12-02T19:00:00Z','İyi geceler'],
  ]) assert.equal(istanbulGreeting(new Date(utc)),expected);
});

test('Navigation waits for a painted greeting frame, without a fixed timeout', () => {
  const frames=new Map<number,FrameRequestCallback>();let id=0,navigations=0;
  globalThis.requestAnimationFrame=callback=>{frames.set(++id,callback);return id;};
  globalThis.cancelAnimationFrame=id=>{frames.delete(id);};
  const advance=()=>{const pending=[...frames.values()];frames.clear();pending.forEach(callback=>callback(0));};
  const cancel=afterGreetingPaint(()=>navigations++);
  assert.equal(navigations,0);advance();assert.equal(navigations,0);advance();assert.equal(navigations,1);cancel();
  const cancelPending=afterGreetingPaint(()=>navigations++);advance();cancelPending();advance();assert.equal(navigations,1);
});
