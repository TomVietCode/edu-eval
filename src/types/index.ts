export type Mode = "REGULAR" | "PERIODIC_SUBJECT" | "PERIODIC_COMPETENCY";

export type Level = "GOOD" | "COMPLETED" | "NOT_COMPLETED";

export type Category =
  | "SUBJECT_ACTIVITY"
  | "GENERAL_COMPETENCY"
  | "SPECIFIC_COMPETENCY"
  | "MAIN_QUALITIES";

export type TimePoint = "MID_K1" | "END_K1" | "MID_K2" | "END_K2";

export interface StudentRow {
  id: number;
  stt: number;
  moeId: string;
  fullName: string;
  dob: string;
}

export interface CommentEntry {
  id: number;
  mode: Mode;
  subject: string;
  level: Level;
  category: Category | null;
  timePoint: TimePoint | null;
  content: string;
}

/** The level matrix: studentId -> subjectName -> level */
export type LevelMatrix = Record<number, Record<string, Level>>;

export interface SheetInfo {
  name: string;
  isSubject: boolean;
  rowCount: number;
}

export interface ProcessingResult {
  totalStudents: number;
  totalSheets: number;
  commentsInjected: number;
  warnings: string[];
}
