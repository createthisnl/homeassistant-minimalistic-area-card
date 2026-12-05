import { actionHandlerBind } from '../src/action-handler-directive';

beforeEach(() => jest.useFakeTimers());
afterEach(() => {
  jest.clearAllTimers();
  jest.useRealTimers();
});

test('updates double-tap detection on an already bound element after an editor change', () => {
  const button = document.createElement('button');
  const actions: string[] = [];
  button.addEventListener('action', (ev) => actions.push((ev as CustomEvent).detail.action));
  actionHandlerBind(button, { hasHold: false, hasDoubleClick: false });
  button.dispatchEvent(new MouseEvent('click', { detail: 1 }));
  expect(actions).toEqual(['tap']);

  actionHandlerBind(button, { hasHold: false, hasDoubleClick: true });
  button.dispatchEvent(new MouseEvent('click', { detail: 1 }));
  button.dispatchEvent(new MouseEvent('click', { detail: 2 }));
  jest.runOnlyPendingTimers();
  expect(actions).toEqual(['tap', 'double_tap']);

  actionHandlerBind(button, { hasHold: false, hasDoubleClick: false });
  button.dispatchEvent(new MouseEvent('click', { detail: 1 }));
  expect(actions).toEqual(['tap', 'double_tap', 'tap']);
});

test('respects disabling the hold action on an already bound element', () => {
  const button = document.createElement('button');
  const actions: string[] = [];
  button.addEventListener('action', (ev) => actions.push((ev as CustomEvent).detail.action));
  actionHandlerBind(button, { hasHold: true });
  actionHandlerBind(button, { hasHold: false });
  button.dispatchEvent(new MouseEvent('mousedown'));
  jest.advanceTimersByTime(600);
  button.dispatchEvent(new MouseEvent('click'));
  expect(actions).toEqual(['tap']);
});

test('still fires tap for a touch gesture when hold is disabled', () => {
  const button = document.createElement('button');
  const actions: string[] = [];
  button.addEventListener('action', (ev) => actions.push((ev as CustomEvent).detail.action));
  actionHandlerBind(button, { hasHold: false });
  button.dispatchEvent(new MouseEvent('touchstart'));
  button.dispatchEvent(new Event('touchend', { cancelable: true }));
  expect(actions).toEqual(['tap']);
});
