export type MeetingContext = { id: string; token: string; admin: boolean };
export type MeetingRecord = {
  name: string; email: string; company: string; example: string; revision: number;
  status: string; requested: string | null; confirmed: string | null; meet: string; admin: boolean;
};
export type MeetingView = { zone: string; slots: string[]; booking: MeetingRecord | null };
export const publicMeetingContext: MeetingContext = { id: '', token: '', admin: false };
// Public backend address, committed so static/Git builds need no host variables.
export const defaultMeetingScriptUrl = 'https://script.google.com/macros/s/AKfycbxZsSyUA3rf9GVMSSQXQ-W1QCJrYWYQqgNXJmtYUjuSB-JZXJfRtKaVWxZUSwfI-cWM/exec';

export function dayKey(iso: string, zone: string) {
  const parts = new Intl.DateTimeFormat('en-GB', { timeZone: zone, year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date(iso));
  return ['year', 'month', 'day'].map(type => parts.find(part => part.type === type)?.value).join('-');
}
export function monthDays(month: string): (string | null)[] {
  const [year, number] = month.split('-').map(Number);
  const offset = (new Date(Date.UTC(year, number - 1, 1)).getUTCDay() + 6) % 7;
  const length = new Date(Date.UTC(year, number, 0)).getUTCDate();
  return [...Array.from({ length: offset }, () => null), ...Array.from({ length }, (_, i) => `${month}-${String(i + 1).padStart(2, '0')}`)];
}
export function shiftDate(date: string, days: number) {
  return new Date(Date.parse(date + 'T12:00:00Z') + days * 86400000).toISOString().slice(0, 10);
}
// Whole weeks, Monday first, from the first free date to the last. Weeks without any free date at either end are left out.
export function freeWeeks(dates: string[]): string[][] {
  if (!dates.length) return [];
  const sorted = [...dates].sort(), last = sorted[sorted.length - 1], weeks: string[][] = [];
  const weekday = (new Date(sorted[0] + 'T12:00:00Z').getUTCDay() + 6) % 7;
  for (let monday = shiftDate(sorted[0], -weekday); monday <= last; monday = shiftDate(monday, 7)) weeks.push(Array.from({ length: 7 }, (_, i) => shiftDate(monday, i)));
  return weeks;
}
export function shiftMonth(month: string, delta: number) {
  const [year, number] = month.split('-').map(Number);
  return new Date(Date.UTC(year, number - 1 + delta, 1)).toISOString().slice(0, 7);
}
// This is a public deployment URL, not an API key. All owner/visitor authority
// comes from the individual booking tokens checked by Apps Script.
export function validMeetingEndpoint(endpoint: string) {
  return /^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(endpoint);
}
export async function sendMeetingRequest<T>(endpoint: string, action: string, context: MeetingContext, values: Record<string, unknown> = {}): Promise<T> {
  if (!validMeetingEndpoint(endpoint)) throw new Error('Online time requests are being set up. Please email zovac.ai@gmail.com to arrange your conversation.');
  if (!['view', 'request', 'review'].includes(action)) throw new Error('Unknown meeting action.');
  let result;
  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      // A plain-text POST avoids an OPTIONS preflight. The body is still JSON.
      // CORS remains enabled so only a readable server acknowledgement counts.
      headers: { 'Content-Type': 'text/plain;charset=UTF-8' },
      mode: 'cors', credentials: 'omit', redirect: 'follow', cache: 'no-store',
      body: JSON.stringify({ ...values, action, context }), signal: AbortSignal.timeout(45000),
    });
    if (!response.ok) throw new Error('Unexpected HTTP response');
    result = await response.json();
  } catch {
    // Never automatically retry a mutation: the server may already have saved it.
    throw new Error('We couldn’t confirm the response from the calendar. Please refresh before retrying, or email zovac.ai@gmail.com.');
  }
  if (result?.ok !== true) throw new Error(typeof result?.message === 'string' ? result.message : 'We couldn’t confirm your request. Please refresh or email us.');
  if (!result.data || typeof result.data !== 'object') throw new Error('The calendar returned an unexpected response. Please refresh or email us.');
  return result.data;
}
export async function meetingApi<T>(action: string, context: MeetingContext, values: Record<string, unknown> = {}): Promise<T> {
  const endpoint = import.meta.env?.VITE_MEETING_SCRIPT_URL?.trim() || defaultMeetingScriptUrl;
  return sendMeetingRequest<T>(endpoint, action, context, values);
}
