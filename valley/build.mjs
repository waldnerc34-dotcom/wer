// Packs three.js and src.html into one file: node build.mjs  (needs: npm i three@0.185 esbuild)
import {build} from 'esbuild';import fs from 'fs';
const r=await build({stdin:{contents:`export * from 'three';export {LightProbeGenerator} from 'three/addons/lights/LightProbeGenerator.js';export {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';`,resolveDir:process.env.LIBS||process.cwd()},bundle:true,minify:true,format:'iife',globalName:'THREE',charset:'ascii',legalComments:'none',write:false});
const js=r.outputFiles[0].text.replace(/<\/script/g,'<\\/script');
fs.writeFileSync(new URL('index.html',import.meta.url),fs.readFileSync(new URL('src.html',import.meta.url),'utf8').replace('/*THREE*/',()=>'/* three.js r185, MIT licence, threejs.org */\n'+js));
console.log((fs.statSync(new URL('index.html',import.meta.url)).size/1024|0)+' KB');
