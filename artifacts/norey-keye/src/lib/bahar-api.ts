export interface BaharRotationSettings {
  startDate: string;
  turnDurationDays: number;
  memberOrder: string[];
  careRecipient: string;
  updatedAt: string;
}

export interface BaharRotationState {
  currentMember: string;
  startDate: string;
  endDate: string;
  daysRemaining: number;
  daysElapsed: number;
  nextMember: string;
  turnDurationDays: number;
  memberOrder: string[];
  careRecipient: string;
}

export interface RotationSlot {
  member: string;
  startDate: string;
  endDate: string;
  turnIndex: number;
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(path, {
    ...init,
    headers: {
      ...(init?.body ? { "Content-Type": "application/json" } : {}),
      ...init?.headers,
    },
  });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(body.error || "هەڵەیەک لە پەیوەندی بە سێرڤەر ڕوویدا");
  }
  return body as T;
}

export const getBaharSettings = () =>
  request<BaharRotationSettings>("/api/bahar/rotation/settings");

export const getBaharCurrent = () =>
  request<BaharRotationState>("/api/bahar/rotation/current");

export const getBaharSchedule = () =>
  request<RotationSlot[]>("/api/bahar/rotation/schedule?count=8");

export const verifyBaharAdmin = (password: string) =>
  request<{ success: boolean; isAdmin: boolean }>("/api/auth/bahar/admin", {
    method: "POST",
    body: JSON.stringify({ password }),
  });

export const saveBaharSettings = (settings: {
  startDate: string;
  turnDurationDays: number;
  memberOrder: string[];
  careRecipient: string;
  password: string;
}) =>
  request<BaharRotationSettings>("/api/bahar/rotation/settings", {
    method: "PUT",
    body: JSON.stringify(settings),
  });