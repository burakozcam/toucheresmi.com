'use strict';
// Source declarations only: no application import, environment file or DB access.
const fs=require('node:fs'),path=require('node:path'),ts=require('typescript');
const root=path.resolve(__dirname,'..'),entries=[],unresolved=[];
const methods=new Set(['get','post','put','patch','delete','head','options','all','use']);
function paths(node){if(!node)return [];if(ts.isStringLiteral(node)||ts.isNoSubstitutionTemplateLiteral(node))return node.text.startsWith('/')?[node.text]:[];return ts.isArrayLiteralExpression(node)?node.elements.flatMap(paths):[];}
function handler(node){if(ts.isIdentifier(node))return node.text;if(ts.isCallExpression(node))return handler(node.expression);if(ts.isPropertyAccessExpression(node))return handler(node.expression)+'.'+node.name.text;return ts.isArrowFunction(node)||ts.isFunctionExpression(node)?'inline':ts.isNewExpression(node)?handler(node.expression):'expression';}
function scan(file){
 const relative=path.relative(root,file),source=fs.readFileSync(file,'utf8'),tree=ts.createSourceFile(file,source,ts.ScriptTarget.Latest,true);
 const routers=new Set(['app']);
 function findRouters(node){if(ts.isVariableDeclaration(node)&&ts.isIdentifier(node.name)&&node.initializer&&ts.isCallExpression(node.initializer)){const factory=node.initializer.expression;if(ts.isPropertyAccessExpression(factory)&&factory.name.text==='Router'||ts.isIdentifier(factory)&&['express','Router'].includes(factory.text))routers.add(node.name.text);}ts.forEachChild(node,findRouters);}
 findRouters(tree);
 function visit(node){
  if(ts.isCallExpression(node)&&ts.isPropertyAccessExpression(node.expression)&&methods.has(node.expression.name.text)){
   const owner=node.expression.expression;
   if(ts.isIdentifier(owner)&&(routers.has(owner.text)||/(?:router|app)$/i.test(owner.text))){
    const method=node.expression.name.text.toUpperCase(),declaredPaths=paths(node.arguments[0]),line=tree.getLineAndCharacterOfPosition(node.getStart(tree)).line+1;
    if(declaredPaths.length||method==='USE')entries.push({file:relative,line,owner:owner.text,method,paths:declaredPaths,handlers:node.arguments.slice(declaredPaths.length?1:0).map(handler)});
    else unresolved.push({file:relative,line,owner:owner.text,method,pathExpression:node.arguments[0]?.getText(tree).slice(0,200)??''});
   }
  }
  ts.forEachChild(node,visit);
 }
 visit(tree);
}
for(const entry of fs.readdirSync(path.join(root,'apps/api/src'),{withFileTypes:true}))if(entry.isFile()&&entry.name.endsWith('.ts'))scan(path.join(root,'apps/api/src',entry.name));
entries.sort((a,b)=>a.file.localeCompare(b.file)||a.line-b.line);
fs.writeFileSync(path.join(root,'docs/v211-endpoints.json'),JSON.stringify({sourceOnly:true,authorizationMustBeCheckedInHandlers:true,runtimeCompletenessClaim:false,routeDeclarations:entries.filter(entry=>entry.method!=='USE').length,middlewareDeclarations:entries.filter(entry=>entry.method==='USE').length,entries,unresolved},null,2)+'\n');
console.log('API declarations: '+entries.filter(entry=>entry.method!=='USE').length+' routes, '+entries.filter(entry=>entry.method==='USE').length+' middleware, '+unresolved.length+' dynamic declarations');
