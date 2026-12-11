export function isAnalyticsPage(pathname: string): boolean {
  return ["/", "/privacy", "/terms", "/contact"].includes(pathname);
}

export function needsGrownUpGate(from: string, to: string): boolean {
  return to === "/dashboard" && /^\/(play|session|stickers)(\/|$)/.test(from);
}

export function createAdditionQuestion(random: () => number = Math.random) {
  return { left: 5 + Math.floor(random() * 8), right: 5 + Math.floor(random() * 8) };
}

export function isCorrectAnswer(answer: string, question: { left: number; right: number }) {
  return /^\d+$/.test(answer.trim()) && Number(answer.trim()) === question.left + question.right;
}

export function removalMessage(name: string) {
  return `Remove ${name}? This deletes all their progress and can't be undone.`;
}