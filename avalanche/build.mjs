// Packs three.js and everything in src/ into one file: node build.mjs   (needs: npm i --no-save three@0.185.0 esbuild)
import {createRequire} from 'module';import fs from 'fs';import path from 'path';
const libs=process.env.LIBS||process.cwd(),{build}=createRequire(path.join(libs,'x.js'))('esbuild'),here=f=>new URL(f,import.meta.url);
const r=await build({entryPoints:[here('src/main.js').pathname],bundle:true,minify:!process.env.DEV,format:'iife',target:'es2022',charset:'ascii',legalComments:'none',write:false,nodePaths:[path.join(libs,'node_modules')]});
const js=r.outputFiles[0].text.replace(/<\/script/g,'<\\/script');
fs.writeFileSync(here('index.html'),fs.readFileSync(here('src/page.html'),'utf8').replace('/*APP*/',()=>'/* includes three.js r185, MIT licence, threejs.org */\n'+js));console.log((fs.statSync(here('index.html')).size/1024|0)+' KB');
