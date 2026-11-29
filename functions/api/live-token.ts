import { corsHeaders, isAllowedOrigin, verifySupabaseJwt, type Env } from "./_auth";
import { incrementUsageCounter } from "./_usage";
export const onRequestOptions = ({request,env}:{request:Request;env:Env}) =>
  new Response(null,{status:204,headers:corsHeaders(env,request.headers.get("Origin"),request.url)});
export const onRequestPost = async ({request,env}:{request:Request;env:Env}) => {
  const headers=corsHeaders(env,request.headers.get("Origin"),request.url);
  if(!isAllowedOrigin(request,env)) return Response.json({error:"Origin is not allowed."},{status:403,headers});
  if(!env.GEMINI_API_KEY) return Response.json({error:"Voice is not configured. Add GEMINI_API_KEY as a Cloudflare Pages secret."},{status:503,headers});
  const user=await verifySupabaseJwt(request,env);
  if(env.SUPABASE_URL&&!user) return Response.json({error:"Unauthorized"},{status:401,headers});
  const quota=await incrementUsageCounter(env,request,"voice_seconds",60);
  if(!quota.allowed) return Response.json({error:"Voice session limit reached."},{status:429,headers:{...headers,"Retry-After":String(quota.retryAfter)}});
  const now=Date.now();
  const upstream=await fetch("https://generativelanguage.googleapis.com/v1beta/auth_tokens",{
    method:"POST",
    headers:{"Content-Type":"application/json","x-goog-api-key":env.GEMINI_API_KEY},
    body:JSON.stringify({
      uses:1, expireTime:new Date(now+30*60*1000).toISOString(),
      newSessionExpireTime:new Date(now+60*1000).toISOString(),
      liveConnectConstraints:{model:"models/gemini-3.8-live",config:{sessionResumption:{},responseModalities:["AUDIO"]}}
    }),
    signal:AbortSignal.timeout(15000)
  });
  const data=await upstream.json().catch(()=>({})) as {name?:string;error?:{message?:string}};
  if(!upstream.ok||!data.name) return Response.json({error:data.error?.message||"Gemini could not issue a secure Live token."},{status:upstream.ok?502:upstream.status,headers});
  return Response.json({
    token:data.name,expiresIn:60,sessionExpiresIn:1800,model:"gemini-3.8-live",
    websocketUrl:"wss://generativelanguage.googleapis.com/ws/google.ai.generativelanguage.v1beta.GenerativeService.BidiGenerateContentConstrained",
    voices:{female:["Kore","Aoede","Leda","Zephyr"],male:["Charon","Puck","Fenrir","Orus"]}
  },{headers});
};
