export const MODE = {
  REGULAR: "REGULAR",
  PERIODIC_SUBJECT: "PERIODIC_SUBJECT",
  PERIODIC_COMPETENCY: "PERIODIC_COMPETENCY",
} as const

export const MODE_LABELS: Record<string, string> = {
  [MODE.REGULAR]: "Đánh giá thường xuyên",
  [MODE.PERIODIC_SUBJECT]: "Đánh giá định kỳ - Môn học",
  [MODE.PERIODIC_COMPETENCY]: "Đánh giá định kỳ - Năng lực, phẩm chất",
}

export const LEVEL = {
  GOOD: "GOOD",
  COMPLETED: "COMPLETED",
  NOT_COMPLETED: "NOT_COMPLETED",
} as const

export const LEVEL_LABELS: Record<string, string> = {
  [LEVEL.GOOD]: "Tốt",
  [LEVEL.COMPLETED]: "Hoàn thành",
  [LEVEL.NOT_COMPLETED]: "Chưa đạt",
}

export const CATEGORY = {
  SUBJECT_ACTIVITY: "SUBJECT_ACTIVITY",
  GENERAL_COMPETENCY: "GENERAL_COMPETENCY",
  SPECIFIC_COMPETENCY: "SPECIFIC_COMPETENCY",
  MAIN_QUALITIES: "MAIN_QUALITIES",
} as const

export const CATEGORY_LABELS: Record<string, string> = {
  [CATEGORY.SUBJECT_ACTIVITY]: "Môn học và HĐGD",
  [CATEGORY.GENERAL_COMPETENCY]: "Năng lực chung",
  [CATEGORY.SPECIFIC_COMPETENCY]: "Năng lực đặc thù",
  [CATEGORY.MAIN_QUALITIES]: "Phẩm chất chủ yếu",
}

export const ALL_CATEGORIES = [
  CATEGORY.SUBJECT_ACTIVITY,
  CATEGORY.GENERAL_COMPETENCY,
  CATEGORY.SPECIFIC_COMPETENCY,
  CATEGORY.MAIN_QUALITIES,
] as const

export const TIME_POINT = {
  MID_K1: "MID_K1",
  END_K1: "END_K1",
  MID_K2: "MID_K2",
  END_K2: "END_K2",
} as const

export const TIME_POINT_LABELS: Record<string, string> = {
  [TIME_POINT.MID_K1]: "Giữa kỳ I",
  [TIME_POINT.END_K1]: "Cuối kỳ I",
  [TIME_POINT.MID_K2]: "Giữa kỳ II",
  [TIME_POINT.END_K2]: "Cuối kỳ II",
}

export const SUBJECTS = ["Tiếng Việt", "Toán", "Tự nhiên và Xã hội", "Hoạt động trải nghiệm", "Đạo đức"] as const

/**
 * Excel column mapping for Regular Assessment mode.
 * Based on actual template: 2 header rows, data from row 3.
 * Each category has a "code" column and a "content" column.
 *
 * Column layout (1-indexed):
 *   A(1)=STT, B(2)=MoeID, C(3)=Name, D(4)=DOB, E(5)=Month
 *   F(6)=SubjectActivity Code, G(7)=SubjectActivity Content
 *   H(8)=GeneralCompetency Code, I(9)=GeneralCompetency Content
 *   J(10)=SpecificCompetency Code, K(11)=SpecificCompetency Content
 *   L(12)=MainQualities Code, M(13)=MainQualities Content
 */
export const EXCEL_COLUMN_MAP = {
  STT: 1,
  MOE_ID: 2,
  FULL_NAME: 3,
  DOB: 4,
  MONTH: 5,
  SUBJECT_ACTIVITY_CONTENT: 7,
  GENERAL_COMPETENCY_CONTENT: 9,
  SPECIFIC_COMPETENCY_CONTENT: 11,
  MAIN_QUALITIES_CONTENT: 13,
} as const

export const CATEGORY_TO_CONTENT_COLUMN: Record<string, number> = {
  [CATEGORY.SUBJECT_ACTIVITY]: EXCEL_COLUMN_MAP.SUBJECT_ACTIVITY_CONTENT,
  [CATEGORY.GENERAL_COMPETENCY]: EXCEL_COLUMN_MAP.GENERAL_COMPETENCY_CONTENT,
  [CATEGORY.SPECIFIC_COMPETENCY]: EXCEL_COLUMN_MAP.SPECIFIC_COMPETENCY_CONTENT,
  [CATEGORY.MAIN_QUALITIES]: EXCEL_COLUMN_MAP.MAIN_QUALITIES_CONTENT,
}

export const EXCEL_HEADER_ROWS = 2
export const EXCEL_DATA_START_ROW = 3

export const SKIP_SHEETS = ["Sổ tổng hợp các môn", "HuongDan"]

/**
 * Excel column mapping for Periodic Subject Assessment mode.
 * Based on TT27/2020 template: 1 header row, data from row 2.
 * Each sheet is a single subject.
 *
 * Column layout (1-indexed):
 *   A(1)=STT, B(2)=MoeID, C(3)=Name, D(4)=DOB,
 *   E(5)=Level, F(6)=Score(optional), G(7)=CommentCode,
 *   H(8)=CommentContent, I(9)=TimePointLabel
 */
export const PERIODIC_EXCEL_COLUMN_MAP = {
  STT: 1,
  MOE_ID: 2,
  FULL_NAME: 3,
  DOB: 4,
  LEVEL_COL: 5,
  COMMENT_COL: 8,
  TIME_POINT_COL: 9,
} as const

export const PERIODIC_EXCEL_HEADER_ROWS = 1
export const PERIODIC_EXCEL_DATA_START_ROW = 2

/** Map internal level keys to the abbreviation used in the periodic Excel template */
export const PERIODIC_LEVEL_MAP: Record<string, string> = {
  [LEVEL.GOOD]: "T",
  [LEVEL.COMPLETED]: "H",
  [LEVEL.NOT_COMPLETED]: "C",
}

/** Map internal time-point keys to the label written into the periodic Excel file */
export const PERIODIC_TIME_POINT_TO_EXCEL: Record<string, string> = {
  [TIME_POINT.MID_K1]: "GK1",
  [TIME_POINT.END_K1]: "CK1",
  [TIME_POINT.MID_K2]: "GK2",
  [TIME_POINT.END_K2]: "CK2",
}

/**
 * Excel column mapping for Periodic Competency Assessment mode.
 * Template: 2 header rows, data from row 3.
 * 13 criteria columns (E–S), output comment columns (U, W, Y).
 *
 * Column layout (1-indexed):
 *   A(1)=STT, B(2)=MoeID, C(3)=Name, D(4)=DOB,
 *   E(5)..S(19) = 13 assessment criteria,
 *   T(20)=GenCompLevel, U(21)=GenCompComment,
 *   V(22)=SpecCompLevel, W(23)=SpecCompComment,
 *   X(24)=QualitiesLevel, Y(25)=QualitiesComment
 */
export const COMPETENCY_EXCEL_COLUMN_MAP = {
  STT: 1,
  MOE_ID: 2,
  FULL_NAME: 3,
  DOB: 4,
  CRITERIA_START: 5, // Col E
  CRITERIA_END: 19, // Col S
  GENERAL_COMPETENCY_COMMENT: 21, // Col U
  SPECIFIC_COMPETENCY_COMMENT: 23, // Col W
  MAIN_QUALITIES_COMMENT: 25, // Col Y
} as const

export const COMPETENCY_EXCEL_HEADER_ROWS = 2
export const COMPETENCY_EXCEL_DATA_START_ROW = 3

/**
 * Criteria groups: each maps a category to column offsets from CRITERIA_START.
 * General Competencies (3): E(0), F(1), G(2)
 * Specific Competencies (5): H(3), I(4), J(5), M(8), N(9)
 * Core Virtues (5): O(10), P(11), Q(12), R(13), S(14)
 */
export const COMPETENCY_CRITERIA_GROUPS: Record<string, readonly number[]> = {
  [CATEGORY.GENERAL_COMPETENCY]: [0, 1, 2],
  [CATEGORY.SPECIFIC_COMPETENCY]: [3, 4, 5, 8, 9],
  [CATEGORY.MAIN_QUALITIES]: [10, 11, 12, 13, 14],
}

/** Criteria labels (Vietnamese) ordered by column offset 0–14 (Col E–S) */
export const COMPETENCY_CRITERIA_LABELS: string[] = [
  "Tự chủ và tự học", // E (0)
  "Giao tiếp và hợp tác", // F (1)
  "Giải quyết vấn đề và sáng tạo", // G (2)
  "Ngôn ngữ", // H (3)
  "Tính toán", // I (4)
  "Khoa học", // J (5)
  "Công nghệ", // K (6)
  "Tin học", // L (7)
  "Thẩm mĩ", // M (8)
  "Thể chất", // N (9)
  "Yêu nước", // O (10)
  "Nhân ái", // P (11)
  "Chăm chỉ", // Q (12)
  "Trung thực", // R (13)
  "Trách nhiệm", // S (14)
]

/** Map category → output column for Periodic Competency */
export const COMPETENCY_CATEGORY_TO_COMMENT_COLUMN: Record<string, number> = {
  [CATEGORY.GENERAL_COMPETENCY]: COMPETENCY_EXCEL_COLUMN_MAP.GENERAL_COMPETENCY_COMMENT,
  [CATEGORY.SPECIFIC_COMPETENCY]: COMPETENCY_EXCEL_COLUMN_MAP.SPECIFIC_COMPETENCY_COMMENT,
  [CATEGORY.MAIN_QUALITIES]: COMPETENCY_EXCEL_COLUMN_MAP.MAIN_QUALITIES_COMMENT,
}

/** Map internal LEVEL key -> symbol written in periodic competency criteria cells */
export const COMPETENCY_LEVEL_TO_EXCEL: Record<string, string> = {
  [LEVEL.GOOD]: "T",
  [LEVEL.COMPLETED]: "Đ",
  [LEVEL.NOT_COMPLETED]: "C",
}

/** Map rating abbreviation in Excel ("T", "Đ", "C") → internal LEVEL key */
export const COMPETENCY_RATING_MAP: Record<string, string> = {
  T: LEVEL.GOOD,
  Đ: LEVEL.COMPLETED,
  C: LEVEL.NOT_COMPLETED,
}
