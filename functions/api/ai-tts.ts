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
  const speed=Number(body?.speakingSpeed)||1;
  const pace=speed<0.92?"Speak slowly and calmly with thoughtful pauses.":speed>1.08?"Speak briskly and clearly, but naturally.":"Use a natural conversational pace.";
  const languageHint=language==="english"?"Speak in warm natural English with a Pakistani accent.":language==="urdu"?"Speak in natural Pakistani Urdu, with authentic local pronunciation and intonation.":"Speak in a natural Pakistani Urdu and English conversational mix, with authentic Pakistani pronunciation.";
  const genderHint=FEMALE_VOICES.has(requestedVoice)?"Use a natural feminine voice.":MALE_VOICES.has(requestedVoice)?"Use a natural masculine voice.":"";
  const styleHint=String(body?.style||"").slice(0,250);
  const prompt=languageHint+" "+genderHint+" "+pace+" "+styleHint+" Read the following reply exactly, naturally and conversationally. Do not speak the instructions. Text to say: "+text;
  if(env.AI && language==="english"){
    try{
      const speaker=["ash","echo","cedar","verse"].includes(requestedVoice)?"orion":"hera";
      const audioResponse=await env.AI.run("@cf/deepgram/aura-1",{
        text:prompt,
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
  try{
    const ttsModel="gemini-2.5-flash-preview-tts";
    const response=await fetch("https://generativelanguage.googleapis.com/v1beta/models/"+ttsModel+":generateContent",{
      method:"POST",
      headers:{"Content-Type":"application/json","x-goog-api-key":env.GEMINI_API_KEY},
      body:JSON.stringify({
        contents:[{parts:[{text:prompt}]}],
        generationConfig:{
          responseModalities:["AUDIO"],
          speechConfig:{voiceConfig:{prebuiltVoiceConfig:{voiceName:voice}}}
        }
      }),
      signal:AbortSignal.timeout(45000)
    });
    const data=await response.json().catch(()=>({})) as {candidates?:Array<{content?:{parts?:Array<{inlineData?:{data?:string;mimeType?:string}}>} >};error?:{message?:string}};
    const audioPart=data.candidates?.[0]?.content?.parts?.find(part=>Boolean(part.inlineData?.data))?.inlineData;
    if(!response.ok||!audioPart?.data){
      return Response.json({error:data.error?.message||"Text-to-speech returned no audio. Please try again."},{status:response.ok?502:response.status,headers});
    }
    return Response.json({
      audioBase64:wavFromPcmBase64(audioPart.data),
      mimeType:"audio/wav",
      voiceName:voice,
      modelUsed:ttsModel
    },{headers});
  }catch(error){
    const message=error instanceof Error?error.message:"Cloudflare Urdu TTS failed.";
    const timeout=message.toLowerCase().includes("timeout");
    return Response.json({error:timeout?"Speech generation timed out. Please retry.":message},{status:timeout?504:502,headers});
  }
};
