import type { Show } from '../types/visuals';
import { generateDemoShow2 } from '../data/defaultShow';
import { validateShowJson } from './formatters';
import { assetUrl } from './assetUrl';

export async function fetchDemoShow2(): Promise<Show> {
  try {
    const res = await fetch(assetUrl('demoShow2.json'), { cache: 'no-store' });
    if (res.ok) {
      const json: unknown = await res.json();
      if (validateShowJson(json)) {
        return json;
      }
    }
  } catch {
    // Fallback to deterministic local generator if static file fails
  }
  return generateDemoShow2();
}
