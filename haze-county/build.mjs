import * as esbuild from 'esbuild';
import fs from 'node:fs';
const r=await esbuild.build({entryPoints:['src/main.js'],bundle:true,format:'iife',minify:true,write:false,target:'es2020',legalComments:'none'});
const js=r.outputFiles[0].text.replace(/<\/script/gi,'<\\/script');
const html=fs.readFileSync('template.html','utf8').replace('<!--SCRIPT-->',()=>`<script>${js}</script>`);
fs.writeFileSync('../haze-county.html',html);
console.log('built',(html.length/1024).toFixed(0)+' KB');
