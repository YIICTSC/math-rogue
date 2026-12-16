import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import ts from 'typescript';

const base='src/mini-games/gakuro-island/';
const source=ts.createSourceFile('GakuroIsland.tsx',await readFile(base+'GakuroIsland.tsx','utf8'),ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX);
const css=await readFile(base+'island.css','utf8');
const attributes=(node,name)=>node.attributes.properties.find(p=>ts.isJsxAttribute(p)&&p.name.getText(source)===name);
const nodes=[];
function walk(node){if(ts.isJsxElement(node))nodes.push(node);ts.forEachChild(node,walk);}
walk(source);
const nav=nodes.find(n=>n.openingElement.tagName.getText(source)==='nav'&&(attributes(n.openingElement,'aria-label')?.getText(source)||'').includes('Island notebook'));
const header=nodes.find(n=>n.openingElement.tagName.getText(source)==='header'&&attributes(n.openingElement,'data-facility-header'));
assert(nav&&header);
const belongsToHeader=node=>{for(let at=node.parent;at;at=at.parent){if(at===header)return true;}return false;};
const eyebrow=nodes.find(n=>belongsToHeader(n)&&attributes(n.openingElement,'className')?.initializer.text==='island-eyebrow');
assert(eyebrow,'ordinary facility pages retain their localized eyebrow');
assert(ts.isBinaryExpression(eyebrow.parent)&&eyebrow.parent.left.getText(source)==='!residentModal',
 'resident close-up intentionally omits the generic facility eyebrow');
const close=header.children.find(n=>ts.isJsxElement(n)&&(attributes(n.openingElement,'aria-label')?.getText(source)||'').includes('Leave museum'));
const attrExpression=(n,name)=>attributes(n.openingElement,name)?.initializer.expression;
const eyebrowExpression=eyebrow.children.find(ts.isJsxExpression)?.expression;
assert(eyebrowExpression);
const evaluate=(node,scope)=>{
 if(ts.isStringLiteral(node))return node.text;
 if(ts.isIdentifier(node)){const name=node.text;assert(Object.hasOwn(scope,name));return scope[name];}
 if(ts.isParenthesizedExpression(node))return evaluate(node.expression,scope);
 if(ts.isPrefixUnaryExpression(node)&&node.operator===ts.SyntaxKind.ExclamationToken)return !evaluate(node.operand,scope);
 if(ts.isConditionalExpression(node))return evaluate(node.condition,scope)?evaluate(node.whenTrue,scope):evaluate(node.whenFalse,scope);
 if(ts.isBinaryExpression(node)){
  const left=evaluate(node.left,scope), op=node.operatorToken.kind;
  if(op===ts.SyntaxKind.BarBarToken)return left||evaluate(node.right,scope);
  if(op===ts.SyntaxKind.AmpersandAmpersandToken)return left&&evaluate(node.right,scope);
  if(op===ts.SyntaxKind.EqualsEqualsEqualsToken)return left===evaluate(node.right,scope);
 }
 if(ts.isCallExpression(node)){
  assert.equal(node.expression.getText(source),'L');
  return evaluate(node.arguments[scope.lang],scope);
 }
 assert.fail('Unexpected localization expression: '+node.getText(source));
};
const texts=[
 ['museum',true,false,['島の博物館','ISLAND MUSEUM','しまの はくぶつかん'],['島へ出る','Leave museum','しまへ でる']],
 ['clothes',true,false,['施設内','ISLAND INTERIOR','しせつの なか'],['外へ出る','Go outside','そとへ でる']],
 ['inventory',false,false,['島の手帳','ISLAND NOTEBOOK','しまの てちょう'],['閉じる','Close','とじる']],
 ['records',false,false,['島の手帳','ISLAND NOTEBOOK','しまの てちょう'],['戻る','Back','もどる']],
 ['orchard',true,false,['施設内','ISLAND INTERIOR','しせつの なか'],['工作台に戻る','Return to workshop','こうさくだいに もどる']],
 ['retailFurniture',true,false,Array(3).fill('EAST DISTRICT SHOPS'),['外へ出る','Go outside','そとへ でる']],
 ['windHall',true,false,Array(3).fill('EAST DISTRICT MUSIC HALL'),['外へ出る','Go outside','そとへ でる']],
 ['park',true,false,Array(3).fill('EAST DISTRICT PARK'),['外へ出る','Go outside','そとへ でる']],
 ['workshop',true,true,Array(3).fill('ISLAND HALL'),['閉じる','Close','とじる']]
];
for(const lang of [0,1,2]){
 assert.equal(evaluate(attrExpression(nav,'aria-label'),{lang}),['アイランドノート','Island notebook','しまの てちょう'][lang]);
 for(const [panel,fullInterior,inGuideHall,labels,closeNames] of texts){
  const scope={lang,panel,fullInterior,inGuideHall};
  assert.equal(evaluate(eyebrowExpression,scope),labels[lang],panel+' header');
  assert.equal(evaluate(attrExpression(close,'aria-label'),scope),closeNames[lang],panel+' close control');
 }
}
assert.match(css,/\.gakuro-island \.island-interior-sheet>header button\s*\{[^}]*min-height:\s*44px;\s*min-width:\s*5\.3rem;/);
console.log('PASS notebook navigation and facility headings in JA/EN/HI; existing exit/back names, touch target CSS dimensions and district brands unchanged.');
