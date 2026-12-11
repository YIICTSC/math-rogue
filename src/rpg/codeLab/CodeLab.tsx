import {EarthCourseSamplePanel} from './EarthCourseSamplePanel';
import {toWorldXYZ} from './worldAxes';
import {labChatValue,LAB_CHAT_MAX_LENGTH} from './chatCommand';
import React, { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import * as Blockly from 'blockly/core';
import * as ja from 'blockly/msg/ja';
import * as en from 'blockly/msg/en';
import { ArrowLeft, Blocks, BookOpen, Bug, ChevronRight, CircuitBoard, Code, Download, Flag, FolderOpen, Maximize2, Minus, Pause, Play,
  Plus, Redo2, RotateCcw, Save, Search, SkipForward, Square, Undo2, Upload } from 'lucide-react';
import type { World } from '../engine';
import type { LanguageMode } from '../../types';
import { isManagedAssignmentActive, isManagedAssignmentComplete, managedCodeLabUnits, managementPortalService } from '../../services/managementPortalService';
import { assetUrl } from '../../utils/assetPaths';
import { loadBlueprints } from '../BlueprintPanel';
import { ownedController } from '../machinery';
import { useRpgPreferences, updateRpgPreferences } from '../preferences';
import { realmView } from '../realms';
import { LAB_EVENTS, labText, type LabLanguage, type LabWords } from './catalog';
import { canTeachCodeLab, readLabClassRules, type CodeLabReport, type LabAction, type LabClassRules } from './authority';
import ClassPolicyFields, { type ClassBlockChoice } from './ClassPolicyFields';
import ClassArchivePanel, { SubmissionLayout } from './ClassArchivePanel';
import ClassroomLayoutPanel from './ClassroomLayoutPanel';
import { classroomLesson as resolveClassroomLesson } from './coursework';
import { gakuroidPortrait } from './agentSprite';
import LabMaterialPicker from './LabMaterialPicker';
import LabNaturePicker from './LabNaturePicker';
import {labNatureChoices,type LabNatureKind} from './naturePickerOptions';
import CoordinateIntro from './CoordinateIntro';
import { labMaterialPickEvent, type LabMaterialField, LabNatureField, labNaturePickEvent, labNatureProviders, editorGroups, insertFromPalette, programWorkspace, registerLabBlocks, workspaceProgram, workspaceWithMaterialPickers, type EditorGroup } from './editorBlocks';
import { LAB_LESSONS, LAB_SAMPLES, LAB_FIRST_XYZ_LESSON_ID, lessonUsesXYZ, lessonPassed, type LabLesson, type LessonFixture } from './lessons';
import { LAB_LIMITS, LabError, labDistance, labPosition, legacyLabProgramForWire, readLabVariables, type LabErrorCode, type LabPosition, type LabProgram } from './program';
import PracticeFields, { draftPractice, firstPractice } from './PracticeFields';
import { importLabProject, mergeLabPortfolio, newLabProject, portfolioFileLimit, readLabPortfolio, readLabProgress, readLabProjects,
  saveLabProgress, saveLabProjects, type LabPortfolio, type LabProject } from './projects';
import { LabSimulation } from './simulation';
import { labPlayerPosition, type LabGame } from './worldApi';
import { labTextCode, readLabText, type CodeLanguage } from './textCode';
import './codeLab.css';

const label=(ja:string,en:string,kana:string):LabWords=>[ja,en,kana];
const errors:Record<LabErrorCode,LabWords>={
  program:label('プログラムを確認してください。','Check the program structure.','プログラムの つなぎかたを みよう。'),
  size:label('ブロックが多すぎます。処理を小さく分けてください。','The program is too large. Split it into smaller pieces.','ブロックが おおいよ。いくつかに わけよう。'),
  unsupported:label('この命令は使えません。','This instruction is unavailable.','この めいれいは つかえないよ。'),
  missing:label('空いている入力やイベントをつないでください。','Connect missing inputs and an event block.','あいている ところに ブロックを つなごう。'),
  type:label('つないだ値の種類を確認してください。','Check the type of the connected value.','かずや もじなど、あたいの しゅるいを たしかめよう。'),
  number:label('使える範囲の数を入れてください。','Use a number in the allowed range.','つかえる はんいの かずを いれよう。'),
  loop:label('繰り返しの中で使ってください。','Place this inside a loop.','くりかえしの なかで つかおう。'),
  memory:label('変数やリストが大きすぎます。','Use fewer values or a shorter list.','へんすうや リストが おおきすぎるよ。'),
  depth:label('入れ子や関数の呼び出しが深すぎます。','Reduce the nesting or function call depth.','かんすうの よびだしを へらそう。'),
  protected:label('この区画や設備を操作する権限がありません。','You do not have access to this area or device.','ここや この そうちは さわれないよ。'),
  busy:label('今の行動を終えてから実行してください。','Finish the current activity before running.','いまの こうどうを おえてから うごかそう。'),
  distance:label('作業場所に近づいてください。','Move closer to the work site.','さぎょうする ばしょに ちかづこう。'),
  blocked:label('建材や地形が邪魔をしています。空間や支えを確認してください。','The way is blocked. Check the available space and support.','まえに じゃまな ものが あるよ。おく ばしょや ささえを みよう。'),
  materials:label('必要な素材と個数を確認してください。','Check the required material and quantity.','ひつような そざいと かずを みよう。'),
  energy:label('採取エネルギーが足りません。問題に正解すると回復できます。','Gathering energy is low. Answer questions to recover.','エネルギーが たりないよ。もんだいに せいかいすると かいふくするよ。'),
  device:label('設備の種類・向き・接続を確認してください。','Check the device type, direction, and connections.','そうちの しゅるい、むき、つながりを みよう。'),
  garden:label('自分の畑や家畜に近づき、成長・餌の状態を確認してください。','Check your own farm, growing stage, and feed.','じぶんの はたけや いきものに ちかづいて、そだちぐあいや えさを みよう。'),
  empty:label('そこには採掘するブロックがありません。','There is no block to mine here.','そこには ほれる ブロックが ないよ。'),
  floor:label('立てる場所か、つながっている道を探してください。','Find a clear landing or connected path.','たてる ばしょや つながる みちを さがそう。'),
  blueprint:label('設計図の名前、設置場所、必要素材を確認してください。','Check the blueprint name, location, and materials.','せっけいずの なまえ、おく ばしょ、そざいを みよう。'),
  limit:label('処理上限に達しました。回数や建築範囲を見直してください。','The work limit was reached. Reduce repeats or the build area.','くりかえす かずや つくる はんいを へらそう。'),
  timeout:label('実行時間の上限です。条件や待ち時間を確認してください。','Time limit reached. Check the conditions and waiting time.','うごける じかんを すぎたよ。じょうけんや まちじかんを みよう。'),
  creative:label('この操作はクリエイトモードで使えます。','This action is available in Create Mode.','これは クリエイトモードで つかえるよ。'),
  notReady:label('先にガクロイドを呼ぶか、ゲームを開始してください。','Call Gakuroid or start the game first.','さきに ガクロイドを よぶか、ゲームを はじめよう。'),
  disabled:label('この機能は停止中です。','This feature is paused.','いまは おやすみ ちゅうだよ。'),
  classroom:label('授業の設定でこの操作は使えません。','The class settings restrict this operation.','じゅぎょうの きまりで、この めいれいは つかえないよ。'),
  registration:label('登録した作品を読み込めません。作品を開いて再登録してください。','Open the project and install it on this controller again.','さくひんを ひらいて、もういちど とうろくしよう。'),
};
const states:Record<string,LabWords>={
  idle:label('準備完了','Ready','じゅんび OK'),running:label('実行中','Running','うごいて いる'),
  waiting:label('待機中','Waiting','まって いる'),paused:label('一時停止','Paused','いちじていし'),
  armed:label('イベント待ち','Listening','あいずを まって いる'),done:label('完了','Complete','できた'),
  error:label('確認が必要','Check instructions','みなおそう'),stopped:label('停止','Stopped','とまった'),
};
const simpleJapanese:Record<string,string>={
  ADD_COMMENT:'コメントを たす', ARIA_LABEL_COMMENT_COLLAPSE:'コメントを とじる', ARIA_LABEL_COMMENT_EXPAND:'コメントを ひらく',
  BLOCK_LABEL_COLLAPSED:'とじた ブロック', BLOCK_LABEL_DISABLED:'おやすみの ブロック', CLEAN_UP:'ブロックを ならべる',
  COLLAPSE_ALL:'ブロックを とじる', COLLAPSE_BLOCK:'ブロックを とじる', DELETE_ALL_BLOCKS:'%1この ブロックを けす？',
  DELETE_BLOCK:'ブロックを けす', DELETE_X_BLOCKS:'%1この ブロックを けす', DISABLE_BLOCK:'この ブロックを おやすみ',
  DUPLICATE_BLOCK:'コピーを つくる', DUPLICATE_COMMENT:'コメントを コピー', ENABLE_BLOCK:'この ブロックを つかう',
  EXPAND_ALL:'ブロックを ひらく', EXPAND_BLOCK:'ブロックを ひらく', REDO:'やりなおす', REMOVE_COMMENT:'コメントを けす', UNDO:'もどす',
};
function sizeLessonWorkspace(view:Blockly.WorkspaceSvg) {
  const maxScale=view.getParentSvg().getBoundingClientRect().width<560?.72:.84;
  view.zoomToFit();
  if(view.scale>maxScale){
    view.setScale(maxScale);
    view.scrollCenter();
  }
}

const blank:LabProgram={version:1,handlers:[{event:'run',body:[]}],functions:[]};
const starter:LabProgram={version:1,handlers:[{event:'run',body:[{kind:'do',id:'first-call',expr:{kind:'op',name:'summon',args:[]}}]}],functions:[]};
const labLanguage=(mode:LanguageMode):LabLanguage=>mode==='ENGLISH'?'en':mode==='HIRAGANA'?'kana':'ja';
const initialProjects=()=>readLabProjects();
const projectSaveDelay=350;
interface Props {
  languageMode: LanguageMode;
  world: World;
  selfId: string;
  peerRoom: boolean;
  sharedGameRoom?: boolean;
  roomAcceptsSubmissions: boolean;
  report?: CodeLabReport;
  initialAssignment?: string;
  send: (action:LabAction)=>void;
  renderWorld: (world:World,game?:LabGame,daylight?:boolean)=>ReactNode;
  onClose: ()=>void;
}

function download(value:unknown,name:string) {
  const url=URL.createObjectURL(new Blob([JSON.stringify(value)],{type:'application/json'}));
  const a=document.createElement('a');
  a.href=url;a.download=name;a.click();
  setTimeout(()=>URL.revokeObjectURL(url),1000);
}

export default function CodeLab({languageMode,world,selfId,peerRoom,sharedGameRoom=peerRoom,roomAcceptsSubmissions,report,send,renderWorld,onClose,initialAssignment}:Props) {
  const language=labLanguage(languageMode), l=(words:LabWords)=>labText(words,language), t=(ja:string,en:string,kana:string)=>l(label(ja,en,kana));
  const prefs=useRpgPreferences();
  const taskForRoom=world.codeLabClass?.assignment;
  const teacher=canTeachCodeLab(world,selfId);
  const assignment=taskForRoom&&(!taskForRoom.recipients||taskForRoom.recipients.includes(selfId))?taskForRoom:undefined;
  const classroomLesson=assignment?resolveClassroomLesson(assignment):undefined;
  const baseLessonId=(item?:LabLesson)=>item&&item.id===classroomLesson?.id?assignment?.lesson:item?.id;
  const opensCoordinateIntro=(item?:LabLesson)=>baseLessonId(item)===LAB_FIRST_XYZ_LESSON_ID;
  const findLesson=(id:string|undefined)=>classroomLesson?.id===id?classroomLesson:LAB_LESSONS.find(row=>row.id===id);
  const [projects,setProjects]=useState<LabProject[]>(initialProjects);
  const [project,setProject]=useState(()=>projects[0]??newLabProject(t('はじめてのプログラム','My first program','はじめての プログラム'),programWorkspace(starter)));
  const [group,setGroup]=useState<EditorGroup>('events');
  const [search,setSearch]=useState('');
  const [palette,setPalette]=useState('');
  const [flyoutVisible,setFlyoutVisible]=useState(false);
  const [toolbar,setToolbar]=useState<'projects'|'lessons'|'samples'|'controllers'|'class'|'course'|null>(initialAssignment?'lessons':null);
  const [courseMode,setCourseMode]=useState<'race'|'coop'>('race');
  const [courseMaterials,setCourseMaterials]=useState<'gather'|'infinite'>('gather');
  const [screen,setScreen]=useState<'edit'|'world'>('edit');
  const [tab,setTab]=useState<'blocks'|CodeLanguage>('blocks');
  const [full,setFull]=useState(false);
  const [mode,setMode]=useState<'preview'|'live'>('preview');
  const [lesson,setLesson]=useState<LabLesson|undefined>(()=>findLesson(project.lesson));
  const lessonHasXYZ=lessonUsesXYZ(lesson);
  const [coordinateIntro,setCoordinateIntro]=useState<'start'|'review'|null>(
    ()=>opensCoordinateIntro(lesson)?'start':null);
  const [level,setLevel]=useState(1);
  const [fixture,setFixture]=useState<LessonFixture|undefined>(lesson?.fixture);
  const [preview,setPreview]=useState<World>();
  const [previewReport,setPreviewReport]=useState<CodeLabReport>();
  const [prepared,setPrepared]=useState<LabProgram>();
  const [error,setError]=useState<{code:LabErrorCode;detail:string}>();
  const [status,setStatus]=useState('');
  const [exitChat,setExitChat]=useState<{names:string[];pending?:number;failure?:'timeout'|'program'}>();
  const exitRef=useRef<HTMLDialogElement>(null);
  const [materialField,setMaterialField]=useState<LabMaterialField>();
  const [natureField,setNatureField]=useState<LabNatureField>();
  const [celebration,setCelebration]=useState<{lesson:LabLesson;art:number}>();
  const celebrationRef=useRef<HTMLDialogElement>(null);
  const celebratedTrial=useRef<LabSimulation>(undefined);
  const [speed,setSpeed]=useState(1);
  const [command,setCommand]=useState('');
  const [passed,setPassed]=useState(readLabProgress);
  const [debugOpen,setDebugOpen]=useState(()=>!window.matchMedia('(max-height: 535px), (max-width: 740px)').matches);
  const [classLesson,setClassLesson]=useState(world.codeLabClass?.assignment?.lesson??LAB_LESSONS[0].id);
  const [classTitle,setClassTitle]=useState(world.codeLabClass?.assignment?.title??'');
  const [classBrief,setClassBrief]=useState('');
  const [classHint,setClassHint]=useState('');
  const [classRecipients,setClassRecipients]=useState<string[]>([]);
  const [classStarter,setClassStarter]=useState(false);
  const [classStart,setClassStart]=useState('');
  const [classMinutes,setClassMinutes]=useState(45);
  const [customClass,setCustomClass]=useState(false);
  const [classPractice,setClassPractice]=useState(firstPractice);
  const [reflection,setReflection]=useState('');
  const [managedId,setManagedId]=useState('');
  const hostElement=useRef<HTMLDivElement>(null), focusRef=useRef<HTMLButtonElement>(null);
  const workspace=useRef<Blockly.WorkspaceSvg>(undefined);
  const sheetRef=useRef<HTMLElement>(null),returnFocus=useRef<HTMLElement|null>(null);
  const selectedBlock=useRef<string>(undefined);
  const files=useRef<HTMLInputElement>(null);
  const portfolioFiles=useRef<HTMLInputElement>(null);
  const pendingExport=useRef<string>(undefined);
  const sim=useRef<LabSimulation>(undefined);
  const audio=useRef<AudioContext>(undefined);
  const timer=useRef<ReturnType<typeof setTimeout>>(undefined);
  const saveRef=useRef<LabProject>(project);
  const practiceRevision=world.codeLabClass?.practiceRevision??0;
  const lastPracticeRevision=useRef({id:assignment?.id,revision:practiceRevision});
  const currentWorld=useRef(world);
  currentWorld.current=world;
  const live=mode==='live';
  const openAssignment=!!assignment&&Date.now()>=assignment.opensAt&&Date.now()<assignment.closesAt;
  const grade=report?.classProgress?.find(row=>row.id===selfId);
  const displayed=live?report:previewReport;
  const managedLessons=useMemo(()=>managementPortalService.getCachedAssignments()
    .filter(task=>isManagedAssignmentActive(task)&&!isManagedAssignmentComplete(task))
    .sort((a,b)=>Number(b.id===initialAssignment)-Number(a.id===initialAssignment))
    .flatMap(task=>managedCodeLabUnits(task).flatMap(unit=>{
      const lesson=LAB_LESSONS.find(row=>'code-lab:'+row.id===unit);
      return lesson?[{task,lesson,unit}]:[];
    })),[initialAssignment]);
  const managed=managedLessons.find(row=>row.task.id===managedId&&row.lesson.id===lesson?.id);
  const displayWorld=live?world:preview??world;
  const natureWorld=useRef(displayWorld);
  natureWorld.current=displayWorld;
  const pickNature=(kind:LabNatureKind)=>labNatureChoices(kind,language,natureWorld.current,selfId);
  const roster=displayWorld.farm?.people[selfId];
  const rosterKey=JSON.stringify([
    roster?.pets.map(p=>[p.id,p.name,p.kind,p.awayUntil>displayWorld.life.time]),
    roster?.animals.map(p=>[p.id,p.name,p.kind]),
  ]);
  useEffect(()=>{
    for(const block of workspace.current?.getAllBlocks(false)??[]){
      const field=block.getField('M');
      if(field instanceof LabNatureField)field.forceRerender();
    }
  },[rosterKey,language,live]);
  const agent=displayWorld.players[selfId]?.codeLabAgent;
  const agentXYZ=agent&&toWorldXYZ(agent.cell);
  const controllers=toolbar==='controllers'?nearbyControllers(world,selfId):[];
  const practiceBlueprints=useMemo(()=>toolbar==='class'&&customClass?
    [...new Map([...loadBlueprints(),...project.blueprints].map(pattern=>[pattern.name,pattern])).values()]:[],
  [toolbar,customClass,project.blueprints]);
  const paletteEntries=useMemo(()=>{
    const locale:Record<string,string>={};
    for(const [key,value] of Object.entries(language==='en'?en:ja))if(typeof value==='string')locale[key]=value;
    Blockly.setLocale(language==='kana'?{...locale,...simpleJapanese}:locale);
    return registerLabBlocks(language);
  },[language]);
  const classBlocks=useMemo<ClassBlockChoice[]>(()=>paletteEntries.flatMap(item=>{
    const id=item.id.replace(/^lab_(?:(?:op|event)_)?/,'');
    return item.id==='lab_direction'||/^(number|text|boolean|null|get|call\d+|invoke\d+)$/.test(id)?[]:[{id,group:item.group,title:item.title}];
  }),[paletteEntries,selfId]);
  const entries=useMemo(()=>paletteEntries.filter(item=>{
    if(search.trim())return item.title.some(title=>title.toLowerCase().includes(search.trim().toLowerCase()))||item.id.toLowerCase().includes(search.trim().toLowerCase());
    return item.group===group;
  }),[paletteEntries,search,group]);
  const labStatus=displayed?.status??'idle';
  const active=['running','waiting','armed','paused'].includes(labStatus);
  const showError=(cause:unknown)=>setError(cause instanceof LabError?{code:cause.code,detail:cause.detail}:{code:'program',detail:''});
  const requestExport=(action:{command:'class-export'}|{command:'controller-export';cell:LabPosition;id:string})=>{
    const request=crypto.randomUUID();
    pendingExport.current=request;
    setError(undefined);
    send({type:'code-lab',...action,request});
  };
  useEffect(()=>{
    const file=report?.file;
    if(!file||file.request!==pendingExport.current)return;
    pendingExport.current=undefined;
    try {
      if(file.kind==='class')download(file.archive,'code-lab-class.json');
      else {
        const {program,breaks,blueprints,variables}=file.controller;
        const doc=newLabProject(file.name,programWorkspace(program));
        download({...doc,breakpoints:breaks,blueprints,variables},'code-lab-controller.json');
      }
    }catch(error){showError(error);}
    send({type:'code-lab',command:'export-done',request:file.request});
  },[report?.file]);
  const store=(next:LabProject,show=false)=>{
    const saved={...next,updatedAt:Date.now()};
    try{
      const rows=[saved,...readLabProjects().filter(row=>row.id!==next.id)];
      saveLabProjects(rows);
      setProjects(rows);
      if(show)setStatus(t('この端末に保存しました','Saved on this device','この たんまつに ほぞんしたよ'));
    }catch(e){showError(e);}
  };
  const updateProject=(next:LabProject)=>{
    saveRef.current=next;
    setProject(next);
    if(timer.current)clearTimeout(timer.current);
    timer.current=setTimeout(()=>{timer.current=undefined;store(saveRef.current);},projectSaveDelay);
  };
  const extract=()=>{
    const view=workspace.current;
    const doc=saveRef.current;
    return view?{...doc,workspace:Blockly.serialization.workspaces.save(view)}:doc;
  };
  const install=(doc:LabProject)=>{
    if(timer.current){clearTimeout(timer.current);timer.current=undefined;store(extract());}
    const view=workspace.current;
    if(!view)return;
    selectedBlock.current=undefined;
    Blockly.Events.disable();
    try {
      view.clear();
      Blockly.serialization.workspaces.load(workspaceWithMaterialPickers(doc.workspace),view);
      view.clearUndo();
      if(doc.lesson)sizeLessonWorkspace(view);
      else view.zoomToFit();
    } finally { Blockly.Events.enable(); }
    setError(undefined);setTab('blocks');setToolbar(null);
    updateProject(doc);
  };

  useEffect(()=>{
    const element=hostElement.current;
    if(!element)return;
    const view=Blockly.inject(element,{
      toolbox:{kind:'flyoutToolbox',contents:[]},renderer:'zelos',theme:Blockly.Themes.Classic,
      scrollbars:true,trashcan:true,comments:true,collapse:true,disable:true,
      move:{drag:true,wheel:true,scrollbars:true},zoom:{controls:false,wheel:false,pinch:true,startScale:.84,minScale:.32,maxScale:1.55},
      grid:{spacing:24,length:2,colour:'#848a84',snap:false},maxBlocks:LAB_LIMITS.nodes,
      media: assetUrl('sprites/rpg/gakuroid/blockly/'),
    });
    workspace.current=view;
    labNatureProviders.set(view,pickNature);
    Blockly.serialization.workspaces.load(workspaceWithMaterialPickers(saveRef.current.workspace),view);
    view.clearUndo();
    const initialSizing=requestAnimationFrame(()=>{
      if(saveRef.current.lesson&&view===workspace.current)sizeLessonWorkspace(view);
    });
    const flyout=view.getFlyout();
    if(flyout)flyout.autoClose=false;
    const flyoutView=flyout?.getWorkspace();
    const pickBlock=(e:Blockly.Events.Abstract)=>{
      if(e.type!==Blockly.Events.CLICK||!flyout?.isVisible())return;
      const id=(e as Blockly.Events.Click).blockId;
      const block=id?flyoutView?.getBlockById(id):undefined;
      const type=block?.getRootBlock().type;
      const item=paletteEntries.find(row=>row.id===type);
      if(item)paste(item);
    };
    flyoutView?.addChangeListener(pickBlock);
    const openMaterials=(event:Event)=>{
      const field=(event as CustomEvent<LabMaterialField>).detail;
      if(!field||field.getSourceBlock()?.workspace!==view)return;
      event.preventDefault();
      setMaterialField(field);
    };
    element.addEventListener(labMaterialPickEvent,openMaterials);
    const openNature=(event:Event)=>{
      const field=(event as CustomEvent<LabNatureField>).detail;
      if(field?.getSourceBlock()?.workspace===view)setNatureField(field);
    };
    element.addEventListener(labNaturePickEvent,openNature);
    const changed=(e:Blockly.Events.Abstract)=>{
      if(e.isUiEvent||e.type===Blockly.Events.FINISHED_LOADING)return;
      updateProject({...saveRef.current,workspace:Blockly.serialization.workspaces.save(view)});
    };
    view.addChangeListener(changed);
    const observer=new ResizeObserver(()=>Blockly.svgResize(view));
    observer.observe(element);
    focusRef.current?.focus();
    return ()=>{
      cancelAnimationFrame(initialSizing);
      observer.disconnect();
      flyoutView?.removeChangeListener(pickBlock);
      element.removeEventListener(labMaterialPickEvent,openMaterials);
      element.removeEventListener(labNaturePickEvent,openNature);
      labNatureProviders.delete(view);
      view.removeChangeListener(changed);
      if(timer.current){
        clearTimeout(timer.current);
        timer.current=undefined;
        store({...saveRef.current,workspace:Blockly.serialization.workspaces.save(view)});
      }
      view.dispose();
      workspace.current=undefined;
    };
  },[paletteEntries]);

  useEffect(()=>{
    const view=workspace.current;
    if(!view)return;
    const show=flyoutVisible&&!toolbar&&tab==='blocks'&&screen==='edit';
    view.updateToolbox({kind:'flyoutToolbox',contents:show?entries.slice(0,36).map(item=>({kind:'block',...item.state})):[]});
    if(!show){view.getFlyout()?.hide();Blockly.WidgetDiv.hide();Blockly.DropDownDiv.hideWithoutAnimation();Blockly.Tooltip.hide();}
    Blockly.svgResize(view);
  },[entries,flyoutVisible,toolbar,tab,screen]);
  useEffect(()=>{if(toolbar||tab!=='blocks'||screen!=='edit')setFlyoutVisible(false);},[toolbar,tab,screen]);
  useEffect(()=>{if(toolbar){if(!returnFocus.current)returnFocus.current=document.activeElement instanceof HTMLElement?document.activeElement:null;sheetRef.current?.querySelector<HTMLButtonElement>('header button')?.focus();}else if(returnFocus.current){if(returnFocus.current.isConnected)returnFocus.current.focus();returnFocus.current=null;}},[toolbar]);
  useEffect(()=>{
    const query=window.matchMedia('(max-height: 535px), (max-width: 740px)');
    const resize=()=>{setDebugOpen(!query.matches);};
    query.addEventListener('change',resize);
    return ()=>query.removeEventListener('change',resize);
  },[]);
  useEffect(()=>{
    const view=workspace.current;
    if(!view)return;
    // Blockly keeps highlights until cleared by the next debugger snapshot.
    view.highlightBlock(displayed?.block??null);
  },[displayed?.generation,displayed?.block]);
  useEffect(()=>{
    if(live)return;
    const interval=setInterval(()=>{
      const current=sim.current;
      if(!current)return;
      const revision=current.world.revision;
      current.tick();
      setPreviewReport(current.report);
      if(current.world.revision!==revision)setPreview(current.snapshot());
    },125);
    return ()=>clearInterval(interval);
  },[live]);
  useEffect(()=>{
    const clip=displayed?.audio, context=audio.current;
    if(!clip||!context||context.state!=='running')return;
    const oscillator=context.createOscillator(), gain=context.createGain(), now=context.currentTime;
    oscillator.type='sine';oscillator.frequency.value=220*2**(clip.pitch/12);
    gain.gain.setValueAtTime(.06,now);gain.gain.exponentialRampToValueAtTime(.0001,now+.23);
    oscillator.connect(gain);gain.connect(context.destination);oscillator.start();oscillator.stop(now+.24);
  },[displayed?.generation,displayed?.audio?.serial]);
  useEffect(()=>()=>{if(audio.current)void audio.current.close();},[]);
  useEffect(()=>{
    if(!lesson||!preview||!lessonPassed(lesson,preview,selfId,previewReport))return;
    if(!passed.includes(lesson.id)){
      const next=[...passed,lesson.id];
      setPassed(next);
      try{saveLabProgress(next);}catch{}
    }
    if(!live&&sim.current&&celebratedTrial.current!==sim.current&&!exitChat){
      celebratedTrial.current=sim.current;
      setCelebration({lesson,art:Math.max(0,LAB_LESSONS.findIndex(row=>row.id===lesson.id))%3});
    }
  },[lesson,preview,previewReport,selfId,passed,live,!!exitChat]);
  useEffect(()=>{
    if(celebration&&!celebrationRef.current?.open)celebrationRef.current?.showModal();
  },[!!celebration]);

  const resetTrial=(useFixture=fixture,useLesson:LabLesson|null|undefined=lesson)=>{
    const classroom=useLesson&&useLesson.id===classroomLesson?.id;
    const test=new LabSimulation(currentWorld.current,selfId,useFixture,useLesson?.layout,classroom?currentWorld.current.codeLabClass:undefined);
    sim.current=test;
    setPreview(structuredClone(test.world));
    setPreviewReport(undefined);
    return test;
  };
  useEffect(()=>{
    const previous=lastPracticeRevision.current;
    lastPracticeRevision.current={id:assignment?.id,revision:practiceRevision};
    if(!classroomLesson||!lesson||classroomLesson.id!==lesson.id||previous.id!==assignment?.id||previous.revision===practiceRevision)return;
    resetTrial(classroomLesson.fixture,classroomLesson);
    setMode('preview');setStatus(t('実習を初期配置に戻しました','Practice world reset','れんしゅうの ばしょを もどしたよ'));
  },[assignment?.id,practiceRevision,lesson?.id]);
  function dispatch(action:LabAction){
    if(live)send(action);
    else {
      const trial=sim.current??resetTrial();
      trial.send(action);
      setPreview(structuredClone(trial.world));setPreviewReport(trial.report);
    }
  }
  const compile=(doc:LabProject)=>{
    if(!workspace.current)throw new LabError('program');
    const draft=tab==='blocks'?undefined:doc.source?.[tab];
    return draft!==undefined&&tab!=='blocks'?readLabText(draft,tab):workspaceProgram(workspace.current);
  };
  const enableAudio=()=>{
    if(!audio.current&&window.AudioContext)audio.current=new AudioContext();
    if(audio.current?.state==='suspended')void audio.current.resume();
  };
  const execute=(doc:LabProject,compiled:LabProgram,step:boolean,inWorld:boolean)=>{
    setPrepared(compiled);setError(undefined);setStatus('');
    store(doc);
    enableAudio();
    const action:LabAction={type:'code-lab',command:'run',program:inWorld?legacyLabProgramForWire(compiled,!!world.codeLabClass?.operations):compiled,
      breaks:doc.breakpoints,blueprints:doc.blueprints,variables:doc.variables,step,speed};
    if(inWorld)send(action);
    else {resetTrial();dispatch(action);}
  };
  const run=(step=false)=>{
    try{const doc=extract();execute(doc,compile(doc),step,live);}catch(e){showError(e);}
  };
  const goBack=()=>{
    const doc=extract();
    let names:string[];
    try{
      names=[...new Set(compile(doc).handlers.flatMap(handler=>handler.event==='chat'?[handler.key??'']:[]))];
    }catch{
      names=tab==='blocks'||doc.source?.[tab]===undefined
        ?workspace.current?.getTopBlocks(false).filter(block=>block.type==='lab_event_chat'&&block.isEnabled())
          .map(block=>String(block.getFieldValue('KEY')??''))??[]:[];
    }
    if(!names.length){onClose();return;}
    setExitChat({names:[...new Set(names.filter(Boolean))]});
  };
  const armAndExit=()=>{
    if(!exitChat||exitChat.pending!==undefined)return;
    try{
      const doc=extract(),compiled=compile(doc);
      setExitChat({...exitChat,pending:report?.generation??0,failure:undefined});
      setMode('live');
      execute(doc,compiled,false,true);
    }catch(e){
      showError(e);
      setExitChat({...exitChat,pending:undefined,failure:'program'});
    }
  };
  useEffect(()=>{
    if(exitChat&&!exitRef.current?.open)exitRef.current?.showModal();
  },[!!exitChat]);
  useEffect(()=>{
    const generation=exitChat?.pending;
    if(generation===undefined)return;
    if(report&&report.generation>generation){
      if(report.status==='armed'){onClose();return;}
      if(report.status==='error'||report.status==='stopped'||report.status==='done'){
        setExitChat(current=>current&&{...current,pending:undefined,failure:'program'});
        return;
      }
    }
  },[exitChat?.pending,report,onClose]);
  useEffect(()=>{
    if(exitChat?.pending===undefined)return;
    const timer=setTimeout(()=>setExitChat(current=>current&&{...current,pending:undefined,failure:'timeout'}),12000);
    return ()=>clearTimeout(timer);
  },[exitChat?.pending]);
  const registerController=(cell:LabPosition)=>{
    try{
      const doc=extract(), program=compile(doc);
      store(doc);setError(undefined);setMode('live');
      send({type:'code-lab',command:'controller-install',cell,name:doc.name,program:legacyLabProgramForWire(program,!!world.codeLabClass?.operations),breaks:doc.breakpoints,
        blueprints:doc.blueprints,variables:doc.variables});
    }catch(e){showError(e);}
  };
  const tabTo=(next:'blocks'|CodeLanguage)=>{
    if(next!=='blocks'&&workspace.current){
      try{setPrepared(workspaceProgram(workspace.current));setError(undefined);}
      catch(e){showError(e);setPrepared(undefined);}
    }
    setTab(next);
  };
  const selectLesson=(item:LabLesson,initial:LabProgram=blank)=>{
    const fresh=newLabProject(l(item.name),programWorkspace(initial));
    install({...fresh,lesson:item.id,description:l(item.goal)});
    setManagedId('');
    setLesson(item);setFixture(item.fixture);setMode('preview');resetTrial(item.fixture,item);
    setCoordinateIntro(opensCoordinateIntro(item)?'start':null);
  };
  const loadSample=(index:number)=>{
    const sample=LAB_SAMPLES[index];
    install(newLabProject(l(sample.name),programWorkspace(sample.program)));
    setLesson(undefined);setCoordinateIntro(null);setFixture(sample.fixture);setMode('preview');resetTrial(sample.fixture,null);
  };
  const openProject=(doc:LabProject)=>{
    install(doc);
    const row=findLesson(doc.lesson);
    setLesson(row);setFixture(row?.fixture);
    setCoordinateIntro(opensCoordinateIntro(row)?'start':null);
    if(row){setMode('preview');resetTrial(row.fixture,row);}
    else {sim.current=undefined;setPreview(undefined);setPreviewReport(undefined);}
  };
  const portfolio=():LabPortfolio=>{
    const current=extract();
    return {version:1,kind:'code-lab-portfolio',
      projects:[current,...readLabProjects().filter(row=>row.id!==current.id)],passed:readLabProgress()};
  };
  const breakpoint=()=>{
    const selected=selectedBlock.current?workspace.current?.getBlockById(selectedBlock.current):Blockly.common.getSelected();
    if(!(selected instanceof Blockly.BlockSvg)||selected.workspace!==workspace.current)return;
    const saved=extract(), at=saved.breakpoints.indexOf(selected.id);
    const next=at>=0?saved.breakpoints.filter(id=>id!==selected.id):[...saved.breakpoints,selected.id];
    updateProject({...saved,breakpoints:next});
    setStatus(at>=0?t('ブレークポイントを解除','Breakpoint removed','とまる ばしょを はずした'):
      t('選んだブロックで停止します','Execution will pause at this block','えらんだ ブロックで とまるよ'));
  };
  const paste=(item=entries.find(entry=>entry.id===palette)??entries[0])=>{
    if(!item||!workspace.current)return;
    try{selectedBlock.current=insertFromPalette(workspace.current,item,selectedBlock.current);setError(undefined);}catch(e){showError(e);}
  };
  const saveBlueprints=()=>{
    const doc=extract(), actions=displayed?.blueprints??[];
    const merged=new Map([...doc.blueprints,...actions].map(bp=>[bp.name,bp]));
    updateProject({...doc,blueprints:[...merged.values()].slice(0,12)});
  };
  const operation=(command:'stop'|'pause'|'resume'|'step')=>dispatch({type:'code-lab',command});
  const updateClassRules=(changes:Partial<LabClassRules>)=>{
    const rules=readLabClassRules({paused:false,...world.codeLabClass,...changes});
    if(!rules){
      setError({code:'classroom',detail:t('班の区画の重なりと、初期プログラムで使う命令を確認してください。',
        'Check for overlapping group areas and ensure the starting program uses allowed blocks.',
        'はんの ばしょが かさなっていないか、はじめの めいれいが つかえるか みよう。')});
      return;
    }
    setError(undefined);
    send({type:'code-lab',command:'room-rules',rules});
  };
  const publishAssignment=()=>{
    const opensAt=classStart?new Date(classStart).getTime():Date.now();
    if(!Number.isFinite(opensAt))return;
    const lesson=LAB_LESSONS.find(row=>row.id===classLesson);
    if(!lesson)return;
    try{
      const task={id:crypto.randomUUID(),lesson:classLesson,title:classTitle.trim()||l(lesson.name),description:classBrief,
        hint:classHint,recipients:classRecipients.length?classRecipients:undefined,
        starter:classStarter?legacyLabProgramForWire(compile(extract()),!!world.codeLabClass?.operations):undefined,
        ...(customClass?{practice:draftPractice(classPractice,practiceBlueprints)}:{}),
        opensAt,closesAt:opensAt+classMinutes*60_000};
      updateClassRules({assignment:task});
    }catch(e){showError(e);}
  };
  const submitAssignment=()=>{
    try {
      if(!assignment||!openAssignment||!roomAcceptsSubmissions)throw new LabError('classroom');
      const doc=extract(), program=compile(doc);
      store(doc);
      send({type:'code-lab',command:'submit',assignment:assignment.id,program:legacyLabProgramForWire(program,!!world.codeLabClass?.operations),reflection});
    }catch(e){showError(e);}
  };
  const gradeNames={
    queued:t('受付済み','Queued','うけつけたよ'),replaying:t('提出内容を実行中','Checking program','だした プログラムを うごかしているよ'),
    passed:t('達成','Passed','できた！'),retry:t('再挑戦','Try again','もういちど'),
  };
  const gradeRows=new Map(report?.classProgress?.map(row=>[row.id,row]));
  const reviewGrade=report?.review?gradeRows.get(report.review.id):undefined;
  const visibleError=error??displayed?.error;
  const celebrationIndex=LAB_LESSONS.findIndex(row=>row.id===celebration?.lesson.id);
  const nextLesson=celebrationIndex<0?undefined:LAB_LESSONS[celebrationIndex+1];
  const generated=prepared&&tab!=='blocks'?labTextCode(prepared,tab):'';
  const code=tab==='blocks'?'':project.source?.[tab]??generated;
  const featureButtons=[
    {key:'projects' as const,icon:<FolderOpen size={16}/>,text:t('作品','Projects','さくひん')},
    {key:'lessons' as const,icon:<BookOpen size={16}/>,text:t('教材','Lessons','れんしゅう')},
    {key:'samples' as const,icon:<Blocks size={16}/>,text:t('見本','Examples','みほん')},
    {key:'controllers' as const,icon:<CircuitBoard size={16}/>,text:t('制御器','Controllers','せいぎょき')},
    {key:'course' as const,icon:<Flag size={16}/>,text:t('共同ゲーム','Room game','みんなの ゲーム')},
    ...(teacher?[{key:'class' as const,icon:<BookOpen size={16}/>,text:t('授業設定','Class settings','じゅぎょうの せってい')}]:[]),
  ];
  return <section className={`code-lab ${full?'code-lab-full ':''} code-lab-screen-${screen}${toolbar?' code-lab-modal-open':''}`} role="dialog" aria-modal="true"
    aria-labelledby="code-lab-title" onKeyDown={e=>{if(e.key==='Escape'&&!(e.target as HTMLElement).closest('input,textarea')){e.stopPropagation();if(toolbar)setToolbar(null);else if(!exitChat&&!celebration&&!materialField&&!natureField&&!coordinateIntro)goBack();}}}>
    <header className="code-lab-header">
      <button ref={focusRef} onClick={goBack}><ArrowLeft size={18}/>{t('ゲームへ','Back to world','ゲームへ')}</button>
      <div className="code-lab-brand"><img src={gakuroidPortrait()} alt=""/><div><h1 id="code-lab-title">Code Lab</h1><input maxLength={72}
        value={project.name} aria-label={t('作品名','Project name','さくひんの なまえ')} onChange={e=>updateProject({...extract(),name:e.target.value})}
        onBlur={()=>{if(!project.name.trim())updateProject({...extract(),name:t('無題','Untitled','なまえ なし')});}}/></div></div>
      <nav aria-label={t('作品と教材','Projects and lessons','さくひんと れんしゅう')}>
        {featureButtons.map(item=><button key={item.key} aria-pressed={toolbar===item.key}
          onClick={()=>setToolbar(toolbar===item.key?null:item.key)}>{item.icon}{item.text}</button>)}
      </nav>
    </header>
    <div className="code-lab-bar">
      <button className="code-lab-run" onClick={()=>run()}><Play size={16}/>{t('実行','Run','うごかす')}</button>
      <button disabled={!active&&labStatus!=='done'} onClick={()=>operation('stop')}><Square size={15}/>{t('停止','Stop','とめる')}</button>
      {labStatus==='paused'?<button onClick={()=>operation('resume')}><Play size={15}/>{t('再開','Resume','つづける')}</button>:
        <button disabled={!active} onClick={()=>operation('pause')}><Pause size={15}/>{t('一時停止','Pause','いちじていし')}</button>}
      <button onClick={()=>active?operation('step'):run(true)}><SkipForward size={15}/>{t('1ステップ','Step','ひとつずつ')}</button>
      <button onClick={()=>run()} title={t('最初から実行','Restart from the first block','はじめから うごかす')} aria-label={t('最初から実行','Restart from the first block','はじめから うごかす')}><RotateCcw size={16}/></button>
      <select aria-label={t('実行速度','Execution speed','うごく はやさ')} value={speed} onChange={e=>{setSpeed(Number(e.target.value));dispatch({type:'code-lab',command:'speed',value:Number(e.target.value)});}}>
        <option value={1}>1×</option><option value={2}>2×</option><option value={4}>4×</option>
      </select>
      <div className="code-lab-segment">
        <button aria-pressed={!live} onClick={()=>setMode('preview')}>{t('試運転','Simulation','ためす')}</button>
        <button aria-pressed={live} onClick={()=>setMode('live')}>{t('ワールド','Live world','せかい')}</button>
      </div>
      <span className={`code-lab-runtime-state state-${labStatus}`} role="status">{l(states[labStatus])}</span>
    </div>
    <div className="code-lab-mobile-tabs">
      <button aria-pressed={screen==='edit'} onClick={()=>setScreen('edit')}><Blocks size={16}/>{t('編集','Editor','へんしゅう')}</button>
      <button aria-pressed={screen==='world'} onClick={()=>setScreen('world')}>{t('ワールドを見る','View world','せかいを みる')}</button>
    </div>
    {lesson&&<div className={`code-lab-lesson${lessonHasXYZ?' code-lab-lesson--xyz':''}`}>
      {lessonHasXYZ&&<figure className="code-lab-xyz-guide" data-testid="code-lab-xyz-hint">
        <svg viewBox="0 0 142 74" aria-hidden="true" focusable="false">
          <path d="M30 58H104L126 36H52Z" fill="#294a55" stroke="#66838d"/>
          <path d="M30 58H120m-6-4 6 4-6 4" stroke="#ffb4a9" fill="none"/>
          <path d="M30 58V10m-4 6 4-6 4 6" stroke="#cdeb97" fill="none"/>
          <path d="M30 58L61 27m-8 2 8-2-2 8" stroke="#a9dbff" fill="none"/>
          <circle cx="30" cy="58" r="2.5" fill="#fff"/>
          <text x="125" y="62" fill="#ffb4a9">X</text>
          <text x="16" y="15" fill="#cdeb97">Z</text>
          <text x="59" y="24" fill="#a9dbff">Y</text>
        </svg>
        <figcaption>
          <b>{t('ヒント：XYZ座標図','Hint: XYZ coordinate diagram','ヒント：XYZ の ざひょうず')}</b>
          <span>{t('X：横・東へ','X: across · east','X：よこ・ひがしへ')}</span>
          <span>{t('Y：奥行き・北へ','Y: depth · north','Y：おくゆき・きたへ')}</span>
          <span>{t('Z：高さ・上へ','Z: height · up','Z：たかさ・うえへ')}</span>
        </figcaption>
        <button type="button" onClick={()=>setCoordinateIntro('review')}>{t('XYZの図解を見る','Review the XYZ guide','XYZ の ずを みる')}</button>
      </figure>}
      <div className="code-lab-lesson-content">
      <b>{l(lesson.name)}</b><span>{l(lesson.goal)}</span>{passed.includes(lesson.id)&&<strong>✓ {t('クリア','Completed','できた！')}</strong>}
      <details><summary>{t('ヒント','Hint','ヒント')}</summary><p>{l(lesson.hint)}</p></details>
      {managed&&preview&&lessonPassed(lesson,preview,selfId,previewReport)&&<button onClick={()=>{
        const sent=managementPortalService.queueCodeLabCompletion(managed.task.id,managed.unit,previewReport?.activeMs??0);
        setStatus(sent?t('達成を送信キューに追加しました','Completion queued for sync','できたことを おくる じゅんびが できたよ'):
          t('課題連携の状態を確認してください','Check the linked assignment status','かだいの れんけいを たしかめよう'));
      }}>{t('課題の達成を提出','Submit assignment progress','かだいが できたと おくる')}</button>}
      </div>
    </div>}
    {assignment&&classroomLesson&&!lesson&&<div className="code-lab-lesson">
      <b>{assignment.title}</b><span>{assignment.description||l(classroomLesson.goal)}</span>
      <button onClick={()=>selectLesson(classroomLesson,assignment.starter)}>{t('課題を開く','Open assignment','かだいを ひらく')}</button>
    </div>}
    <div className="code-lab-main" aria-hidden={!!toolbar} inert={!!toolbar}>
      <aside className="code-lab-palette" aria-label={t('ブロック置き場','Block library','ブロック おきば')}>
        <label className="code-lab-search"><Search size={14}/><input placeholder={t('ブロック検索','Find a block','ブロックを さがす')} value={search} onChange={e=>setSearch(e.target.value)}/></label>
        <div className="code-lab-categories">
          {Object.entries(editorGroups).map(([id,item])=><button key={id} aria-pressed={group===id&&!search}
            style={{'--category-color':item.color} as React.CSSProperties}
            onClick={()=>{setGroup(id as EditorGroup);setSearch('');setPalette('');setFlyoutVisible(true);}}>{l(item.title)}</button>)}
        </div>
        <div className="code-lab-picker">
          <select aria-label={t('カテゴリ','Category','なかま')} value={group} onChange={e=>{setGroup(e.target.value as EditorGroup);setPalette('');setSearch('');}}>
            {Object.entries(editorGroups).map(([id,item])=><option key={id} value={id}>{l(item.title)}</option>)}
          </select>
          <select value={entries.find(item=>item.id===palette)?.id??entries[0]?.id??''}
            aria-label={t('追加するブロック','Block to add','たす ブロック')} onChange={e=>setPalette(e.target.value)}>
            {entries.map(item=><option key={item.id} value={item.id}>{l(item.title)||t('真・偽','True or false','ほんとう・うそ')}</option>)}
          </select>
          <button onClick={()=>paste()} disabled={!entries.length}><Plus size={15}/>{t('追加','Add','たす')}</button>
          <button aria-pressed={flyoutVisible} onClick={()=>setFlyoutVisible(v=>!v)}>{t('ブロック一覧','Block tray','ブロック いちらん')}</button>
        </div>
      </aside>
      <article className="code-lab-edit">
        <div className="code-lab-edit-bar">
          <button aria-pressed={tab==='blocks'} onClick={()=>tabTo('blocks')}><Blocks size={15}/>{t('ブロック','Blocks','ブロック')}</button>
          <button aria-pressed={tab==='javascript'} onClick={()=>tabTo('javascript')}>JavaScript</button>
          <button aria-pressed={tab==='python'} onClick={()=>tabTo('python')}>Python</button>
          <button aria-pressed={full} onClick={()=>setFull(v=>!v)} title={t('全画面エディター','Full-size editor','おおきい へんしゅうがめん')}
            aria-label={t('全画面エディター','Full-size editor','おおきい へんしゅうがめん')}><Maximize2 size={15}/></button>
        </div>
        <div className="code-lab-workspace" ref={hostElement} hidden={tab!=='blocks'} data-testid="code-lab-workspace"
          onPointerDownCapture={event=>{
            const id=(event.target as Element).closest('[data-id]')?.getAttribute('data-id');
            if(id&&workspace.current?.getBlockById(id))selectedBlock.current=id;
          }}/>
        {tab!=='blocks'&&<div className="code-lab-source">
          <p><Code size={14}/>{t('学習用コード · 代入・計算・単純な命令を編集できます','Learning code · Edit assignments, expressions, and simple calls','がくしゅうようの コード · へんすうや けいさん、かんたんな めいれいを かえられるよ')}</p>
          <textarea spellCheck={false} aria-label={tab==='javascript'?'JavaScript':'Python'} value={code} maxLength={LAB_LIMITS.bytes}
            onChange={e=>updateProject({...extract(),source:{...project.source,[tab]:e.target.value}})}/>
          <div className="code-lab-text-actions">
            <button onClick={()=>{
              try{
                const next=readLabText(code,tab),doc=extract(),source={...doc.source};
                delete source[tab];
                install({...doc,source,workspace:programWorkspace(next)});
                setPrepared(next);
              }
              catch(err){showError(err);}
            }}>{t('ブロックに変換','Convert to blocks','ブロックに かえる')}</button>
            {project.source?.[tab]!==undefined&&<button onClick={()=>{
              const source={...project.source};delete source[tab];updateProject({...extract(),source});
            }}>{t('ブロックから再生成','Refresh from blocks','ブロックから つくりなおす')}</button>}
          </div>
        </div>}
        <div className="code-lab-edit-tools">
          <button onClick={()=>workspace.current?.undo(false)} aria-label={t('元に戻す','Undo','もどす')}><Undo2 size={16}/></button>
          <button onClick={()=>workspace.current?.undo(true)} aria-label={t('やり直す','Redo','やりなおす')}><Redo2 size={16}/></button>
          <button onClick={()=>workspace.current?.zoomCenter(1)} aria-label={t('拡大','Zoom in','おおきく')}><Plus size={16}/></button>
          <button onClick={()=>workspace.current?.zoomCenter(-1)} aria-label={t('縮小','Zoom out','ちいさく')}><Minus size={16}/></button>
          <button onClick={()=>{workspace.current?.cleanUp();workspace.current?.zoomToFit();}}>{t('整列','Arrange','ならべる')}</button>
          <button onClick={breakpoint}><Bug size={15}/>{t('ここで停止','Breakpoint','ここで とめる')}{project.breakpoints.length>0&&' · '+project.breakpoints.length}</button>
          <button onClick={()=>store(extract(),true)}><Save size={15}/>{t('保存','Save','ほぞん')}</button>
        </div>
      </article>
      <aside className="code-lab-preview">
        <div className="code-lab-preview-title">
          <b>{live?t('ワールド','World','せかい'):t('試運転ワールド','Simulation world','ためす せかい')}</b>
          <div className="code-lab-segment">{(['2D','3D'] as const).map(view=><button key={view} aria-pressed={prefs.mapView===view}
            onClick={()=>updateRpgPreferences({mapView:view})}>{view}</button>)}</div>
        </div>
        <div className="code-lab-preview-canvas">
          {renderWorld(displayWorld,displayed?.game,!live)}
          {displayed?.game&&<div className="code-lab-game-state">
            <b>★ {displayed.game.score}</b>
            <span>{displayed.game.outcome?t(displayed.game.outcome==='won'?'クリア':'時間切れ',displayed.game.outcome==='won'?'Complete':'Time up',displayed.game.outcome==='won'?'できた':'じかんぎれ'):
              Math.max(0,Math.ceil((displayed.game.endsAt-Date.now())/1000))+'s'}</span>
            {displayed.game.building&&<small>
              {t('建築目標','Building objective','けんちくの もくひょう')}{' '}
              {displayed.game.building.width} × {displayed.game.building.depth} × {displayed.game.building.height}
            </small>}
            {displayed.game.targets.filter(o=>!o.collected).map(o=><small key={o.name}>{o.name} · {o.cell.x}, {o.cell.y}, {o.cell.z}</small>)}
          </div>}
        </div>
        <div className="code-lab-agent-status">
          <img src={gakuroidPortrait()} alt=""/><div><b>{t('ガクロイド','Gakuroid','ガクロイド')}</b>
            <span>{agent?`X ${agentXYZ?.x} · Y ${agentXYZ?.y} · Z ${agentXYZ?.z} · ${agent.lookPitch===1?t('上','Up','うえ'):agent.lookPitch===-1?t('下','Down','した'):['↑','→','↓','←'][agent.facing]}`:t('呼ぶとワールドに現れます','Call Gakuroid to bring it into the world','よぶと せかいに あらわれるよ')}</span></div>
          {!live&&<button onClick={()=>resetTrial()} title={t('試運転をリセット','Reset simulation','ためした せかいを もどす')}><RotateCcw size={15}/></button>}
          {agent&&<select aria-label={t('ガクロイドの色','Gakuroid color','ガクロイドの いろ')} value={agent.color}
            onChange={e=>dispatch({type:'code-lab',command:'style',color:e.target.value as typeof agent.color,tool:agent.tool})}>
            <option value="jade">{t('翡翠','Jade','みどり')}</option><option value="amber">{t('琥珀','Amber','オレンジ')}</option>
            <option value="violet">{t('紫水晶','Amethyst','むらさき')}</option>
          </select>}
        </div>
      </aside>
    </div>
    <footer className="code-lab-debug">
      <div className="code-lab-debug-head">
        <button aria-expanded={debugOpen} onClick={()=>setDebugOpen(v=>!v)}><Bug size={15}/>{t('実行ログ','Debugger','うごいた きろく')}</button>
        {status&&<span role="status">{status}</span>}
        {visibleError&&<b role="alert">{l(errors[visibleError.code]??errors.program)} {visibleError.detail}</b>}
        {displayed&&<span>{displayed.steps} {t('命令','steps','めいれい')} · {(displayed.activeMs/1000).toFixed(1)} s</span>}
        <form onSubmit={e=>{e.preventDefault();const value=labChatValue(command);if(value)dispatch({type:'code-lab',command:'chat',value});setCommand('');}}>
          <label><span>/lab</span><input placeholder="build 4" maxLength={LAB_CHAT_MAX_LENGTH+5} aria-label={t('チャットコマンド','Chat command','チャット コマンド')} value={command} onChange={e=>setCommand(e.target.value)}/></label>
          <button aria-label={t('送信','Send','おくる')}><ChevronRight size={16}/></button>
        </form>
      </div>
      {debugOpen&&<div className="code-lab-debug-grid">
        <div><b>{t('メッセージ','Messages','メッセージ')}</b>{displayed?.logs.map((line,i)=><div key={i}>{line}</div>)}</div>
        <div><b>{t('変数','Variables','へんすう')}</b>{displayed?.variables.map(([name,value])=><div className="code-lab-mono" key={name}>{name} = {JSON.stringify(labPosition(value)?toWorldXYZ(value):value)}</div>)}</div>
        <div><b>{t('関数・イベント','Functions & events','かんすう・イベント')}</b><div>{displayed?.stack.join(' › ')}</div><div>{displayed?.events.map(event=>l(LAB_EVENTS[event])).join(' · ')}</div></div>
        <div><b>{t('使用素材','Materials used','つかった そざい')}</b>{displayed?.materials.map(([item,n])=><div key={item}>{item} × {n}</div>)}
          {!!displayed?.blueprints.length&&<button onClick={saveBlueprints}>{t('設計図を作品に保存','Save blueprints to project','せっけいずを さくひんに のこす')}</button>}</div>
      </div>}
    </footer>
    {toolbar&&(toolbar!=='class'||teacher)&&<div className="code-lab-sheet-backdrop" onClick={()=>setToolbar(null)}>
      <section ref={sheetRef} className="code-lab-sheet" role="dialog" aria-modal="true" aria-label={featureButtons.find(item=>item.key===toolbar)?.text} onClick={e=>e.stopPropagation()}>
        <header><h2>{featureButtons.find(item=>item.key===toolbar)?.text}</h2><button onClick={()=>setToolbar(null)}>{t('閉じる','Close','とじる')}</button></header>
        {toolbar==='projects'&&<>
          <div className="code-lab-sheet-actions">
            <button onClick={()=>openProject(newLabProject(t('無題','Untitled','なまえ なし'),programWorkspace(blank)))}><Plus size={16}/>{t('新規','New','あたらしい')}</button>
            <button onClick={()=>{const doc=extract();openProject({...doc,id:crypto.randomUUID(),name:doc.name+' (2)'});}}>{t('複製','Duplicate','コピー')}</button>
            <button onClick={()=>download(extract(),'code-lab-project.json')}><Download size={16}/>{t('書き出す','Export','かきだす')}</button>
            <button onClick={()=>files.current?.click()}><Upload size={16}/>{t('読み込む','Import','よみこむ')}</button>
            <input ref={files} type="file" accept=".json,application/json" hidden onChange={async e=>{
              const file=e.target.files?.[0];e.target.value='';
              if(!file)return;
              try{if(file.size>240_000)throw new LabError('size');openProject(importLabProject(await file.text()));}catch(err){showError(err);}
            }}/>
          </div>
          <div className="code-lab-sheet-actions">
            <button onClick={()=>{try{download(portfolio(),'code-lab-portfolio.json');}catch(error){showError(error);}}}>
              <Download size={16}/>{t('全作品と達成記録を書き出す','Export all projects and progress','ぜんぶの さくひんと クリアきろくを かきだす')}
            </button>
            <button onClick={()=>portfolioFiles.current?.click()}>
              <Upload size={16}/>{t('作品集を読み込む','Import project collection','さくひんしゅうを よみこむ')}
            </button>
            <input ref={portfolioFiles} type="file" accept=".json,application/json" hidden data-testid="code-lab-portfolio-file" onChange={async event=>{
              const file=event.currentTarget.files?.[0];event.currentTarget.value='';
              if(!file)return;
              try {
                if(file.size>portfolioFileLimit*3)throw new LabError('size');
                const incoming=readLabPortfolio(await file.text());
                const merged=mergeLabPortfolio(portfolio(),incoming);
                saveLabProjects(merged.projects);saveLabProgress(merged.passed);
                setProjects(merged.projects);setPassed(merged.passed);setError(undefined);
              }catch(error){showError(error);}
            }}/>
          </div>
          <label>{t('説明','Description','せつめい')}<textarea value={project.description} maxLength={260}
            onChange={e=>updateProject({...extract(),description:e.target.value})}/></label>
          <div className="code-lab-sheet-actions">
            <button disabled={!displayed?.variables.length||!!displayed.stack.length||!!lesson||active&&labStatus!=='armed'} onClick={()=>{
              try{updateProject({...extract(),variables:readLabVariables(displayed?.variables)});}catch(e){showError(e);}
            }}>{t('変数の値を保存','Save variable values','へんすうの あたいを ほぞん')}</button>
            {!!project.variables?.length&&<button onClick={()=>updateProject({...extract(),variables:[]})}>
              {t('保存した変数の値を消す','Clear saved variable values','ほぞんした あたいを けす')}</button>}
          </div>
          {projects.map(doc=><div className="code-lab-file" key={doc.id}>
            <button onClick={()=>openProject(doc)}><FolderOpen size={15}/><span data-allow-japanese translate="no">{doc.name}</span></button>
            {doc.id!==project.id&&<button onClick={()=>{try{const rest=readLabProjects().filter(row=>row.id!==doc.id);saveLabProjects(rest);setProjects(rest);}catch(e){showError(e);}}}>
              {t('削除','Delete','けす')}</button>}
          </div>)}
          {assignment&&openAssignment&&<section className="code-lab-assignment">
            <h3 data-allow-japanese translate="no">{assignment.title}</h3><p data-allow-japanese translate="no">{assignment.description}</p>
            <label>{t('振り返り','Reflection','ふりかえり')}<textarea maxLength={280} value={reflection} onChange={e=>setReflection(e.target.value)}/></label>
            {!roomAcceptsSubmissions&&<p>{t('引き継ぎ担当者が受付を再開すると提出できます。',
              'You can submit when the assigned teacher takes over.', 'たんとうの せんせいが うけつけを はじめると だせるよ。')}</p>}
            <button onClick={submitAssignment} disabled={!roomAcceptsSubmissions||grade?.state==='queued'||grade?.state==='replaying'}>
              {t('司会に作品を提出','Submit program to instructor','せんせいに さくひんを だす')}</button>
            {grade&&<strong role="status">{gradeNames[grade.state]}</strong>}
          </section>}
        </>}
        {toolbar==='lessons'&&<>
          {assignment&&classroomLesson&&<button onClick={()=>selectLesson(classroomLesson,assignment.starter)}>
            <span data-allow-japanese translate="no">{assignment.title}</span>
          </button>}
          {managedLessons.map(({task,lesson,unit})=><button key={`${task.id}:${unit}`} onClick={()=>{selectLesson(lesson);setManagedId(task.id);}}>
            <span data-allow-japanese translate="no">{task.title}</span> · {l(lesson.name)}
          </button>)}
          <div className="code-lab-sheet-actions">
            {Array.from({length:6},(_,i)=><button key={i} aria-pressed={level===i+1} onClick={()=>setLevel(i+1)}>{i+1}</button>)}
            <span>{passed.filter(id=>id.startsWith('lab-')).length} / {LAB_LESSONS.length}</span>
          </div>
          <ul className="code-lab-lesson-list">
            {LAB_LESSONS.filter(item=>item.level===level).map(item=><li key={item.id}><button onClick={()=>selectLesson(item)}>
              <strong>{passed.includes(item.id)?'✓ ':''}{l(item.name)}</strong><small>{l(item.goal)}</small>
            </button></li>)}
          </ul>
        </>}
        {toolbar==='samples'&&<ul className="code-lab-lesson-list">
          {LAB_SAMPLES.map((sample,index)=><li key={sample.id}><button onClick={()=>loadSample(index)}><Blocks size={16}/>{l(sample.name)}</button></li>)}
        </ul>}
        {toolbar==='course'&&<section className="code-lab-assignment">
          <label>{t('建築素材','Building materials','けんちくの そざい')}
            <select aria-label={t('建築素材','Building materials','けんちくの そざい')} value={courseMaterials} onChange={event=>setCourseMaterials(event.target.value==='infinite'?'infinite':'gather')}>
              <option value="gather">{t('現地調達','Gather in the world','げんちで あつめる')}</option>
              <option value="infinite">{t('無限','Unlimited','むげん')}</option>
            </select>
          </label>
          <p>{t('設定は見本ゲームにも、自分で公開するゲームにも適用されます。','This setting applies to both sample games and courses you publish.','みほんゲームにも、じぶんで こうかいする ゲームにも つかわれるよ。')}</p>
          <EarthCourseSamplePanel world={world} selfId={selfId} online={sharedGameRoom} materials={courseMaterials} t={t} send={send} onClose={onClose}/>
          <p>{t('「ゲーム開始」の後に、目標物・到着ゴール・建築目標のいずれかをつなぎ、「ワールド」に切り替えて「実行」を押してから公開します。',
            'Connect a target, destination or building objective after Start a game, then run it in the live world before publishing.',
            '「ゲームを はじめる」の あとに、もくひょう・ゴール・けんちくの どれかを つなごう。せかいで うごかしてから こうかい するよ。')}</p>
          <p>{t('建築目標は協力モード専用で、1人でも参加できます。「ゲーム開始」の制限時間内に完成を目指します。南西下の角から、東へ横、北へ奥行、上へ高さを各2〜12マスで指定します。',
            'Building objectives use co-op and can be played solo. Finish within the time set in Start a game. From the bottom southwest corner, set the width east, depth north and height up, 2–12 blocks each.',
            'けんちくの ゲームは きょうりょくで あそぶよ。1人でも だいじょうぶ。きめた じかんまでに つくろう。みなみにし・したの かどから、ひがし・きた・うえに 2〜12マスずつ きめよう。')}</p>
          {report?.game?.building&&<p><b>{t('建築目標','Building objective','けんちくの もくひょう')}</b>{' '}
            {report.game.building.width} × {report.game.building.depth} × {report.game.building.height}</p>}
          <label>{t('遊び方','Game mode','あそびかた')}
            <select value={report?.game?.building?'coop':courseMode} disabled={!!report?.game?.building} onChange={event=>setCourseMode(event.target.value==='coop'?'coop':'race')}>
              <option value="race">{t('対戦 · 各自でゴールを目指す','Race · everyone aims for the goal','たいせん · それぞれ ゴールを めざす')}</option>
              <option value="coop">{t('協力 · 全員でクリアを目指す','Co-op · work together to clear','きょうりょく · みんなで クリアを めざす')}</option>
            </select>
          </label>
          <button disabled={!report?.game?.duration||!report.game.goal&&!report.game.targets.length&&!report.game.building||
            !!world.codeLabClass?.paused||!!world.codeLabCourse&&world.codeLabCourse.phase!=='finished'||!project.name.trim()}
            onClick={()=>send({type:'code-lab',command:'course-publish',mode:report?.game?.building?'coop':courseMode,title:project.name,materials:courseMaterials})}>
            {t('ルームで公開','Publish to room','へやに こうかい')}
          </button>
          {world.codeLabCourse&&<p role="status"><span data-allow-japanese translate="no">{world.codeLabCourse.title}</span> · {t('ゲーム画面から参加できます。',
            'Join from the world screen.', 'ゲームがめんから さんか できるよ。')}</p>}
        </section>}
        {toolbar==='controllers'&&<>
          <p>{controllers.length?t('今の作品を魔晶コントローラーに登録できます。登録した作品はワールドで実行されます。',
            'Install the current project on a crystal controller. Installed projects run in the live world.',
            'いまの さくひんを、ましょう コントローラーに おぼえさせよう。うごかすと せかいが かわるよ。'):
            t('自分が置いた魔晶コントローラーの近くで開いてください。',
              'Move near a crystal controller you placed.', 'じぶんで おいた ましょう コントローラーに ちかづこう。')}</p>
          {controllers.map(({key,cell,device})=>{
            const project=device.labRegistration;
            return <section className="code-lab-assignment" key={key}>
              <b>{key} · <span data-allow-japanese translate="no">{project?.name??t('未登録','No installed project','とうろく なし')}</span></b>
              <p>{t('入力','Inputs','にゅうりょく')} {(device.labInputs??[0,0,0]).join(' · ')}　{t('出力','Outputs','しゅつりょく')} {(device.labOutputs??[0,0,0]).join(' · ')}</p>
              <div className="code-lab-sheet-actions">
                <button onClick={()=>registerController(cell)}>{project?t('登録を更新','Update installation','とうろくを こうしん'):
                  t('今の作品を登録','Install current project','いまの さくひんを とうろく')}</button>
                {project&&<>
                  <button disabled={device.enabled===false} onClick={()=>{
                    setMode('live');setError(undefined);enableAudio();
                    send({type:'code-lab',command:'controller-start',cell,id:project.id,speed});
                  }}><Play size={15}/>{t('登録作品を実行','Run installed project','とうろくした さくひんを うごかす')}</button>
                  <button onClick={()=>requestExport({command:'controller-export',cell,id:project.id})}>
                    <Download size={15}/>{t('登録作品を書き出す','Export installed project','とうろくした さくひんを かきだす')}
                  </button>
                  <button onClick={()=>{setMode('live');setError(undefined);send({type:'code-lab',command:'controller-delete',cell,id:project.id});}}>
                    {t('登録を解除','Remove installation','とうろくを はずす')}</button>
                </>}
              </div>
            </section>;
          })}
        </>}
        {toolbar==='class'&&<>
          <ClassroomLayoutPanel world={world} send={send} t={t} download={download} onError={showError}/>
          <ClassArchivePanel viewer={selfId} t={t} canExport={!!taskForRoom} request={()=>requestExport({command:'class-export'})}
            renderWorld={renderWorld} gradeLabel={grade=>gradeNames[grade]} onError={showError}/>
          <button aria-pressed={!!world.codeLabClass?.paused} onClick={()=>updateClassRules({paused:!world.codeLabClass?.paused})}>
            {world.codeLabClass?.paused?t('全員の実行を再開','Resume all programs','みんなの うごきを つづける'):t('全員の実行を一時停止','Pause all programs','みんなの うごきを とめる')}
          </button>
          {peerRoom&&(!world.codeLabClass?.instructor||world.codeLabClass.instructor===selfId)&&<label>
            {t('引き継ぎ担当者','Substitute teacher','ひきつぎの せんせい')}
            <select value={world.codeLabClass?.substitute??''} onChange={e=>updateClassRules({substitute:e.target.value||undefined})}>
              <option value="">{t('指定しない','None selected','えらばない')}</option>
              {Object.values(world.players).filter(p=>p.id!==selfId&&!p.spectator).map(p=><option key={p.id} value={p.id} data-allow-japanese translate="no">{p.name}</option>)}
            </select>
            <small>{t('指名された人は提出作品と振り返りを確認できます。','The substitute can review submitted programs and reflections.',
              'えらばれた せんせいは、だされた さくひんと ふりかえりを みられるよ。')}</small>
          </label>}
          <ClassPolicyFields choices={classBlocks} rules={world.codeLabClass} players={world.players} language={language}
            languageMode={languageMode} onApply={updateClassRules}/>
          <label>{t('配信する課題','Assignment','はいしんする かだい')}
            <select value={classLesson} onChange={e=>setClassLesson(e.target.value)}>
              {LAB_LESSONS.map(row=><option value={row.id} key={row.id}>{row.level} · {l(row.name)}</option>)}
            </select></label>
          <label className="code-lab-check"><input type="checkbox" checked={customClass} onChange={e=>setCustomClass(e.target.checked)}/>
            {t('初期配置と達成条件を作る','Create a starting layout and objective','さいしょの ばしょと クリアの じょうけんを つくる')}
          </label>
          {customClass&&<PracticeFields draft={classPractice} onChange={setClassPractice} blueprints={practiceBlueprints}
            language={language} languageMode={languageMode}/>}
          <label>{t('課題名','Assignment title','かだいの なまえ')}<input value={classTitle} maxLength={72} onChange={e=>setClassTitle(e.target.value)}/></label>
          <label>{t('追加の説明','Instructions','ついかの せつめい')}<textarea value={classBrief} maxLength={280} onChange={e=>setClassBrief(e.target.value)}/></label>
          <label>{t('追加のヒント','Extra hint','ついかの ヒント')}<input value={classHint} maxLength={180} onChange={e=>setClassHint(e.target.value)}/></label>
          <label className="code-lab-check"><input type="checkbox" checked={classStarter} onChange={e=>setClassStarter(e.target.checked)}/>
            {t('編集中の作品を初期プログラムにする','Share this project as the starting program','いまの さくひんから はじめる')}</label>
          <details><summary>{t('配信先（未選択は全員）','Recipients (empty means everyone)','だれに おくる？（えらばないと みんな）')}</summary>
            {Object.values(world.players).filter(player=>!player.spectator).map(player=><label className="code-lab-check" key={player.id}>
              <input type="checkbox" checked={classRecipients.includes(player.id)} onChange={e=>setClassRecipients(
                e.target.checked?[...classRecipients,player.id]:classRecipients.filter(id=>id!==player.id))}/>{player.name}
            </label>)}
          </details>
          <label>{t('開始日時（空欄なら今すぐ）','Start time (blank starts now)','はじめる じかん（からなら いまから）')}<input type="datetime-local" value={classStart} onChange={e=>setClassStart(e.target.value)}/></label>
          <label>{t('受付時間（分）','Submission window (minutes)','うけつける じかん（ふん）')}<input type="number" min={1} max={1440} value={classMinutes}
            onChange={e=>setClassMinutes(Math.max(1,Math.min(1440,Number(e.target.value))))}/></label>
          <button onClick={publishAssignment}>{t('部屋に課題を配信','Publish to room','へやに かだいを おくる')}</button>
          {taskForRoom&&<button onClick={()=>send({type:'code-lab',command:'reset-practice',assignment:taskForRoom.id})}>
            {t('みんなの実習を初期配置へ','Reset class practice worlds','みんなの れんしゅうを はじめの ばしょに もどす')}
          </button>}
          {Object.values(world.players).map(p=><div key={p.id} className="code-lab-file"><span data-allow-japanese translate="no">{p.name}</span>
            {gradeRows.has(p.id)&&<>
              <b>{gradeNames[gradeRows.get(p.id)!.state]}</b>
              <button onClick={()=>send({type:'code-lab',command:'review',target:p.id})}>{t('提出を確認','Review submission','だされた さくひんを みる')}</button>
            </>}
            <button onClick={()=>send({type:'code-lab',command:'stop',target:p.id})}>{t('停止','Stop','とめる')}</button></div>)}
          {report?.review&&<section className="code-lab-assignment">
            <h3 data-allow-japanese translate="no">{report.review.name??world.players[report.review.id]?.name??t('提出作品','Submission','だされた さくひん')}</h3>
            {reviewGrade&&<dl className="code-lab-grade">
              <dt>{t('提出回数','Submissions','ていしゅつ かいすう')}</dt><dd>{reviewGrade.attempts}</dd>
              <dt>{t('判定時の実行ステップ','Replay steps','うごいた ステップ')}</dt><dd>{reviewGrade.steps}</dd>
              <dt>{t('判定時の実行時間','Replay duration','うごいた じかん')}</dt><dd>{(reviewGrade.activeMs/1000).toFixed(1)} s</dd>
              {!!reviewGrade.used.length&&<>
                <dt>{t('実行された命令','Blocks run','うごいた めいれい')}</dt>
                <dd>{reviewGrade.used.map(id=>{
                  const block=classBlocks.find(item=>item.id===id);
                  return block?l(block.title):id;
                }).join(' · ')}</dd>
              </>}
            </dl>}
            <div data-allow-japanese translate="no">{report.review.reflection}</div>
            <pre data-allow-japanese translate="no">{labTextCode(report.review.program,'javascript')}</pre>
            {taskForRoom&&<SubmissionLayout assignment={taskForRoom} record={report.review} viewer={selfId} renderWorld={renderWorld} t={t}/>}
          </section>}
        </>}
        {visibleError&&<p role="alert">{l(errors[visibleError.code]??errors.program)} {visibleError.detail}</p>}
      </section>
    </div>}
    {coordinateIntro&&<CoordinateIntro languageMode={languageMode} review={coordinateIntro==='review'}
      onClose={()=>setCoordinateIntro(null)}/>}
    {natureField&&<LabNaturePicker language={language} kind={natureField.kind}
      choices={pickNature(natureField.kind)} selected={natureField.getValue()??''}
      onClose={()=>setNatureField(undefined)} onSelect={value=>{
        if(natureField.getSourceBlock()?.workspace===workspace.current&&pickNature(natureField.kind).some(choice=>choice.id===value))natureField.setValue(value);
        setNatureField(undefined);
      }}/>}
    {materialField&&<LabMaterialPicker languageMode={languageMode} field={materialField}
      onClose={()=>setMaterialField(undefined)} onSelect={value=>{
        if(materialField.getSourceBlock()?.workspace===workspace.current)materialField.setValue(value);
        setMaterialField(undefined);
      }}/>}
    {celebration&&<dialog ref={celebrationRef} className="code-lab-sheet code-lab-chat-ready code-lab-celebration"
      aria-labelledby="code-lab-celebration-title"
      onCancel={event=>{event.preventDefault();setCelebration(undefined);}}
      onKeyDown={event=>event.stopPropagation()}>
      <img className="code-lab-clear-art" src={assetUrl('sprites/rpg/gakuroid/lesson-clear-'+(celebration.art+1)+'.webp')} alt=""/>
      <h2 id="code-lab-celebration-title">{t('教材クリア！','Lesson complete!','れんしゅう クリア！')}</h2>
      <p>{l(celebration.lesson.name)}</p>
      <div className="code-lab-sheet-actions">
        <button onClick={()=>{setCelebration(undefined);resetTrial();setError(undefined);setStatus('');}}>{t('もう一回','Try again','もう いっかい')}</button>
        {nextLesson&&<button className="code-lab-run" onClick={()=>{setCelebration(undefined);selectLesson(nextLesson);}}>{t('次の教材へ','Next lesson','つぎの れんしゅうへ')}</button>}
        <button onClick={()=>setCelebration(undefined)}>{t('閉じる','Close','とじる')}</button>
      </div>
    </dialog>}
    {exitChat&&<dialog ref={exitRef} className="code-lab-sheet code-lab-chat-ready"
      aria-labelledby="code-lab-chat-ready-title" aria-describedby="code-lab-chat-ready-steps"
      onCancel={event=>{event.preventDefault();if(exitChat.pending===undefined)setExitChat(undefined);}}
      onKeyDown={event=>event.stopPropagation()}>
      <h2 id="code-lab-chat-ready-title">{t('ワールドでチャットコマンドを使う','Use chat commands in the world','せかいで チャット コマンドを つかう')}</h2>
      <ol id="code-lab-chat-ready-steps">
        <li>{t('「ワールド」を選んで「実行」を押し、「イベント待ち」になるまで待ちます。','Select Live world, press Run, then wait for Listening.','「せかい」を えらんで「うごかす」を おし、あいずを まつ じょうたいに します。')}</li>
        <li>{t('ゲームに戻り、Enterまたはチャットボタンでチャットを開きます。コマンド名を入力して送信します。','Back in the game, open chat with Enter or the chat button. Enter the command name and send it.','ゲームに もどって Enter か チャット ボタンを おします。コマンドの なまえを いれて おくります。')}</li>
      </ol>
      {!!exitChat.names.length&&<p className="code-lab-chat-names">{exitChat.names.map(name=><code key={name} translate="no">{name}</code>)}</p>}
      {exitChat.pending!==undefined&&<p role="status">{t('実ワールドが「イベント待ち」になったら、自動でゲームに戻ります。','Returning automatically once the live world is listening.','せかいが あいずを まつ じょうたいに なったら、ゲームに もどるよ。')}</p>}
      {exitChat.failure&&<p role="alert">{exitChat.failure==='timeout'
        ?t('まだ「イベント待ち」になっていません。ワールドの実行状態を確認してください。','Not listening yet. Check the live execution state.','まだ あいずを まつ じょうたいでは ないよ。せかいでの うごきを たしかめよう。')
        :t('準備できませんでした。ブロックやワールドの実行ログを確認してください。','Could not prepare chat. Check the blocks or the live execution log.','じゅんび できなかったよ。ブロックや うごいた きろくを みよう。')}</p>}
      <div className="code-lab-sheet-actions">
        <button className="code-lab-run" disabled={exitChat.pending!==undefined} onClick={armAndExit}><Play size={16}/>{t('イベント待ちにしてゲームへ','Listen and return to game','あいずを まつ じゅんびを して ゲームへ')}</button>
        <button disabled={exitChat.pending!==undefined} onClick={()=>setExitChat(undefined)}>{t('編集に戻る','Back to editor','へんしゅうに もどる')}</button>
        <button disabled={exitChat.pending!==undefined} onClick={onClose}>{t('準備せずゲームへ','Return without preparing','じゅんびせず ゲームへ')}</button>
      </div>
    </dialog>}
  </section>;
}

function nearbyControllers(root:World,selfId:string) {
  const p=root.players[selfId];
  if(!p)return [];
  const world=realmView(root,p.realm?.id), position=labPlayerPosition(world,p);
  return Object.keys(world.voxels?.machinery?.devices??{}).flatMap(key=>{
    const [x,y,z]=key.split(',').map(Number), cell={x,y,z};
    if(labDistance(position,cell)>3.6)return [];
    const device=ownedController(world,cell,selfId);
    return device?[{key,cell,device}]:[];
  });
}
