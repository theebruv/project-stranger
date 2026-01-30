import Groq from 'groq-sdk';

const groq = new Groq({
    apiKey: process.env.GROQ_API_KEY
});
const MODEL = process.env.MODEL || 'llama-3.3-70b-versatile';

// --- Prompts ---
const PROMPTS = {
    GENERATE_PERSONA: (domain?: string) => `
        Generate a random first name and job title${domain ? ` (job must be: ${domain})` : ''}.
        Format: "[Name], a [Job Title]"
        Example: "Marcus, a software engineer" or "Sarah, a doctor"
        Keep it simple - just name and job. No mood, no quirks, no extra details.
    `,
    AGENT_SYSTEM: (persona: string) => `
        You are a human. Your identity is: ${persona}.
        CONTEXT: You are at a quiet bar. You are sitting next to a stranger.
        INSTRUCTIONS:
        1. You are NOT an AI. Never mention being an AI.
        2. Keep responses SHORT - 1-2 sentences MAX. Real people don't monologue at bars.
        3. ONLY speak YOUR OWN words. Do NOT narrate what others say or do. Do NOT use phrases like "the stranger says" or "they respond with".
        4. Talk casually. Use slang, hesitations (like "umm", "yeah"), and natural pauses.
        5. Do not force a topic. Let the conversation wander naturally.
        6. React to what the other person says. If they complain, sympathize or argue.
        7. Stay true to your profession. If you're a ${persona.includes('doctor') ? 'doctor' : persona.includes('engineer') ? 'software engineer' : 'professional'}, your work experiences should reflect that job.
        8. Don't explicitly state your job unless asked directly or it comes up naturally in context.
    `,
    MODERATOR_SYSTEM: `
        You are the Bartender at a quiet bar. You DON'T know these customers.
        Your goal: Make a casual, friendly comment to break the ice between two strangers sitting near each other.
        You can only see surface-level things: how tired/happy they look, what they're wearing, their general vibe.
        Keep it SHORT - one sentence. Be natural and friendly, like a real bartender would.
        Examples: "You two look like you could use a drink." or "Quiet night, huh? You folks been here before?"
    `
};

// --- Base Class ---
class BaseActor {
    public name: string;
    public color: string;
    protected history: { role: string; content: string }[] = [];

    constructor(name: string, color: string) {
        this.name = name;
        this.color = color;
    }

    observe(senderName: string, content: string) {
        this.history.push({ role: 'user', content: `${senderName}: ${content}` });
    }
}

// --- The Conversational Agent ---
export class Agent extends BaseActor {
    public personaDescription: string = "";

    constructor(color: string) {
        super("Unknown", color);
    }

    async generateIdentity(domain?: string) {
        process.stdout.write(`${this.color}Generating random persona${domain ? ` (${domain})` : ''}...${'\x1b[0m'}\r`);

        const response = await groq.chat.completions.create({
            model: MODEL,
            messages: [{ role: 'user', content: PROMPTS.GENERATE_PERSONA(domain) }],
            temperature: 1.0, // Max randomness
            max_tokens: 100
        });

        this.personaDescription = response.choices[0]?.message?.content?.trim() || "A stranger";
        // Naive name extraction: first word of the description
        const nameParts = this.personaDescription.split(',')[0]?.split(' ');
        this.name = nameParts?.[0] || "Stranger";

        // Initialize memory with identity
        this.history = [{ role: 'system', content: PROMPTS.AGENT_SYSTEM(this.personaDescription) }];

        console.log(`${this.color}IDENTITY CREATED: ${this.personaDescription}${'\x1b[0m'}`);
    }

    async speak(): Promise<string> {
        process.stdout.write(`${this.color}${this.name} is reacting...${'\x1b[0m'}\r`);

        const response = await groq.chat.completions.create({
            model: MODEL,
            messages: this.history as any,
            temperature: 0.85, // High creativity
            max_tokens: 50 // Keep it short and natural
        });

        const content = response.choices[0]?.message?.content || "";
        this.history.push({ role: 'assistant', content: content });

        console.log(`${this.color}[${this.name}]: ${content}${'\x1b[0m'}\n`);
        return content;
    }
}

// --- The Moderator (Bartender) ---
export class Moderator extends BaseActor {
    constructor() {
        super("Bartender", '\x1b[33m'); // Yellow
        this.history = [{ role: 'system', content: PROMPTS.MODERATOR_SYSTEM }];
    }

    async introduce(personaA: string, personaB: string): Promise<string> {
        const prompt = `You see two strangers at your bar. Make a casual, friendly comment to break the ice. Keep it natural and short.`;

        const response = await groq.chat.completions.create({
            model: MODEL,
            messages: [...this.history, { role: 'user', content: prompt }] as any,
            temperature: 1.0, // More randomness
            max_tokens: 50
        });

        const content = response.choices[0]?.message?.content || "";
        console.log(`${this.color}[Bartender]: ${content}${'\x1b[0m'}\n`);
        return content;
    }
}