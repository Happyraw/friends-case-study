'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {run,rotationSlots}=require('./docs/labs.js');
assert.equal(run(100,17,3,5,true).coverage,100);
assert.equal(run(100,50,1,5,true).coverage,100);
assert.equal(run(9,1,1,0,true).coverage,3);
assert.equal(run(100,30,1,5,true).coverage,90);
assert.deepEqual(run(89,23,2,5,false),run(89,23,2,5,false));
const root=path.join(__dirname,'docs');
assert.deepEqual(fs.readdirSync(root).sort(),['.nojekyll','index.html','labs.js','mark.svg','style.css']);
for(const name of fs.readdirSync(root)){
 const content=fs.readFileSync(path.join(root,name),'utf8');
 assert.doesNotMatch(content,/github\.com\/Happyraw|https?:\/\/(?!www\.w3\.org)|BEGIN (?:RSA |OPENSSH )?PRIVATE KEY|\bsk-[A-Za-z\d_-]{15,}\b|\bBearer\s+[A-Za-z\d_-]{10,}|sourceMappingURL|\.chatgpt\.site/i);
}
if(process.argv[2]){
 const prod=require(path.resolve(process.argv[2]));
 for(let z=0;z<240;z++){
  const a=Array.from({length:1+z%76},(_,i)=>{
   const id='friend-'+i;
   const chance=(i+z)%3!==0?{key:'k'+(i%8),due:'2026-12-'+String(1+(i+z)%28).padStart(2,'0'),urgent:(i+z)%7===0}:null;
   return {id,chance};
  });
  const h=new Map(a.filter((_,i)=>(i+z)%4).map((row,i)=>[row.id,{day:'2026-11-'+String(1+(i*23+z)%28).padStart(2,'0'),chance:i%2?row.chance?.key:''}]));
  const nativeInput=a.map(row=>({id:row.id,opportunity:row.chance}));
  const nativeHistory=new Map([...h].map(([k,v])=>[k,{day:v.day,opportunity:v.chance}]));
  const scope='test-'+z;
  assert.deepEqual(rotationSlots(a,h,scope).map(row=>[row.id,row.chance]),prod.select(nativeInput,nativeHistory,scope).map(row=>[row.id,row.opportunity]));
 }
 console.log('240 paired synthetic scheduling comparisons match the supplied production rotation module');
}
console.log('Static artifacts and deterministic scheduling assertions passed');
