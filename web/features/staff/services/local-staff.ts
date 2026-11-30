import type { StaffMember } from "../types/staff.types";

export const staffStorageKey = "restaumanager.staff-records.v1";
export const staffUpdatedEvent = "restaumanager:staff-records-updated";

export function parseStaff(raw: string | null): StaffMember[] {
  if (!raw) {
    return [];
  }
  try {
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as StaffMember[]) : [];
  } catch {
    return [];
  }
}

export function readStaff(): StaffMember[] {
  return parseStaff(window.localStorage.getItem(staffStorageKey));
}

export function saveStaffMember(member: StaffMember): StaffMember[] {
  const members = readStaff();
  const next = [member, ...members.filter((item) => item.id !== member.id)].slice(0, 60);
  window.localStorage.setItem(staffStorageKey, JSON.stringify(next));
  window.dispatchEvent(new Event(staffUpdatedEvent));
  return next;
}
