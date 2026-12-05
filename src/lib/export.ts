import boardTopUrl from '../assets/board/board-top.svg?url';
import boardBottomUrl from '../assets/board/board-bottom.svg?url';
import { i18n, t } from '../i18n/index.svelte';
import { board, partBox, partById, partsOn, pathById, pinById, pinsInGroup, placedPins } from './board';
import { VIEWBOX } from './geometry';
import { ui } from './ui.svelte';

/**
 * Izvoz PNG: ilustracija prikazane strani z izbiro (pin ali del in njegova skupina) in izbrano signalno
 * potjo, z naslovom in virom podatkov. Riše se na platno (canvas), zato ni zunanjih knjižnic.
 */
const SCALE = 3;
const HEAD = 72;
const FOOT = 40;

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

export async function exportPng(): Promise<void> {
  const side = ui.side;
  const W = VIEWBOX.w * SCALE;
  const H = VIEWBOX.h * SCALE;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H + HEAD + FOOT;
  const ctx = canvas.getContext('2d')!;
  const bg = ctx.createLinearGradient(0, 0, 0, canvas.height);
  bg.addColorStop(0, '#F8FBFD');
  bg.addColorStop(1, '#DCE8F0');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Naslovna vrstica (kot HUD naslov): ime strani, stran plošče in izbira.
  const bar = ctx.createLinearGradient(0, 0, W, 0);
  bar.addColorStop(0, '#102D49');
  bar.addColorStop(1, '#287CA5');
  ctx.fillStyle = bar;
  ctx.fillRect(0, 0, W, HEAD - 12);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 26px Montserrat, sans-serif';
  ctx.textBaseline = 'middle';
  const sel = ui.selected;
  const selName = sel
    ? sel.kind === 'pin'
      ? (pinById.get(sel.id)?.label ?? sel.id)
      : (partById.get(sel.id)?.label[i18n.lang] ?? sel.id)
    : '';
  const title = [t('app.title'), t(side === 'top' ? 'nav.top' : 'nav.bottom'), selName]
    .filter(Boolean)
    .join(' · ');
  ctx.fillText(title, 20, (HEAD - 12) / 2);

  const img = await loadImage(side === 'top' ? boardTopUrl : boardBottomUrl);
  ctx.drawImage(img, 0, HEAD, W, H);

  const k = SCALE;
  const X = (u: number) => (u - VIEWBOX.x) * k;
  const Y = (u: number) => HEAD + (u - VIEWBOX.y) * k;
  ctx.lineJoin = 'round';

  const ring = (x: number, y: number, r: number, color: string, width: number) => {
    ctx.beginPath();
    ctx.arc(X(x), Y(y), r * k, 0, Math.PI * 2);
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = width + 3;
    ctx.stroke();
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.stroke();
  };
  const box = (b: { x: number; y: number; w: number; h: number }, color: string, width: number) => {
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = width + 3;
    ctx.strokeRect(X(b.x), Y(b.y), b.w * k, b.h * k);
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.strokeRect(X(b.x), Y(b.y), b.w * k, b.h * k);
  };

  const pins = placedPins(side);
  const parts = partsOn(side);
  if (ui.paths && ui.path) {
    const path = pathById.get(ui.path);
    for (const p of parts) if (path?.stages.some((s) => s.includes(p.id))) box(partBox(p), '#1E5F95', 4);
  }
  if (sel?.kind === 'pin') {
    const group = ui.group ? new Set(pinsInGroup(ui.group).map((p) => p.id)) : new Set<string>();
    for (const p of pins) if (group.has(p.id) && p.id !== sel.id) ring(p.x, p.y, 6.5, '#FFFFFF', 3);
    const p = pins.find((x) => x.id === sel.id);
    if (p) ring(p.x, p.y, 7.5, '#1E5F95', 5);
  } else if (sel?.kind === 'part') {
    const part = parts.find((x) => x.id === sel.id);
    if (part) box(partBox(part), '#1E5F95', 5);
  }

  ctx.fillStyle = '#34495E';
  ctx.font = '600 15px Inter, sans-serif';
  ctx.fillText(`${t('app.source')} · ${board.meta.datasheet.url}`, 20, HEAD + H + FOOT / 2, W - 40);

  const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, 'image/png'));
  if (!blob) return;
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `uno-q-${side}${sel ? `-${sel.id}` : ''}.png`;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
