import type { Env } from "./_auth";
export const onRequestGet=({env}:{env:Env})=>Response.json({
 ok:true,service:"Zara AI API",deployment:"Cloudflare Pages Functions",
 voice:{provider:"OpenAI",model:"gpt-realtime-2.1-mini",configured:Boolean(env.OPENAI_API_KEY),missingConfiguration:env.OPENAI_API_KEY?[]:["OPENAI_API_KEY"]},
 legacyGemini:{configured:Boolean(env.GEMINI_API_KEY),note:"Legacy text, image and code routes still use Gemini."}
},{headers:{"Cache-Control":"no-store"}});
