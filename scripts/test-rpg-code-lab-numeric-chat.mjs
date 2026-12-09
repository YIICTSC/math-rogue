import assert from 'node:assert/strict';
import { createServer } from 'vite';
import Blockly from 'blockly/core';

// Blockly's Node build is CommonJS; its API is exposed as a default export in Node SSR.
const loader = await createServer({
  configFile:false,plugins:[{
    name:'test-blockly-node',enforce:'pre',
    transform(code,id){
      if(id.endsWith('/codeLab/editorBlocks.ts'))return code.replace("import * as Blockly from 'blockly/core';","import Blockly from 'blockly/core';");
    },
  }],publicDir:false,optimizeDeps:{noDiscovery:true,entries:[]},
  server:{middlewareMode:true,hmr:false,ws:false},appType:'custom',logLevel:'error',
});
const load=path=>loader.ssrLoadModule(`/src/rpg/${path}.ts`);
try {
  const Commands=await load('codeLab/chatCommand');
  const Blocks=await load('codeLab/editorBlocks');
  const Projects=await load('codeLab/projects');
  const Program=await load('codeLab/program');
  const Text=await load('codeLab/textCode');
  const Engine=await load('engine');
  const Simulation=await load('codeLab/simulation');
  const Authority=await load('codeLab/authority');
  const {labChatValue,labChatKey,labChatValueHasKey}=Commands;

  assert.equal(labChatValue(' /lab 1 '),'1');
  assert.equal(labChatValue('1'),'1');
  assert.equal(labChatKey('００１'),'001');
  assert.equal(labChatKey('001'),'001');
  assert.equal(labChatKey('Build_A-4'),'build_a-4');
  assert(labChatValueHasKey(labChatValue(' １ ')));
  for(const key of ['-1','+1','1.2','1do','/1','"1"','1\n','1'.repeat(25),'']){
    assert.equal(labChatKey(key),undefined,key);
  }
  for(const wire of ['1'.repeat(25),'"1"','+1','1.2','',`1 ${'x'.repeat(129)}`]){
    assert.equal(labChatValueHasKey(wire),false,wire);
  }

  // Edit the actual Blockly text field, persist workspace and reopen it.
  Blocks.registerLabBlocks('ja');
  const editor=new Blockly.Workspace();
  const reopened=new Blockly.Workspace();
  const persisted=new Map();
  globalThis.localStorage={
    getItem:key=>persisted.get(key)??null,
    setItem:(key,value)=>persisted.set(key,value),
  };
  const initial={version:1,functions:[],handlers:[{event:'chat',key:'build',body:[
    {id:'summon-gakuroid',kind:'do',expr:Program.query('summon')},
  ]}]};
  Blockly.serialization.workspaces.load(Blocks.programWorkspace(initial),editor);
  const trigger=editor.getTopBlocks(true)[0];
  assert.equal(trigger.getFieldValue('KEY'),'build');
  trigger.setFieldValue('1','KEY');
  assert.equal(Blocks.workspaceProgram(editor).handlers[0].key,'1');

  const saved=Projects.newLabProject('数字コマンド',Blockly.serialization.workspaces.save(editor));
  Projects.saveLabProjects([saved]);
  const [reloaded]=Projects.readLabProjects();
  Blockly.serialization.workspaces.load(reloaded.workspace,reopened);
  const runnable=Blocks.workspaceProgram(reopened);
  assert.equal(runnable.handlers[0].key,'1');
  for(const lang of ['javascript','python']){
    const roundtrip=Text.readLabText(Text.labTextCode(runnable,lang),lang);
    assert.equal(roundtrip.handlers[0].key,'1');
  }
  const oldMaterials=Blocks.programWorkspace(Text.readLabText('lab.select("bluewool");\nlab.message("bluewool");','javascript'));
  const runBlocks=oldMaterials.blocks.blocks[0].inputs.BODY.block;
  runBlocks.inputs.A0.block={type:'lab_text',id:'legacy-material-input',fields:{S:'bluewool'}};
  const migrated=Blocks.workspaceWithMaterialPickers(oldMaterials);
  Blockly.serialization.workspaces.load(migrated,editor);
  const newMaterial=editor.getBlockById('legacy-material-input');
  assert.equal(newMaterial.type,'lab_build_material');
  assert.equal(newMaterial.getFieldValue('M'),'bluewool');
  newMaterial.setFieldValue('yellowwool','M');
  const updated=Text.labTextCode(Blocks.workspaceProgram(editor),'javascript');
  assert.match(updated,/lab\.select\("yellowwool"\)/);
  assert.match(updated,/lab\.message\("bluewool"\)/);
  assert.equal(runBlocks.inputs.A0.block.type,'lab_text','migration does not change the saved input object');
  const materialDoc=Projects.newLabProject('素材の保存テスト',Blockly.serialization.workspaces.save(editor));
  Projects.saveLabProjects([materialDoc]);
  const restoredMaterial=Projects.readLabProjects()[0];
  Blockly.serialization.workspaces.load(restoredMaterial.workspace,reopened);
  assert.match(Text.labTextCode(Blocks.workspaceProgram(reopened),'javascript'),/lab\.select\("yellowwool"\)/);


  editor.dispose();
  reopened.dispose();

  let now=1795854000000;
  const run=(raw,program=runnable)=>{
    const world=Simulation.createLabLessonWorld('lab','Test','flat',now);
    const owner=world.players.lab;
    const send=action=>Engine.applyAction(world,'lab',{type:'code-lab',...action},now+=500);
    assert(send({command:'run',program}));
    assert.equal(Authority.codeLabReport(world,'lab').status,'armed');
    assert(!owner.codeLabAgent,'no Gakuroid before matching chat');
    assert(!send({command:'chat',value:'01'}),'leading-zero variant is a distinct trigger');
    assert(!send({command:'chat',value:'1.5'}));
    assert(send({command:'chat',value:labChatValue(raw)}));
    for(let i=0;i<12&&!owner.codeLabAgent;i++)Authority.advanceCodeLab(world,now+=500);
    assert(owner.codeLabAgent,'Gakuroid summoned by numeric chat');
  };
  run('1');
  run('/lab １');
  run('BUILD-A',{...runnable,handlers:[{...runnable.handlers[0],key:'build-a'}]});
  console.log('PASS Code Lab numeric chat: Blockly edit, save/reopen, JS/Python roundtrip and real Gakuroid summon');
} finally {
  await loader.close();
}
