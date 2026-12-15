export type VoiceStatus =
  | 'idle'
  | 'connecting'
  | 'listening'
  | 'thinking'
  | 'speaking';

export type AssistantMode =
  | 'conversational'
  | 'concise'
  | 'tutor'
  | 'creative';

export interface VoiceOption {
  id: string;
  label: string;
  description: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  timestamp: number;
  source: 'voice' | 'text';
}

export const VOICE_OPTIONS: VoiceOption[] = [
  { id: 'Zephyr', label: 'Zephyr', description: 'Bright and natural' },
  { id: 'Kore', label: 'Kore', description: 'Clear and poised' },
  { id: 'Puck', label: 'Puck', description: 'Warm and lively' },
  { id: 'Charon', label: 'Charon', description: 'Calm and grounded' },
  { id: 'Fenrir', label: 'Fenrir', description: 'Deep and expressive' },
];

export const MODE_OPTIONS: { id: AssistantMode; label: string; hint: string }[] = [
  { id: 'conversational', label: 'Conversational', hint: 'Warm, natural dialogue' },
  { id: 'concise', label: 'Concise', hint: 'Quick, direct answers' },
  { id: 'tutor', label: 'Tutor', hint: 'Clear step-by-step explanations' },
  { id: 'creative', label: 'Creative', hint: 'Brainstorming and ideas' },
];

export const STARTER_PROMPTS = [
  'Give me a quick 3-bullet morning plan',
  'Explain how noise-canceling headphones work',
  'Help me practice a job interview introduction',
  'Tell me a short calming story before sleep',
];
