export function animatePageTurn(
  incoming: HTMLElement,
  outgoing: HTMLElement,
  direction: number,
  keepHorizontalPosition: boolean,
): Animation[] {
  if (keepHorizontalPosition) {
    // Folding a page wider than the viewport moves the reader's visible crop sideways.
    return [outgoing.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 180, fill: 'forwards' })];
  }

  const side = direction > 0 ? -1 : 1;
  const timing: KeyframeAnimationOptions = { duration: 490, easing: 'cubic-bezier(.23,.72,.22,1)', fill: 'both' };
  const enter = incoming.animate([
    { transform: 'translateX(' + (-side * 22) + 'px) rotateY(' + (-side * 15) + 'deg) scale(.985)', opacity: .55 },
    { transform: 'none', opacity: 1 },
  ], timing);
  const exit = outgoing.animate([
    { transform: 'none', opacity: 1 },
    { transform: 'translateX(' + (side * 65) + 'px) rotateY(' + (side * 64) + 'deg)', opacity: 0 },
  ], { ...timing, duration: 420 });
  outgoing.style.transformOrigin = direction > 0 ? 'left center' : 'right center';

  const fold = outgoing.querySelector('.fold');
  fold?.classList.toggle('reverse', direction < 0);
  const shade = fold?.animate([{ opacity: 0 }, { opacity: .7, offset: .45 }, { opacity: 0 }], timing);

  // Once the incoming page settles, release its transform so text selections use its final position.
  enter.addEventListener('finish', () => enter.cancel(), { once: true });
  return shade ? [enter, exit, shade] : [enter, exit];
}
