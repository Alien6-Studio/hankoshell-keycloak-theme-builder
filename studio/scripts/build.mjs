import {readFile,writeFile,mkdir,rm} from 'node:fs/promises';
import {resolve,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {build} from 'esbuild';
import {generateContracts} from './contracts.mjs';
import {generateSitemap} from './sitemap.mjs';
import {writeNotices} from './notices.mjs';
import {catalogue} from '@alien6-studio/hankoshell-theme-catalog';
await generateSitemap();
await generateContracts();
import postcss from 'postcss';
import tailwind from '@tailwindcss/postcss';
import selectorParser from 'postcss-selector-parser';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const dist=resolve(root,'dist');await rm(dist,{recursive:true,force:true});await mkdir(dist,{recursive:true});
const moduleBuild=await build({metafile:true,entryPoints:[resolve(root,'src/index.tsx')],outdir:dist,splitting:true,bundle:true,loader:{'.svg':'dataurl'},format:'esm',platform:'browser',target:'es2022',jsx:'automatic',plugins:[{name:'application-source',setup(builder){builder.onResolve({filter:/(?:application-runtime\.tsx|frame-variables\.ts)\?raw$/},args=>({path:resolve(args.resolveDir,args.path.replace(/\?raw$/,'')),namespace:'application-source'}));builder.onLoad({filter:/.*/,namespace:'application-source'},async args=>({contents:await readFile(args.path,'utf8'),loader:'text'}));}}],external:['react','react-dom','react/jsx-runtime','react-dom/client'],banner:{js:"'use client';"},minify:true,legalComments:'eof'});
const scope={postcssPlugin:'hanko-studio-scope',Rule(rule){
  for(let parent=rule.parent;parent;parent=parent.parent) if(parent.type==='rule'||parent.type==='atrule'&&/keyframes/.test(parent.name))return;
  rule.selector=selectorParser(selectors=>selectors.each(selector=>{
    const raw=String(selector).trim();
    // A selector after a comma carries its line break; kept, it would turn the prefix into a descendant.
    if(selector.first)selector.first.spaces.before='';
    if(raw.startsWith('.hanko-theme-studio'))return;
    if(/^:root\S/.test(raw)){selector.walkPseudos(pseudo=>{if(pseudo.value===':root')pseudo.replaceWith(selectorParser.className({value:'hanko-theme-studio'}));});return;}
    if(/:root|:host|^(?:html|body)(?:\b|$)/.test(raw)){selector.replaceWith(selectorParser().astSync('.hanko-theme-studio').first);return;}
    if(/^\[data-theme=/.test(raw)){selector.prepend(selectorParser.className({value:'hanko-theme-studio'}));return;}
    selector.prepend(selectorParser.combinator({value:' '}));selector.prepend(selectorParser.className({value:'hanko-theme-studio'}));
  })).processSync(rule.selector);
}};
// Imported font faces are embedded so the published stylesheet never points into this checkout.
const embedFonts={postcssPlugin:'hanko-studio-embed-fonts',async AtRule(rule){
  if(rule.name!=='font-face')return;
  for(const decl of rule.nodes.filter(node=>node.type==='decl'&&node.prop==='src')){
    let value=decl.value;
    for(const [match,file] of decl.value.matchAll(/url\(\s*["']?([^"')]+?\.woff2)["']?\s*\)/g)) value=value.replace(match,`url(data:font/woff2;base64,${(await readFile(resolve(dist,file))).toString('base64')})`);
    decl.value=value;
  }
}};
const css=await postcss([tailwind({base:root}),scope,embedFonts]).process(await readFile(resolve(root,'src/style.css'),'utf8'),{from:resolve(root,'src/style.css'),to:resolve(dist,'studio.css')});
await writeFile(resolve(dist,'studio.css'),css.css);
const kinds=['theme','page','project','plugin','catalog','translations'];
const schemas=Object.fromEntries(await Promise.all(kinds.map(async kind=>{
  const schema=JSON.parse(await readFile(resolve(root,`contracts/${kind}.schema.json`),'utf8'));
  return [kind,schema];
})));
await build({entryPoints:[resolve(root,'contracts/validate.cjs')],outfile:resolve(dist,'contracts.cjs'),bundle:true,platform:'node',format:'cjs',packages:'external'});
await writeFile(resolve(dist,'contracts.d.cts'),'declare const contracts:{validate(kind:string,document:unknown):{valid:boolean;errors:string[]};bundle(kind:string):unknown;schemas:Record<string,unknown>};export = contracts;\n');
await writeFile(resolve(dist,'catalog.json'),JSON.stringify(catalogue,null,2)+'\n');
await writeFile(resolve(dist,'index.d.ts'),await readFile(resolve(root,'src/public-types.d.ts')));
await writeNotices(root,moduleBuild.metafile);
console.log('Built reusable Studio, scoped styles and server-side contracts.');
