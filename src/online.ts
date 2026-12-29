import { useSyncExternalStore } from 'react';
import { io } from 'socket.io-client';
import type { Ack, OnlineState } from '../shared/online';
export const socket = io({ autoConnect: false });
type Store = { game: OnlineState | null; connected: boolean; notice: string; received: number };
let state: Store = { game:null, connected:false, notice:'', received:Date.now() };
const listeners = new Set<() => void>();
let previouslyConnected = false;
function update(next: Partial<Store>) { state = { ...state, ...next }; listeners.forEach(l => l()); }
function subscribe(listener: () => void) { listeners.add(listener); return () => { listeners.delete(listener); }; }
export function useOnline() { return useSyncExternalStore(subscribe, () => state); }
socket.on('connect', () => {
  if (previouslyConnected && !socket.recovered && state.game?.status === 'live') update({game:null,notice:'The previous connection could not be restored.'});
  update({connected:true}); previouslyConnected = true; socket.emit('game:resume');
});
socket.on('disconnect', () => update({connected:false,notice:'Connection lost. Reconnecting…'}));
socket.on('connect_error', () => update({connected:false,notice:'Unable to reach the game server. Retrying…'}));
socket.on('game:state', (game: OnlineState) => {
  if (game.status === 'live') localStorage.setItem('gambitlab:live',String(Date.now()));
  else localStorage.removeItem('gambitlab:live');
  update({game,received:Date.now(),notice:''});
});
export function clearOnline() { update({game:null,notice:''}); }
export function command(event: string, ...args: unknown[]): Promise<Ack> {
  return new Promise(resolve => {
    if (!socket.connected) { resolve({ok:false,error:'Connect to the game server first.'}); return; }
    socket.timeout(5000).emit(event,...args,(error: Error | null, ack: Ack) => resolve(error ? {ok:false,error:'The server did not respond.'} : ack));
  });
}
