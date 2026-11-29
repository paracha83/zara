import { corsHeaders, isAllowedOrigin, verifySupabaseJwt, type Env } from "./_auth";
import { incrementUsageCounter } from "./_usage";

const VOICES=new Set(["Kore","Aoede","Leda","Zephyr","Charon","Puck","Fenrir","Orus"]);
const FEMALE_VOICES=new Set(["coral","shimmer","marin","sage","ballad"]);
const MALE_VOICES=new Set(["ash","echo","cedar","verse"]);
const GEMINI_VOICE_MAP:Record<string,string>={coral:"Kore",shimmer:"Aoede",marin:"Leda",sage:"Zephyr",ballad:"Kore",ash:"Charon",echo:"Puck",cedar:"Fenrir",verse:"Orus"};
function resolveTtsVoice(requested:string):string {
  if(VOICES.has(requested)) return requested;
  return GEMINI_VOICE_MAP[requested.toLowerCase()] || "Kore";
}
function wavFromPcmBase64(base64:string,rate=24000):string {
  const decoded=atob(base64),pcm=new Uint8Array(decoded.length);
  for(let i=0;i<decoded.length;i++) pcm[i]=decoded.charCodeAt(i);
  const header=new ArrayBuffer(44),v=new DataView(header);
  const put=(o:number,s:string)=>{for(let i=0;i<s.length;i++)v.setUint8(o+i,s.charCodeAt(i));};
  const channels=1,bits=16,align=channels*bits/8;
  put(0,"RIFF");v.setUint32(4,36+pcm.length,true);put(8,"WAVE");put(12,"fmt ");
  v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,channels,true);
  v.setUint32(24,rate,true);v.setUint32(28,rate*align,true);v.setUint16(32,align,true);
  v.setUint16(34,bits,true);put(36,"data");v.setUint32(40,pcm.length,true);
  const wav=new Uint8Array(44+pcm.length);wav.set(new Uint8Array(header));wav.set(pcm,44);
  let binary="";for(let i=0;i<wav.length;i+=32768)binary+=String.fromCharCode(...wav.subarray(i,Math.min(i+32768,wav.length)));
  return btoa(binary);
}
export const onRequestOptions=({request,env}:{request:Request;env:Env})=>new Response(null,{status:204,headers:corsHeaders(env,request.headers.get("Origin"),request.url)});
export const onRequestPost=async({request,env}:{request:Request;env:Env})=>{
  const headers=corsHeaders(env,request.headers.get("Origin"),request.url);
  if(!isAllowedOrigin(request,env))return Response.json({error:"Origin is not allowed."},{status:403,headers});
  const user=await verifySupabaseJwt(request,env);if(env.SUPABASE_URL&&!user)return Response.json({error:"Unauthorized"},{status:401,headers});
  const declaredLength=Number(request.headers.get("Content-Length")||0);
  if(declaredLength>32_000)return Response.json({error:"TTS request is too large."},{status:413,headers});
  const body=await request.json().catch(()=>null) as Record<string,unknown>|null;
  const text=String(body?.text||"").trim();
  if(!text)return Response.json({error:"Text is required for TTS."},{status:400,headers});
  if(text.length>5000)return Response.json({error:"TTS text is too long (maximum 5,000 characters)."},{status:413,headers});
  const quota=await incrementUsageCounter(env,request,"tts_calls",1);
  if(!quota.allowed)return Response.json({error:"Voice generation limit reached."},{status:429,headers:{...headers,"Retry-After":String(quota.retryAfter)}});
  const requestedVoice=String(body?.voiceName||"coral").toLowerCase();
  const voice=resolveTtsVoice(requestedVoice);
  const language=String(body?.languageStyle||"mix").toLowerCase();
  const pace=(Number(body?.speakingSpeed)||1)<0.92?"Speak slowly and calmly with thoughtful pauses.":(Number(body?.speakingSpeed)||1)>1.08?"Speak briskly and clearly, but naturally.":"Use a natural conversational pace.";
  const languageHint=language==="english"?"Speak in warm natural English.":language==="urdu"?"Speak in native Pakistani Urdu with natural local pronunciation and intonation.":"Speak in a natural Pakistani Urdu and English conversational mix. Pronounce Urdu naturally.";
  const genderHint=FEMALE_VOICES.has(requestedVoice)?"Use a clearly feminine voice.":MALE_VOICES.has(requestedVoice)?"Use a clearly masculine voice.":"";
  const input=languageHint+" "+genderHint+" "+pace+" "+String(body?.style||"").slice(0,250)+"\\nRead this response naturally and conversationally, without adding or omitting words:\\n"+text;
  if(env.AI && language==="english"){
    try{
      const speaker=["ash","echo","cedar","verse"].includes(requestedVoice)?"orion":"hera";
      const audioResponse=await env.AI.run("@cf/deepgram/aura-1",{
        text:input,
        speaker,
        encoding:"mp3"
      },{returnRawResponse:true});
      if(!(audioResponse instanceof Response)||!audioResponse.ok){
        return Response.json({error:"Cloudflare text-to-speech did not return audio."},{status:502,headers});
      }
      const bytes=new Uint8Array(await audioResponse.arrayBuffer());
      let binary="";
      for(let i=0;i<bytes.length;i+=0x8000)binary+=String.fromCharCode(...bytes.subarray(i,Math.min(i+0x8000,bytes.length)));
      return Response.json({
        audioBase64:btoa(binary),
        mimeType:"audio/mpeg",
        voiceName:speaker,
        modelUsed:"@cf/deepgram/aura-1"
      },{headers});
    }catch(error){
      const message=error instanceof Error?error.message:"Cloudflare speech synthesis failed.";
      return Response.json({error:message},{status:502,headers});
    }
  }
  if(!env.GEMINI_API_KEY){
    return Response.json({
      browserFallback:true,
      message:"Urdu browser speech synthesis will be used because no Urdu cloud TTS provider is configured."
    },{headers});
  }
  const response=await fetch("https://generativelanguage.googleapis.com/v1beta/interactions",{
    method:"POST",headers:{"Content-Type":"application/json","x-goog-api-key":env.GEMINI_API_KEY},
    body:JSON.stringify({model:"gemini-3.1-flash-tts-preview",input,response_format:{type:"audio"},generation_config:{speech_config:[{voice}]} }),
    signal:AbortSignal.timeout(45000)
  });
  const data=await response.json().catch(()=>({})) as {output_audio?:{data?:string};error?:{message?:string}};
  if(!response.ok||!data.output_audio?.data)return Response.json({error:data.error?.message||"Text-to-speech did not return audio."},{status:response.ok?502:response.status,headers});
  return Response.json({audioBase64:wavFromPcmBase64(data.output_audio.data),mimeType:"audio/wav",voiceName:voice,modelUsed:"gemini-3.1-flash-tts-preview"},{headers});
};
