import assert from 'node:assert/strict';
import {createServer} from 'vite';

const loader=await createServer({configFile:false,publicDir:false,server:{middlewareMode:true,hmr:false},logLevel:'error'});
try{
  const [Lessons,Text]=await Promise.all(['lessons','textCode'].map(file=>loader.ssrLoadModule('/src/rpg/codeLab/'+file+'.ts')));
  assert.equal(Lessons.LAB_LESSONS.find(row=>row.id===Lessons.LAB_FIRST_XYZ_LESSON_ID).name[0],'北の観測所');
  const namedLesson=name=>Lessons.LAB_LESSONS.find(row=>row.name[0]===name);
  for(const name of ['はじめの一歩','手紙を西へ','東の受付','石を一つ掘る','作業小屋の床','十マスの歩道','階段の段数'])
    assert.equal(Lessons.lessonUsesXYZ(namedLesson(name)),false,name);
  for(const name of ['北の観測所','角の落とし物','足場の目印','三角形の旗台','石の有無','立体の高さ','案内標の場所','入り口からの座標','信号を送る','畑の収穫','座標が一致','マス目を比較する','作業小屋の床：世界のXYZ'])
    assert.equal(Lessons.lessonUsesXYZ(namedLesson(name)),true,name);
  assert(Lessons.programUsesXYZ(Text.readLabText('let v_cell = lab.worldXYZ(28, -26, 0);','javascript')));
  assert(!Lessons.programUsesXYZ(Text.readLabText('lab.stepForward();','javascript')));
  const Coursework=await loader.ssrLoadModule('/src/rpg/codeLab/coursework.ts');
  const task={id:'xyz',lesson:'lab-001',title:'確認用課題',description:'',opensAt:0,closesAt:999};
  assert(!Lessons.lessonUsesXYZ(Coursework.classroomLesson(task)));
  assert(Lessons.lessonUsesXYZ(Coursework.classroomLesson({...task,starter:Text.readLabText('let v_cell = lab.worldXYZ(28, -26, 0);','javascript')})));
  const authored=Coursework.classroomLesson({...task,practice:{fixture:'flat',objective:{kind:'position',cell:{x:31,y:2,z:24}}}});
  assert(Lessons.lessonUsesXYZ(authored));
  assert.match(authored.goal[0],/X 31 · Y -24 · Z 2/);

  console.log('PASS: XYZ lessons use the shared hint, direction-only lessons do not, and teacher assignments use map axes.');
}finally{await loader.close();}
