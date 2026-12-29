const storageKey = (userId: number) => `alpham:welcomed:${userId}`;

export function isWelcomed(userId: number): boolean {
  try {
    return localStorage.getItem(storageKey(userId)) !== null;
  } catch {
    return false;
  }
}

export function markWelcomed(userId: number): void {
  try {
    localStorage.setItem(storageKey(userId), '1');
  } catch {
    return;
  }
}
