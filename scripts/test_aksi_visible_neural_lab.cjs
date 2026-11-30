const assert = require("node:assert/strict");
const Lab = require("../aksi-visible-neural-lab.js");
(async()=>{
 const corpus=[
 "AKSI checks evidence.",
 "Models learn patterns from text.",
 "Test data must stay unseen.",
 "Loss measures prediction error.",
 "Memory does not make a fact true.",
 "Reproducible experiments record seeds.",
 "Neural weights change during training.",
 "A small model can generate imperfect text."
 ].join("\n");
 const a=await Lab.train({corpus,seed:1234,trainRatio:.75,epochs:2,hidden:8,contextSize:3});
 assert.equal(a.model.schema,"AKSI-CHAR-MLP/1");
 assert.equal(a.model.history.length,2);
 assert.ok(a.model.W1.some(x=>x!==0));
 assert.ok(Number.isFinite(a.model.metrics.train.crossEntropy));
 assert.ok(Number.isFinite(a.model.metrics.test.crossEntropy));
 assert.ok(Math.abs(a.model.history.at(-1).trainCrossEntropy-a.model.metrics.train.crossEntropy)<1e-12,"final epoch loss must equal a fresh end-of-epoch evaluation");
 assert.ok(a.model.metrics.test.coverage>0&&a.model.metrics.test.coverage<=1);
 assert.equal(a.model.metrics.split.train+a.model.metrics.split.test,a.model.metrics.split.total);
 const grouped=Lab.splitLines("a\nb\nc\nd",7,.5,["src1","src1","src2","src3"]);
 const trainGroups=new Set(grouped.train.map(x=>x==="a"||x==="b"?"src1":x==="c"?"src2":"src3"));
 const testGroups=new Set(grouped.test.map(x=>x==="a"||x==="b"?"src1":x==="c"?"src2":"src3"));
 assert.ok([...trainGroups].every(g=>!testGroups.has(g)),"source groups must not cross train/test");
 assert.equal(grouped.strategy,"source-group");
 assert.deepEqual(grouped.trainIndices.length,grouped.train.length);
 assert.deepEqual(grouped.testIndices.length,grouped.test.length);
 assert.throws(()=>Lab.splitLines("a\nb\nc",7,.8,["same","same","same"]),/two independent source groups/);
 assert.throws(()=>Lab.splitLines("a\nb\nc",7,.8,["one"]),/must match/);
 assert.throws(()=>Lab.splitLines("a\nb\nc",7,.8,["one","","two"]),/Missing source-group ID/);
 const generated=Lab.generate(a.model,"AKSI",{maxChars:30,seed:9});
 assert.ok(generated.text.startsWith("AKSI"));
 assert.ok(generated.text.length>4);
 const exported=Lab.exportModel(a.model);
 const imported=Lab.importModel(exported);
 assert.equal(imported.schema,a.model.schema);
 assert.equal(imported.W1.length,a.model.W1.length);
 const malformed=JSON.parse(exported);malformed.model.W1.pop();assert.throws(()=>Lab.importModel(malformed),/Invalid or non-finite model weights/);
 const duplicate=JSON.parse(exported);duplicate.model.vocabulary[1]=duplicate.model.vocabulary[0];assert.throws(()=>Lab.importModel(duplicate),/duplicate vocabulary/);
 assert.ok(Number.isFinite(Lab.evaluate(imported,a.split.test).crossEntropy));
 const storage=new Map();global.localStorage={setItem:(k,v)=>storage.set(k,v),getItem:k=>storage.get(k)||null};
 assert.equal(Lab.saveLocal(imported),true);
 const restored=Lab.loadLocal();assert.equal(restored.schema,imported.schema);assert.equal(restored.W2.length,imported.W2.length);
 const again=await Lab.train({corpus,seed:1234,trainRatio:.75,epochs:2,hidden:8,contextSize:3});
 assert.deepEqual(a.model.history,again.model.history);
 console.log("AKSI visible neural lab tests passed");
})().catch(e=>{console.error(e);process.exitCode=1;});
