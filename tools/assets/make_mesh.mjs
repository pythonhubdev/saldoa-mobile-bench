// Builds assets/logo-half.mesh: the design's 3D logo half (SPEC2.md, 3D logo) as triangles, so every native 3D view
// draws the same geometry. Format: little-endian uint32 vertex count, then per vertex float32 px py pz nx ny nz.
//   cd tools/assets && npm install && node make_mesh.mjs
import * as THREE from 'three';
import { writeFileSync } from 'node:fs';
const d = 'M428.1 584.0C433.1 581.2 431.2 578.4 408.1 555.4C381.8 529.0 379.5 525.5 379.5 511.0C379.5 500.5 382.3 494.6 391.1 486.6C403.7 475.3 421.8 468.8 618.5 406.0C679.3 386.6 699.0 380.0 704.3 377.3C726.4 366.3 743.0 344.9 749.6 319.0C752.5 307.8 752.2 281.6 749.2 270.6C740.7 239.8 715.9 220.2 688.5 222.4C681.4 222.9 660.9 228.7 607.5 245.1C593.2 249.5 564.6 258.3 544.0 264.7C523.4 271.0 495.9 279.5 483.0 283.5C470.1 287.6 454.1 292.5 447.5 294.5C372.5 317.1 354.3 324.0 333.5 337.7C273.6 377.4 252.1 449.3 282.1 509.1C300.7 546.2 336.9 567.4 405.5 581.6C423.3 585.2 425.3 585.5 428.1 584.0Z';
const scale = .0066, toX = v => (v - 511) * scale, toY = v => -(v - 511.5) * scale, shape = new THREE.Shape(), t = d.match(/[MCZ]|-?[\d.]+/g);
for (let i = 0; i < t.length;) {
  if (t[i] === 'M') { shape.moveTo(toX(+t[i + 1]), toY(+t[i + 2])); i += 3 }
  else if (t[i] === 'C') { shape.bezierCurveTo(toX(+t[i + 1]), toY(+t[i + 2]), toX(+t[i + 3]), toY(+t[i + 4]), toX(+t[i + 5]), toY(+t[i + 6])); i += 7 }
  else i++;
}
let g = new THREE.ExtrudeGeometry(shape, { depth: .36, bevelEnabled: true, bevelThickness: .14, bevelSize: .05, bevelSegments: 10, curveSegments: 28 });
g.translate(0, 0, -.18);
g = g.index ? g.toNonIndexed() : g;
const p = g.getAttribute('position'), n = g.getAttribute('normal'), out = new Float32Array(p.count * 6);
for (let i = 0; i < p.count; i++) out.set([p.getX(i), p.getY(i), p.getZ(i), n.getX(i), n.getY(i), n.getZ(i)], i * 6);
const buf = Buffer.alloc(4 + out.byteLength); buf.writeUInt32LE(p.count, 0); Buffer.from(out.buffer).copy(buf, 4);
writeFileSync(new URL('../../assets/logo-half.mesh', import.meta.url), buf);
console.log(p.count, 'vertices,', buf.length, 'bytes');
