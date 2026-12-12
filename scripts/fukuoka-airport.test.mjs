import {extract} from "./import-fukuoka.mjs";
try{
 const data=await extract();
 const serialized=JSON.stringify(data);
 for(let i=0;i<serialized.length;i+=1900)console.log("FUKDATA_"+serialized.slice(i,i+1900));
}catch(e){console.error(e.message)}
