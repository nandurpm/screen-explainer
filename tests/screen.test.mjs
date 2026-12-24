import assert from "node:assert/strict";import test from "node:test";import { runExternalAnalysis,extractLocalText } from "../src/adapters.mjs";import { demoProject } from "../src/demo.mjs";import { addAnnotation,createProject,normalizeRect,scaleRect,serializeProject,validateProject } from "../src/model.mjs";import { reportHtml } from "../src/report.mjs";
test('serializes and validates local annotation projects',()=>{let project=createProject({image:{name:'x',width:100,height:50,dataUrl:'data:image/png;base64,AA=='}});project=addAnnotation(project,{label:'Button',notes:'Manual note',rect:{x:.1,y:.2,width:.3,height:.4}});const restored=validateProject(JSON.parse(serializeProject(project)));assert.equal(restored.annotations[0].label,'Button')});
test('normalizes and scales image transforms consistently',()=>{const rect=normalizeRect({x:10,y:20,width:40,height:30},100,100);assert.deepEqual(rect,{x:.1,y:.2,width:.4,height:.3});assert.deepEqual(scaleRect(rect,100,100),{x:10,y:20,width:40,height:30})});
test('rejects malformed local projects',()=>{assert.throws(()=>validateProject({schemaVersion:9,annotations:[]}),/Unsupported/);assert.throws(()=>addAnnotation(createProject(),{label:'',rect:{x:0,y:0,width:.1,height:.1}}),/label/)});
test('handles unsupported local OCR and external adapter failure safely',async()=>{const local=await extractLocalText({});assert.equal(local.ok,false);await assert.rejects(()=>runExternalAnalysis({endpoint:'https://example.test',project:demoProject,confirmed:false,fetchImpl:async()=>({ok:true,json:async()=>({})})}),/explicit privacy/);await assert.rejects(()=>runExternalAnalysis({endpoint:'https://example.test',project:demoProject,confirmed:true,fetchImpl:async()=>{throw Error('offline')}}),/did not complete/)});
test('report includes local viewer, exports, structured explanation, and explicit external upload consent',()=>{const html=reportHtml(demoProject);assert.match(html,/Run local text extraction/);assert.match(html,/Export selected crop/);assert.match(html,/Structured explanation/);assert.match(html,/External analysis is disabled/);assert.match(html,/explicitly sends the loaded image/)});

test('rejects remote image URLs or non-bundled SVGs before decoding',async()=>{
  const {isLocalImageDataUrl}=await import('../src/privacy.mjs');
  const {demoDataUrl}=await import('../src/demo.mjs');
  assert.equal(isLocalImageDataUrl(demoDataUrl,demoDataUrl),true);
  assert.equal(isLocalImageDataUrl('data:image/png;base64,AA==',demoDataUrl),true);
  for(const value of ['https://example.test/mock.png','data:image/svg+xml,%3Csvg%3E','file:///synthetic-image.png'])assert.equal(isLocalImageDataUrl(value,demoDataUrl),false);
  assert.throws(()=>validateProject({...demoProject,image:{...demoProject.image,dataUrl:'https://example.test/mock.png'}}),/local raster/);
});
test('rejects oversized dimensions and malformed annotation coordinates',()=>{
  assert.throws(()=>validateProject({...demoProject,image:{...demoProject.image,width:100000,height:100000}}),/bounded local raster/);
  assert.throws(()=>validateProject({...demoProject,annotations:[{label:'Synthetic',rect:{x:0,y:0,width:'0',height:1}}]}),/Invalid annotation/);
  assert.throws(()=>validateProject({...demoProject,localText:[{text:'Synthetic',rect:{x:-1,y:0,width:.1,height:.2}}]}),/Invalid local text/);
});
test('browser projects validate before decoding and explanation renders imported words as text',async()=>{
  const html=reportHtml(demoProject);
  assert.match(html,/validateLocalProject\(JSON.parse\(await file.text\(\)\),demoDataUrl\)/);
  assert.match(html,/document.createTextNode\(String\(value\)\)/);
  assert.doesNotMatch(html,/explanation.innerHTML/);
  const {Script}=await import('node:vm');
  const script=html.match(/<script>\(function\(\)[\s\S]*?<\/script>/)[0].slice(8,-9);
  assert.doesNotThrow(()=>new Script(script));
});
test('host source serves bundled synthetic content and has narrow exact paths',async()=>{
  const {reportRoute}=await import('../src/privacy.mjs');
  const {readFile}=await import('node:fs/promises');
  assert.equal(reportRoute('GET','/').name,'screen-explainer.html');
  assert.equal(reportRoute('GET','/synthetic-screen-project.json').name,'synthetic-screen-project.json');
  for(const path of ['/private.json','/nested/synthetic-screen-project.json'])assert.equal(reportRoute('GET',path),null);
  assert.equal(reportRoute('POST','/'),null);
  const host=await readFile(new URL('../src/render.mjs',import.meta.url),'utf8');
  assert.doesNotMatch(host,/readdir|readFile|createReadStream|findHtml/);
  assert.match(host,/reportHtml\(demoProject\)/);
});
