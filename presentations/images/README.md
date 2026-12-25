# Presentation Sheet Photographs

Place photographed handwritten presentation marking sheets in this directory using the following filenames:

- `section-c-page-1.png` (or `.jpg`)
- `section-c-page-2.png` (or `.jpg`)
- `section-d-page-1.png` (or `.jpg`)

All image files in this directory are excluded from git via `.gitignore` so that private student records are never committed or pushed.

When running the marking pipeline (`python3 -m tools.marking.run`), the pipeline checks whether real sheets or placeholder images are present. Until real images are supplied, presentation marks are transcribed from `teacher/AI_Lab_Projects.xlsx` (or marked `Pending` if absent from the workbook).
