import type { Language } from '../routes';
import { en } from './en';
import { fr } from './fr';
import type { Content } from './types';

export const CONTENT: Record<Language, Content> = { fr, en };
