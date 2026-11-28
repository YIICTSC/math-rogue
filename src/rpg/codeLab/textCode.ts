import { LAB_OPS } from './catalog';
import { LAB_LIMITS, labError, literal, query, readLabProgram, variable, type LabExpr, type LabProgram, type LabStatement, type LabValue } from './program';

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
    if(typeof v==='object')return `lab.pos(${v.x}, ${v.y}, ${v.z})`;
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
    const args=e.args.map(expr);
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
  const lines=source.replace(/\r\n/g,'\n').split('\n');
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
      else if(symbol==='-')value=query('sub',literal(0),parse(8,depth+1));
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
  const body:LabStatement[]=[];
  let event:'run'|'start'='run', wrapper=false, closed=false, declaration=false;
  for(const [index,original] of lines.entries()){
    const line=original.trim(), id='text-'+(index+1);
    if(!line||line.startsWith(py?'#':'//'))continue;
    const declarationPattern=/^(?:let )?v_[\p{L}\p{N}_]+\s*=\s*(?:null;?|None)$/u;
    if(!body.length&&!wrapper&&declarationPattern.test(line))continue;
    if(!body.length&&!wrapper){
      const entry=py?line.match(/^@lab\.on\("(run|start)"\)$/):line.match(/^lab\.on\("(run|start)",\s*\(v_event_args, v_event_position\)\s*=>\s*\{$/);
      if(entry){event=entry[1] as typeof event;wrapper=true;continue;}
    }
    if(py&&wrapper&&!declaration&&!body.length&&/^def event_\d+\(v_event_args, v_event_position\):$/.test(line)){declaration=true;continue;}
    if(py&&wrapper&&declaration&&!body.length&&/^global v_[\p{L}\p{N}_]+(?:, v_[\p{L}\p{N}_]+)*$/u.test(line))continue;
    if(py&&line==='pass')continue;
    if(!py&&wrapper&&/^\}\);?$/.test(line)){closed=true;continue;}
    if(closed)labError('unsupported',`L${index+1}`);
    const trimmed=line.replace(/;$/,'').trim();
    const assignment=trimmed.match(/^(?:let )?v_([\p{L}_][\p{L}\p{N}_]{0,31})\s*=\s*([^=].*)$/u);
    if(assignment)body.push({id,kind:'set',name:assignment[1],expr:expression(assignment[2].trim(),index+1)});
    else body.push({id,kind:'do',expr:expression(trimmed,index+1)});
  }
  if(wrapper&&(!py&&!closed||py&&!declaration))labError('program');
  return readLabProgram({version:1,handlers:[{event,body}],functions:[]});
}
