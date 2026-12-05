import type { Mode } from './types';

/**
 * Lastništvo konteksta plošče (D-060). Kontekst plošče so oznake (`ui.marks`), izbira (`ui.selected`),
 * pogled in stran ter poslušalec klikov kviza. Upravlja ga vedno natanko en lastnik:
 * - osnovni lastnik je izpeljan iz načina in zavihka učnega panela (ni shranjen, zato se ne more razsinhronizirati);
 * - začasni lastnik je prekrivanje pomočnika projekta (»Pokaži na plošči«), samo v učnem načinu.
 */
export type Activity = 'quiz' | 'tour';
export type Owner = 'explore' | 'compare' | Activity | 'helper';
export type Overlay = 'helper' | null;

export function baseOwnerOf(mode: Mode, tab: Activity): Owner {
  return mode === 'learn' ? tab : mode;
}

export function ownerOf(mode: Mode, tab: Activity, overlay: Overlay): Owner {
  return mode === 'learn' && overlay ? overlay : baseOwnerOf(mode, tab);
}

/** Lastnik ob prevzemu konteksta postavi svoje stanje na plošči (oznake, izbiro, pogled, poslušalca). */
export interface OwnerApi {
  restore(): void;
}

/**
 * Register lastnikov. Odjava velja samo za isti objekt, ki se je prijavil: če se komponenta znova namesti
 * (nova prijava pred odjavo stare), stara odjava nove prijave ne izbriše.
 */
export class OwnerRegistry {
  private owners = new Map<Owner, OwnerApi>();

  register(id: Owner, api: OwnerApi): () => boolean {
    this.owners.set(id, api);
    return () => {
      if (this.owners.get(id) !== api) return false;
      this.owners.delete(id);
      return true;
    };
  }

  get(id: Owner): OwnerApi | undefined {
    return this.owners.get(id);
  }
}
