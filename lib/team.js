// The Agent Team. Sarvam 105B splits one task between three or four of our agents. Each agent then does its own part, in turn,
// and hears what the others said. The page asks for each part through the normal "talk" route, so every part is safety checked.
import { cut } from './agents.js';
import { plan } from './sarvam.js';

export const MEMBERS = { cook: 'food: one dish or a simple menu, with a shopping list', calendar: 'the day and time, as one calendar event', music: 'the mood of the music, with a short new tune', wish: 'one spoken invitation or greeting for the guests', story: 'one very short story, game or idea to entertain people', teacher: 'one thing to learn, with a small quiz', practice: 'acting out one hard conversation in advance' };
const thing = { type: 'object', additionalProperties: false, required: ['title', 'team'], properties: { title: { type: 'string' }, team: { type: 'array', items: { type: 'object', additionalProperties: false, required: ['agent', 'part'], properties: { agent: { type: 'string', enum: Object.keys(MEMBERS) }, part: { type: 'string' } } } } } };

export async function split(task, language, now) {
  const ask = `You lead a small team of AI agents. Split the visitor's task between 3 or 4 different agents. Agents and what each can do:\n${Object.entries(MEMBERS).map(([k, v]) => `- ${k}: ${v}`).join('\n')}\nFor each agent write part: one clear request in ${language}, in the visitor's voice, under 30 words, with every detail that agent needs, such as the number of people, the day and the place. Do not invent details. In the calendar agent's part, write the full date with the year. Today is ${now.slice(0, 10)}. New Year's Eve is 31 December. Choose only agents that truly help. Put the calendar agent in only if a day is given or clear, such as New Year's Eve. title: up to 6 words in ${language}.`;
  for (let i = 0; i < 2; i++) {
    let p; try { p = JSON.parse(await plan(ask, task, thing)); } catch (e) { if (e.sarvam) throw e; continue; }
    const seen = new Set(), team = (Array.isArray(p.team) ? p.team : []).map((m) => ({ agent: m.agent, part: cut(m.part, 260) })).filter((m) => Object.hasOwn(MEMBERS, m.agent) && m.part.length > 4 && !seen.has(m.agent) && seen.add(m.agent)).slice(0, 4);
    if (team.length > 1) return { title: cut(p.title, 70) || cut(task, 70), team };
  }
  throw new Error('Sarvam 105B gave no usable plan');
}
