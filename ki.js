/* Claude direkt aus dem Browser, mit dem eigenen API-Schlüssel des Besitzers. build.mjs packt das SDK dazu. */
import Anthropic from '@anthropic-ai/sdk';
const MODEL = 'claude-opus-5-6';
/* US-Dollar je Million Token, dazu je Websuche. Nur für die Anzeige, abgerechnet wird bei Anthropic */
const PRICE = {in: 4, out: 20, read: 0.2, write: 5, search: 0.01};
const client = key => new Anthropic({apiKey: key, dangerouslyAllowBrowser: true, maxRetries: 4});

/* Fehler in die Kennungen übersetzen, die die Seite schon kennt */
const code = e => {
  if (e?.code && !(e instanceof Anthropic.APIError)) return e;
  if (e instanceof Anthropic.APIUserAbortError) return {code: 'cancelled'};
  if (e instanceof Anthropic.AuthenticationError || e instanceof Anthropic.PermissionDeniedError) return {code: 'not_granted'};
  if (e instanceof Anthropic.RateLimitError) return {code: 'rate_limited'};
  if (e?.status === 402 || /credit balance|billing|usage limit|spend limit/i.test(e?.message || '')) return {code: 'sampling_disabled'};
  if (e instanceof Anthropic.BadRequestError && /image/i.test(e.message)) return {code: 'image_rejected'};
  return {code: 'upstream_error'};
};
export const check = key => client(key).models.retrieve(MODEL).then(() => null, code);

/* Das längste vollständige JSON im Text, auch wenn Claude Sätze davor oder danach schreibt */
export const parse = text => {
  let best = null, len = 0;
  for (let i = 0; i < text.length; i++) {
    if (text[i] !== '{' && text[i] !== '[') continue;
    let depth = 0, str = false, k = i;
    for (; k < text.length; k++) {
      const c = text[k];
      if (str) {if (c === '\\') k++; else if (c === '"') str = false} else if (c === '"') str = true;
      else if (c === '{' || c === '[') depth++;
      else if ((c === '}' || c === ']') && !--depth) break;
    }
    if (k >= text.length) continue;
    try {const v = JSON.parse(text.slice(i, k + 1)); if (k + 1 - i > len) {best = v; len = k + 1 - i} i = k} catch {}
  }
  if (!len) throw {code: 'invalid_json', text};
  return best;
};
const b64 = b => new Promise((ok, no) => {const r = new FileReader(); r.onload = () => ok(r.result.slice(r.result.indexOf(',') + 1)); r.onerror = () => no({code: 'image_rejected'}); r.readAsDataURL(b)});

export const connect = (key, spent) => {
  const api = client(key);
  return {
    limits: async () => ({images: {maxCount: 8}, webSearch: true}),
    json: async (prompt, {images = [], webSearch, signal} = {}) => {
      try {
        const content = [];
        for (const b of images) content.push({type: 'image', source: {type: 'base64', media_type: b.type || 'image/jpeg', data: await b64(b)}});
        content.push({type: 'text', text: prompt});
        const messages = [{role: 'user', content}];
        let text = '', container;
        for (let n = 0; n < 6; n++) {
          const m = await api.messages.stream({
            model: MODEL, max_tokens: 32000, output_config: {effort: 'medium'}, messages,
            ...(webSearch ? {tools: [{type: 'web_search_20260318', name: 'web_search', max_uses: 8, user_location: {type: 'approximate', country: 'DE', timezone: 'Europe/Berlin'}}]} : {}),
            ...(container ? {container} : {}),
          }, {signal}).finalMessage();
          const u = m.usage || {};
          spent(((u.input_tokens || 0) * PRICE.in + (u.output_tokens || 0) * PRICE.out + (u.cache_read_input_tokens || 0) * PRICE.read + (u.cache_creation_input_tokens || 0) * PRICE.write) / 1e6 + (u.server_tool_use?.web_search_requests || 0) * PRICE.search);
          if (m.stop_reason === 'refusal') throw {code: 'refused'};
          text += m.content.filter(b => b.type === 'text').map(b => b.text).join('');
          if (m.stop_reason !== 'pause_turn') break;
          /* Lange Websuche: unverändert zurückgeben, dann geht sie dort weiter */
          messages.push({role: 'assistant', content: m.content});
          container = m.container?.id || container;
        }
        if (!text.trim()) throw {code: 'empty_completion'};
        return parse(text);
      } catch (e) {throw signal?.aborted ? {code: 'cancelled'} : code(e)}
    },
  };
};
