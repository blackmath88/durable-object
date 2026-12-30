// Run with node preview/study07/build.mjs. No changes to the Study 06 source.
import {cp,readFile,writeFile} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
process.chdir(fileURLToPath(new URL('.',import.meta.url)));
execFileSync(process.execPath,['../shallows/build.mjs'],{stdio:'inherit'});
await cp('../shallows/dist','dist',{recursive:true});
for(const file of ['ideas.js','study.js','study.css']) await cp(file,'dist/'+file);
const patch=async(file,a,b)=>{
 const path='dist/'+file, s=await readFile(path,'utf8');
 if(s.split(a).length!==2)throw Error('Check Study 06 integration: '+a);
 await writeFile(path,s.replace(a,()=>b));
};
await patch('index.html','</head>','<link rel="stylesheet" href="./study.css"></head>');
await patch('app.js','const router = initRouter','import {install} from "./study.js";\ninstall(catalogue);\nconst router = initRouter');
await patch('router.js','if (inDoor) doors.show(id);','window.dispatchEvent(new CustomEvent("study-view",{detail:{id,door,inDoor}}));\n      if (inDoor) doors.show(id);');
await patch('catalogue.js','s.tick(dt);\n    s.draw();','if (s === big && document.getElementById("cat-view").classList.contains("playing-app")) continue;\n    s.tick(dt);\n    s.draw();');
await patch('catalogue.js','if (!t || !open || t.dataset.door) return;', 'if (!t || !open || t.dataset.door || t.closest(".modes,.story")) return;');
