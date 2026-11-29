import { corsHeaders, isAllowedOrigin, verifySupabaseJwt, type Env } from "./_auth";
import { incrementUsageCounter } from "./_usage";

const MODEL="gpt-realtime-2.1-mini";
const VOICES=new Set(["alloy","ash","ballad","coral","echo","sage","shimmer","verse","marin","cedar"]);
const TOOLS=[
  {type:"function",name:"set_emotion",description:"Set the assistant emotion for this response.",parameters:{type:"object",properties:{emotion:{type:"string",enum:["calm","happy","excited","sad","caring","surprised","serious"]}},required:["emotion"]}},
  {type:"function",name:"save_memory",description:"Save an important fact, preference, plan, person, or date the user shared.",parameters:{type:"object",properties:{category:{type:"string",enum:["profile","preference","date","note"]},content:{type:"string"}},required:["category","content"]}},
  {type:"function",name:"recall_memory",description:"Search the user's saved memories.",parameters:{type:"object",properties:{query:{type:"string"}},required:["query"]}},
  {type:"function",name:"create_reminder",description:"Create a reminder in Zara.",parameters:{type:"object",properties:{text:{type:"string"},remind_at:{type:"string"}},required:["text"]}},
  {type:"function",name:"generate_code",description:"Generate a self-contained HTML, CSS and JavaScript app.",parameters:{type:"object",properties:{title:{type:"string"},prompt:{type:"string"}},required:["prompt"]}},
  {type:"function",name:"generate_image",description:"Generate an image or graphic design.",parameters:{type:"object",properties:{prompt:{type:"string"},style:{type:"string"}},required:["prompt"]}}
];
const SEARCH_TOOL={type:"function",name:"search_web",description:"Search the live public internet for current facts, news, places, prices, or online lookups.",parameters:{type:"object",properties:{query:{type:"string"}},required:["query"]}};
async function safetyId(value:string):Promise<string>{
 const digest=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(value));
 return Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,"0")).join("");
}
export const onRequestOptions=({request,env}:{request:Request;env:Env})=>new Response(null,{status:204,headers:corsHeaders(env,request.headers.get("Origin"),request.url)});
export const onRequestPost=async({request,env}:{request:Request;env:Env})=>{
 const headers=corsHeaders(env,request.headers.get("Origin"),request.url);
 if(!isAllowedOrigin(request,env))return Response.json({error:"Origin is not allowed."},{status:403,headers});
 const user=await verifySupabaseJwt(request,env);
 if(env.SUPABASE_URL&&!user)return Response.json({error:"Unauthorized"},{status:401,headers});
 const body=await request.json().catch(()=>null) as Record<string,unknown>|null;
 if(!body||typeof body!=="object")return Response.json({error:"A valid JSON body is required."},{status:400,headers});
 const instructions=String(body.systemInstruction||"").trim();
 if(!instructions)return Response.json({error:"Voice instructions are missing. Restart Zara."},{status:400,headers});
 if(instructions.length>24000)return Response.json({error:"Voice instructions are too long."},{status:413,headers});
 const requested=String(body.voiceName||"coral").toLowerCase();
 const voice=VOICES.has(requested)?requested:"coral";
 const quota=await incrementUsageCounter(env,request,"voice_seconds",1);
 if(!quota.allowed)return Response.json({error:"Too many voice sessions were started. Try again shortly."},{status:429,headers:{...headers,"Retry-After":String(quota.retryAfter)}});
 const identity=user?.userId||request.headers.get("CF-Connecting-IP")||"zara-anonymous";
 if(!env.OPENAI_API_KEY){
  if(!env.AI)return Response.json({error:"Voice is not configured. Enable the Cloudflare AI binding."},{status:503,headers});
  return Response.json({
   transport:"workers-ai",
   model:"@cf/google/gemma-4-26b-a4b-it",
   transcriptionModel:"@cf/openai/whisper",
   visionModel:"@cf/moondream/moondream3.1-9B-A2B",
   voice:"browser",
   expiresAt:Date.now()+600000
  },{headers});
 }
 const tools=body.enableWebSearch===true?[...TOOLS,SEARCH_TOOL]:TOOLS;
 try{
  const upstream=await fetch("https://api.openai.com/v1/realtime/client_secrets",{
   method:"POST",
   headers:{Authorization:"Bearer "+env.OPENAI_API_KEY,"Content-Type":"application/json","OpenAI-Safety-Identifier":await safetyId(identity)},
   body:JSON.stringify({
    expires_after:{anchor:"created_at",seconds:600},
    session:{
     type:"realtime",model:MODEL,
     instructions:instructions+"\n\nSpeak in natural everyday Pakistani Urdu when the user speaks Urdu, and understand Urdu script, Roman Urdu, and English. Use locally natural Urdu pronunciation and the right feminine or masculine grammar for your character. Sound warm, emotionally expressive and conversational, never like a formal announcer. Be truthful that you are an AI. When a camera snapshot is attached, use it only as visual context for the user's current question. State uncertainty when details are unclear; do not infer a person's identity or sensitive traits.",
     output_modalities:["audio"],
     audio:{
      input:{transcription:{model:"gpt-live-transcribe",languages:["ur"]},noise_reduction:{type:"near_field"},turn_detection:{type:"server_vad",threshold:0.5,prefix_padding_ms:300,silence_duration_ms:550}},
      output:{voice,speed:1.0}
     },
     tools,tool_choice:"auto",max_output_tokens:2048
    }
   }),
   signal:AbortSignal.timeout(20000)
  });
  const data=await upstream.json().catch(()=>({})) as {value?:string;expires_at?:number;error?:{message?:string}};
  if(!upstream.ok||!data.value)return Response.json({error:data.error?.message||"OpenAI could not create a Realtime voice session."},{status:upstream.ok?502:upstream.status,headers});
  return Response.json({token:data.value,expiresAt:data.expires_at,model:MODEL,voice,transport:"webrtc"},{headers});
 }catch(error){
  const message=error instanceof Error?error.message:"OpenAI voice setup failed.";
  const timeout=message.toLowerCase().includes("timeout");
  return Response.json({error:timeout?"OpenAI voice setup timed out. Please retry.":message},{status:timeout?504:502,headers});
 }
};
