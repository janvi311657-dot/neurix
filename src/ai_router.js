[Reading 162 lines from start (total: 162 lines, 0 remaining)]

// Free-tier AI provider router for NEURIX. Paid models are blocked.
const videoRules = require('./video_rules');
async function parseProviderResponse(response, label) {
  let data;
  try {
    data = await response.json();
  } catch {
    throw new Error(label + ' returned a non-JSON response (HTTP ' + response.status + ').');
  }
  if (!response.ok) {
    const message = data?.error?.message || data?.message;
    throw new Error(String(message || (label + ' request failed (HTTP ' + response.status + ').')).slice(0, 500));
  }
  return data;
}
function providerText(value) {
  if (typeof value === 'string') return value.trim();
  if (Array.isArray(value)) return value.map(part => typeof part === 'string' ? part : String(part?.text || '')).join('').trim();
  return '';
}
const providers = {
  gemini: {
    label: 'Google Gemini (free tier)',
    ready: () => !!process.env.GEMINI_API_KEY,
    async run(messages) {
      const model = process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite';
      if (!['gemini-3.5-flash','gemini-3.5-flash-lite','gemini-3.1-flash-lite'].includes(model)) throw new Error('Gemini model blocked: choose a verified free-tier model only.');
      const contents = messages.map(m => ({ role: m.role === 'assistant' ? 'model' : 'user', parts: [{ text: m.content }] }));
      const r = await fetch('https://generativelanguage.googleapis.com/v1beta/models/' + encodeURIComponent(model) + ':generateContent?key=' + encodeURIComponent(process.env.GEMINI_API_KEY), {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, signal: AbortSignal.timeout(30000),
        body: JSON.stringify({ contents, generationConfig: { temperature: 0.6, maxOutputTokens: 2048 } })
      });
      const j = await parseProviderResponse(r, 'Gemini');
      const answer = (j.candidates?.[0]?.content?.parts || []).map(p => p.text || '').join('\n').trim();
      if (!answer) throw new Error('Gemini returned no text. The request may have been blocked or the response was empty.');
      return answer;
    }
  },
  groq: {
    label: 'Groq (Free plan only; explicit confirmation required)',
    ready: () => !!process.env.GROQ_API_KEY && process.env.GROQ_FREE_TIER_CONFIRMED === 'true',
    async run(messages) {
      const model = process.env.GROQ_MODEL || 'openai/gpt-oss-120b';
      if (!['openai/gpt-oss-120b','openai/gpt-oss-20b'].includes(model)) throw new Error('Groq model blocked: only approved free-tier models are allowed.');
      return openAICompatible('https://api.groq.com/openai/v1/chat/completions', process.env.GROQ_API_KEY, model, messages);
    }
  },
  openrouter: {
    label: 'OpenRouter (free models only)',
    ready: () => !!process.env.OPENROUTER_API_KEY,
    async run(messages) {
      const model = process.env.OPENROUTER_MODEL || 'openrouter/free';
      if (model !== 'openrouter/free' && !model.endsWith(':free')) throw new Error('OpenRouter model must end with :free. Paid models are blocked.');
      return openAICompatible('https://openrouter.ai/api/v1/chat/completions', process.env.OPENROUTER_API_KEY, model, messages);
    }
  }
};
async function openAICompatible(url, key, model, messages) {
  const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + key },
    signal: AbortSignal.timeout(30000),
    body: JSON.stringify({ model, messages, temperature: 0.6, max_tokens: 2048 }) });
  const j = await parseProviderResponse(r, 'AI provider');
  const answer = providerText(j.choices?.[0]?.message?.content);
  if (!answer) throw new Error('AI provider returned an empty response.');
  return answer;
}
async function council(prompt, workstyleContext = '') {
  const requestText = String(prompt || '').trim().slice(0, 6000);
  const content = (String(workstyleContext || '').slice(0, 4000) + (workstyleContext ? '\n\nCURRENT CLIENT REQUEST:\n' : '') + requestText).slice(0, 10000);
  if (!content) throw new Error('Write a question for the AI Council first.');
  const active = Object.entries(providers).filter(([, p]) => p.ready());
  if (!active.length) return { results: [], message: 'No free AI API keys are configured yet. Configure Gemini, Groq, or OpenRouter locally on this PC.' };
  const results = await Promise.all(active.map(async ([id, p]) => {
    try { const answer = await p.run([{ role: 'user', content }]); return { id, name: p.label, ok: true, answer: String(answer || '').trim().slice(0, 6000) }; }
    catch (e) { return { id, name: p.label, ok: false, error: String(e.message || 'Provider request failed.').slice(0, 500) }; }
  }));
  const successful = results.filter(r => r.ok);
  if (successful.length < 2) return { results, successful: successful.length, synthesis: null, synthesisNote: 'Two successful provider answers are required for a cross-provider synthesis.' };
  const synthesizer = providers[successful[0].id];
  const councilPrompt = [
    'You are the neutral NEURIX AI Council synthesizer.',
    'Compare these independent provider answers to the original user question.',
    'Clearly separate: shared agreement, material disagreements, combined practical recommendation, and uncertainties or claims that need verification.',
    'Do not invent facts, hide disagreement, or claim the providers reached consensus when they did not.',
    'Original question: ' + content,
    'Independent answers:',
    ...successful.map(r => r.name + ':\n' + r.answer)
  ].join('\n\n');
  try {
    const synthesis = await synthesizer.run([{ role: 'user', content: councilPrompt.slice(0, 18000) }]);
    return { results, successful: successful.length, synthesis: String(synthesis || '').trim().slice(0, 8000), synthesisProvider: successful[0].name };
  } catch (e) {
    return { results, successful: successful.length, synthesis: null, synthesisError: String(e.message || 'Synthesis failed.').slice(0, 500) };
  }
}
function status() {
  return Object.entries(providers).map(([id,p]) => ({
    id, name:p.label, configured:p.ready(), freeOnly:true,
    ...(id === 'groq' ? { setupNote:'Only enable with a confirmed Groq Free plan. The Developer tier is pay-as-you-go and requires a payment method.' } : {})
  }));
}
async function chat(provider, prompt, history=[], workstyleContext='') {
  if (!providers[provider]) throw new Error('Unknown provider. Choose Gemini, Groq or OpenRouter.');
  if (!String(prompt || '').trim()) throw new Error('Write a message for the selected AI first.');
  if (provider === 'groq' && process.env.GROQ_FREE_TIER_CONFIRMED !== 'true') throw new Error('Groq is locked until you confirm locally that the account is on the Free plan. Do not upgrade to Developer tier or add a payment method.');
  if (!providers[provider].ready()) throw new Error('Provider key/config missing. Add a verified free-tier API key to NEURIX environment variables; no paid service will be used.');
  const clean = Array.isArray(history) ? history.slice(-6).filter(m => ['user','assistant'].includes(m.role) && typeof m.content === 'string').map(m => ({role:m.role,content:m.content.slice(0,2500)})) : [];
  const requestText=String(prompt || '').slice(0,6000),context=String(workstyleContext||'').slice(0,4000);
  clean.push({ role:'user', content:(context ? context+'\n\nCURRENT CLIENT REQUEST:\n' : '')+requestText });
  return { provider, answer: await providers[provider].run(clean) };
}
async function createVideoPackage(options={}) {
  const provider=String(options.provider||'');
  if(!providers[provider])throw new Error('Choose Gemini, Groq or OpenRouter.');
  if(provider==='groq'&&process.env.GROQ_FREE_TIER_CONFIRMED!=='true')throw new Error('Groq is locked until you confirm locally that the account is on the Free plan. Do not upgrade to Developer tier or add a payment method.');
  if(!providers[provider].ready())throw new Error('Selected AI has no verified free-tier configuration. Add its free-tier key locally; no paid service is used.');
  const idea=String(options.idea||'').trim().slice(0,2000);
  const language=String(options.language||'English'),style=String(options.style||'Cinematic'),duration=Number(options.duration);
  if(!idea)throw new Error('Describe the video idea first.');
  if(!['English','Roman Urdu','Hindi'].includes(language))throw new Error('Unsupported script language.');
  if(!['Cinematic','Educational','Storytelling','Motivational'].includes(style))throw new Error('Unsupported edit style.');
  if(![15,20].includes(duration))throw new Error('Unsupported video duration.');
  const targetWords=Math.max(20,Math.round(duration*1.45));
  const sceneChoice=videoRules.chooseSceneCount({idea,duration,requested:options.sceneCount||'auto',available:Number.isFinite(Number(options.availableClips))?Number(options.availableClips):Infinity});
  const prompt=[
    String(options.workstyleContext||'').slice(0,4000),
    'You are a professional short-form video script writer.',
    'Create an original social video package from the brief below.',
    'Return ONLY one valid JSON object, no Markdown fences or extra text.',
    'Required keys: title, hook, voiceover, captions, cta, scenePlan, postCaption, hashtags.',
    'title: concise title. hook: irresistible but truthful first 0–3 second spoken/on-screen hook. voiceover: calm, slow, human-sounding narration, about '+targetWords+' words maximum, suitable for '+duration+' seconds; begin with the hook and end with the CTA.',
    'captions: clean concise captions in the requested language, no more than 55 words; include the hook and final CTA.',
    'cta: one clear final spoken and on-screen action. For hotels/resorts, invite viewers to check current availability and book; for restaurants/food, invite them to check the menu and order; for attractions/travel, invite them to check current details and plan/book a visit. Never invent phone numbers, URLs, prices, discounts, booking availability or offers. Use a truthful generic CTA when no booking details are supplied.',
    'scenePlan: exactly '+sceneChoice.sceneCount+' ordered objects, each with scene, shot and cameraMovement. Each scene should have a different relevant shot and noticeable camera motion (slow pan, tilt, dolly/push-in, tracking or walk-through). No static locked-off scenery. No featured people/models/actors; incidental background passersby are okay. Use unique visual angles and let each scene breathe; no frantic cutting.',
    'postCaption: engaging post description, natural and not spammy. hashtags: array of 4 to 8 relevant, non-repeating hashtag words without the # symbol.',
    'Use original wording. Do not copy lyrics, scripts, creator styles, slogans or copyrighted dialogue. Do not invent facts, guarantees, statistics or endorsements. Optimize the hook and CTA for US viewers (including NYC where relevant), with local/cultural curiosity, but never falsely imply a destination is in New York. Aim to drive genuine bookings or orders when applicable.',
    'Language: '+language+'. Style: calm cinematic and unhurried (not fast cuts). Target duration: '+duration+' seconds. Scene count: '+sceneChoice.sceneCount+'.',
    'Video brief: '+idea,
    'Example schema only: {"title":"...","hook":"...","voiceover":"...","captions":"...","cta":"...","scenePlan":[{"scene":1,"shot":"...","cameraMovement":"slow tracking"}],"postCaption":"...","hashtags":["topic","shortvideo"]}'
  ].join('\n');
  const raw=await providers[provider].run([{role:'user',content:prompt}]);
  const source=String(raw||'').trim(),first=source.indexOf('{'),last=source.lastIndexOf('}');
  if(first<0||last<=first)throw new Error('The selected AI did not return the required JSON package. Try again.');
  let data;try{data=JSON.parse(source.slice(first,last+1))}catch{throw new Error('The AI returned invalid JSON. No video was rendered.');}
  const textValue=(v,max)=>String(Array.isArray(v)?v.join(' '):(v||'')).trim().slice(0,max);
  const title=textValue(data.title,100);
  let voiceover=textValue(data.voiceover,2200),captions=textValue(data.captions,1200),postCaption=textValue(data.postCaption,1000);
  const hook=textValue(data.hook,180)||voiceover.split(/[.!?]/)[0].trim().slice(0,180);
  const businessType=/\b(hotel|resort|accommodation|restaurant|cafe|coffee|food|menu|order|tour|ticket|booking|spa)\b/i.test(idea);
  const cta=textValue(data.cta,220)||( /\b(hotel|resort|accommodation)\b/i.test(idea) ? 'Ready to stay here? Check current availability and book your room today.' : /\b(restaurant|cafe|coffee|food|menu|order)\b/i.test(idea) ? 'Ready to try it? Check the menu and place your order today.' : 'Save this spot, check the latest details, and plan your visit today.');
  if(hook&&!voiceover.toLowerCase().startsWith(hook.toLowerCase()))voiceover=hook+'. '+voiceover;
  if(cta&&!voiceover.toLowerCase().includes(cta.toLowerCase()))voiceover=voiceover.replace(/[.!?]?\\s*$/,'')+'. '+cta;
  if(hook&&!captions.toLowerCase().includes(hook.toLowerCase()))captions=hook+'. '+captions;
  if(cta&&!captions.toLowerCase().includes(cta.toLowerCase()))captions=captions.replace(/[.!?]?\\s*$/,'')+'. '+cta;
  const movementOptions=['slow lateral tracking','gentle push-in / dolly','smooth pan across the scene','steady walk-through','subtle rising tilt'];
  const scenePlan=Array.isArray(data.scenePlan)&&data.scenePlan.length===sceneChoice.sceneCount ? data.scenePlan.slice(0,sceneChoice.sceneCount).map((s,i)=>({scene:i+1,shot:textValue(s?.shot||s?.visual,220)||'Distinct establishing detail of the location',cameraMovement:textValue(s?.cameraMovement,100)||movementOptions[i%movementOptions.length]})) : Array.from({length:sceneChoice.sceneCount},(_,i)=>({scene:i+1,shot:['Opening wide view','Closer architectural or natural detail','Different moving angle through the location','Signature experience or atmosphere','Closing view that supports the call to action'][i%5],cameraMovement:movementOptions[i%movementOptions.length]}));
  const rawTags=Array.isArray(data.hashtags)?data.hashtags:String(data.hashtags||'').split(/[\s,]+/);
  const hashtags=[...new Set(rawTags.slice(0,12).map(v=>'#'+String(v).normalize('NFKC').replace(/[^\p{L}\p{N}_]/gu,'').slice(0,40)).filter(v=>v.length>1))];
  if(!title||!voiceover||!captions||!postCaption||hashtags.length<1)throw new Error('The AI package is missing required content. No video was rendered.');
  return {provider,language,style,duration,title,hook,voiceover,captions,cta,scenePlan,sceneCount:sceneChoice.sceneCount,sceneCountMode:sceneChoice.sceneCountMode,postCaption,hashtags};
}
module.exports = { status, chat, council, createVideoPackage };

[executed on device: DESKTOP-FJBG8PK (75789f18-24ae-46b2-9742-713c64310576)]