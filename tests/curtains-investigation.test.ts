import { expect, it } from 'vitest';
import { content, eveningFor } from '../src/core/content';
import { initialState } from '../src/core/state';
import { step } from '../src/core/reducer';

for (const day of [1, 2]) {
  const schedule = eveningFor(content, day);
  for (const visitor of schedule.visitors) {
    for (const mode of ['footsteps', 'calm knock', 'startled knock', 'helper'] as const) {
      it(`day ${day}: ${visitor.id} ${mode} preserves a live scout and accepts its tap`, () => {
        const s = initialState();
        s.day = day; s.phase = 'care'; s.part = 'evening';
        const scoutIdx = schedule.windowThings.findIndex(w=>w.suspicious);
        const id = schedule.windowThings[scoutIdx].id;
        s.evening.visitorIdx = schedule.visitors.indexOf(visitor);
        s.evening.windowIdx = scoutIdx;
        s.evening.t = visitor.at - (mode === 'footsteps' ? visitor.warn : 0) - 1;
        s.evening.window = {id, until: visitor.at+20};
        s.dragon.calm = mode === 'calm knock' ? 100 : 20;
        if (mode === 'helper') s.world.circle.push(visitor.member);
        if (mode !== 'footsteps') s.evening.visitor = {id:visitor.id,knockAt:visitor.at};
        const r = step(s,{type:'tick',dt:1});
        const expected = mode === 'footsteps' ? 'footsteps' : mode === 'helper' ? 'helper-visit' : 'knock';
        expect(r.events.some(e=>e.type===expected)).toBe(true);
        expect(r.state.evening.window?.id).toBe(id);
        if (mode === 'startled knock') {
          const waiting = step(r.state, {type:'tick',dt:20}).state;
          expect(waiting.evening.t).toBe(r.state.evening.t);
          expect(waiting.evening.window).toEqual(r.state.evening.window);
        }
        const tapped=step(r.state,{type:'windowTap',thingId:id});
        expect(tapped.state.evening.spotted).toBe(1);
        expect(tapped.events).toContainEqual({type:'spotted',thingId:id,suspicious:true});
      });
    }
  }
}
