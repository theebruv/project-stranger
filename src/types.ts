export type Role = 'Agent' | 'Moderator' | 'System';

export interface TranscriptEntry {
    timestamp: string;
    speaker: string;
    role: Role;
    content: string;
}

export interface SimulationLog {
    meta: {
        startTime: string;
        agentA_persona: string;
        agentB_persona: string;
        intro_context: string;
    };
    transcript: TranscriptEntry[];
}