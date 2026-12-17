export const tasks=['Chat','Extraction','Summarisation','Code','RAG','Agents'];
export const sources={
OpenAI:'https://developers.openai.com/api/docs/pricing',
Anthropic:'https://platform.claude.com/docs/en/about-claude/pricing',
Google:'https://ai.google.dev/gemini-api/docs/pricing',
Mistral:'https://docs.mistral.ai/inference/pricing',
DeepSeek:'https://api-docs.deepseek.com/quick_start/pricing/',
Groq:'https://console.groq.com/docs/models'
};
export const catalog=[
['OpenAI','GPT-6.3 Astra',8,40,'333333',.4,.5,10],
['OpenAI','GPT-6.2 Sol',2,10,'233333',.1,.5,2.5],
['OpenAI','GPT-6.1 Terra',1,5,'222222',.05,.5,1.25],
['OpenAI','GPT-6 Luna',.1,.5,'121111',.01,.5,.125],
['Anthropic','Claude Fable 5.2',8,40,'333333',.2,null,10],
['Anthropic','Claude Opus 5.5',4,20,'333333',.2,null,5],
['Anthropic','Claude Sonnet 5.5',2,10,'233232',.1,null,2.5],
['Anthropic','Claude Haiku 5.5',.1,.5,'121111',.01,null,.125],
['Google','Gemini 4 Carbon',4,20,'333333',.2,.5],
['Google','Gemini 4 Neon',3,15,'233232',.15,.5],
['Mistral','Mistral Large 4',.7,2.1,'222222',.07],
['Mistral','Mistral Small 4',.15,.6,'122111'],
['Mistral','Ministral 3 3B',.1,.1,'111111'],
['DeepSeek','DeepSeek V4 Pro',1.32,3.96,'222322',.044],
['DeepSeek','DeepSeek Flash',.3,1.2,'122111',.006],
['Groq','Qwen3.8 27B',.8,4,'222222'],
['Groq','GPT OSS 120B',.33,.71,'222222'],
['Groq','GPT OSS 20B',.17,.36,'111111']
].map(([provider,id,input,output,levels,cached,batch,write])=>({provider,id,input,output,cached,batch,write,minimum:4096,tiers:Object.fromEntries(tasks.map((t,i)=>[t,+levels[i]]))}));
