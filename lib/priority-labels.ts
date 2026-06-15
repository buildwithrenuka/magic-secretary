import type { Priority } from './types';
import { copy } from './copy';

const L = copy.app.priorityLabels;

export function priorityLabel(priority: Priority): string {
    return L[priority];
}

export function priorityTitle(priority: Priority): string {
    return L.title[priority];
}
