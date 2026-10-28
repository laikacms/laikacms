/**
 * Adapter logos for the backends section, copied from Contentia's `adapters.yaml` icons into
 * `src/assets/adapters/<key>.svg` (plus `<key>-dark.svg` for logos that vanish on a dark
 * background). The list of backends is Contentia's; this site only shows the logos.
 *
 * Server-only (it reads the filesystem): import it from components that are rendered at build
 * time, never from an island.
 */
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';

// Astro runs from apps/website in both `dev` and `build`.
const assetsDir = resolve(process.cwd(), 'src/assets/adapters');

const dataUri = (file: string) => `data:image/svg+xml;base64,${Buffer.from(readFileSync(file)).toString('base64')}`;

const keys = readdirSync(assetsDir)
  .filter(f => f.endsWith('.svg') && !f.endsWith('-dark.svg'))
  .map(f => f.slice(0, -'.svg'.length));

const iconSrc = new Map(
  keys.map(key => {
    const light = resolve(assetsDir, `${key}.svg`);
    const dark = resolve(assetsDir, `${key}-dark.svg`);
    return [key, { light: dataUri(light), dark: dataUri(existsSync(dark) ? dark : light) }];
  }),
);

/**
 * The logos of the adapter with this key, as data URIs: `light` for light mode and `dark` for dark
 * mode (the same image unless a `-dark.svg` exists). Throws on an unknown key.
 */
export function adapterIconSrc(key: string): { light: string, dark: string } {
  const src = iconSrc.get(key);
  if (!src) {
    throw new Error(`No adapter logo "${key}" in src/assets/adapters (known: ${[...iconSrc.keys()].join(', ')})`);
  }
  return src;
}
