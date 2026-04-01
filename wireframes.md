# UMS Thesis System UI Wireframes

This document provides a markdown representation of the UMS self-upload system user interface.

## 1. Login Page
```text
+-------------------------------------------------------------+
|                                                             |
|           +-----------------------------------------+       |
|           |          [UMS THESIS SYSTEM]            |       |
|           |    Self-upload your graduation docs     |       |
|           +-----------------------------------------+       |
|           |                                         |       |
|           |  Email:                                 |       |
|           |  [ ✉️ student@ums.ac.id               ] |       |
|           |                                         |       |
|           |  Password:                              |       |
|           |  [ 🔒 ••••••••••                      ] |       |
|           |                                         |       |
|           |  [             SIGN IN                ] |       |
|           |                                         |       |
|           |      Don't have an account? Register    |       |
|           +-----------------------------------------+       |
|                                                             |
+-------------------------------------------------------------+
```

## 2. Student Wizard - Step 1: Pathway
```text
+-------------------------------------------------------------+
| [ UMS THESIS SUBMISSION ]               [ Logout ] [ John ] |
+-------------------------------------------------------------+
|                                                             |
|   (1) Pathway  ----  2. Metadata  ----  3. Upload           |
|                                                             |
|   Select Your Pathway:                                      |
|                                                             |
|   +--------------------------+  +-------------------------+ |
|   | 📄 REGULAR THESIS        |  | 🌐 OBE / PUBLICATION    | |
|   | Standard Scripsi track.  |  | Published Journals/Conf | |
|   |                          |  |                         | |
|   +--------------------------+  +-------------------------+ |
|                                                             |
|                                         [ CONTINUE -> ]     |
+-------------------------------------------------------------+
```

## 3. Student Wizard - Step 2: Metadata (Regular)
```text
+-------------------------------------------------------------+
| [ UMS THESIS SUBMISSION ]               [ Logout ] [ John ] |
+-------------------------------------------------------------+
|                                                             |
|   1. Pathway  ----  (2) Metadata  ----  3. Upload           |
|                                                             |
|   Thesis Title:                                             |
|   [ Implementation of Self-Upload System...           ]     |
|                                                             |
|   Abstract:                                                 |
|   [ This research focuses on the optimization...      ]     |
|   [                                                   ]     |
|                                                             |
|   Supervisor Name:                                          |
|   [ Dr. Jane Doe                                      ]     |
|                                                             |
|   [ <- BACK ]                           [ NEXT -> ]         |
+-------------------------------------------------------------+
```

## 4. Student Wizard - Step 3: File Upload
```text
+-------------------------------------------------------------+
| [ UMS THESIS SUBMISSION ]               [ Logout ] [ John ] |
+-------------------------------------------------------------+
|                                                             |
|   1. Pathway  ----  2. Metadata  ----  (3) Upload           |
|                                                             |
|   Upload Documents:                                         |
|   +----------------------------------------------------+    |
|   |               [Upload Icon ]                       |    |
|   |     Drag & Drop PDF/DOCX files or Click to Browse  |    |
|   |               (Max 50MB per file)                  |    |
|   +----------------------------------------------------+    |
|                                                             |
|   Selected Files:                                           |
|   📄 chapter-1.pdf                           [ Remove ]     |
|   📄 final-thesis.pdf                        [ Remove ]     |
|                                                             |
|   [ <- BACK ]                           [ SUBMIT ]          |
+-------------------------------------------------------------+
```

## 5. Admin Dashboard
```text
+-------------------------------------------------------------+
| [UMS ADMINISTRATOR]                                [Logout] |
+-------------------------------------------------------------+
|                                                             |
|  Thesis Submissions                    [ 🔍 Search...   ]   |
|                                                             |
|  STUDENT        | TITLE & PATHWAY        | STATUS | ACTIONS |
|  ---------------+------------------------+--------+---------|
|  John Doe       | Analysis of AI...      | PENDING| [✓] [X] |
|  NIM: 1234      | [Regular] 12/03/2026   |        |         |
|  ---------------+------------------------+--------+---------|
|  Sarah Smith    | React Architecture...  | APPROVE|         |
|  NIM: 5678      | [OBE]     11/03/2026   |        |         |
|  ---------------+------------------------+--------+---------|
|                                                             |
+-------------------------------------------------------------+
```
