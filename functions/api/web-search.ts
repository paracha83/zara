import { corsHeaders, isAllowedOrigin, verifySupabaseJwt, type Env } from "./_auth";
import { incrementUsageCounter } from "./_usage";
export const onRequestOptions=({request,env}:{request:Request;env:Env})=>new Response(null,{status:204,headers:corsHeaders(env,request.headers.get("Origin"),request.url)});
export const onRequestPost=async({request,env}:{request:Request;env:Env})=>{
 const headers=corsHeaders(env,request.headers.get("Origin"),request.url);
 if(!isAllowedOrigin(request,env))return Response.json({error:"Origin is not allowed."},{status:403,headers});
 if(!env.OPENAI_API_KEY)return Response.json({error:"Web search needs OPENAI_API_KEY in Cloudflare Pages secrets."},{status:503,headers});
 const user=await verifySupabaseJwt(request,env);
 if(env.SUPABASE_URL&&!user)return Response.json({error:"Unauthorized"},{status:401,headers});
 const body=await request.json().catch(()=>null) as {query?:unknown}|null;
 const query=String(body?.query||"").trim();
 if(!query)return Response.json({error:"Search query is required."},{status:400,headers});
 if(query.length>4000)return Response.json({error:"Search query is too long."},{status:413,headers});
 const quota=await incrementUsageCounter(env,request,"text_calls",1);
 if(!quota.allowed)return Response.json({error:"Search request limit reached."},{status:429,headers:{...headers,"Retry-After":String(quota.retryAfter)}});
 try{
  const response=await fetch("https://api.openai.com/v1/responses",{
   method:"POST",headers:{Authorization:"Bearer "+env.OPENAI_API_KEY,"Content-Type":"application/json"},
   body:JSON.stringify({model:"gpt-6.2-astra",input:"Search the live web for: "+query+"\nAnswer clearly in the user's language and include source citations for factual claims.",tools:[{type:"web_search"}],tool_choice:"required"}),
   signal:AbortSignal.timeout(55000)
  });
  const data=await response.json().catch(()=>({})) as any;
  if(!response.ok)return Response.json({error:data?.error?.message||"OpenAI web search failed."},{status:response.status,headers});
  const messages=Array.isArray(data.output)?data.output.filter((item:any)=>item.type==="message"):[];
  const textParts=messages.flatMap((item:any)=>Array.isArray(item.content)?item.content:[]).filter((part:any)=>part.type==="output_text"&&typeof part.text==="string");
  const text=textParts.map((part:any)=>part.text).join("\n").trim();
  const sources=textParts.flatMap((part:any)=>Array.isArray(part.annotations)?part.annotations:[])
   .filter((item:any)=>item.type==="url_citation"&&item.url)
   .map((item:any)=>({title:item.title||item.url,uri:item.url}))
   .filter((item:any,index:number,all:any[])=>all.findIndex(other=>other.uri===item.uri)===index);
  if(!text)return Response.json({error:"OpenAI search returned no readable answer."},{status:502,headers});
  return Response.json({text,sources,modelUsed:"gpt-6.2-astra"},{headers});
 }catch(error){
  const message=error instanceof Error?error.message:"OpenAI web search failed.";
  const timeout=message.toLowerCase().includes("timeout");
  return Response.json({error:timeout?"Web search timed out.":message},{status:timeout?504:502,headers});
 }
};
