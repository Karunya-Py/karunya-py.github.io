import { Component, createElement, lazy } from 'react';

/* Heavy pieces that live below the first screen (WebGL folders, the carousel, the light rays, the dithered
   portrait) are split out of the main bundle, so the hero is not waiting on code it cannot show yet.
   Once the page has loaded and the browser is idle, all of them are fetched in the background, so they are
   ready long before anyone scrolls to them. */
const loaders = [];
export function deferred(load, { prefetch = true } = {}) {
  if (prefetch) loaders.push(load);
  const Lazy = lazy(() => load().catch(() => load()));       // one retry on a flaky network
  /* if the piece still cannot load, that one effect is left out instead of taking the whole page down */
  const Safe = props => createElement(Guard, null, createElement(Lazy, props));
  return Safe;
}

class Guard extends Component {
  constructor(p) { super(p); this.state = { failed: false }; }
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch(err) { console.warn('A visual effect could not load and was skipped:', err?.message); }
  render() { return this.state.failed ? null : this.props.children; }
}

let started = false;
export function prefetchDeferred() {
  if (started) return;
  started = true;
  const run = () => loaders.forEach(l => l().catch(() => {}));
  const idle = () => ('requestIdleCallback' in window ? requestIdleCallback(run, { timeout: 2500 }) : setTimeout(run, 1200));
  if (document.readyState === 'complete') idle(); else addEventListener('load', idle, { once: true });
}
