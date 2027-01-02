// The three libraries. defineObject / defineCharacter / defineEnvironment are the extension points.
export const OBJECTS={},CHARACTERS={},ENVIRONMENTS={};
function add(table,kind,name,def){if(table[name])throw new Error(`${kind} "${name}" already exists`);if(!def.about)throw new Error(`${kind} "${name}" needs an "about" line`);table[name]={name,...def};return table[name]}
export const defineObject=(name,def)=>{if(typeof def.build!=='function')throw new Error(name+' needs build()');return add(OBJECTS,'object',name,def)};
export const defineCharacter=(id,def)=>add(CHARACTERS,'character',id,def);
export const defineEnvironment=(name,def)=>add(ENVIRONMENTS,'environment',name,def);
export const catalog=()=>({
 characters:Object.values(CHARACTERS).map(({name,label,role,about,voice})=>({id:name,label,role,about,voice})),
 environments:Object.values(ENVIRONMENTS).map(({name,about})=>({name,about})),
 objects:Object.values(OBJECTS).map(({name,category,about,params})=>({name,category,about,params:params||{}}))});
