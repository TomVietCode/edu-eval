## Task Description: Implement Auto-Comment Generation for Periodic Competency Assessment

### 1. Objective
Implement the logic for the `MODE.PERIODIC_COMPETENCY` mode within the automated student assessment system. This feature should analyze student ratings across specific criteria groups and inject corresponding qualitative comments into the Excel file based on calculated performance levels.

---

### 2. Context & User Flow
The system currently supports `REGULAR` and `PERIODIC_SUBJECT` modes. The new workflow for `PERIODIC_COMPETENCY` is as follows:
1. **Selection:** User selects the tab `value={MODE.PERIODIC_COMPETENCY}`.
2. **Upload & Setup:** User uploads an Excel file and selects the Semester.
3. **Data Parsing:** The system parses the file and displays a list of students with 13 assessment criteria columns, categorized into 3 groups:
    * **General Competencies:** Self-control & Self-learning (Col E), Communication & Collaboration (Col F), Problem Solving & Creativity (Col G).
    * **Specific Competencies:** Language (Col H), Calculation (Col I), Science (Col J), Aesthetics (Col M), Physical Education (Col N).
    * **Core Virtues:** Patriotism (Col O), Compassion (Col P), Diligence (Col Q), Honesty (Col R), Responsibility (Col S).

---

### 3. Assessment Levels & Logic
Users rate each criterion using three levels:
* **T (Good):** Maps to `LEVEL.COMPLETED_EXCELLENT` (or equivalent "Tốt").
* **D (Achieved):** Maps to `LEVEL.COMPLETED` (or equivalent "Đạt").
* **C (Not Achieved):** Maps to `LEVEL.NOT_COMPLETED` (or equivalent "Chưa đạt").

#### Decision Logic for Group Comments:
For each student, the system must determine the overall level for each of the **3 groups** based on the following majority rule:
* **Level T:** If > 50% of the criteria within the group are rated **T**.
* **Level D:** If > 50% of the criteria within the group are rated **D**.
* **Level C:** If > 50% of the criteria within the group are rated **C**.

---

### 4. Data Injection (Output)
Once the group levels are calculated, the system must fetch the corresponding comments from the database and inject them into the specific Excel columns:
* **General Competencies Comment:** Column **U**
* **Specific Competencies Comment:** Column **W**
* **Core Virtues Comment:** Column **Y**

---

### 5. Technical Requirements
* Integrate this logic into the existing assessment service/handler.
* Ensure the parser correctly maps the specified Excel columns (E through S) to the internal data structure.
* Handle edge cases (e.g., if no single level exceeds 50%, define a fallback priority such as "D").
* Ensure the comment injection preserves the original file formatting.