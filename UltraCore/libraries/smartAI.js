/**
 * SmartAI — primary multi-provider engine for UltraTech-MD TechAI.
 *
 * Provider order is supplied by TECHAI_PROVIDER_ORDER, followed by any
 * remaining configured providers, then keyless Prexzy and Pollinations.
 * The module also exposes tool-calling, vision, image generation, memory,
 * and provider diagnostics. Secrets are read from the host environment.
 */
import axios from 'axios';

const AGNES_MODEL = process.env.AGNES_MODEL || 'agnes-2.5-flash';

const AI_PROVIDER = process.env.SMARTAI_PROVIDER || 'agnes';
const AI_API_KEY = process.env.AGNES_API_KEY || '';
const AI_URL = 'https://apihub.agnes-ai.com/v1/chat/completions';
const AI_MODELS = [AGNES_MODEL];

const MAX_TURNS  = 12;
// Shorter per-attempt timeout so a slow/stalled provider fails fast and the
// chain moves on to the next one instead of making the user wait.
const TIMEOUT_MS = 12000;

// Vercel AI Gateway key — accept either the classic AI_GATEWAY_API_KEY or the
// VERCEL_AI_GATEWAY_KEY that the Vercel project exposes.
const GATEWAY_KEY = process.env.VERCEL_AI_GATEWAY_KEY || process.env.AI_GATEWAY_API_KEY || '';
let runtimeAIConfig = {};
function configureAI(config = {}) { runtimeAIConfig = { ...runtimeAIConfig, ...config }; }
let lastProviderError = null;
let lastProviderFailures = [];

/* ------------------------------------------------------------------ *
 * Provider registry
 * ------------------------------------------------------------------ */

// OpenAI-compatible providers. Raw completion support preserves TechAI tool calling.
function openAICompatible({ name, url, key, models, id }) {
    async function request(model, messages, options = {}) {
        const payload = {
            model, messages,
            temperature: Number.isFinite(options.temperature) ? options.temperature : 0.8,
            max_tokens: Number(options.maxTokens || options.max_tokens || 700),
        };
        if (Array.isArray(options.tools) && options.tools.length) {
            payload.tools = options.tools;
            payload.tool_choice = options.tool_choice || 'auto';
            payload.parallel_tool_calls = false;
        }
        const { data, status } = await axios.post(url, payload, {
            timeout: TIMEOUT_MS,
            headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json', 'Accept': 'application/json' },
            validateStatus: () => true,
        });
        if (status < 200 || status >= 300) {
            const error = new Error(data?.error?.message || `HTTP ${status}`);
            error.status = status;
            throw error;
        }
        return data;
    }
    return {
        name, id: id || name, key, models, supportsVision: true,
        async call(model, messages) {
            const data = await request(model, messages);
            const txt = data?.choices?.[0]?.message?.content;
            return (txt && String(txt).trim()) || null;
        },
        async callRaw(model, messages, options = {}) { return request(model, messages, options); },
    };
}

function geminiProvider(key, models = ['gemini-2.0-flash', 'gemini-1.5-flash']) {
    async function request(model, messages, options = {}) {
        const system = messages.filter(message => message.role === 'system').map(message => message.content).join('\n');
        const contents = [];
        for (const message of messages.filter(item => item.role !== 'system')) {
            if (message.role === 'tool') {
                contents.push({ role: 'user', parts: [{ functionResponse: {
                    name: message.name || messages.flatMap(item => item.tool_calls || []).find(call => call.id === message.tool_call_id)?.function?.name || 'tool',
                    response: { result: String(message.content || '') },
                } }] });
                continue;
            }
            if (message.role === 'assistant' && Array.isArray(message.tool_calls) && message.tool_calls.length) {
                contents.push({ role: 'model', parts: message.tool_calls.map(call => ({
                    functionCall: {
                        name: call.function?.name,
                        args: (() => { try { return JSON.parse(call.function?.arguments || '{}'); } catch { return {}; } })(),
                    },
                })) });
                continue;
            }
            const content = message.content;
            const parts = typeof content === 'string' ? [{ text: content }] : Array.isArray(content)
                ? content.flatMap(item => {
                    if (item?.type === 'text') return [{ text: String(item.text || '') }];
                    if (item?.type === 'image_url') {
                        const match = String(item.image_url?.url || '').match(/^data:([^;]+);base64,(.+)$/);
                        return match ? [{ inlineData: { mimeType: match[1], data: match[2] } }] : [];
                    }
                    return [];
                }) : [{ text: String(content || '') }];
            contents.push({ role: message.role === 'assistant' ? 'model' : 'user', parts });
        }
        const body = { contents };
        if (system) body.systemInstruction = { parts: [{ text: system }] };
        if (Array.isArray(options.tools) && options.tools.length) {
            body.tools = [{ functionDeclarations: options.tools
                .filter(tool => tool?.type === 'function' && tool.function?.name)
                .map(tool => ({ name: tool.function.name, description: tool.function.description || '',
                    parameters: tool.function.parameters || { type: 'object', properties: {} } })) }];
        }
        const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${key}`;
        const { data, status } = await axios.post(url, body, {
            timeout: TIMEOUT_MS, headers: { 'Content-Type': 'application/json' }, validateStatus: () => true,
        });
        if (status < 200 || status >= 300) {
            const error = new Error(data?.error?.message || `HTTP ${status}`);
            error.status = status;
            throw error;
        }
        const parts = data?.candidates?.[0]?.content?.parts || [];
        const text = parts.filter(part => typeof part.text === 'string').map(part => part.text).join('\n').trim();
        const calls = parts.filter(part => part.functionCall?.name).slice(0, 1).map((part, index) => ({
            id: `gemini-call-${Date.now()}-${index}`, type: 'function',
            function: { name: part.functionCall.name, arguments: JSON.stringify(part.functionCall.args || {}) },
        }));
        return { choices: [{ message: { role: 'assistant', content: text || null, ...(calls.length ? { tool_calls: calls } : {}) },
            finish_reason: calls.length ? 'tool_calls' : 'stop' }] };
    }
    return {
        name: 'gemini', id: 'gemini', key, models, supportsVision: true,
        async call(model, messages) {
            const data = await request(model, messages);
            const text = data?.choices?.[0]?.message?.content;
            return text && String(text).trim() ? String(text).trim() : null;
        },
        async callRaw(model, messages, options = {}) { return request(model, messages, options); },
    };
}

// Prexzy — KEYLESS default text API. It returns { status, response }.
function prexzyProvider() {
    return {
        name: 'prexzy',
        key: 'keyless',
        models: ['prexzy-chat'],
        async call(_model, messages) {
            const latest = [...messages].reverse().find(message => message.role === 'user');
            const query = String(latest?.content || '').trim();
            if (!query) return null;
            const { data, status } = await axios.get('https://prexzyapis.com/ai/ch', {
                params: { q: query },
                timeout: TIMEOUT_MS,
                headers: { Accept: 'application/json' },
                validateStatus: () => true,
            });
            if (status < 200 || status >= 300) {
                const error = new Error(`HTTP ${status}`);
                error.status = status;
                throw error;
            }
            if (data?.status !== true) throw new Error(data?.message || 'Prexzy returned an unsuccessful response');
            const text = data?.response;
            return text && String(text).trim() ? String(text).trim() : null;
        },
    };
}

// Pollinations — KEYLESS final fallback.
function pollinationsProvider() {
    return {
        name: 'pollinations',
        key: 'keyless',
        models: ['openai'],
        async call(_model, messages) {
            const { data, status } = await axios.post('https://text.pollinations.ai/openai', {
                model: 'openai',
                messages,
            }, {
                timeout: TIMEOUT_MS,
                headers: { 'Content-Type': 'application/json' },
                validateStatus: () => true,
            });
            if (status < 200 || status >= 300) {
                const error = new Error(`HTTP ${status}`);
                error.status = status;
                throw error;
            }
            const txt = typeof data === 'string'
                ? data
                : data?.choices?.[0]?.message?.content;
            return (txt && String(txt).trim()) || null;
        },
    };
}

/**
 * Build the ordered provider chain based on the managed CONFIG block and
 * whatever keys are present in the environment. Deduped by provider name.
 */
function buildChain() {
    const chain = [];
    const seen = new Set();
    const add = provider => {
        const id = provider?.id || provider?.name;
        if (provider && !seen.has(id)) { seen.add(id); chain.push(provider); }
    };
    const modelsFor = (name, fallback) => {
        const value = runtimeAIConfig.models?.[name];
        return Array.isArray(value) && value.length ? value : fallback;
    };
    const addOpenAI = (name, url, keys, models) => {
        const list = (Array.isArray(keys) ? keys : [keys]).map(key => String(key || '').trim()).filter(Boolean);
        list.forEach((key, index) => add(openAICompatible({ name, id: `${name}-${index}`, url, key, models })));
    };
    const addGemini = () => {
        const key = runtimeAIConfig.geminiKey || process.env.GEMINI_API_KEY;
        if (!key) return;
        add(geminiProvider(key, modelsFor('gemini', ['gemini-2.0-flash', 'gemini-1.5-flash'])));
    };
    const addNamed = name => {
        if (name === 'groq') {
            addOpenAI('groq', 'https://api.groq.com/openai/v1/chat/completions',
                runtimeAIConfig.groqKeys?.length ? runtimeAIConfig.groqKeys : [process.env.GROQ_API_KEY],
                modelsFor('groq', ['llama-3.3-70b-versatile', 'llama-3.1-8b-instant']));
        } else if (name === 'gemini') addGemini();
        else if (name === 'agnes' && (runtimeAIConfig.agnesKey || AI_API_KEY)) addOpenAI('agnes', AI_URL, [runtimeAIConfig.agnesKey || AI_API_KEY], modelsFor('agnes', AI_MODELS));
        else if (name === 'openai' && process.env.OPENAI_API_KEY) addOpenAI('openai', 'https://api.openai.com/v1/chat/completions', [process.env.OPENAI_API_KEY], modelsFor('openai', ['gpt-4o-mini']));
        else if (name === 'openrouter' && process.env.OPENROUTER_API_KEY) addOpenAI('openrouter', 'https://openrouter.ai/api/v1/chat/completions', [process.env.OPENROUTER_API_KEY], modelsFor('openrouter', ['openrouter/auto', 'openrouter/free']));
        else if (name === 'gateway' && GATEWAY_KEY) addOpenAI('gateway', 'https://ai-gateway.vercel.sh/v1/chat/completions', [GATEWAY_KEY], modelsFor('gateway', ['groq/llama-3.1-8b-instant', 'openai/gpt-4o-mini']));
        else if (name === 'openrouter-neuro' && process.env.OPENROUTER_NEURO_API_KEY) addOpenAI('openrouter-neuro', 'https://openrouter.ai/api/v1/chat/completions', [process.env.OPENROUTER_NEURO_API_KEY], ['meta-llama/llama-3.3-70b-instruct']);
    };
    const preferred = Array.isArray(runtimeAIConfig.providerOrder) ? runtimeAIConfig.providerOrder : [];
    if (preferred.length) preferred.forEach(name => addNamed(String(name).toLowerCase()));
    else if (AI_API_KEY) addNamed(AI_PROVIDER);
    for (const name of ['agnes', 'groq', 'gemini', 'openai', 'openrouter', 'gateway', 'openrouter-neuro']) addNamed(name);
    add(prexzyProvider());
    add(pollinationsProvider());
    return chain;
}

/* ------------------------------------------------------------------ *
 * Conversation memory
 * ------------------------------------------------------------------ */
const memory = new Map();

function _hist(key) { if (!memory.has(key)) memory.set(key, []); return memory.get(key); }
function clearMemory(key) { if (key) memory.delete(key); else memory.clear(); }

// Keep casual chatbot replies short and natural without affecting other AI features.
function compactChatReply(text, { maxChars = 320, maxSentences = 3 } = {}) {
    if (!text) return null;
    let reply = String(text).replace(/\s+/g, ' ').trim();
    if (!reply) return null;

    const sentences = reply.match(/[^.!?]+[.!?]+(?:["'”’)]*)|[^.!?]+$/g) || [reply];
    if (sentences.length > maxSentences) {
        reply = sentences.slice(0, maxSentences).join(' ').trim();
    }
    if (reply.length > maxChars) {
        const short = reply.slice(0, maxChars - 1).replace(/\s+\S*$/, '').trim();
        reply = short ? `${short}…` : `${reply.slice(0, maxChars - 1)}…`;
    }
    return reply;
}

function pushTurn(key, role, text) {
    if (!key || !text) return;
    const h = _hist(key);
    h.push({ role, content: String(text).slice(0, 1500) });
    while (h.length > MAX_TURNS * 2) h.shift();
}

/* ------------------------------------------------------------------ *
 * Public API
 * ------------------------------------------------------------------ */

/**
 * Ask the AI. Walks the provider chain and every model within a provider
 * until one returns a usable reply. Returns a string, or null if the whole
 * chain failed.
 */
async function ask({ key, system = '', user, remember = true, compact = false }) {
    if (!user || !String(user).trim()) return null;
    lastProviderError = null;
    lastProviderFailures = [];
    const userText = String(user).trim();

    const history = key ? _hist(key).slice() : [];
    const messages = [];
    if (system) messages.push({ role: 'system', content: system });
    for (const t of history) messages.push({ role: t.role, content: t.content });
    messages.push({ role: 'user', content: userText });

    let reply = null;
    const chain = buildChain();

    outer:
    for (const provider of chain) {
        for (const model of provider.models) {
            try {
                reply = await provider.call(model, messages);
                if (reply) break outer;
            } catch (e) {
                const failure = {
                    provider: provider.name,
                    model,
                    status: Number.isInteger(e.status) ? e.status : undefined,
                    code: e.code || undefined,
                    message: String(e.message || e),
                };
                lastProviderFailures.push(failure);
                if (!lastProviderError || provider.name === AI_PROVIDER) lastProviderError = failure;
                console.error('[AI]', provider.name, model, e.message);
            }
        }
    }

    if (reply && compact) reply = compactChatReply(reply);

    if (reply && remember && key) {
        pushTurn(key, 'user', userText);
        pushTurn(key, 'assistant', reply);
    }
    return reply;
}

/**
 * Ask configured vision-capable providers about one or more image data URLs.
 * Text-only keyless providers are skipped because they cannot inspect media.
 */
async function askMultimodal({ key, system = '', user, media = [], remember = true, compact = false }) {
    if (!user || !String(user).trim() || !Array.isArray(media) || !media.length) return null;
    lastProviderError = null;
    lastProviderFailures = [];
    const userText = String(user).trim();
    const history = key ? _hist(key).slice() : [];
    const messages = [];
    if (system) messages.push({ role: 'system', content: system });
    for (const t of history) messages.push({ role: t.role, content: t.content });
    messages.push({
        role: 'user',
        content: [
            { type: 'text', text: userText },
            ...media.map(item => ({ type: 'image_url', image_url: { url: item } })),
        ],
    });

    let reply = null;
    outer:
    for (const provider of buildChain()) {
        if (!provider.supportsVision) continue;
        for (const model of provider.models) {
            try {
                reply = await provider.call(model, messages);
                if (reply) break outer;
            } catch (e) {
                const failure = { provider: provider.name, model, status: Number.isInteger(e.status) ? e.status : undefined, code: e.code || undefined, message: String(e.message || e) };
                lastProviderFailures.push(failure);
                if (!lastProviderError || provider.name === AI_PROVIDER) lastProviderError = failure;
                console.error('[AI:vision]', provider.name, model, e.message);
            }
        }
    }
    if (reply && compact) reply = compactChatReply(reply);
    if (reply && remember && key) {
        pushTurn(key, 'user', userText);
        pushTurn(key, 'assistant', reply);
    }
    return reply;
}


/** OpenAI-compatible completion facade for TechAI, including function calling. */
async function chatCompletion({ messages = [], tools = [], maxTokens = 700, temperature = 0.4, model } = {}) {
    lastProviderError = null;
    lastProviderFailures = [];
    const wantsTools = Array.isArray(tools) && tools.length > 0;
    const hasImage = messages.some(message => Array.isArray(message.content) &&
        message.content.some(item => item?.type === 'image_url'));
    for (const provider of buildChain()) {
        if (hasImage && !provider.supportsVision) continue;
        if (wantsTools && typeof provider.callRaw !== 'function') continue;
        let models = provider.models || [];
        if (model && model !== 'openai/gpt-oss-120b') {
            if (provider.name === 'groq') models = [runtimeAIConfig.visionModels?.groq || model];
            else if (provider.name === 'gemini') models = [runtimeAIConfig.visionModels?.gemini || model];
        }
        for (const selectedModel of models) {
            try {
                let data;
                if (provider.callRaw) data = await provider.callRaw(selectedModel, messages, {
                    tools: wantsTools ? tools : undefined, maxTokens, temperature,
                });
                else {
                    const reply = await provider.call(selectedModel, messages);
                    data = reply ? { choices: [{ message: { role: 'assistant', content: reply }, finish_reason: 'stop' }] } : null;
                }
                const choice = data?.choices?.[0];
                if (choice?.message?.content || choice?.message?.tool_calls?.length) {
                    return { ok: true, status: 200, data, provider: provider.name, failures: lastProviderFailures.slice() };
                }
                throw new Error('Provider returned an empty response');
            } catch (error) {
                const failure = { provider: provider.name, model: selectedModel,
                    status: Number.isInteger(error.status) ? error.status : undefined,
                    code: error.code || undefined, message: String(error.message || error) };
                lastProviderFailures.push(failure);
                if (!lastProviderError) lastProviderError = failure;
                console.error('[SmartAI:completion]', provider.name, selectedModel, error.message);
            }
        }
    }
    const last = lastProviderFailures[lastProviderFailures.length - 1];
    return { ok: false, status: last?.status || 503,
        error: { code: 'ALL_PROVIDERS_UNAVAILABLE', message: last?.message || 'No compatible AI provider is available.' },
        provider: last?.provider || 'SmartAI', failures: lastProviderFailures.map(item => ({ ...item })) };
}

/** Generate a detailed text-to-image result through Agnes Image 2.5 Flash. */
async function generateImage(prompt, { width = 1024, height = 1024, size, ratio } = {}) {
    if (!prompt || !String(prompt).trim()) return null;
    const apiKey = getAgnesApiKey();
    if (!apiKey) return null;
    const w = Math.max(1, Number(width) || 1024);
    const h = Math.max(1, Number(height) || 1024);
    const aspect = w / h;
    const outputRatio = ratio || (aspect > 1.7 ? '16:9' : aspect > 1.25 ? '3:2' : aspect > 1.05 ? '4:3' : aspect < 0.65 ? '9:16' : aspect < 0.85 ? '3:4' : '1:1');
    const outputSize = size || (Math.max(w, h) >= 1600 ? '2K' : '1K');
    try {
        const res = await axios.post('https://apihub.agnes-ai.com/v1/images/generations', {
            model: 'agnes-image-2.5-flash',
            prompt: String(prompt).trim(),
            size: outputSize,
            ratio: outputRatio,
            return_base64: true,
        }, {
            headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
            timeout: 240000,
            validateStatus: () => true,
        });
        if (res.status < 200 || res.status >= 300) {
            console.error('[AI:image] Agnes returned HTTP', res.status);
            return null;
        }
        const payload = res.data || {};
        const item = payload.data?.[0] || payload.images?.[0] || payload.result?.[0] || payload.result || payload;
        const itemText = typeof item === 'string' ? item : '';
        const encoded = item?.b64_json || item?.base64 || item?.image_base64 || payload.b64_json || payload.base64 ||
            (itemText && !/^https?:\/\//i.test(itemText) ? itemText : null);
        let buf = null;
        if (typeof encoded === 'string') {
            buf = Buffer.from(encoded.replace(/^data:[^;]+;base64,/i, ''), 'base64');
        } else {
            const imageUrl = (itemText && /^https?:\/\//i.test(itemText) ? itemText : null) || item?.url || item?.image_url || payload.url || payload.image_url;
            if (typeof imageUrl === 'string' && /^https?:\/\//i.test(imageUrl)) {
                const imageRes = await axios.get(imageUrl, { responseType: 'arraybuffer', timeout: 60000 });
                buf = Buffer.from(imageRes.data);
            }
        }
        if (!buf || buf.length < 1024) return null;
        return buf;
    } catch (e) {
        console.error('[AI:image] Agnes image request failed:', e.response?.status || e.message);
        return null;
    }
}

// Internal-only accessor: returns the existing Agnes credential without logging it.
function getAgnesApiKey() {
    return String(runtimeAIConfig.agnesKey || process.env.AGNES_API_KEY || '').trim();
}

function getLastAIError() {
    return lastProviderError ? { ...lastProviderError } : null;
}

function getAIStatus() {
    const providers = buildChain();
    return {
        primary: providers[0]?.name || AI_PROVIDER,
        configured: providers.some(provider => provider.key && provider.key !== 'keyless'),
        model: providers[0]?.models?.[0] || AI_MODELS[0],
        chain: providers.map(provider => provider.name),
        lastError: getLastAIError(),
        failures: lastProviderFailures.map(failure => ({ ...failure })),
    };
}

function getProviderInfo() {
    const chain = buildChain();
    return {
        provider: chain[0]?.name || AI_PROVIDER,
        key: chain.some(provider => provider.key && provider.key !== 'keyless') ? 'configured' : '',
        url: chain[0]?.name === 'agnes' ? AI_URL : '',
        models: chain[0]?.models || AI_MODELS,
        chain: chain.map(p => p.name),
    };
}

export { configureAI, chatCompletion, ask, askMultimodal, generateImage, getAgnesApiKey, pushTurn, clearMemory, compactChatReply, getProviderInfo, getLastAIError, getAIStatus };