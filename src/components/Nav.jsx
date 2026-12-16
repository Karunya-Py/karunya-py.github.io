import { useLenis } from 'lenis/react';
import BubbleMenu from './bits/BubbleMenu.jsx';

/* React Bits' BubbleMenu: two bubbles (the K/ mark and a menu button) that open into big tilted pills.
   Kept monochrome: the pills stay white on hover and the inverting cursor pours itself into the pill
   under it instead, so the hovered pill turns black. Scrolling pauses while the menu is open. */
const ITEMS = [
  ['about', '#about', -6],
  ['projects', '#projects', 6],
  ['open source', '#open-source', -3],
  ['videos', '#videos', -4],
  ['journey', '#journey', 5],
  ['stack', '#stack', -5],
  ['contact', '#contact', 4],
].map(([label, href, rotation]) => ({
  label, href, rotation, ariaLabel: label[0].toUpperCase() + label.slice(1),
  hoverStyles: { bgColor: '#f4f4f2', textColor: '#0b0b0c' },
}));

export default function Nav() {
  const lenis = useLenis();
  return (
    <BubbleMenu
      className="site-menu"
      logo={<a className="bm-logo" href="#top" aria-label="Karunya Muddana, back to top">K/</a>}
      items={ITEMS}
      menuAriaLabel="Open menu"
      menuBg="#f4f4f2"
      menuContentColor="#0b0b0c"
      useFixedPosition
      animationEase="power3.out"
      animationDuration={0.5}
      staggerDelay={0.07}
      onMenuClick={open => {
        document.documentElement.classList.toggle('menu-open', open);
        if (lenis) open ? lenis.stop() : lenis.start();
      }}
    />
  );
}
