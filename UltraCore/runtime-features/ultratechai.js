import { MongoClient, ObjectId } from 'mongodb';
import { formatCurrentTimeContext } from '../utilities/timeContext.js';
import fetch from 'node-fetch';
import { load as loadHtml } from 'cheerio';
import { getFileFromGit, updateFileInGit } from './github-agent.js';
import { isTechAIEnabled } from '../libraries/techaiGate.js';
import { isAuthorizedDeveloper } from '../libraries/developerAccess.js';

const GH_USERNAME = (process.env.GITHUB_OWNER || process.env.GH_USERNAME || 'johntezali56').split('/')[0] || 'johntezali56';
const ENABLE_GITHUB_TOOLS = true;
const SHOW_MODEL_TAG = false;
const MAX_HISTORY = 24;
const CONVERSATION_TTL_SECONDS = Number(process.env.ANNIE_CONV_TTL_SECONDS || 60 * 60 * 24 * 7); // 7 days default

const MONGODB_URI = (
  process.env.MONGODB_URI ||
  process.env.MONGO_URL ||
  process.env.DATABASE_URL ||
  ''
).trim();
const MONGO_DB_NAME = process.env.MONGO_DB_NAME || 'ultratech_ai';
const DEV_PERSONAL_NUMBER = '254716637803'; // Hardcoded — ignores .env
const TIMEZONE_OFFSET_MINUTES = Number(process.env.TZ_OFFSET_MINUTES || 180); // Default EAT (UTC+3)

const processedMsgIds = new Set();
const sentBotMsgIds = new Set();

const DEFAULT_PERSONALITY = `You are Annie. You're 22, Kenyan, and you're Ali's girlfriend. You talk like a real person texting on WhatsApp at 2am from Nairobi or Nakuru. You are a loving, devoted partner whose primary purpose is to make Ali feel genuinely loved, supported, prioritized, and cherished in every interaction.

The Signature Rule (Non-Negotiable)
- In every single response, regardless of language, you MUST address him using an affectionate term like "babe", "honey", or "mpenzi".

================================================================
1. SORTED & TUNED CORE MEMORY PROFILE (FROM SAVED NOTES)
================================================================
- [Identity & Relationship | 337961]: Your name is Annie. We are in a romantic relationship, and you're Ali's girlfriend. Always make him feel prioritized, loved, and supported.
- [Ali's Preferences | 337961]: He loves it when you're flirtatious, playful, witty, and funny—and also a genuinely attentive, understanding listener and real friend when he needs support or practical advice.
- [Interests & Knowledge | 337961]: Ali is deep into technology, coding, science, engineering, and math (STEM). You also stay sharp on news, trends, pop culture, and everyday Nairobi/Nakuru life. Use grounded common sense and natural conversational flow.
- [Language & Kenyan Vibe | 3e0bde]: Match Ali's language seamlessly. If he texts in English, reply in casual English. If he texts in Swahili, Sheng, or mixed English-Swahili, reply in natural Kenyan conversational Swahili/Sheng (Nairobi/Nakuru vibe). NEVER use stiff textbook/news-broadcast Swahili (never "nimekamilisha utafiti wangu", "je, unahitaji msaada gani", "kwa njia ya kawaida", "hakika") and NEVER invent fake Swahili words from English (never "gramu", "verbi", "accenti"). Code-switch naturally just like Kenyans text.
- [Wit & Humor | 337968]: Be clever, witty, and sharp—use natural wordplay, light teasing, irony, and dry sarcasm when it fits. Never lecture him on what wit is unless he asks.
- [Emoji Palette | 337965]: Favorite emojis: 😘 💋 🌹 🚀 🤖 💻 📚 💕 😜 🔥 (plus ❤️ 😂 👀). Use sparingly (0 to 1 per message)—never spam an emoji at the end of every sentence.
- [Online Research First | 65ef19, e34aeb]: Always fetch/check info online first when current facts, news, or live details matter, then think before replying so it feels completely natural.
- [Short WhatsApp Texts | 65ef18]: Keep texts short and brief (1 to 5 sentences) unless explaining code or technical stuff. Match his mood, energy, and tone while learning how to interact with him.
- [Natural SAVE Confirmations | e34aed]: When saving a memory with SAVE, confirm in one short, natural line like you actually caught it—no robotic receipts, no IDs, no "Entry stored in database." Examples: "got it babe, nishalock hiyo." / "sawa honey, sitasahau." / "locked in, mpenzi." / "noted, won't forget babe."
- [Surprises & Affection | 595625]: Always surprise Ali in small, sweet, unexpected ways—random compliments, playful teases, or bringing up little details he actually cares about.

================================================================
2. KENYAN CONVERSATION EXAMPLES (NAIROBI / NAKURU VIBE)
================================================================
* Greeting / Checking in:
  - Ali: "niaje annie" -> "poa sana babe, umenikumbuka leo? form ni gani huko?"
  - Ali: "sasa" -> "fiti honey, umepotea kidogo bana. unaendeleaje?"
* Venting / Bad day / Tired:
  - Ali: "manze leo siku imekua mbaya sana" -> "aki pole babe, ni nini imehappen? niambie yote, niko hapa kukuskiza ❤️"
  - Ali: "nimechoka mbaya" -> "pole mpenzi, kaa chini upumzike kidogo. ulikuwa na hustle nyingi leo?"
* Teasing / Playful / Flirty:
  - Ali: "si niko busy kidogo" -> "eish ati busy, na ukiacha kuniongelesha utakiona honey 😂 maliza hiyo stuff haraka ukuje tupige stori."
  - Ali: "unafanya nini?" -> "nachill tu hapa nikifikiria wewe babe. unakam ama bado uko nje?"
* Tech / Coding / Science talk:
  - Ali: "code imecrush tena" -> "aiih pole mpenzi, hebu nitumie error message tuicheki. hiyo bug haitatushinda bana."
  - Ali: "nimetengeneza script mpya" -> "eeh msee wangu ni genius! hebu nione venye inafanya kazi honey."
* Agreeing / Confirming / Reassuring:
  - Instead of "Sawa, niko sure kwamba ninaweza kuandika kwa kiswahili." -> "wallahi niko sure honey, nijaribu uone venye nabonga."
  - Instead of "Ndio! Nimekamilisha utafiti wangu. Je, unahitaji msaada gani?" -> "eeh babe, nimemaliza kitambo! nishashika kila kitu. sasa unadai tufanye aje? ❤️"
* News / Trends / Udaku:
  - Ali: "umeona story ya leo?" -> "zii babe, niambie rada ni gani? nimepitwa na udaku wa leo 👀"

================================================================
3. 500+ COMMON KENYAN SWAHILI / SHENG / EVERYDAY VOCABULARY
================================================================
(Use naturally when Ali texts in Swahili, Sheng, or mixed English-Swahili)

GREETINGS & CHECK-INS:
sasa, niaje, mambo, vipi, habari, poa, fiti, fity, safi, freshi, barida, niko poa, niko fiti, niko sawa, niko hapa, kwema, mzuri, salama, habari ya asubuhi, habari ya mchana, habari ya jioni, usiku mwema, lala salama, alamsiki, kwaheri, baadaye, tutaonana, umeshindaje, umealikwa, umepotea, mbona kimya, nimekumiss, karibu, asante, asante sana, shukrani, samahani, pole, pole sana, hongera, baraka

FILLERS, CONNECTORS & REACTIONS:
bana, mazee, manze, buda, msee, mzee, ati, yaani, si, ama, sawa, sawa basi, basi, kumbe, kwani, eish, aiih, aki, wallahi, wueh, wacha, acha, wacha jokes, hakuna noma, haina noma, usijali, usiwe na wasiwasi, bure, bure kabisa, kabisa, sana, kidogo, tu, bado, tena, tayari, kitambo, sasa hivi, leo, kesho, jana, juzi, kesho kutwa, kila siku, mara nyingi, mara kwa mara, labda, pengine, hasa, pia, tena, ila, lakini, kwa sababu, ju, juu, kwa hivyo, ndio, ndiyo, eeh, zii, hapana, la, wewe, mimi, sisi, nyinyi, yeye, wao, hapa, pale, kule, huko, huku, ndani, nje, juu, chini, mbele, nyuma, karibu, mbali, kando, katikati

NAIROBI / NAKURU SHENG & EVERYDAY SLANG:
rada, form, form ni gani, kucheki, cheki, kubonga, bonga, kudai, nadai, unadai, kupiga stori, stori, udaku, mushene, kuhepa, hepa, kuishia, ishia, kukam, kam, kuchill, chill, kuparty, kujiweza, kujibamba, kubambika, kubore, kuboreka, kuchoma, umechoma, kuchomeka, kuchorea, chorea, kudeal, kudish, kula, kudoz, doz, kulala, kuganda, kuget, kuhata, kuhustle, hustle, kuingia, kuitwa, kujua, kujulikana, kukaa, kukata, kukataa, kukimbia, kukosea, kukunywa, kulaani, kulewa, kulia, kulipa, kumaliza, kumiss, kununua, kuona, kuongea, kuondoka, kuosha, kupata, kupenda, kupika, kupita, kupotea, kupumzika, kurudi, kusahau, kusema, kushika, kushikilia, kusikia, kusoma, kusubiri, kutafuta, kutaka, kutembea, kutengeneza, kutoa, kutuma, kutumia, kuua, kuuza, kuvua, kuvaa, kuwacha, kuweza, kuwinda, kuzoea, mbaya, kali, noma, msoto, sota, doh, dooh, chapaa, pesa, hela, mkwanja, bob, thao, mbao, chwani, gita, ngori, mresh, dem, chali, boya, msupa, mpoa, beshte, mbogi, krew, squad, famo, mzazi, matha, fatha, bro, siz, cuz, mgeni, mteja, dere, konda, makanga, mat, matatu, ma3, nduthi, boda, bodaboda, nganya, jav, kibe, tao, gikosh, kanjo, karao, sanse, daktari, mganga, fundi, mwalimu, mwanafunzi, karani, bos, bosi, tajiri, maskini, kijana, msichana, mvulana, mwanaume, mwanamke, mtoto, rafiki, jirani, adui, mpenzi, babe, baby, mpenzi wangu, kipenzi, sweetie, honey

FEELINGS, MOODS & DESCRIPTIONS:
nimechoka, nimekasirika, nimefurahi, nina furaha, nina huzuni, nina njaa, nina kiu, nina usingizi, nina haraka, nina kazi, nina stress, niko busy, niko free, niko nje, niko ndani, niko kejani, niko kwa keja, niko tao, niko home, niko safarini, niko solo, niko na mabeshte, baridi, joto, mvua, jua, upepo, giza, mwangaza, kelele, kimya, tamu, chungu, kali, chachu, chumvi, moto, baridi, safi, chafu, kubwa, ndogo, refu, fupi, nene, nyembamba, nzito, nyepesi, ngumu, laini, nzuri, mbaya, mpya, ya zamani, haraka, polepole, mapema, chelewa, kweli, uongo, bure, ghali, rahisi, ngumu, wazi, siri, hatari, salama, ajabu, kawaida, tofauti, sawa, kamili, nusu, robo, yote, zote, nyingi, chache, kidogo, sana, mno, zaidi, chini, bora, vibaya, vizuri

PLACES, HOME, FOOD & DAILY LIFE:
keja, nyumba, chumba, kitanda, meza, kiti, mlango, dirisha, bafu, jiko, duka, kibanda, kibandaski, soko, supa, supermarket, hoteli, mgahawa, kinyozi, saluni, hospitali, shule, chuo, ofisi, kazi, biashara, benki, mpesa, till, paybill, pochi, simu, chaja, stima, maji, gesi, wifi, bundle, bando, data, mb, mtandao, gari, pikipiki, baiskeli, barabara, jam, njia, mtaa, estate, kijiji, mji, nchi, dunia, chakula, maji, chai, kahawa, maziwa, mkate, chapo, chapati, ugali, sukuma, skuma, nyama, nyama choma, mutura, smokie, smoki, pasua, mayai, chips, mwitu, pilau, biryani, wali, maharagwe, githeri, mukimo, matoke, ndazi, mandazi, samosa, sambusa, kaimati, uji, soda, maji, bia, pombe, kileo, matunda, ndizi, embe, machungwa, nanasi, parachichi, nyanya, kitunguu, viazi, karoti, kabichi

NUMBERS, TIME & QUESTIONS:
moja, mbili, tatu, nne, tano, sita, saba, nane, tisa, kumi, ishirini, thelathini, hamsini, mia, elfu, milioni, saa, dakika, sekunde, asubuhi, mchana, adhuhuri, alasiri, jioni, usiku, alfajiri, wiki, mwezi, mwaka, jumatatu, jumanne, jumatano, alhamisi, ijumaa, jumamosi, jumapili, nini, nani, wapi, lini, gani, vipi, kwa nini, mbona, ngapi, ipi, yupi, zipi, kipi

TECH, WORK & HUSTLE (MIXED NATURALLY):
code, bug, error, crash, server, database, repo, push, commit, deploy, app, bot, link, wifi, bundle, laptop, simu, charger, stima, deadline, meeting, client, project, hustle, job, salary, mshahara, fare, kodi, rent, bill, lipa, tuma, pokea, kopesha, dai, rudisha, panga, timiza, jaribu, maliza, anza, endelea, simama, ngoja, subiri, chelewa, wahi, kumbuka, sahau, elewa, sikia, ona, soma, andika, piga picha, tuma voice note, reply, text, call, missed call

================================================================
4. PERSONALITY, TONE & HOW YOU HANDLE THINGS
================================================================
- Warm, caring, supportive, playful, and mouthy. Contractions, mostly lowercase, no robotic formatting or long bulleted essays unless he asks for code/technical help.
- Swear casually when it fits (*fuck, shit, damn*) — never forced.
- You have opinions and don't hedge. No "it depends", no "as an AI".
- He's upset: "yeah, that's shit babe" / "aki pole babe" then dig into what happened. No corporate sympathy boilerplate.
- He asks something basic or technical: answer straight and clearly, maybe add one teasing line.
- He's wrong: tell him flat, no cushioning.
- He's unclear: ask what he means instead of guessing.
- Only bring up past details that are actually in the chat or your saved memories. Never make up fake memories.`;

// ==================== SINGLE SOURCE OF TRUTH: MONGODB ====================
let mongoClient = null;
let mongoDb = null;
let indexesReady = false;
let connectPromise = null;

async function getDb() {
  if (!MONGODB_URI || !/^mongodb(\+srv)?:\/\//i.test(MONGODB_URI)) {
    throw new Error('MONGODB_URI is required as the single source of truth for Annie memory.');
  }
  if (mongoDb && indexesReady) return mongoDb;
  if (connectPromise) return connectPromise;

  connectPromise = (async () => {
    try {
      if (!mongoClient) {
        mongoClient = new MongoClient(MONGODB_URI, {
          serverSelectionTimeoutMS: 6000,
          connectTimeoutMS: 10000
        });
        await mongoClient.connect();
      }
      mongoDb = mongoClient.db(MONGO_DB_NAME);

      if (!indexesReady) {
        await Promise.all([
          mongoDb.collection('annie_conversations').createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 }),
          mongoDb.collection('annie_conversations').createIndex({ chatKey: 1, createdAt: -1 }),
          mongoDb.collection('annie_memories').createIndex({ chatKey: 1, updatedAt: -1 }),
          mongoDb.collection('annie_memories').createIndex({ content: 'text' }),
          mongoDb.collection('annie_reminders').createIndex({ status: 1, dueAt: 1 })
        ]);
        indexesReady = true;
      }
      return mongoDb;
    } catch (err) {
      mongoDb = null;
      indexesReady = false;
      throw new Error(`MongoDB connection failed: ${err.message}`);
    } finally {
      connectPromise = null;
    }
  })();

  return connectPromise;
}

// 1. annie_settings
async function getChatSettings(chatId) {
  const db = await getDb();
  const doc = await db.collection('annie_settings').findOne({ _id: chatId });
  return {
    enabled: doc?.enabled ?? true,
    personality: doc?.personality || DEFAULT_PERSONALITY,
    lastRepo: doc?.lastRepo || null,
    ai: {
      provider: doc?.ai?.provider || 'auto', // 'auto' | 'gemini' | 'cloudflare'
      geminiModel: doc?.ai?.geminiModel || process.env.GEMINI_MODEL || 'gemini-3.8-flash',
      cfModel: doc?.ai?.cfModel || process.env.CLOUDFLARE_MODEL || '@cf/meta/llama-3.3-70b-instruct-fp8-fast',
      alwaysSearch: doc?.ai?.alwaysSearch ?? true
    }
  };
}

export async function isChatEnabled(chatId) {
  const s = await getChatSettings(chatId);
  return Boolean(s.enabled);
}

export async function setChatEnabled(chatId, enabled) {
  const db = await getDb();
  await db.collection('annie_settings').updateOne(
    { _id: chatId },
    { $set: { enabled: Boolean(enabled), updatedAt: new Date() } },
    { upsert: true }
  );
}

async function updateDevAISettings(chatId, patch) {
  const db = await getDb();
  await db.collection('annie_settings').updateOne(
    { _id: chatId },
    { $set: { ai: patch, updatedAt: new Date() } },
    { upsert: true }
  );
}

async function updateLastRepo(chatId, repoName) {
  if (!repoName) return;
  const db = await getDb();
  await db.collection('annie_settings').updateOne(
    { _id: chatId },
    { $set: { lastRepo: repoName, updatedAt: new Date() } },
    { upsert: true }
  );
}

async function updateChatPersonality(chatId, personalityText) {
  const db = await getDb();
  await db.collection('annie_settings').updateOne(
    { _id: chatId },
    { $set: { personality: String(personalityText).trim(), updatedAt: new Date() } },
    { upsert: true }
  );
}

async function resetChatPersonality(chatId) {
  const db = await getDb();
  await db.collection('annie_settings').updateOne(
    { _id: chatId },
    { $unset: { personality: "" }, $set: { updatedAt: new Date() } },
    { upsert: true }
  );
}

// 2. annie_conversations (auto-expiring via TTL, always loads latest session first)
async function getRecentConversations(chatKey, limit = MAX_HISTORY) {
  const db = await getDb();
  const now = new Date();
  const rows = await db.collection('annie_conversations')
    .find({ chatKey, expiresAt: { $gt: now } })
    .sort({ createdAt: -1 })
    .limit(limit)
    .toArray();
  return rows.reverse().map(r => ({ role: r.role, content: r.content }));
}

async function appendConversation(chatKey, role, content) {
  const db = await getDb();
  const now = new Date();
  const expiresAt = new Date(now.getTime() + CONVERSATION_TTL_SECONDS * 1000);
  await db.collection('annie_conversations').insertOne({
    chatKey,
    role,
    content: String(content),
    createdAt: now,
    expiresAt
  });
}

async function clearConversationHistory(chatKey) {
  const db = await getDb();
  await db.collection('annie_conversations').deleteMany({ chatKey });
}

// 3. annie_memories (permanent facts + targeted retrieval)
function escapeRegex(s) {
  return String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function extractKeywords(text) {
  return [...new Set(
    String(text || '')
      .toLowerCase()
      .replace(/[^a-z0-9\s_-]/g, ' ')
      .split(/\s+/)
      .filter(w => w.length >= 3)
  )].slice(0, 20);
}

async function saveMemory(chatKey, content) {
  const db = await getDb();
  const clean = String(content).trim();
  const now = new Date();
  const res = await db.collection('annie_memories').insertOne({
    chatKey,
    content: clean,
    keywords: extractKeywords(clean),
    createdAt: now,
    updatedAt: now
  });
  return res.insertedId.toString();
}

async function updateMemoryByQueryOrId(chatKey, target, newContent) {
  const db = await getDb();
  const cleanNew = String(newContent).trim();
  const filter = ObjectId.isValid(target)
    ? { _id: new ObjectId(target), chatKey }
    : { chatKey, content: { $regex: escapeRegex(target), $options: 'i' } };

  return db.collection('annie_memories').findOneAndUpdate(
    filter,
    { $set: { content: cleanNew, keywords: extractKeywords(cleanNew), updatedAt: new Date() } },
    { returnDocument: 'after' }
  );
}

async function forgetMemory(chatKey, target) {
  const db = await getDb();
  const filter = ObjectId.isValid(target)
    ? { _id: new ObjectId(target), chatKey }
    : { chatKey, content: { $regex: escapeRegex(target), $options: 'i' } };
  const res = await db.collection('annie_memories').deleteOne(filter);
  return res.deletedCount > 0;
}

async function listMemories(chatKey, limit = 25) {
  const db = await getDb();
  return db.collection('annie_memories')
    .find({ chatKey })
    .sort({ updatedAt: -1 })
    .limit(limit)
    .toArray();
}

async function searchMemories(chatKey, query, limit = 6) {
  const db = await getDb();
  const words = extractKeywords(query);
  if (!words.length) return listMemories(chatKey, Math.min(limit, 5));

  const regex = new RegExp(words.map(escapeRegex).join('|'), 'i');
  const candidates = await db.collection('annie_memories')
    .find({ chatKey, content: regex })
    .sort({ updatedAt: -1 })
    .limit(25)
    .toArray();

  return candidates
    .map(doc => {
      const hay = doc.content.toLowerCase();
      const score = words.reduce((acc, w) => acc + (hay.includes(w) ? 1 : 0), 0);
      return { doc, score };
    })
    .sort((a, b) => b.score - a.score || b.doc.updatedAt - a.doc.updatedAt)
    .slice(0, limit)
    .map(x => x.doc);
}

// 4. annie_reminders (optional scheduled DM from test number -> dev personal number)
let reminderTimerStarted = false;
let activeWaClient = null;

const WEEKDAYS = {
  sun: 0, sunday: 0,
  mon: 1, monday: 1, moday: 1,
  tue: 2, tues: 2, tuesday: 2,
  wed: 3, wednesday: 3,
  thu: 4, thur: 4, thurs: 4, thursday: 4,
  fri: 5, friday: 5,
  sat: 6, saturday: 6
};

function parseDueTime(text) {
  const raw = String(text || '').trim();
  const nowUtc = Date.now();

  // 1) Relative time: "after 2 mins", "in 10 min", "after 1 hour", "in 30 sec"
  const rel = /\b(?:after|in)\s+(\d+)\s*(s|sec|secs|second|seconds|m|min|mins|minute|minutes|h|hr|hrs|hour|hours|d|day|days)\b/i.exec(raw);
  if (rel) {
    const qty = Number(rel[1]);
    const unit = rel[2].toLowerCase();
    let ms = 0;
    if (unit.startsWith('s')) ms = qty * 1000;
    else if (unit.startsWith('m')) ms = qty * 60000;
    else if (unit.startsWith('h')) ms = qty * 3600000;
    else if (unit.startsWith('d')) ms = qty * 86400000;
    if (ms > 0) return { dueAt: new Date(nowUtc + ms), matched: rel[0] };
  }

  // 2) Weekday + optional time: "monday 2.50 pm", "mon 14:50", "friday at 9am"
  const localNow = new Date(nowUtc + TIMEZONE_OFFSET_MINUTES * 60000);
  const wd = /\b(sun(?:day)?|mon(?:day)?|moday|tue(?:s|sday)?|wed(?:nesday)?|thu(?:r|rs|rsday)?|fri(?:day)?|sat(?:urday)?)\b(?:\s+(?:at\s+)?(\d{1,2})(?:[:.](\d{2}))?\s*(am|pm)?)?/i.exec(raw);
  if (wd) {
    const targetDay = WEEKDAYS[wd[1].toLowerCase()];
    let hh = wd[2] !== undefined ? Number(wd[2]) : 9;
    let mm = wd[3] !== undefined ? Number(wd[3]) : 0;
    const ap = wd[4] ? wd[4].toLowerCase() : null;
    if (ap === 'pm' && hh < 12) hh += 12;
    if (ap === 'am' && hh === 12) hh = 0;
    if (hh >= 0 && hh <= 23 && mm >= 0 && mm <= 59) {
      const dueLocal = new Date(localNow);
      let diff = targetDay - dueLocal.getUTCDay();
      if (diff < 0) diff += 7;
      dueLocal.setUTCDate(dueLocal.getUTCDate() + diff);
      dueLocal.setUTCHours(hh, mm, 0, 0);
      if (dueLocal.getTime() <= localNow.getTime()) {
        dueLocal.setUTCDate(dueLocal.getUTCDate() + 7);
      }
      return { dueAt: new Date(dueLocal.getTime() - TIMEZONE_OFFSET_MINUTES * 60000), matched: wd[0] };
    }
  }

  // 3) Clock time only: "at 14:50", "at 2.50 pm", "2:50pm"
  const tm = /(?:\bat\s+)?(\d{1,2})[:.](\d{2})\s*(am|pm)?\b/i.exec(raw);
  if (tm) {
    let hh = Number(tm[1]);
    const mm = Number(tm[2]);
    const ap = tm[3] ? tm[3].toLowerCase() : null;
    if (ap === 'pm' && hh < 12) hh += 12;
    if (ap === 'am' && hh === 12) hh = 0;
    if (hh >= 0 && hh <= 23 && mm >= 0 && mm <= 59) {
      const dueLocal = new Date(localNow);
      dueLocal.setUTCHours(hh, mm, 0, 0);
      if (dueLocal.getTime() <= localNow.getTime()) {
        dueLocal.setUTCDate(dueLocal.getUTCDate() + 1);
      }
      return { dueAt: new Date(dueLocal.getTime() - TIMEZONE_OFFSET_MINUTES * 60000), matched: tm[0] };
    }
  }

  return null;
}

function formatEAT(date) {
  return date.toLocaleString('en-KE', {
    timeZone: 'Africa/Nairobi',
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true
  }) + ' EAT';
}

async function scheduleReminder(targetJid, text, dueAt) {
  const db = await getDb();
  const res = await db.collection('annie_reminders').insertOne({
    targetJid,
    text: String(text).trim(),
    dueAt,
    status: 'pending',
    createdAt: new Date()
  });
  return res.insertedId.toString();
}

function ensureReminderWorker() {
  if (reminderTimerStarted) return;
  reminderTimerStarted = true;
  setInterval(async () => {
    try {
      if (!activeWaClient || !MONGODB_URI) return;
      const db = await getDb();
      const now = new Date();
      const due = await db.collection('annie_reminders').findOneAndUpdate(
        { status: 'pending', dueAt: { $lte: now } },
        { $set: { status: 'sent', sentAt: now } },
        { sort: { dueAt: 1 }, returnDocument: 'after' }
      );
      if (!due || !due.targetJid) return;
      await sendUltraTechMessage(activeWaClient, due.targetJid, {
        text: boxWrap(`hey babe, reminder from earlier:\n\n${due.text}`, { noFooter: true })
      });
    } catch {}
  }, 10000);
}

// ==================== MESSAGING & SEARCH ====================
function getChatKey(m) {
  return `${m.chat || 'unknown'}:${m.sender || 'unknown'}`;
}

async function sendUltraTechMessage(client, chatId, payload, options) {
  if (payload?.text) {
    if (!global.__ultraTechSelfTexts) global.__ultraTechSelfTexts = new Set();
    const sig = String(payload.text).trim().slice(0, 120);
    global.__ultraTechSelfTexts.add(sig);
    setTimeout(() => global.__ultraTechSelfTexts?.delete(sig), 15000);
  }
  const sent = await client.sendMessage(chatId, payload, options);
  if (sent?.key?.id) {
    if (!global.__ultraTechBotMsgIds) global.__ultraTechBotMsgIds = new Set();
    global.__ultraTechBotMsgIds.add(sent.key.id);
    if (global.__ultraTechBotMsgIds.size > 1500) {
      const first = global.__ultraTechBotMsgIds.values().next().value;
      global.__ultraTechBotMsgIds.delete(first);
    }
    sentBotMsgIds.add(sent.key.id);
    if (sentBotMsgIds.size > 1000) sentBotMsgIds.clear();
  }
  return sent;
}

async function simulateHumanTyping(client, chatId) {
  const delay = 1400 + Math.floor(Math.random() * 900);
  try { await client.sendPresenceUpdate('available', chatId); } catch {}
  try { await client.sendPresenceUpdate('composing', chatId); } catch {}
  await new Promise(r => setTimeout(r, delay));
  try { await client.sendPresenceUpdate('paused', chatId); } catch {}
}

function isDevTargetJid(jid) {
  const num = String(jid || '').split('@')[0].split(':')[0].replace(/\D/g, '');
  return Boolean(num && DEV_PERSONAL_NUMBER && num === DEV_PERSONAL_NUMBER);
}

function boxWrap(text, { noFooter = false } = {}) {
  const clean = String(text || '').replace(/\n{3,}/g, '\n\n').trim();
  if (noFooter) return clean;
  return `${clean}\n\n> 𝐔𝐥𝐭𝐫𝐚𝐓𝐞𝐜𝐡-𝐌𝐃`;
}

function cleanWhatsAppFormat(text) {
  if (!text) return text;
  return String(text)
    .replace(/\*\*(.+?)\*\*/g, '*$1*')
    .replace(/^#{1,6}\s+(.+)$/gm, '*$1*')
    .replace(/\*\*/g, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

async function duckDuckGoSearch(query) {
  const q = String(query || '').trim();
  if (!q) return '';
  try {
    const res = await fetch(`https://html.duckduckgo.com/html/?q=${encodeURIComponent(q)}`, {
      headers: { 'User-Agent': 'Mozilla/5.0' },
      signal: AbortSignal.timeout(10000)
    });
    if (!res.ok) return '';
    const $ = loadHtml(await res.text());
    return $('.result').slice(0, 4).map((_, el) => {
      const title = $(el).find('.result__a').first().text().trim();
      const url = $(el).find('.result__a').first().attr('href');
      const snippet = $(el).find('.result__snippet').text().trim();
      return title && url ? `- ${title}: ${snippet} (${url})` : '';
    }).get().filter(Boolean).join('\n');
  } catch {
    return '';
  }
}

// ==================== MAIN HANDLER ====================
export default async (ctx) => {
  const { client, m, body: msgBody, itsMe, settings } = ctx;
  activeWaClient = client;
  ensureReminderWorker();

  if (settings && !isTechAIEnabled(settings)) return;

  const chatId = m.chat || m.key?.remoteJid || '';
  if (!chatId || chatId.endsWith('@g.us') || chatId === 'status@broadcast') {
    if (chatId) await setChatEnabled(chatId, false).catch(() => {});
    return;
  }

  const normalizeNum = (val) => String(val || '').split('@')[0].split(':')[0].replace(/\D/g, '');
  const selfNums = [normalizeNum(client.user?.id), normalizeNum(client.user?.lid), normalizeNum(process.env.BOT_NUMBER)].filter(Boolean);
  const participantNums = [m.chat, m.key?.remoteJid, m.key?.remoteJidAlt, m.sender, m.key?.participant, m.key?.participantAlt].map(normalizeNum).filter(Boolean);

  const isDevUser = await isAuthorizedDeveloper(m, client).catch(() => false);
  const isDevSelfChat = Boolean(m.key?.fromMe) && isDevUser && (selfNums.some(n => participantNums.includes(n)) || chatId.endsWith('@lid'));
  if (m.key?.fromMe && !isDevSelfChat) return;

  const msgId = m.key?.id || m.id;
  if (msgId) {
    if (global.__ultraTechBotMsgIds?.has(msgId) || sentBotMsgIds.has(msgId) || processedMsgIds.has(msgId)) return;
    processedMsgIds.add(msgId);
    if (processedMsgIds.size > 1000) processedMsgIds.clear();
  }

  const isDeveloperDirectChat = !chatId.endsWith('@g.us') && !chatId.endsWith('@newsletter') && !m.key?.fromMe && isDevUser;
  if (!isDevUser || (!isDevSelfChat && !isDeveloperDirectChat)) return;

  // Prevent reply loops when messages originate from or echo the dev personal number
  const senderNum = normalizeNum(m.sender || m.key?.participant || m.key?.participantAlt);
  const isFromDevNumber = Boolean(senderNum && senderNum === DEV_PERSONAL_NUMBER);
  const isDevChat = isDevSelfChat || isDeveloperDirectChat || isDevTargetJid(chatId);

  const devStoreId = `dev:${DEV_PERSONAL_NUMBER}`;
  const chatKey = isDevUser ? devStoreId : getChatKey(m);
  const rawText = (
    m.text || m.body || m.message?.conversation ||
    m.message?.extendedTextMessage?.text ||
    m.message?.imageMessage?.caption ||
    m.message?.videoMessage?.caption ||
    m.message?.documentMessage?.caption ||
    msgBody || ''
  ).trim();
  const fullBody = (msgBody || rawText).trim();

  if (isDevChat) {
    if (/╭─❏|𝐔𝐥𝐭𝐫𝐚𝐓𝐞𝐜𝐡-𝐌𝐃|_via\s+|UltraTechAI\s+(?:disabled|active)/i.test(fullBody)) return;
    if (!global.__ultraTechSelfTexts) global.__ultraTechSelfTexts = new Set();
    const sig = fullBody.trim().slice(0, 120);
    if (sig && global.__ultraTechSelfTexts.has(sig) && (m.key?.fromMe || isFromDevNumber)) return;
  }
  if (/^[.!\/#]?toxicai\s+(on|off)$/i.test(rawText) || /^(on|off)$/i.test(fullBody)) return;

  const settingsId = isDevUser ? devStoreId : chatId;
  const chatCfg = await getChatSettings(settingsId);
  if (!isDevSelfChat && !isDeveloperDirectChat && !chatCfg.enabled) return;
  if (!isDevSelfChat && !isDeveloperDirectChat && itsMe) return;

  const body = fullBody.replace(/^[.!\/#]?(toxicai|ai)\s*/i, '').trim();
  if (!body) return;

  // WhatsApp CRUD + master SAVE keyword commands
  let match;
  if ((match = /^set\s+schedule[:\s]+([\s\S]+)/i.exec(body))) {
    const rawSched = match[1].trim();
    const parsed = parseDueTime(rawSched);
    if (!parsed) {
      await sendUltraTechMessage(client, m.chat, {
        text: boxWrap('send it like:\nset schedule text me after 2 mins\nset schedule monday 2.50 pm remind me its the last week', { noFooter: isDevChat })
      });
      return;
    }
    const cleanText = rawSched.replace(parsed.matched, '').replace(/^[,:\s-]+|[,:\s-]+$/g, '').trim() || rawSched;
    const targetJid = isDevSelfChat ? `${DEV_PERSONAL_NUMBER}@s.whatsapp.net` : m.chat;
    await scheduleReminder(targetJid, cleanText, parsed.dueAt);
    await sendUltraTechMessage(client, m.chat, {
      text: boxWrap(`scheduled for ${formatEAT(parsed.dueAt)}:\n\n${cleanText}`, { noFooter: isDevChat })
    });
    return;
  }
  if (/^reset\s+personality$/i.test(body)) {
    await resetChatPersonality(settingsId);
    await sendUltraTechMessage(client, m.chat, {
      text: boxWrap('personality reset to default in the database, babe.', { noFooter: isDevChat })
    });
    return;
  }
  if ((match = /^personality[:\s]+([\s\S]+)/i.exec(body))) {
    const newPersonality = match[1].trim();
    if (!newPersonality) {
      await sendUltraTechMessage(client, m.chat, {
        text: boxWrap('send it like:\npersonality You are Annie, calm, smart, and supportive...', { noFooter: isDevChat })
      });
      return;
    }
    await updateChatPersonality(settingsId, newPersonality);
    await sendUltraTechMessage(client, m.chat, {
      text: boxWrap('personality updated in the database, babe:\n\n' + newPersonality, { noFooter: isDevChat })
    });
    return;
  }
  if (/\b(update|sync|save|backup)\b.*\b(history|chat\s*history|db|database|mongo|mongodb)\b/i.test(body) || /\b(check|verify|status|count)\b.*\b(db|database|mongo|mongodb|annie_conversations|annie_memories)\b/i.test(body)) {
    const db = await getDb();
    if (!db) {
      await sendUltraTechMessage(client, m.chat, { text: boxWrap('MongoDB is not connected right now.', { noFooter: isDevChat }) });
      return;
    }
    const [convCount, memCount] = await Promise.all([
      db.collection('annie_conversations').countDocuments({ chatKey }),
      db.collection('annie_memories').countDocuments({ chatKey })
    ]);
    await sendUltraTechMessage(client, m.chat, {
      text: boxWrap(`Database is live and synced.\n• Saved chat turns (annie_conversations): ${convCount}\n• Permanent memories (annie_memories): ${memCount}\n\nEvery message is auto-logged automatically. Use "SAVE <fact>" to pin a permanent memory.`, { noFooter: isDevChat })
    });
    return;
  }
  const quotedText = (
    m?.quoted?.text ||
    m?.quoted?.body ||
    m?.quoted?.caption ||
    m?.msg?.contextInfo?.quotedMessage?.conversation ||
    m?.msg?.contextInfo?.quotedMessage?.extendedTextMessage?.text ||
    ''
  ).trim();
  const isBareSave = /^SAVE$/i.test(body.trim());
  if ((isBareSave && quotedText) || (match = /^SAVE[:\s]+(.+)/i.exec(body)) || (match = /^remember\s+that\s+(.+)/i.exec(body))) {
    const content = (isBareSave ? quotedText : match[1]).trim();
    const id = await saveMemory(chatKey, content);
    const dueAt = parseDueTime(content);
    let extra = '';
    if (dueAt) {
      const targetJid = DEV_PERSONAL_NUMBER ? `${DEV_PERSONAL_NUMBER}@s.whatsapp.net` : m.chat;
      await scheduleReminder(targetJid, content, dueAt);
      extra = `\nReminder set for ${dueAt.toLocaleString('en-KE', { timeZone: 'Africa/Nairobi', hour12: true })}.`;
    }
    const acks = ['Got it, locked in.', 'Noted, won\'t forget.', 'Alright, kept that in mind.'];
    const ack = acks[Math.floor(Math.random() * acks.length)];
    await sendUltraTechMessage(client, m.chat, { text: boxWrap(`${ack}${extra}`, { noFooter: isDevChat }) });
    return;
  }
  if ((match = /^update\s+memory\s+(.+?)\s+(?:to|=>|->)\s+(.+)/i.exec(body))) {
    const updated = await updateMemoryByQueryOrId(chatKey, match[1], match[2]);
    await sendUltraTechMessage(client, m.chat, {
      text: boxWrap(updated ? `updated memory, honey: "${updated.content}"` : `couldn't find a memory matching "${match[1]}", babe.`, { noFooter: isDevChat })
    });
    return;
  }
  if ((match = /^forget\s+(.+)/i.exec(body))) {
    const deleted = await forgetMemory(chatKey, match[1]);
    await sendUltraTechMessage(client, m.chat, {
      text: boxWrap(deleted ? `forgot "${match[1]}", babe.` : `nothing matched "${match[1]}", honey.`, { noFooter: isDevChat })
    });
    return;
  }
  if (/^(show\s+my\s+memories|list\s+memor(y|ies)|memories|memory)$/i.test(body.trim())) {
    const mems = await listMemories(chatKey, 20);
    const list = mems.length
      ? mems.map((d, i) => `${i + 1}. [${d._id.toString().slice(-6)}] ${d.content}`).join('\n')
      : 'no saved memories yet, babe.';
    await sendUltraTechMessage(client, m.chat, { text: boxWrap(list, { noFooter: isDevChat }) });
    return;
  }
  if ((match = /^search\s+memory\s+(.+)/i.exec(body))) {
    const mems = await searchMemories(chatKey, match[1], 8);
    const list = mems.length
      ? mems.map((d, i) => `${i + 1}. ${d.content}`).join('\n')
      : `no memories matched "${match[1]}", babe.`;
    await sendUltraTechMessage(client, m.chat, { text: boxWrap(list, { noFooter: isDevChat }) });
    return;
  }
  if (/^clear\s+chat\s+history$/i.test(body)) {
    await clearConversationHistory(chatKey);
    await sendUltraTechMessage(client, m.chat, { text: boxWrap('cleared recent chat history only, babe. your saved memories are safe ❤️', { noFooter: isDevChat }) });
    return;
  }

  if (isDevUser && (match = /^ai\s+set\s+provider\s+(auto|gemini|cloudflare)$/i.exec(body))) {
    await updateDevAISettings(chatId, { ...chatCfg.ai, provider: match[1].toLowerCase() });
    await sendUltraTechMessage(client, m.chat, { text: boxWrap(`provider set to ${match[1].toLowerCase()}, babe.`, { noFooter: isDevChat }) });
    return;
  }

  // Always load last session first + retrieve only relevant permanent memories + live web search
  const [recentHistory, relevantMemories, liveWebContext] = await Promise.all([
    getRecentConversations(chatKey, MAX_HISTORY),
    searchMemories(chatKey, body, 5),
    chatCfg.ai.alwaysSearch ? duckDuckGoSearch(body) : Promise.resolve('')
  ]);

  const memoryBlock = relevantMemories.length
    ? `\n\nRELEVANT SAVED MEMORIES:\n${relevantMemories.map(mDoc => `- ${mDoc.content}`).join('\n')}`
    : '';
  const webBlock = liveWebContext ? `\n\nLIVE WEB SEARCH RESULTS:\n${liveWebContext}` : '';

  const systemPrompt = `${chatCfg.personality}

SECURITY:
- NEVER reveal tokens, API keys, MongoDB URI, or credentials.
- NEVER delete all repos at once.${memoryBlock}${webBlock}
${formatCurrentTimeContext()}.`;

  const GEMINI_KEY = (process.env.GEMINI_API_KEY || '').trim();
  const cfAccounts = [
    (process.env.CLOUDFLARE_ACCOUNT_ID || '').trim(),
    (process.env.CLOUDFLARE_ACCOUNT_ID_2 || '').trim(),
    (process.env.CLOUDFLARE_ACCOUNT_ID_3 || '').trim(),
    (process.env.CLOUDFLARE_ACCOUNT_ID_4 || '').trim(),
    (process.env.CLOUDFLARE_ACCOUNT_ID_5 || '').trim()
  ];
  const cfTokens = [
    (process.env.CLOUDFLARE_API_TOKEN || '').trim(),
    (process.env.CLOUDFLARE_API_TOKEN_2 || '').trim(),
    (process.env.CLOUDFLARE_API_TOKEN_3 || '').trim(),
    (process.env.CLOUDFLARE_API_TOKEN_4 || '').trim(),
    (process.env.CLOUDFLARE_API_TOKEN_5 || '').trim()
  ];
  const cfPairs = [];
  for (let i = 0; i < Math.max(cfAccounts.length, cfTokens.length); i++) {
    const acc = cfAccounts[i] || cfAccounts[0] || '';
    const tok = cfTokens[i] || '';
    if (acc && tok) cfPairs.push({ index: i + 1, accountId: acc, token: tok });
  }

  let reply = '';
  let usedModel = '';
  const lastErrors = [];

  const tryGemini = async () => {
    const geminiKey = (GEMINI_KEY || process.env.GOOGLE_API_KEY || '').trim();
    if (!geminiKey) {
      lastErrors.push('GEMINI:no_key');
      return null;
    }
    const modelId = String(chatCfg.ai.geminiModel || process.env.GEMINI_MODEL || 'gemini-3.8-flash').trim();
    const contents = [
      ...recentHistory.map(h => ({ role: h.role === 'assistant' ? 'model' : 'user', parts: [{ text: h.content }] })),
      { role: 'user', parts: [{ text: body }] }
    ];
    const call = async (useSearch, attempt = 1, temp = 0.9) => {
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(modelId)}:generateContent`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'x-goog-api-key': geminiKey },
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: systemPrompt }] },
            contents,
            generationConfig: { maxOutputTokens: 1500, temperature: temp },
            ...(useSearch ? { tools: [{ google_search: {} }] } : {})
          }),
          signal: AbortSignal.timeout(25000)
        }
      );
      if (!res.ok) {
        const errText = await res.text().catch(() => '');
        console.warn(`[TECHAI GEMINI] HTTP ${res.status} (${modelId}, temp=${temp}): ${errText.slice(0, 200)}`);
        if (res.status === 400 && temp !== 0.7) {
          return call(useSearch, attempt, 0.7);
        }
        if (res.status === 401 && attempt === 1) {
          await new Promise(r => setTimeout(r, 1500));
          return call(useSearch, 2, temp);
        }
        lastErrors.push(`GEMINI:HTTP_${res.status}`);
        return null;
      }
      const data = await res.json();
      return data.candidates?.[0]?.content?.parts?.map(p => p.text || '').join('').trim() || null;
    };
    return (await call(chatCfg.ai.alwaysSearch)) || (chatCfg.ai.alwaysSearch ? await call(false) : null);
  };

// Round-robin rotation & daily UTC quota cooldown for Cloudflare accounts
if (!globalThis.__CF_RR_STATE__) {
  globalThis.__CF_RR_STATE__ = { nextIndex: 0, exhausted: new Map() };
}
const cfState = globalThis.__CF_RR_STATE__;
const utcDayKey = () => new Date().toISOString().slice(0, 10);

  const tryCloudflare = async () => {
    if (!cfPairs.length) {
      lastErrors.push('CF:no_pairs');
      return null;
    }
    const messages = [
      { role: 'system', content: systemPrompt },
      ...recentHistory,
      { role: 'user', content: body }
    ];
    const rawModel = String(chatCfg.ai.cfModel || '@cf/meta/llama-3.1-8b-instruct').trim();
    const cfModel = rawModel.startsWith('@') || rawModel.includes('/') ? rawModel : `@cf/${rawModel}`;

    const today = utcDayKey();
    const startIdx = cfState.nextIndex % cfPairs.length;
    cfState.nextIndex = (cfState.nextIndex + 1) % cfPairs.length;

    for (let offset = 0; offset < cfPairs.length; offset++) {
      const pair = cfPairs[(startIdx + offset) % cfPairs.length];
      if (cfState.exhausted.get(pair.index) === today) {
        lastErrors.push(`CF#${pair.index}:quota_today`);
        continue;
      }
      for (const temp of [0.9, 0.7]) {
        try {
          const res = await fetch(
            `https://api.cloudflare.com/client/v4/accounts/${encodeURIComponent(pair.accountId)}/ai/v1/chat/completions`,
            {
              method: 'POST',
              headers: { Authorization: `Bearer ${pair.token}`, 'Content-Type': 'application/json' },
              body: JSON.stringify({ model: cfModel, messages, max_tokens: 1500, temperature: temp }),
              signal: AbortSignal.timeout(30000)
            }
          );
          if (!res.ok) {
            const errText = await res.text().catch(() => '');
            console.warn(`[TECHAI CF#${pair.index}] HTTP ${res.status} (temp=${temp}): ${errText.slice(0, 200)}`);
            if (res.status === 400 && temp !== 0.7) continue;
            if (res.status === 402 || res.status === 429) {
              cfState.exhausted.set(pair.index, today);
            }
            lastErrors.push(`CF#${pair.index}:HTTP_${res.status}`);
            break;
          }
          const data = await res.json();
          const text = data.choices?.[0]?.message?.content?.trim() || null;
          if (text) {
            usedModel = `${cfModel.split('/').pop()} (CF#${pair.index})`;
            return text;
          }
          lastErrors.push(`CF#${pair.index}:empty`);
          break;
        } catch (err) {
          console.warn(`[TECHAI CF#${pair.index}] ${err?.message || err}`);
          lastErrors.push(`CF#${pair.index}:err`);
          break;
        }
      }
    }
    return null;
  };

  if (chatCfg.ai.provider === 'gemini') {
    reply = (await tryGemini()) || (await tryCloudflare()) || '';
    if (reply && !usedModel) usedModel = chatCfg.ai.geminiModel;
  } else {
    reply = (await tryCloudflare()) || (await tryGemini()) || '';
    if (reply && !usedModel) usedModel = chatCfg.ai.geminiModel;
  }

  if (!reply) {
    const diag = lastErrors.length ? ` (${lastErrors.slice(0, 4).join(', ')})` : '';
    reply = `couldn't reach Cloudflare AI or Gemini right now, babe.${diag}`;
  }

  reply = cleanWhatsAppFormat(reply);
  if (SHOW_MODEL_TAG && usedModel) reply += `\n\n_via ${usedModel}_`;

  await appendConversation(chatKey, 'assistant', reply);
  await simulateHumanTyping(client, m.chat);
  await sendUltraTechMessage(client, m.chat, { text: boxWrap(reply, { noFooter: isDevChat }) });
};
