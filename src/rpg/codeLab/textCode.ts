import {fromWorldXYZ,toWorldXYZ} from './worldAxes';
import { LAB_EVENTS, LAB_OPS, LAB_POSITION_EVENTS, LAB_TEXT_EVENTS, type LabEvent } from './catalog';
import { LAB_LIMITS, labError, labName, literal, query, readLabProgram, variable,
  type LabExpr, type LabHandler, type LabProgram, type LabStatement, type LabValue } from './program';

export type CodeLanguage = 'javascript'|'python';
/** The learning view uses explicit RPG API calls and the equivalent syntax of each language. */
export function labTextCode(program:LabProgram, language:CodeLanguage) {
  const py=language==='python', lines:string[]=[];
  const assignment=py?'':'let ', end=py?'':';', bodyEnd=py?':':' {';
  const pad=(indent:number,line:string)=>lines.push('  '.repeat(indent)+line);
  function value(v:LabValue):string {
    if(v===null)return py?'None':'null';
    if(typeof v==='boolean')return py?v?'True':'False':String(v);
    if(Array.isArray(v))return '['+v.map(value).join(', ')+']';
    if(typeof v==='object'){const {x,y,z}=toWorldXYZ(v);return `lab.worldXYZ(${x}, ${y}, ${z})`;}
    return JSON.stringify(v);
  }
  const name=(v:string)=>'v_'+v;
  const parameters=(names:string[])=>names.map(name).join(', ');
  const assigned=(body:LabStatement[],locals:string[]=[])=>{
    const names=new Set<string>();
    function visit(statements:LabStatement[]){
      for(const s of statements){
        if((s.kind==='set'||s.kind==='range'||s.kind==='each')&&!locals.includes(s.name))names.add(s.name);
        if('body' in s)visit(s.body);
        if('otherwise' in s)visit(s.otherwise);
      }
    }
    visit(body);
    return [...names];
  };
  const operators:Record<string,string>={equal:py?'==':'===',different:py?'!=':'!==',less:'<',more:'>',atLeast:'>=',
    atMost:'<=',add:'+',sub:'-',mul:'*',div:'/',mod:'%',pow:'**',and:py?'and':'&&',or:py?'or':'||'};
  function expr(e:LabExpr):string {
    if(e.kind==='value')return value(e.value);
    if(e.kind==='var')return name(e.name);
    const args=e.args.map((arg,index)=>{
      if(e.name==='shape'&&index===2&&arg.kind==='value'&&arg.value&&typeof arg.value==='object'&&!Array.isArray(arg.value)){
        const v=arg.value;
        return `lab.sizeXYZ(${v.x}, ${v.z}, ${v.y})`;
      }
      return expr(arg);
    });
    if(e.kind==='function')return `f_${e.name}(${args.join(', ')})`;
    if(operators[e.name])return `(${args[0]} ${operators[e.name]} ${args[1]})`;
    if(e.name==='not')return negate(args[0]);
    return `lab.${e.name}(${args.join(', ')})`;
  }
  const negate=(test:string)=>py?`(not ${test})`:`(!${test})`;
  function body(statements:LabStatement[],depth:number) {
    if(!statements.length&&py)pad(depth,'pass');
    for(const [i,s] of statements.entries()){
      switch(s.kind){
        case 'do':
          pad(depth,expr(s.expr)+end); break;
        case 'set':
          pad(depth,`${name(s.name)} = ${expr(s.expr)}${end}`); break;
        case 'break':
        case 'continue':
          pad(depth,s.kind+end); break;
        case 'return':
          pad(depth,`return ${expr(s.expr)}${end}`); break;
        case 'if': {
          pad(depth,`if ${py?expr(s.test):'('+expr(s.test)+')'}${bodyEnd}`);
          body(s.body,depth+1);
          if(s.otherwise.length){
            pad(depth,(py?'else':'} else')+bodyEnd);
            body(s.otherwise,depth+1);
          }
          if(!py)pad(depth,'}');
          break;
        }
        default: {
          const index='_i'+depth+'_'+i;
          const loop=s.kind==='each'?{v:name(s.name),range:expr(s.list)}:
            s.kind==='range'?{v:name(s.name),range:`lab.inclusiveRange(${expr(s.begin)}, ${expr(s.end)})`}:undefined;
          if(loop)pad(depth,py?`for ${loop.v} in ${loop.range}:`:`for (${loop.v} of ${loop.range}) {`);
          else if(s.kind==='repeat')pad(depth,py?`for ${index} in range(${expr(s.test)}):`:
            `for (${assignment}${index} = 0, end = ${expr(s.test)}; ${index} < end; ${index}++) {`);
          else {
            const check='test' in s?s.kind==='until'?negate(expr(s.test)):expr(s.test):(py?'True':'true');
            pad(depth,`while ${py?check:'('+check+')'}${bodyEnd}`);
          }
          body(s.body,depth+1);
          if(!py)pad(depth,'}');
        }
      }
    }
  }
  const globals=new Set([...program.handlers.flatMap(h=>assigned(h.body)),...program.functions.flatMap(f=>assigned(f.body,f.parameters))]);
  for(const variable of globals)pad(0,py?`${name(variable)} = None`:`let ${name(variable)} = null;`);
  if(globals.size)pad(0,'');
  for(const fn of program.functions){
    pad(0,`${py?'def':'function'} f_${fn.name}(${parameters(fn.parameters)})${bodyEnd}`);
    const variables=assigned(fn.body,fn.parameters);
    if(py&&variables.length)pad(1,'global '+parameters(variables));
    body(fn.body,1);
    if(!py)pad(0,'}');
    pad(0,'');
  }
  for(const [i,h] of program.handlers.entries()){
    const args=[JSON.stringify(h.event)];
    if(h.cell)args.push(value(h.cell));
    if(h.key!==undefined)args.push(JSON.stringify(h.key));
    if(h.seconds!==undefined)args.push(String(h.seconds));
    if(py){
      pad(0,`@lab.on(${args.join(', ')})`);
      pad(0,`def event_${i}(v_event_args, v_event_position):`);
      const variables=assigned(h.body);
      if(variables.length)pad(1,'global '+parameters(variables));
    }else pad(0,`lab.on(${args.join(', ')}, (v_event_args, v_event_position) => {`);
    body(h.body,1);
    if(!py)pad(0,'});');
    pad(0,'');
  }
  return lines.join('\n').trim();
}

const precedence:Record<string,[number,string]> = {
  'or':[1,'or'],'||':[1,'or'],'and':[2,'and'],'&&':[2,'and'],
  '==':[3,'equal'],'===':[3,'equal'],'!=':[3,'different'],'!==':[3,'different'],
  '<':[4,'less'],'>':[4,'more'],'<=':[4,'atMost'],'>=':[4,'atLeast'],
  '+':[5,'add'],'-':[5,'sub'],'*':[6,'mul'],'/':[6,'div'],'%':[6,'mod'],'**':[7,'pow'],
};

/** A bounded parser for the teaching subset. It only produces the same validated blocks as the editor. */
export function readLabText(source:string, language:CodeLanguage):LabProgram {
  if(source.length>LAB_LIMITS.bytes)labError('size');
  const py=language==='python';
  const lines=source.replace(/\r\n/g,'\n').split('\n').map((original,index)=>({
    text:original.trim(),number:index+1,indent:original.match(/^ */)![0].length,
    tab:/^ *\t/.test(original),
  })).filter(row=>row.text&&!row.text.startsWith(py?'#':'//'));
  if(lines.length>LAB_LIMITS.nodes)labError('size');
  let budget=LAB_LIMITS.nodes;
  const expression=(line:string,number:number):LabExpr=>{
    const bad=()=>labError('unsupported',`L${number}`);
    const tokens=Array.from(line.matchAll(/\s*("(?:\\.|[^"\\])*"|\d+(?:\.\d+)?(?:[eE][+-]?\d+)?|[\p{L}_][\p{L}\p{N}_]*|!==|===|!=|==|<=|>=|&&|\|\||\*\*|[()[\],.+\-*/%!<>])\s*/gu));
    if(tokens.map(token=>token[0]).join('')!==line.trim())bad();
    let at=0;
    const token=()=>tokens[at]?.[1];
    const take=()=>tokens[at++]?.[1]??bad();
    const require=(expect:string)=>{if(take()!==expect)bad();};
    function list(end:string,depth:number) {
      const entries:LabExpr[]=[];
      while(token()!==end){
        entries.push(parse(0,depth+1));
        if(token()===end)break;
        require(',');
        if(entries.length>=LAB_LIMITS.list)labError('size');
      }
      require(end);
      return entries;
    }
    function parse(priority:number,depth:number):LabExpr {
      if(depth>LAB_LIMITS.depth||--budget<0)labError('size');
      const symbol=take();
      let value:LabExpr;
      if(symbol==='('){value=parse(0,depth+1);require(')');}
      else if(symbol==='-'){
        const operand=parse(8,depth+1);
        value=operand.kind==='value'&&typeof operand.value==='number'?literal(-operand.value):query('sub',literal(0),operand);
      }
      else if(symbol==='!'||symbol==='not')value=query('not',parse(8,depth+1));
      else if(symbol==='[')value=list(']',depth+1).reduce((array,item)=>query('append',array,item),query('list'));
      else if(symbol==='null'||symbol==='None')value=literal(null);
      else if(symbol==='true'||symbol==='True')value=literal(true);
      else if(symbol==='false'||symbol==='False')value=literal(false);
      else if(symbol.startsWith('"')){
        try{value=literal(JSON.parse(symbol));}catch{return bad();}
      }else if(/^\d/.test(symbol))value=literal(Number(symbol));
      else if(symbol==='lab'){
        require('.');
        const op=take();
        if(!Object.hasOwn(LAB_OPS,op))return bad();
        require('(');
        value=query(op,...list(')',depth));
      }else if(symbol.startsWith('v_'))value=variable(symbol.slice(2));
      else if(symbol.startsWith('f_')&&labName(symbol.slice(2))){
        require('(');
        value={kind:'function',name:symbol.slice(2),args:list(')',depth)};
      }
      else return bad();
      while(token()&&Object.hasOwn(precedence,token())&&precedence[token()][0]>=priority){
        const operator=take(),[rank,op]=precedence[operator];
        value=query(op,value,parse(rank+(operator==='**'?0:1),depth+1));
      }
      return value;
    }
    const result=parse(0,1);
    if(at!==tokens.length)bad();
    return result;
  };
  const bad=(number:number)=>labError('unsupported',`L${number}`);
  let cursor=0;
  const next=()=>lines[cursor];
  const groupArgs=(args:string,line:number)=>{
    const parsed=expression(`f_arguments(${args})`,line);
    if(parsed.kind!=='function'||parsed.name!=='arguments')return bad(line);
    return parsed.args;
  };
  const numberAt=(expr:LabExpr|undefined):number|undefined=>{
    if(expr?.kind==='value')return typeof expr.value==='number'?expr.value:undefined;
    if(expr?.kind==='op'&&expr.name==='sub'&&expr.args[0]?.kind==='value'&&expr.args[0].value===0&&
      expr.args[1]?.kind==='value'&&typeof expr.args[1].value==='number')return -expr.args[1].value;
  };
  function header(args:string,line:number):Omit<LabHandler,'body'> {
    const [name,...settings]=groupArgs(args,line);
    if(name?.kind!=='value'||typeof name.value!=='string'||!Object.hasOwn(LAB_EVENTS,name.value))return bad(line);
    const event=name.value as LabEvent, handler:Omit<LabHandler,'body'>={event};
    if(LAB_POSITION_EVENTS.has(event)){
      const position=settings.shift();
      if(position?.kind!=='op'||!['pos','worldXYZ'].includes(position.name)||position.args.length!==3)return bad(line);
      const [x,y,z]=position.args.map(numberAt);
      if(x===undefined||y===undefined||z===undefined)return bad(line);
      handler.cell=position.name==='worldXYZ'?fromWorldXYZ(x,y,z):{x,y,z};
    }
    if(LAB_TEXT_EVENTS.has(event)){
      const key=settings.shift();
      if(key?.kind!=='value'||typeof key.value!=='string')return bad(line);
      handler.key=key.value;
    }
    if(event==='timer')handler.seconds=numberAt(settings.shift())??bad(line);
    if(settings.length)return bad(line);
    return handler;
  }
  function block(parent:number,line:number,depth:number,closing='}') {
    if(depth>LAB_LIMITS.depth)labError('depth',`L${line}`);
    if(py){
      const start=next();
      if(!start||start.indent<=parent)bad(line);
      const body:LabStatement[]=[];
      const indent=start.indent;
      while(next()?.indent===indent){
        const statement=parseStatement(depth);
        if(statement)body.push(statement);
      }
      if(next()?.indent>parent)bad(next().number);
      return body;
    }
    const body:LabStatement[]=[];
    while(next()&&!next().text.startsWith('}')){
      const statement=parseStatement(depth);
      if(statement)body.push(statement);
    }
    if(closing&&next()?.text!==closing)bad(next()?.number??line);
    if(closing)cursor++;
    return body;
  }
  function parseStatement(depth:number):LabStatement|undefined {
    const {text,number,indent,tab}=lines[cursor++], id='text-'+number;
    if(py&&tab)return bad(number);
    if(py&&(text==='pass'||/^global v_[\p{L}\p{N}_]+(?:, v_[\p{L}\p{N}_]+)*$/u.test(text)))return;
    const ex=(value:string)=>expression(value.trim(),number);
    const condition=py?text.match(/^(if|while)\s+(.+):$/):text.match(/^(if|while)\s*\((.+)\)\s*\{$/);
    if(condition){
      const test=ex(condition[2]);
      const body=block(indent,number,depth+1,condition[1]==='if'?'':'}');
      if(condition[1]==='while'){
        if(test.kind==='value'&&test.value===true)return {id,kind:'forever',body};
        if(test.kind==='op'&&test.name==='not')return {id,kind:'until',test:test.args[0],body};
        return {id,kind:'while',test,body};
      }
      let otherwise:LabStatement[]=[];
      if(py){
        if(next()?.indent===indent&&next().text==='else:'){
          cursor++;
          otherwise=block(indent,number,depth+1);
        }
      }else if(/^\}\s*else\s*\{$/.test(next()?.text??'')){
        cursor++;
        otherwise=block(indent,number,depth+1);
      }else if(next()?.text==='}'){
        cursor++;
        if(/^else\s*\{$/.test(next()?.text??'')){
          cursor++;
          otherwise=block(indent,number,depth+1);
        }
      }else return bad(next()?.number??number);
      return {id,kind:'if',test,body,otherwise};
    }
    const repeat=py?text.match(/^for\s+_\w+\s+in\s+range\((.+)\):$/):
      text.match(/^for\s*\(let (_\w+) = 0, end = (.+); \1 < end; \1\+\+\)\s*\{$/);
    if(repeat)return {id,kind:'repeat',test:ex(repeat[py?1:2]),body:block(indent,number,depth+1)};
    const loop=py?text.match(/^for\s+v_([\p{L}_][\p{L}\p{N}_]*)\s+in\s+(.+):$/u):
      text.match(/^for\s*\((?:(?:let|const)\s+)?v_([\p{L}_][\p{L}\p{N}_]*)\s+of\s+(.+)\)\s*\{$/u);
    if(loop){
      const name=loop[1], range=loop[2].match(/^lab\.inclusiveRange\((.+)\)$/);
      const body=block(indent,number,depth+1);
      if(!range)return {id,kind:'each',name,list:ex(loop[2]),body};
      const pair=groupArgs(range[1],number);
      if(pair.length!==2)return bad(number);
      return {id,kind:'range',name,begin:pair[0],end:pair[1],body};
    }
    const trimmed=text.replace(/;$/,'').trim();
    if(trimmed==='break'||trimmed==='continue')return {id,kind:trimmed};
    if(trimmed.startsWith('return '))return {id,kind:'return',expr:ex(trimmed.slice(7))};
    const assignment=trimmed.match(/^(?:let )?v_([\p{L}_][\p{L}\p{N}_]{0,31})\s*=\s*([^=].*)$/u);
    return assignment?{id,kind:'set',name:assignment[1],expr:ex(assignment[2])}:{id,kind:'do',expr:ex(trimmed)};
  }
  const program:LabProgram={version:1,handlers:[],functions:[]};
  const main:LabStatement[]=[];
  const hasWrapper=lines.some(line=>py?line.indent===0&&line.text.startsWith('@lab.on('):line.text.startsWith('lab.on('));
  while(next()){
    const row=next(), {text,number,indent,tab}=row;
    if(py&&(indent||tab))bad(number);
    if(hasWrapper&&!program.handlers.length&&!program.functions.length&&
      /^(?:let )?v_[\p{L}\p{N}_]+\s*=\s*(?:null;?|None)$/u.test(text)){cursor++;continue;}
    const fn=text.match(py?/^def f_([^()\s]+)\(([^()]*)\):$/:/^function f_([^()\s]+)\(([^()]*)\)\s*\{$/);
    if(fn){
      cursor++;
      const parameters=fn[2].trim()?fn[2].split(',').map(name=>name.trim()):[];
      if(!parameters.every(name=>name.startsWith('v_')&&labName(name.slice(2))))return bad(number);
      program.functions.push({name:fn[1],parameters:parameters.map(name=>name.slice(2)),body:block(indent,number,1)});
      continue;
    }
    const entry=py?text.match(/^@lab\.on\((.+)\)$/):text.match(/^lab\.on\((.+),\s*\(v_event_args,\s*v_event_position\)\s*=>\s*\{$/);
    if(entry){
      cursor++;
      const handler=header(entry[1],number);
      if(py){
        if(next()?.indent!==indent||!/^def event_\d+\(v_event_args,\s*v_event_position\):$/.test(next().text))return bad(number);
        cursor++;
      }
      program.handlers.push({...handler,body:block(indent,number,1,'});')});
      continue;
    }
    if(hasWrapper)bad(number);
    const statement=parseStatement(1);
    if(statement)main.push(statement);
  }
  if(!hasWrapper)program.handlers.push({event:'run',body:main});
  return readLabProgram(program);
}
