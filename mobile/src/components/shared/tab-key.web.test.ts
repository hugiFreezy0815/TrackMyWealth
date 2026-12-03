import { tabKeyProps } from './tab-key.web';

function press(key: string, from: number) {
  const tabs = [0, 1, 2].map(() => ({ focus: jest.fn(), closest: () => list }));
  const list = { querySelectorAll: () => tabs };
  const preventDefault = jest.fn();
  (tabKeyProps() as { onKeyDown: (event: object) => void }).onKeyDown({
    key,
    preventDefault,
    currentTarget: tabs[from],
  });
  return { focused: tabs.findIndex((tab) => tab.focus.mock.calls.length > 0), preventDefault };
}

describe('tabKeyProps (web tab lists)', () => {
  it.each([
    ['ArrowRight', 0, 1],
    ['ArrowRight', 2, 0],
    ['ArrowLeft', 0, 2],
    ['Home', 2, 0],
    ['End', 0, 2],
  ])('%s moves the focus from tab %i to tab %i', (key, from, to) => {
    const { focused, preventDefault } = press(key, from);
    expect(focused).toBe(to);
    expect(preventDefault).toHaveBeenCalledTimes(1);
  });

  it('leaves every other key to the browser', () => {
    const { focused, preventDefault } = press('Enter', 0);
    expect(focused).toBe(-1);
    expect(preventDefault).not.toHaveBeenCalled();
  });
});
