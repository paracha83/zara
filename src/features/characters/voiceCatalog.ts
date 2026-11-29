import type {AppConfigVoices,Character,CharacterGender,GlobalGender,GrammarGender} from '../../types/database';
export const DEFAULT_VOICES:AppConfigVoices={
 female:['coral','shimmer','marin','sage'],
 male:['ash','echo','cedar','verse'],
};
export interface VoiceOption{name:string;gender:CharacterGender;tagline:string;}
export const VOICE_CATALOG:VoiceOption[]=[
 {name:'coral',gender:'female',tagline:'Warm, expressive & clear'},
 {name:'shimmer',gender:'female',tagline:'Bright, gentle & friendly'},
 {name:'marin',gender:'female',tagline:'Natural, polished & warm'},
 {name:'sage',gender:'female',tagline:'Calm, measured & thoughtful'},
 {name:'ash',gender:'male',tagline:'Clear, relaxed & conversational'},
 {name:'echo',gender:'male',tagline:'Steady, direct & composed'},
 {name:'cedar',gender:'male',tagline:'Warm, grounded & confident'},
 {name:'verse',gender:'male',tagline:'Expressive, low-key & assured'},
];
export function getVoicesForGender(gender:CharacterGender,configVoices:AppConfigVoices=DEFAULT_VOICES):string[]{
 const list=gender==='male'?configVoices.male:configVoices.female;
 if(list&&list.length>0)return list;
 return DEFAULT_VOICES[gender];
}
export function getGrammarGender(gender:CharacterGender):GrammarGender{return gender==='male'?'masculine':'feminine';}
export function resolveEffectiveVoice(character:Pick<Character,'gender'|'voice_name'>,globalGender:GlobalGender,configVoices:AppConfigVoices=DEFAULT_VOICES):{gender:CharacterGender;voiceName:string;grammarGender:GrammarGender}{
 if(globalGender==='auto'){
  const voices=getVoicesForGender(character.gender,configVoices);
  return {gender:character.gender,voiceName:voices.includes(character.voice_name)?character.voice_name:voices[0],grammarGender:getGrammarGender(character.gender)};
 }
 const gender:CharacterGender=globalGender;
 const voices=getVoicesForGender(gender,configVoices);
 const voiceName=character.gender===gender&&voices.includes(character.voice_name)?character.voice_name:voices[0];
 return {gender,voiceName,grammarGender:getGrammarGender(gender)};
}
export interface ApplyToAllInput{characters:Character[];template:Pick<Character,'gender'|'voice_name'|'language_style'|'speaking_speed'|'emotions'|'personality'>;overrideGenderAndVoice:boolean;}
export function applyCharacterSettingsToAll({characters,template,overrideGenderAndVoice}:ApplyToAllInput):Character[]{
 const now=new Date().toISOString();
 return characters.map((character)=>{
  if(character.is_system)return character;
  const gender=overrideGenderAndVoice?template.gender:character.gender;
  const valid=getVoicesForGender(gender);
  const voice=overrideGenderAndVoice?(valid.includes(template.voice_name)?template.voice_name:valid[0]):character.voice_name;
  return {...character,gender,grammar_gender:getGrammarGender(gender),voice_name:voice,language_style:template.language_style,speaking_speed:template.speaking_speed,emotions:[...template.emotions],updated_at:now};
 });
}
