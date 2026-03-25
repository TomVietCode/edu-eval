# Implementation Plan: Periodic Subject Assessment

## 1. Constants & Types Updates
Update configuration to support the new periodic assessment mode and its specific Excel structure.

* **Mode Activation**: Add `PERIODIC_SUBJECT` to the `MODE` constant in `src/lib/constants.ts`.
* **Column Mapping**: Define new column indices for the periodic template (based on TT27/2020):
    * `PERIODIC_LEVEL_COL`: 5 (Column E - Mức đạt được).
    * `PERIODIC_SCORE_COL`: 6 (Column F - Điểm KTĐK).
    * `PERIODIC_COMMENT_COL`: 8 (Column H - Nội dung nhận xét).
* **Category Extension**: Ensure `ALL_CATEGORIES` or a new `PERIODIC_CATEGORIES` array includes the periodic subject evaluation type.

## 2. Excel Engine Enhancements (`src/lib/excel-engine.ts`)
Modify the engine to handle the layout of periodic assessment files, which differs from regular daily/weekly comments.

* **Flexible Injection**: Update `injectComments` to accept an evaluation `mode` parameter.
* **Logic Branching**: 
    * If `mode === REGULAR`, continue using existing `CATEGORY_COL_MAP`.
    * If `mode === PERIODIC_SUBJECT`, use the `PERIODIC_COMMENT_COL` (Column 8) for comment placement.
* **Data Detection**: Verify `detectDataStartRow` correctly identifies the first student row in the periodic template (typically Row 2 or 3).

## 3. Frontend Implementation (`src/app/assessment/page.tsx`)
Update the UI to enable the periodic assessment workflow.

* **Tab Enablement**: Remove the `disabled` prop from the "ĐG định kỳ - Môn học" `TabsTrigger`.
* **State Management**: Add state to track numeric scores (0-10) for periodic assessment, as required by the template.
* **Grid UI Update**: 
    * When the periodic tab is active, display the student list with columns for both **Level (T, H, C)** and **Score**.
    * Reuse the `LevelToggle` component for quick level selection.
* **Process Trigger**: Update `handleProcess` to include the current `mode` in the API request body.

## 4. API Logic Update (`src/app/api/assessment/process/route.ts`)
Refine the backend comment lookup to target periodic assessment data.

* **Query Filtering**: When processing periodic assessments, modify the `whereClause` to filter `CommentLibrary` by:
    * `category`: Target the specific periodic assessment category.
    * `timePoint`: Use the selected period (GK1, CK1, GK2, CK2).
    * `subject`: Filter by the worksheet name (e.g., "Toán", "Tiếng Việt").
* **Injection**: Pass the retrieved comments to the updated `injectComments` function with the periodic column configuration.

## 5. Database Preparation (`prisma/schema.prisma`)
Ensure the system has the necessary data to generate comments.

* **Library Verification**: Verify that `CommentLibrary` contains entries where `timePoint` matches periodic values (`GK1`, `CK1`, `GK2`, `CK2`).
* **Seeding**: If necessary, update `prisma/seed.ts` to include sample comments for periodic assessments to facilitate testing.