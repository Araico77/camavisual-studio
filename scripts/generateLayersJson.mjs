import fs from 'node:fs';
import path from 'node:path';
import { GENERATORS } from '../src/data/catalogs';
import { SHADER_PACK_MAP } from '../src/data/shaderPacks';

const out = GENERATORS.map((g) => {
  const pack = SHADER_PACK_MAP[g.id];
  return {
    id: g.id,
    nombre: g.label,
    archivo: pack ? `shaders/${g.id}.frag` : `engine/shaders.ts#${g.id}`,
    categoria: g.category,
    tipo: g.id === 'object3d' ? '3D' : g.id === 'polygon' ? 'poligono' : g.gpu,
    color_principal: g.apariencia?.colorA ?? '#FF2A1A',
    velocidad_recomendada: g.defaultParams.speed,
    intensidad: g.defaultParams.intensity,
    blend: pack?.defaultBlendMode ?? (g.category === 'ikasNOVA' || g.category === 'starwars' || g.category === 'Muse' ? 'screen' : 'normal'),
    grupo: g.category,
    apariencia: g.apariencia,
  };
});

fs.writeFileSync(path.resolve('public', 'layers.json'), JSON.stringify(out, null, 2), 'utf8');
const borderYes = out.filter((l) => l.apariencia?.borde?.soportado).length;
const borderNo = out.length - borderYes;
console.log(JSON.stringify({ total: out.length, borderSupported: borderYes, borderUnsupported: borderNo }));
