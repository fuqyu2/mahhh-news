// Packs the DOGWALK pieces the pond page uses into one small GLB: one root node per kit item ("K-<name>"),
// each item standing on its own origin. Textures deduped, shrunk to 512 px and saved as WebP.
import { NodeIO, Document } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { mergeDocuments, prune, dedup, weld, textureCompress, unpartition } from '@gltf-transform/functions';
import sharp from 'sharp';
const [src, out] = process.argv.slice(2);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
const doc = new Document(); doc.createBuffer();
const files = ['Background', 'Collection_6', 'birch_002', 'birch_004', 'birch_005', 'boulder_002', 'bush_top_001', 'root_02', 'snowman'];
const srcScenes = {};
for (const f of files) { const d = await io.read(`${src}/${f}.glb`); const before = new Set(doc.getRoot().listScenes()); mergeDocuments(doc, d); srcScenes[f] = doc.getRoot().listScenes().find((s) => !before.has(s)); }
const nodesOf = (f) => { const out = []; const walk = (n) => { out.push(n); n.listChildren().forEach(walk); }; srcScenes[f].listChildren().forEach(walk); return out; };
const KIT = {   // item: [file, name test, anchor from this node's position (or null = keep as is)]
  pine: ['Collection_6', (n) => /NurbsPath|tree_foliage_branch_large/.test(n), null],
  stump: ['Collection_6', (n) => /tree_stump_(center|hull)_003/.test(n), null],
  stumpSnow: ['Collection_6', (n) => /tree_stump_snow_003/.test(n), null],
  bushlet: ['Collection_6', (n) => /bushlets_branched_00[1-3]$/.test(n), null],
  shrooms: ['Collection_6', (n) => /tree_shroom_0/.test(n), null],
  birchA: ['birch_002', () => true, null], birchB: ['birch_004', () => true, null], birchC: ['birch_005', () => true, null],
  boulder: ['boulder_002', () => true, null], bush: ['bush_top_001', () => true, null], root: ['root_02', () => true, null], snowman: ['snowman', () => true, null],
};
for (const [k, re] of [['dogwoodA', /dogwood_001$/], ['dogwoodB', /dogwood_002$/], ['dogwoodC', /dogwood_005$/], ['fanA', /bushlets_blue_fan_002$/], ['fanB', /bushlets_blue_fan_004$/],
  ['grassA', /grass_001$/], ['grassB', /grass_004$/], ['grassC', /grass_006$/], ['grassD', /grass_010$/], ['grassE', /grass_013$/]]) KIT[k] = ['Background', (n) => re.test(n), 'self'];
const scene = doc.createScene('kit'); doc.getRoot().setDefaultScene(scene);
const mul = (a, b) => { const o = new Array(16).fill(0); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) for (let k = 0; k < 4; k++) o[j * 4 + i] += a[k * 4 + i] * b[j * 4 + k]; return o; };
for (const [item, [f, test, anchor]] of Object.entries(KIT)) {
  const picked = nodesOf(f).filter((n) => n.getMesh() && test(n.getName().replace(/^P-GEO-/, '')));
  if (!picked.length) { console.error('MISSING', item); continue; }
  const root = doc.createNode('K-' + item); scene.addChild(root);
  const a = anchor ? picked[0].getWorldTranslation() : [0, 0, 0];
  for (const n of picked) { const w = n.getWorldMatrix(); const T = [1,0,0,0, 0,1,0,0, 0,0,1,0, -a[0], -a[1] * 0, -a[2], 1];
    const m = mul(T, w); const c = doc.createNode(n.getName()).setMesh(n.getMesh()).setMatrix(m); root.addChild(c); }
  console.log(item, picked.length, 'parts');
}
for (const s of doc.getRoot().listScenes()) if (s !== scene) s.dispose();
for (const m of doc.getRoot().listMaterials()) if (m.getAlphaMode() === 'BLEND') m.setAlphaMode('MASK').setAlphaCutoff(0.42);
await doc.transform(prune(), dedup(), unpartition(), weld(), textureCompress({ encoder: sharp, targetFormat: 'webp', resize: [512, 512], quality: 80 }), prune());
const tris = doc.getRoot().listMeshes().reduce((s, me) => s + me.listPrimitives().reduce((t, p) => t + (p.getIndices() ? p.getIndices().getCount() : p.getAttribute('POSITION').getCount()) / 3, 0), 0);
await io.write(out, doc);
console.log('textures', doc.getRoot().listTextures().map((t) => t.getName() + ' ' + t.getSize()).join(' | '));
console.log('meshes', doc.getRoot().listMeshes().length, 'tris (unique meshes)', tris);
