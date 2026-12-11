import {fromWorldXYZ,toWorldXYZ} from './worldAxes';
import * as Blockly from 'blockly/core';
import {labNatureKinds,labNatureChoices,labNatureTitle,natureSocket,type LabNatureKind,type LabNatureChoice} from './naturePickerOptions';
import { ALL_MATERIAL_NAMES, CATALOG_BLOCKS, VOXEL_CATALOG } from '../voxelCatalog';
import { sandboxItemName } from '../MachineryInspector';
import { LAB_CATALOG, LAB_EVENTS, LAB_OPS, LAB_DIRECTIONS, LAB_DIRECTION_WORDS, LAB_DIRECTION_OPS, type LabDirection, LAB_POSITION_EVENTS, LAB_TEXT_EVENTS, labText, type LabEvent, type LabLanguage, type LabType, type LabWords } from './catalog';
import { LAB_LIMITS, labError, readLabProgram, type LabExpr, type LabHandler, type LabProgram, type LabStatement, type LabValue } from './program';

export const labMaterialPickEvent='code-lab-pick-material';
export class LabMaterialField extends Blockly.FieldDropdown {
  static fromJson(options:Blockly.FieldDropdownFromJsonConfig){
    return new LabMaterialField(options.options??[['plank','plank']]);
  }
  protected showEditor_(event?:MouseEvent){
    const block=this.getSourceBlock();
    if(!block||block.isInFlyout)return;
    if(block.workspace instanceof Blockly.WorkspaceSvg&&block.workspace.getParentSvg().dispatchEvent(
      new CustomEvent(labMaterialPickEvent,{detail:this,bubbles:true,cancelable:true}),
    )===false)return;
    super.showEditor_(event);
  }
}
let materialFieldRegistered=false;
export const labNaturePickEvent='code-lab-pick-nature';
export const labNatureProviders=new WeakMap<Blockly.WorkspaceSvg,(kind:LabNatureKind)=>LabNatureChoice[]>();
type NatureFieldConfig=Blockly.FieldTextInputFromJsonConfig&{kind?:LabNatureKind;language?:LabLanguage};
export class LabNatureField extends Blockly.FieldTextInput {
  constructor(text:string,readonly kind:LabNatureKind,readonly language:LabLanguage){super(text);}
  static fromJson(options:NatureFieldConfig){
    return new LabNatureField(options.text??'',options.kind??'seed',options.language??'ja');
  }
  protected getDisplayText_(){
    if(!this.kind)return super.getDisplayText_();
    const view=this.getSourceBlock()?.workspace,value=this.getValue();
    const choices=view instanceof Blockly.WorkspaceSvg?labNatureProviders.get(view)?.(this.kind):undefined;
    return (choices??labNatureChoices(this.kind,this.language)).find(choice=>choice.id===value)?.label
      ??labText(labNatureTitle[this.kind],this.language)+' ▾';
  }
  protected showEditor_(){
    const block=this.getSourceBlock();
    if(!block||block.isInFlyout||!(block.workspace instanceof Blockly.WorkspaceSvg))return;
    block.workspace.getParentSvg().dispatchEvent(new CustomEvent(labNaturePickEvent,{detail:this,bubbles:true}));
  }
}


export const editorGroups = {
  events: { title:['イベント','Events','イベント'], color:'#925a20' },
  agent: { title:['ガクロイド','Gakuroid','ガクロイド'], color:'#126a61' },
  player: { title:['プレイヤー','Player','プレイヤー'], color:'#276090' },
  build: { title:['建築・図形','Build & shapes','けんちく・かたち'], color:'#8b5037' },
  coordinates: { title:['座標','Coordinates','ざひょう'], color:'#476283' },
  circuit: { title:['魔晶回路','Circuits','ましょうかいろ'], color:'#9d454b' },
  rail: { title:['鉄道','Railway','てつどう'], color:'#6e5e3c' },
  factory: { title:['機械・物流','Machines & cargo','きかい・にもつ'], color:'#535c82' },
  nature: { title:['農業・生き物','Farm & wildlife','のうぎょう・いきもの'], color:'#4b6b2e' },
  game: { title:['ゲーム制作','Game design','ゲームづくり'], color:'#854677' },
  control: { title:['繰り返し・条件','Loops & conditions','くりかえし・もし'], color:'#5f547a' },
  variables: { title:['変数・関数','Variables & functions','へんすう・かんすう'], color:'#80574e' },
  math: { title:['数・計算','Numbers & math','かず・けいさん'], color:'#495da0' },
  logic: { title:['論理','Logic','ほんとう・うそ'], color:'#496b63' },
  lists: { title:['リスト・文字','Lists & text','リスト・もじ'], color:'#755084' },
  advanced: { title:['詳細・数値指定','Advanced numeric blocks','くわしい かずの めいれい'], color:'#596a72' },
} satisfies Record<string,{title:LabWords;color:string}>;
export type EditorGroup = keyof typeof editorGroups;
const typeChecks:Record<LabType,string|undefined>={number:'Number',text:'String',boolean:'Boolean',position:'Position',list:'Array',any:undefined};
const blockValue=(name:string,type:LabType='any')=>({type:'input_value',name,...(typeChecks[type]?{check:typeChecks[type]}:{})});
const blockBody=(name:string)=>({type:'input_statement',name});
const entry=(name:string,text:string)=>({type:'field_input',name,text});
const numeric=(name:string,value:number,min=-1e9,max=1e9)=>({type:'field_number',name,value,min,max});
export type WorkspaceData = ReturnType<typeof Blockly.serialization.workspaces.save>;
type BlockState = Blockly.serialization.blocks.State;
interface PaletteItem {
  id: string;
  group: EditorGroup;
  title: LabWords;
  example?: LabWords;
  state: BlockState;
}
const numberBlock=(value=1):BlockState=>({type:'lab_number',fields:{N:value}});
const textBlock=(text=''):BlockState=>({type:'lab_text',fields:{S:text}});
// The VM and text languages still receive plain stable material IDs. Only
// literal arguments in these sockets are upgraded; variables remain connectable.
const placeMaterials:Record<string,readonly number[]>={select:[0],placeAt:[1],line:[2],fill:[2],replace:[2,3],shape:[3]};
const stockMaterials:Record<string,readonly number[]>={bag:[0],deposit:[1],withdraw:[1],cartQuantity:[1],cartCargo:[1],inventory:[1],roomForItem:[1],transferStock:[2],filter:[1]};
function materialInput(name:string,index:number,value:unknown):BlockState|undefined {
  if(typeof value!=='string')return;
  if(placeMaterials[name]?.includes(index)&&Object.hasOwn(VOXEL_CATALOG,value))return {type:'lab_build_material',fields:{M:value}};
  if(stockMaterials[name]?.includes(index)&&Object.hasOwn(ALL_MATERIAL_NAMES,value))return {type:'lab_stock_material',fields:{M:value}};
}
export function workspaceWithMaterialPickers(saved:WorkspaceData):WorkspaceData {
  const doc=structuredClone(saved);
  const visit=(node:BlockState|undefined)=>{
    if(!node)return;
    const op=node.type?.startsWith('lab_op_')?node.type.slice(7):'';
    if(node.type?.startsWith('lab_event_')&&LAB_POSITION_EVENTS.has(node.type.slice(10) as LabEvent)&&
      node.fields&&['X','Y','Z'].some(key=>Object.hasOwn(node.fields!,key))){
      const point=toWorldXYZ({x:Number(node.fields.X??0),y:Number(node.fields.Y??0),z:Number(node.fields.Z??0)});
      const {X,Y,Z,...rest}=node.fields;
      node.fields={...rest,E:point.x,N:point.y,U:point.z};
    }

    for(const [name,link] of Object.entries(node.inputs??{})){
      if(!link)continue;
      for(const kind of ['block','shadow'] as const){
        const child=link[kind];
        const material=op&&/^A\d+$/.test(name)&&child?.type==='lab_text'
          ?natureInput(op,Number(name.slice(1)),child.fields?.S)??materialInput(op,Number(name.slice(1)),child.fields?.S):undefined;
        if(material&&child)link[kind]={...material,id:child.id};
        visit(link[kind]);
      }
    }
    visit(node.next?.block);
  };
  const root=(doc.blocks as {blocks?:BlockState[]}|undefined)?.blocks;
  for(const block of root??[])visit(block);
  return doc;
}
const natureInput=(op:string,index:number,value:unknown):BlockState|undefined=>{
  const kind=natureSocket[op]?.[index];
  if(!kind||typeof value!=='string')return;
  return {type:'lab_nature_'+kind,fields:{M:value}};
};
const directionBlock=(direction:LabDirection='forward'):BlockState=>({type:'lab_direction',fields:{D:direction}});
const booleanBlock=(value=true):BlockState=>({type:'lab_boolean',fields:{B:value?'TRUE':'FALSE'}});
const statementState=(type:string,inputs:BlockState['inputs']={},fields:BlockState['fields']={}):BlockState=>({type,inputs,fields});
const opState=(name:string,args:BlockState[]):BlockState=>({
  type:'lab_op_'+name,inputs:Object.fromEntries(args.map((state,i)=>['A'+i,{block:state}])),
});
const initialValues: Partial<Record<string, LabExpr[]>>={
  move:[{kind:'value',value:1},{kind:'value',value:0},{kind:'value',value:0}],
  moveBuilder:[{kind:'value',value:1},{kind:'value',value:0},{kind:'value',value:0}],
  placeAt:[{kind:'op',name:'front',args:[]},{kind:'value',value:'plank'}],
  select:[{kind:'value',value:'plank'}],
  shape:[{kind:'value',value:'wall'},{kind:'op',name:'builderCell',args:[]},{kind:'value',value:{x:3,y:2,z:1}},
    {kind:'value',value:'stonebrick'},{kind:'value',value:false}],
  turn:[{kind:'value',value:1}],
  message:[{kind:'value',value:'Hello, Gakuroid!'}],
  delay:[{kind:'op',name:'front',args:[]},{kind:'value',value:2}],
  gameStart:[{kind:'value',value:45}],
  gameBuild:[{kind:'op',name:'front',args:[]},{kind:'value',value:4},{kind:'value',value:3},{kind:'value',value:3}],
};
function valueBlock(value:LabValue):BlockState {
  if(typeof value==='number')return numberBlock(value);
  if(typeof value==='string')return textBlock(value);
  if(typeof value==='boolean')return booleanBlock(value);
  if(Array.isArray(value))return value.reduce<BlockState>((state,item)=>opState('append',[state,valueBlock(item)]),opState('list',[]));
  if(value){const {x,y,z}=toWorldXYZ(value);return opState('worldXYZ',[numberBlock(x),numberBlock(y),numberBlock(z)]);}
  return {type:'lab_null'};
}
const defaultFor=(type:LabType)=>{
  switch(type){
    case 'number':return numberBlock();
    case 'text':return textBlock();
    case 'boolean':return booleanBlock();
    case 'position':return opState('front',[]);
    case 'list':return opState('list',[]);
    default:return numberBlock();
  }
};
function expressionBlock(expr:LabExpr):BlockState {
  if(expr.kind==='value')return valueBlock(expr.value);
  if(expr.kind==='var')return {type:'lab_get',fields:{NAME:expr.name}};
  if(expr.kind==='op')return opState(expr.name,expr.args.map((arg,i)=>i===0&&LAB_DIRECTION_OPS.has(expr.name)&&arg.kind==='value'&&typeof arg.value==='string'&&(LAB_DIRECTIONS as readonly string[]).includes(arg.value)?directionBlock(arg.value as LabDirection):(arg.kind==='value'?natureInput(expr.name,i,arg.value)??materialInput(expr.name,i,arg.value):undefined)??
    (expr.name==='shape'&&i===2&&arg.kind==='value'&&arg.value&&typeof arg.value==='object'&&!Array.isArray(arg.value)
      ?opState('sizeXYZ',[numberBlock(arg.value.x),numberBlock(arg.value.z),numberBlock(arg.value.y)]):expressionBlock(arg))));
  return {...statementState('lab_invoke'+expr.args.length,Object.fromEntries(expr.args.map((e,i)=>['A'+i,{block:expressionBlock(e)}])),{NAME:expr.name})};
}
function sequence(list:LabStatement[]):BlockState|undefined {
  return list.reduceRight<BlockState|undefined>((next,s)=>{
    const chained=(state:BlockState)=>({...state,id:s.id,...(next?{next:{block:next}}:{})});
    const input=(name:string,value:LabExpr)=>({[name]:{block:expressionBlock(value)}});
    const body=(name:string,statements:LabStatement[])=>({[name]:{block:sequence(statements)}});
    switch(s.kind){
      case 'do':
        if(s.expr.kind==='function')return chained({...expressionBlock(s.expr),type:'lab_call'+s.expr.args.length});
        return chained(expressionBlock(s.expr));
      case 'set': return chained(statementState('lab_set',input('VALUE',s.expr),{NAME:s.name}));
      case 'if': return chained(statementState('lab_if',{...input('VALUE',s.test),...body('BODY',s.body),...body('ELSE',s.otherwise)}));
      case 'repeat':
      case 'while':
      case 'until':return chained(statementState('lab_'+s.kind,{...input('VALUE',s.test),...body('BODY',s.body)}));
      case 'forever':return chained(statementState('lab_forever',body('BODY',s.body)));
      case 'range':return chained(statementState('lab_range',{...input('FROM',s.begin),...input('TO',s.end),...body('BODY',s.body)},{NAME:s.name}));
      case 'each':return chained(statementState('lab_each',{...input('VALUE',s.list),...body('BODY',s.body)},{NAME:s.name}));
      case 'return':return chained(statementState('lab_return',input('VALUE',s.expr)));
      default:return chained(statementState('lab_'+s.kind));
    }
  },undefined);
}
function eventFields(h:LabHandler) {
  const point=toWorldXYZ(h.cell??{x:0,y:0,z:0});
  return LAB_POSITION_EVENTS.has(h.event)?{E:point.x,N:point.y,U:point.z}:
    h.event==='timer'?{SECONDS:h.seconds??2}:LAB_TEXT_EVENTS.has(h.event)?{KEY:h.key??(h.event==='key'?'KeyG':h.event==='chat'?'build':'')}:{};
}
export function programWorkspace(program:LabProgram):WorkspaceData {
  const blocks: BlockState[]=[
    ...program.handlers.map(h=>({...statementState('lab_event_'+h.event,{BODY:{block:sequence(h.body)}},eventFields(h))})),
    ...program.functions.map(f=>statementState('lab_function',{BODY:{block:sequence(f.body)}},{NAME:f.name,PARAMETERS:f.parameters.join(', ')})),
  ];
  return {blocks:{languageVersion:0,blocks:blocks.map((b,i)=>({...b,x:30+i%3*310,y:36+Math.floor(i/3)*300}))}};
}

export function registerLabBlocks(language:LabLanguage):PaletteItem[] {
  const definitions: Record<string,unknown>[] = [], items: PaletteItem[]=[];
  const add=(id:string,group:EditorGroup,title:LabWords,fields:Record<string,unknown>,state?:BlockState,example?:LabWords)=>{
    definitions.push({type:id,colour:editorGroups[group].color,tooltip:labText(example??title,language),...fields});
    items.push({id,group,title,example,state:state??{type:id}});
  };
  const row=(title:LabWords,args:unknown[]=[])=>({message0:[labText(title,language),...args.map((_,i)=>'%'+(i+1))].join(' '),args0:args});
  const flow={previousStatement:null,nextStatement:null};
  for(const [group,operations] of Object.entries(LAB_CATALOG) as [EditorGroup, Record<string,typeof LAB_OPS[string]>][]){
    for(const [name,op] of Object.entries(operations)){
      const id='lab_op_'+name;
      const values=LAB_DIRECTION_OPS.has(name)?op.inputs.map((type,i)=>i===0?directionBlock():defaultFor(type)):initialValues[name]?.map(expressionBlock)??op.inputs.map(defaultFor);
      const defaults=values.map((state,i)=>{
        const value=state.type==='lab_text'?state.fields?.S:undefined;
        return natureInput(name,i,value)??materialInput(name,i,value)??((value===''&&materialInput(name,i,'plank'))||state);
      });
      const legacyDirection=group==='agent'&&['move','face','turn','jump','front','place','mine','moveBuild','moveMine'].includes(name)||
        group==='coordinates'&&['pos','relative','y','z'].includes(name);
      const sockets=op.inputs.map((type,i)=>blockValue('A'+i,type));
      const inputRows=name==='gameBuild'?{
        ...row(op.label),
        message1:labText(['南西下の角','Bottom southwest corner','みなみにし・したの かど'],language)+' %1',args1:[sockets[0]],
        message2:labText(['横（東）','Width (east)','よこ（ひがし）'],language)+' %1',args2:[sockets[1]],
        message3:labText(['奥行（北）','Depth (north)','おくゆき（きた）'],language)+' %1',args3:[sockets[2]],
        message4:labText(['高さ（上）','Height (up)','たかさ（うえ）'],language)+' %1',args4:[sockets[3]],
      }:row(op.label,sockets);
      add(id,legacyDirection?'advanced':group,op.label,{...inputRows,inputsInline:op.inputs.length<4,
        ...(op.output?{output:typeChecks[op.output]??null}:flow)},{
        type:id,inputs:Object.fromEntries(defaults.map((b,i)=>['A'+i,{[b.type==='lab_number'||b.type==='lab_text'||b.type==='lab_boolean'||b.type==='lab_direction'||b.type==='lab_build_material'||b.type==='lab_stock_material'||b.type.startsWith('lab_nature_')?'shadow':'block']:b}])),
      },name==='gameBuild'?[
        'ゲーム開始の後につなぎます。横・奥行・高さは各2〜12マス。',
        'Connect after Start a game. Width, depth and height are 2–12 blocks each.',
        'ゲームを はじめる ブロックの あとに つなごう。よこ・おくゆき・たかさは 2〜12マス。',
      ]:undefined);
    }
  }
  for(const [event,title] of Object.entries(LAB_EVENTS) as [LabEvent,LabWords][]){
    const id='lab_event_'+event;
    const args=LAB_POSITION_EVENTS.has(event)?[numeric('E',0),numeric('N',0),numeric('U',0)]:
      event==='timer'?[numeric('SECONDS',2,1,3600)]:LAB_TEXT_EVENTS.has(event)?[entry('KEY',String(eventFields({event,body:[]}).KEY??''))]:[];
    const label=LAB_POSITION_EVENTS.has(event)?[title[0]+'（東X・北Y・上Z）',title[1]+' (east X, north Y, up Z)',title[2]+'（ひがしX・きたY・うえZ）'] as LabWords:title;
    add(id,'events',title,{...row(label,args),message1:'%1',args1:[blockBody('BODY')]});
  }
  const structure=(id:string,group:EditorGroup,title:LabWords,args:unknown[],next:Record<string,unknown>,state?:BlockState,example?:LabWords)=>
    add('lab_'+id,group,title,{...row(title,args),...next},state,example);
  const body={message1:'%1',args1:[blockBody('BODY')]};
  structure('if','control',['もし','If','もし'],[blockValue('VALUE','boolean')],{
    ...flow,...body,message2:labText(['でなければ %1','Else %1','そうで なければ %1'],language),args2:[blockBody('ELSE')],
  },{type:'lab_if',inputs:{VALUE:{shadow:booleanBlock()}}},['上が本当のとき、最初の組を実行','Run the first stack when the condition is true.','ほんとうなら、うえの めいれいを うごかすよ']);
  for(const [kind,title] of [
    ['repeat',['回だけ繰り返す','Repeat this many times','かい くりかえす']],
    ['while',['条件が真の間だけ繰り返す','Repeat while true','ほんとうの あいだ くりかえす']],
    ['until',['条件が真になるまで繰り返す','Repeat until true','ほんとうに なるまで くりかえす']],
  ] as [string,LabWords][]){
    const times=kind==='repeat';
    structure(kind,'control',title,[blockValue('VALUE',times?'number':'boolean')],{...flow,...body},
      {type:'lab_'+kind,inputs:{VALUE:{shadow:times?numberBlock(4):booleanBlock(false)}}});
  }
  structure('forever','control',['ずっと繰り返す','Repeat forever','ずっと くりかえす'],[],{...flow,...body});
  structure('range','control',['番号を変えながら（名前・最初・最後）','Count through values (name, start, end)','ばんごうを かえながら（なまえ・はじめ・おわり）'],
    [entry('NAME','i'),blockValue('FROM','number'),blockValue('TO','number')],{...flow,...body},
    {type:'lab_range',inputs:{FROM:{shadow:numberBlock(1)},TO:{shadow:numberBlock(4)}}});
  structure('each','control',['リストの要素を順番に処理','For each item (name, list)','リストの なかみを ひとつずつ'],
    [entry('NAME','item'),blockValue('VALUE','list')],{...flow,...body});
  structure('break','control',['繰り返しを抜ける','Break out of the loop','くりかえしを やめる'],[],{previousStatement:null});
  structure('continue','control',['次の繰り返しへ','Go to the next iteration','つぎの くりかえしへ'],[],{previousStatement:null});
  structure('set','variables',['変数に入れる（名前・値）','Set variable (name, value)','へんすうに いれる（なまえ・あたい）'],
    [entry('NAME','total'),blockValue('VALUE')],flow,{type:'lab_set',inputs:{VALUE:{shadow:numberBlock(0)}}});
  structure('get','variables',['変数の値','Variable value','へんすうの あたい'],[entry('NAME','total')],{output:null});
  structure('function','variables',['関数（名前・引数をカンマで区切る）','Function (name, comma-separated parameters)','かんすう（なまえ・ひきすうを カンマで わける）'],
    [entry('NAME','action'),entry('PARAMETERS','')],body);
  structure('return','variables',['値を返す','Return a value','あたいを かえす'],[blockValue('VALUE')],{previousStatement:null});
  for(let i=0;i<=LAB_LIMITS.parameters;i++){
    const fields=[entry('NAME','action'),...Array.from({length:i},(_,j)=>blockValue('A'+j))];
    structure('call'+i,'variables',[`関数を実行（引数 ${i} 個）`,`Call function (${i} arguments)`,`かんすうを つかう（ひきすう ${i}こ）`],fields,flow);
    structure('invoke'+i,'variables',[`関数の結果（引数 ${i} 個）`,`Function result (${i} arguments)`,`かんすうの けっか（ひきすう ${i}こ）`],fields,{output:null});
  }
  structure('number','math',['数','Number','かず'],[numeric('N',1)],{output:'Number',message0:'%1'});
  structure('text','lists',['文字','Text','もじ'],[entry('S','')],{output:'String',message0:'%1'});
  structure('boolean','logic',['','', ''],[{type:'field_dropdown',name:'B',options:[
    [labText(['真','True','ほんとう'],language),'TRUE'],[labText(['偽','False','うそ'],language),'FALSE'],
  ]}],{output:'Boolean'});
  structure('direction','agent',['方向','Direction','ほうこう'],[{type:'field_dropdown',name:'D',options:LAB_DIRECTIONS.map(d=>[labText(LAB_DIRECTION_WORDS[d],language),d])}],{output:'String',message0:'%1'},directionBlock());
  structure('null','logic',['値なし','Empty value','あたい なし'],[],{output:null});
  const lang=language==='en'?'ENGLISH':language==='kana'?'HIRAGANA':'JAPANESE';
  const preferred=['plank','wood','stone','brick','glass','dirt','redwool','yellowwool','bluewool'];
  const choices=(ids:readonly string[])=>{
    const labels=ids.map(id=>[sandboxItemName(id,lang),id] as [string,string]);
    const ordered=[...preferred.flatMap(id=>labels.filter(row=>row[1]===id)),
      ...labels.filter(row=>!preferred.includes(row[1])).sort((a,b)=>a[0].localeCompare(b[0],language==='en'?'en':'ja'))];
    return ordered;
  };
  if(!materialFieldRegistered){
    Blockly.fieldRegistry.register('field_code_lab_material',LabMaterialField);
    Blockly.fieldRegistry.register('field_code_lab_nature',LabNatureField);
    materialFieldRegistered=true;
  }
  for(const [id,keys] of [['lab_build_material',CATALOG_BLOCKS],['lab_stock_material',Object.keys(ALL_MATERIAL_NAMES)]] as const){
    definitions.push({type:id,colour:editorGroups.build.color,message0:'%1',args0:[{type:'field_code_lab_material',name:'M',options:choices(keys)}],output:'String'});
  }
  for(const kind of labNatureKinds){
    const id='lab_nature_'+kind;
    definitions.push({type:id,colour:editorGroups.nature.color,message0:'%1',
      args0:[{type:'field_code_lab_nature',name:'M',kind,language,text:''}],output:'String'});
    if(kind==='seed'||kind==='species')items.push({id,group:'nature',title:labNatureTitle[kind],state:{type:id}});

  }
  // Definitions are tied to the language of the currently mounted editor.
  definitions.forEach(def=>{delete Blockly.Blocks[def.type as string];});
  Blockly.defineBlocksWithJsonArray(definitions);
  return items;
}

export function workspaceProgram(workspace:Blockly.Workspace) {
  const top=workspace.getTopBlocks(true), missing=()=>labError('missing');
  let visited=0;
  const charge=()=>{if(++visited>LAB_LIMITS.nodes)labError('size');};
  const val=(block:Blockly.Block,name:string)=>String(block.getFieldValue(name)??'');
  const input=(b:Blockly.Block,name:string)=>b.getInputTargetBlock(name)??missing();
  function expression(block:Blockly.Block,depth:number):LabExpr {
    charge();
    if(depth>LAB_LIMITS.depth)labError('depth');
    if(block.type==='lab_number')return {kind:'value',value:Number(val(block,'N'))};
    if(block.type==='lab_text')return {kind:'value',value:val(block,'S')};
    if(block.type==='lab_build_material'||block.type==='lab_stock_material'||block.type.startsWith('lab_nature_'))return {kind:'value',value:val(block,'M')};
    if(block.type==='lab_direction'){const d=val(block,'D');if(!(LAB_DIRECTIONS as readonly string[]).includes(d))labError('type','direction');return {kind:'value',value:d};}
    if(block.type==='lab_boolean')return {kind:'value',value:val(block,'B')==='TRUE'};
    if(block.type==='lab_null')return {kind:'value',value:null};
    if(block.type==='lab_get')return {kind:'var',name:val(block,'NAME')};
    const op=block.type.startsWith('lab_op_')?block.type.slice(7):undefined;
    if(op&&LAB_OPS[op])return {kind:'op',name:op,args:LAB_OPS[op].inputs.map((_,i)=>expression(input(block,'A'+i),depth+1))};
    const fn=block.type.match(/^lab_(?:call|invoke)([0-6])$/);
    if(fn)return {kind:'function',name:val(block,'NAME'),args:Array.from({length:Number(fn[1])},(_,i)=>expression(input(block,'A'+i),depth+1))};
    return labError('unsupported',block.type);
  }
  function statements(first:Blockly.Block|null,depth:number){
    if(depth>LAB_LIMITS.depth)labError('depth');
    const result:LabStatement[]=[];
    for(let b=first;b;b=b.getNextBlock()){
      charge();
      const id=b.id, kind=b.type.slice(4);
      const sub=(name:string)=>statements(b!.getInputTargetBlock(name),depth+1);
      const get=(name:string)=>expression(input(b!,name),depth+1);
      switch(kind){
        case 'set': result.push({id,kind,name:val(b,'NAME'),expr:get('VALUE')});break;
        case 'if': result.push({id,kind,test:get('VALUE'),body:sub('BODY'),otherwise:sub('ELSE')});break;
        case 'repeat':
        case 'while':
        case 'until':result.push({id,kind,test:get('VALUE'),body:sub('BODY')});break;
        case 'range':result.push({id,kind,name:val(b,'NAME'),begin:get('FROM'),end:get('TO'),body:sub('BODY')});break;
        case 'each':result.push({id,kind,name:val(b,'NAME'),list:get('VALUE'),body:sub('BODY')});break;
        case 'forever':result.push({id,kind,body:sub('BODY')});break;
        case 'return':result.push({id,kind,expr:get('VALUE')});break;
        case 'break':
        case 'continue':result.push({id,kind});break;
        default:result.push({id,kind:'do',expr:expression(b,depth)});
      }
    }
    return result;
  }
  const handlers:LabHandler[]=[],functions:LabProgram['functions']=[];
  for(const b of top){
    if(b.type==='lab_function'){
      functions.push({name:val(b,'NAME'),parameters:val(b,'PARAMETERS').split(',').map(v=>v.trim()).filter(Boolean),body:statements(b.getInputTargetBlock('BODY'),1)});
    }else if(b.type.startsWith('lab_event_')){
      const event=b.type.slice(10) as LabEvent;
      if(!Object.hasOwn(LAB_EVENTS,event))labError('unsupported',event);
      const row:LabHandler={event,body:statements(b.getInputTargetBlock('BODY'),1)};
      if(LAB_POSITION_EVENTS.has(event))row.cell=fromWorldXYZ(Number(val(b,'E')),Number(val(b,'N')),Number(val(b,'U')));
      if(LAB_TEXT_EVENTS.has(event))row.key=val(b,'KEY');
      if(event==='timer')row.seconds=Number(val(b,'SECONDS'));
      handlers.push(row);
    }
  }
  if(!handlers.length)labError('missing','event');
  return readLabProgram({version:1,handlers,functions});
}

export function insertFromPalette(workspace:Blockly.WorkspaceSvg, item:PaletteItem, previousId?:string) {
  const selected=Blockly.common.getSelected();
  const last=previousId?workspace.getBlockById(previousId):undefined;
  const entry=workspace.getTopBlocks(true).find(row=>row.type==='lab_event_run' || row.type==='lab_event_start');
  const anchor=last??(selected instanceof Blockly.BlockSvg&&selected.workspace===workspace?selected:entry);
  const block=Blockly.serialization.blocks.append(item.state,workspace) as Blockly.BlockSvg;
  let connection:Blockly.Connection|undefined;
  const plug=block.outputConnection??block.previousConnection;
  if(anchor&&plug){
    const candidates=block.outputConnection?anchor.inputList.map(input=>input.connection):
      [...anchor.inputList.map(input=>input.connection),anchor.nextConnection];
    connection=candidates.find(socket=>socket&&(!socket.targetBlock()||socket.targetBlock()?.isShadow())&&
      workspace.connectionChecker.canConnect(socket,plug,false))??undefined;
  }
  // A tap is equivalent to adding below the selected stack when that stack
  // already has a following block. Do not replace its existing contents.
  if(!connection&&anchor&&plug&&!block.outputConnection){
    let end=anchor.getInputTargetBlock('BODY')??anchor;
    for(let i=0;end.getNextBlock()&&i<LAB_LIMITS.nodes;i++)end=end.getNextBlock()!;
    const socket=end.nextConnection;
    if(socket&&!socket.targetBlock()&&workspace.connectionChecker.canConnect(socket,plug,false))connection=socket;
  }
  if(plug&&connection)connection.connect(plug);
  else {
    const {viewLeft,viewTop}=workspace.getMetrics();
    block.moveBy(24+viewLeft/workspace.scale+workspace.getTopBlocks(false).length*12,26+viewTop/workspace.scale);
  }
  block.select();
  workspace.centerOnBlock(block.id,true);
  return block.id;
}
