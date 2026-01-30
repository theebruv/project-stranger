import { mkdir } from "node:fs/promises"; // Bun implements node:fs
import { Agent, Moderator } from './agents';
import type { SimulationLog, TranscriptEntry, Role } from './types';

async function runSimulation() {
    console.log("--- Project Stranger: Initializing ---\n");

    const agentA = new Agent('\x1b[36m'); // Cyan
    const agentB = new Agent('\x1b[32m'); // Green
    const mod = new Moderator();

    // 1. Genesis Phase
    await agentA.generateIdentity(process.env.AGENT_A_DOMAIN);
    await agentB.generateIdentity(process.env.AGENT_B_DOMAIN);

    // 2. Logging Setup
    const transcript: TranscriptEntry[] = [];
    const addToTranscript = (speaker: string, role: Role, content: string) => {
        transcript.push({
            timestamp: new Date().toISOString(),
            speaker,
            role,
            content
        });
    };

    console.log("\n--- The Scene is Set ---\n");

    // 3. Icebreaker Phase
    const intro = await mod.introduce(agentA.personaDescription, agentB.personaDescription);
    agentA.observe("Bartender", intro);
    agentB.observe("Bartender", intro);
    addToTranscript("Bartender", "Moderator", intro);

    const rounds = parseInt(process.env.LOOP_ROUNDS || "10", 10);

    // 4. Interaction Loop (6 Rounds)
    for (let i = 0; i < rounds; i++) {
        // Agent A Turn
        const respA = await agentA.speak();
        agentB.observe(agentA.name, respA);
        addToTranscript(agentA.name, "Agent", respA);

        // Agent B Turn
        const respB = await agentB.speak();
        agentA.observe(agentB.name, respB);
        addToTranscript(agentB.name, "Agent", respB);
    }

    // 5. Save Artifacts
    const logData: SimulationLog = {
        meta: {
            startTime: new Date().toISOString(),
            agentA_persona: agentA.personaDescription,
            agentB_persona: agentB.personaDescription,
            intro_context: intro
        },
        transcript: transcript
    };

    // Ensure directory exists
    await mkdir("transcripts", { recursive: true });
    
    const filename = `transcripts/session_${Date.now()}.json`;
    await Bun.write(filename, JSON.stringify(logData, null, 2));
    
    console.log(`\n\x1b[2mSimulation complete. Transcript saved to ${filename}\x1b[0m`);
}

runSimulation();