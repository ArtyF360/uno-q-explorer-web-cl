/**
 * Prestavi element v <body> in ga postavi pod sidro (position: fixed). Glava ima prirezane vogale
 * (clip-path), ki bi spustni seznam sicer obrezali.
 */
export function portal(node: HTMLElement, anchor: HTMLElement) {
  document.body.append(node);
  const place = () => {
    const r = anchor.getBoundingClientRect();
    node.style.position = 'fixed';
    node.style.top = `${r.bottom + 4}px`;
    node.style.right = `${document.documentElement.clientWidth - r.right}px`;
  };
  place();
  window.addEventListener('resize', place);
  return {
    destroy() {
      window.removeEventListener('resize', place);
      node.remove();
    },
  };
}
