import { afterEach, expect, it, vi } from 'vitest';
vi.mock('../src/audio/music', () => ({ music: {} }));
vi.mock('../src/audio/sfx', () => ({ sfx: { play: vi.fn() } }));
import { Hud } from '../src/ui/hud';
import { initialState, type GameEvent } from '../src/core/state';

// Test real HUD handlers and timer ordering with DOM stubs; this does not test layout or browser hit detection.
interface TestHud {
  state: ReturnType<typeof initialState>;
  paused: boolean;
  cardOpen: boolean;
  onEvent(event: GameEvent): void;
  onWindowTap(id:string): void;
  dispatch: ReturnType<typeof vi.fn>;
  toast: ReturnType<typeof vi.fn>;
  card: ReturnType<typeof vi.fn>;
}
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });
for (const day of [1,2]) {
  for (const kind of ['footsteps','helper-visit','calm knock','startled knock'] as const) {
    it(`day ${day}: HUD ${kind} input and dialog delay`, () => {
      vi.useFakeTimers();
      const elements = new Map<string, {hidden:boolean;innerHTML:string;classList:{toggle:ReturnType<typeof vi.fn>};querySelectorAll:()=>never[]}>();
      for (const id of ['#panel','#overlay','#msgcard','#tray']) elements.set(id,{hidden:true,innerHTML:'',classList:{toggle:vi.fn()},querySelectorAll:()=>[]});
      vi.stubGlobal('document',{querySelector:(s:string)=>elements.get(s),querySelectorAll:()=>[]});
      const h = Object.create(Hud.prototype) as TestHud;
      h.state=initialState(); h.state.day=day; h.state.phase='care'; h.state.part='evening'; h.state.dragon.name='Pip';
      h.paused=false; h.cardOpen=false;
      h.dispatch=vi.fn(); h.toast=vi.fn(); h.card=vi.fn(()=>{h.cardOpen=true;elements.get('#msgcard')!.hidden=false;});
      const event:GameEvent = kind==='calm knock'||kind==='startled knock'
        ? {type:'knock',visitorId:'mom',calm:kind==='calm knock'}
        : {type:kind,visitorId:'mom',...(kind==='footsteps'?{seconds:12}:{})} as GameEvent;
      if(kind==='startled knock') h.state.evening.awaiting='mom';
      h.onEvent(event);
      h.onWindowTap(day===1?'blink':'blink3');
      expect(h.dispatch).toHaveBeenCalledTimes(1);
      // A successful spot during the delay opens its feedback before the pending visitor dialog.
      h.onEvent({type:'spotted',thingId:day===1?'blink':'blink3',suspicious:true});
      vi.advanceTimersByTime(1500);
      if(kind==='startled knock') {
        expect(h.paused).toBe(true);
        expect(elements.get('#overlay')!.hidden).toBe(false);
        expect(elements.get('#msgcard')!.hidden).toBe(true);
        h.onWindowTap(day===1?'blink':'blink3');
        expect(h.dispatch).toHaveBeenCalledTimes(1);
      } else {
        expect(h.paused).toBe(false);
        expect(elements.get('#overlay')!.hidden).toBe(true);
      }
    });
  }
}
