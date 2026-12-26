"""Build the explicitly approved, ignored local asset pack. Never downloads anything."""
import base64
import hashlib
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / 'test-results/v213-vosk'
PUBLIC = ROOT / 'apps/web/public/voice-assets'
source = (OUT / 'vendor/package/dist/vosk.js').read_bytes()
assert hashlib.sha256(source).hexdigest() == '29504515526e974f4cb053cf08811c4de5fb2a74007c0a5a957db50eaa8d5d0c'
bundle = source.decode()
match = re.search(r"var WorkerFactory = createBase64WorkerFactory\('([^']+)'", bundle)
worker = base64.b64decode(match[1]).decode()

def replace_function(text, name, following, replacement):
    start = text.index('function ' + name + '(')
    end = text.index('function ' + following + '(', start)
    return text[:start] + replacement + text[end:]

# Static equivalents of the original Emscripten embind wrappers. The WASM and
# acoustic/decoder algorithms are unchanged. No eval or CSP exception is needed.
# The adjacent source contains variables, so replace this wrapper precisely.
original = 'function createNamedFunction(name,body){name=makeLegalFunctionName(name);return new Function("body","return function "+name+"() {\\n"+\'    "use strict";\'+"    return body.apply(this, arguments);\\n"+"};\\n")(body)}'
assert worker.count(original) == 1
worker = worker.replace(original, "function createNamedFunction(name,body){var wrapper=function(){return body.apply(this,arguments)};Object.defineProperty(wrapper,'name',{value:makeLegalFunctionName(name)});return wrapper;}", 1)
worker = replace_function(worker, 'craftInvokerFunction', 'heap32VectorToArray', '''function craftInvokerFunction(humanName,argTypes,classType,cppInvokerFunc,cppTargetFunc){
 var count=argTypes.length;if(count<2)throwBindingError('Invalid argument types');
 var method=argTypes[1]!==null&&classType!==null;
 var stackNeeded=argTypes.slice(1).some(function(t){return t!==null&&t.destructorFunction===undefined});
 return createNamedFunction(humanName,function(){
  if(arguments.length!==count-2)throwBindingError('function '+humanName+' called with '+arguments.length+' arguments, expected '+(count-2));
  var stack=stackNeeded?[]:null,wired=[],call=[cppTargetFunc];
  if(method){wired[1]=argTypes[1].toWireType(stack,this);call.push(wired[1]);}
  for(var i=2;i<count;i++){wired[i]=argTypes[i].toWireType(stack,arguments[i-2]);call.push(wired[i]);}
  var result=cppInvokerFunc.apply(null,call);
  if(stackNeeded)runDestructors(stack);else for(var i=method?1:2;i<count;i++)if(argTypes[i].destructorFunction!==null)argTypes[i].destructorFunction(wired[i]);
  if(argTypes[0].name!=='void')return argTypes[0].fromWireType(result);
 });
}''')
worker = replace_function(worker, '__emval_get_method_caller', '__emval_incref', '''function __emval_get_method_caller(argCount,argTypes){
 var types=__emval_lookupTypes(argCount,argTypes),retType=types[0];
 return __emval_addMethodCaller(function(handle,name,destructors,ptr){
  var args=[],offset=0;for(var i=1;i<argCount;i++){args.push(types[i].readValueFromPointer(ptr+offset));offset+=types[i].argPackAdvance;}
  var result=handle[name].apply(handle,args);
  for(var i=1;i<argCount;i++)if(types[i].deleteObject)types[i].deleteObject(args[i-1]);
  if(!retType.isVoid)return retType.toWireType(destructors,result);
 });
}''')
assert not re.search(r'new Function\(|new_\(Function', worker)
bundle = bundle[:match.start(1)] + base64.b64encode(worker.encode()).decode() + bundle[match.end(1):]
bundle = bundle.replace('url = url || createURL(base64, sourcemapArg, enableUnicodeArg);\n            return new Worker(url, options);', 'url = createURL(base64, sourcemapArg, enableUnicodeArg);\n            try { return new Worker(url, options); } finally { URL.revokeObjectURL(url); }')
data = bundle.encode()
digest = hashlib.sha256(data).hexdigest()
manifest = json.loads((OUT / 'client-asset-manifest.json').read_text())
manifest.update(version='vosk-browser-0.0.8-ks2',scriptPath='/voice-assets/vosk-0.0.8-ks2-'+digest[:12]+'.js',scriptBytes=len(data),scriptSha256=digest,
                scriptIntegrity='sha384-'+base64.b64encode(hashlib.sha384(data).digest()).decode())
(PUBLIC / Path(manifest['scriptPath']).name).write_bytes(data)
(OUT / 'client-asset-manifest.json').write_text(json.dumps(manifest,indent=2)+'\n')
(ROOT / 'apps/web/lib/vosk-client-assets.ts').write_text('// Versioned local trial assets; no model data is bundled into route JavaScript.\nexport const voskClientAssets='+json.dumps(manifest,separators=(',',':'))+' as const;\n')
print('Local CSP-compatible Vosk assets prepared:', manifest['scriptPath'])
