export interface WorkersAIBinding {
  run(model: string, inputs: any, options?: { returnRawResponse?: boolean; gateway?: { id: string } }): Promise<any>;
}

export interface Env {
  AI?: WorkersAIBinding;
  GEMINI_API_KEY?: string;
  OPENAI_API_KEY?: string;
  CF_AI_GATEWAY_BASE_URL?: string;
  SUPABASE_URL?: string;
  SUPABASE_ANON_KEY?: string;
  ALLOWED_ORIGIN?: string;
  CF_PAGES_COMMIT_SHA?: string;
  CF_PAGES_BRANCH?: string;
  CF_PAGES_URL?: string;
}
function origins(env:Env,url:string):Set<string>{
  const set=new Set<string>(["http://tauri.localhost","tauri://localhost"]);
  try{set.add(new URL(url).origin);}catch{}
  for(const raw of (env.ALLOWED_ORIGIN||"").split(",")){if(!raw.trim())continue;try{set.add(new URL(raw.trim()).origin);}catch{}}
  return set;
}
export function isAllowedOrigin(request:Request,env:Env):boolean{
  const origin=request.headers.get("Origin");
  return !origin||origins(env,request.url).has(origin);
}
export function corsHeaders(env:Env,origin:string|null,url:string):Record<string,string>{
  const headers:Record<string,string>={"Access-Control-Allow-Methods":"POST, OPTIONS","Access-Control-Allow-Headers":"Content-Type, Authorization","Access-Control-Max-Age":"600","Cache-Control":"no-store","Vary":"Origin"};
  if(origin&&origins(env,url).has(origin))headers["Access-Control-Allow-Origin"]=origin;
  return headers;
}
export async function verifySupabaseJwt(request:Request,env:Env):Promise<{userId:string}|null>{
  if(!env.SUPABASE_URL||!env.SUPABASE_ANON_KEY)return null;
  const token=(request.headers.get("Authorization")||"").match(/^Bearer\s+(.+)$/i)?.[1]?.trim();
  if(!token)return null;
  try{
    const response=await fetch(new URL("/auth/v1/user",env.SUPABASE_URL),{headers:{apikey:env.SUPABASE_ANON_KEY,Authorization:"Bearer "+token}});
    if(!response.ok)return null;
    const user=await response.json() as {id?:string};
    return user.id?{userId:user.id}:null;
  }catch{return null;}
}
