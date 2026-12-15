// Built by docs/build-replay.js from a real run. Do not edit by hand.
window.REPLAY = {
 "recordedAt": "2026-12-15T17:44:29.148Z",
 "runId": "2026-12-15T17:43:30",
 "verdict": "BLOCKED",
 "reasons": [
  "Assembly API returns the total mass of the assembly: Part and assembly masses are reported as 0 kg, possibly caused by commit b72e4d1 (bug confirmed)",
  "Drawing API renders the drawing as PDF: render service timed out (environment)",
  "Drawing page shows the default scale: Drawing default scale is now 1:2, test expects 1:1, possibly caused by commit d4e88f0 (test update waiting for review, fix verified)",
  "Export API returns the file type of an export: Export response field renamed, test reads the old name, possibly caused by commit e19b7c3 (test update waiting for review, fix verified)",
  "Export page lists the export formats: IGES is missing from the export format list, possibly caused by commit e7c21aa (needs a person to check)",
  "Part API returns the part mass in kg: Part and assembly masses are reported as 0 kg, possibly caused by commit b72e4d1 (bug confirmed)",
  "Part API lists the part revisions: test account session expired (environment)",
  "Part page saves the part: Save button renamed, test looks for old label, possibly caused by commit a1f3c09 (test update waiting for review, fix verified)",
  "Part page shows the correct mass: Part and assembly masses are reported as 0 kg, possibly caused by commit b72e4d1 (bug confirmed)",
  "Part page reaches the material service: material service is down (environment)"
 ],
 "nextSteps": "Check and file the draft bug report for \"returns the total mass of the assembly\", \"returns the part mass in kg\" and \"shows the correct mass\"; fix the environment problem in \"renders the drawing as PDF\"; review the proposed test update for \"shows the default scale\"; review the proposed test update for \"returns the file type of an export\"; find out why \"lists the export formats\" failed; renew the session of the test account that \"lists the part revisions\" uses; review the proposed test update for \"saves the part\"; get the material service running again.",
 "tests": [
  {
   "name": "Assembly API returns the assembly name",
   "title": "returns the assembly name",
   "passed": true,
   "api": true
  },
  {
   "name": "Assembly API lists the assembly parts",
   "title": "lists the assembly parts",
   "passed": true,
   "api": true
  },
  {
   "name": "Assembly API returns the total part count",
   "title": "returns the total part count",
   "passed": true,
   "api": true
  },
  {
   "name": "Assembly API returns the total mass of the assembly",
   "title": "returns the total mass of the assembly",
   "passed": false,
   "api": true
  },
  {
   "name": "Assembly API returns 404 for an unknown assembly",
   "title": "returns 404 for an unknown assembly",
   "passed": true,
   "api": true
  },
  {
   "name": "Assembly page shows the assembly name",
   "title": "shows the assembly name",
   "passed": true,
   "api": false
  },
  {
   "name": "Assembly page lists the parts of the assembly",
   "title": "lists the parts of the assembly",
   "passed": true,
   "api": false
  },
  {
   "name": "Assembly page shows the quantity of each part",
   "title": "shows the quantity of each part",
   "passed": true,
   "api": false
  },
  {
   "name": "Assembly page shows the number of parts in total",
   "title": "shows the number of parts in total",
   "passed": true,
   "api": false
  },
  {
   "name": "Assembly page highlights a part when it is clicked",
   "title": "highlights a part when it is clicked",
   "passed": true,
   "api": false
  },
  {
   "name": "Drawing API returns the drawing number",
   "title": "returns the drawing number",
   "passed": true,
   "api": true
  },
  {
   "name": "Drawing API returns the sheet size",
   "title": "returns the sheet size",
   "passed": true,
   "api": true
  },
  {
   "name": "Drawing API returns the drawing views",
   "title": "returns the drawing views",
   "passed": true,
   "api": true
  },
  {
   "name": "Drawing API renders the drawing as PDF",
   "title": "renders the drawing as PDF",
   "passed": false,
   "api": true
  },
  {
   "name": "Drawing API returns 404 for an unknown drawing",
   "title": "returns 404 for an unknown drawing",
   "passed": true,
   "api": true
  },
  {
   "name": "Drawing page shows the drawing number",
   "title": "shows the drawing number",
   "passed": true,
   "api": false
  },
  {
   "name": "Drawing page shows the sheet size",
   "title": "shows the sheet size",
   "passed": true,
   "api": false
  },
  {
   "name": "Drawing page shows the default scale",
   "title": "shows the default scale",
   "passed": false,
   "api": false
  },
  {
   "name": "Drawing page shows the drawing revision",
   "title": "shows the drawing revision",
   "passed": true,
   "api": false
  },
  {
   "name": "Drawing page lists the drawing views",
   "title": "lists the drawing views",
   "passed": true,
   "api": false
  },
  {
   "name": "Export API starts an export job",
   "title": "starts an export job",
   "passed": true,
   "api": true
  },
  {
   "name": "Export API returns the file type of an export",
   "title": "returns the file type of an export",
   "passed": false,
   "api": true
  },
  {
   "name": "Export API returns the export file name",
   "title": "returns the export file name",
   "passed": true,
   "api": true
  },
  {
   "name": "Export API finishes a STEP export",
   "title": "finishes a STEP export",
   "passed": false,
   "api": true
  },
  {
   "name": "Export API refuses an unknown export format",
   "title": "refuses an unknown export format",
   "passed": true,
   "api": true
  },
  {
   "name": "Export page lists the export formats",
   "title": "lists the export formats",
   "passed": false,
   "api": false
  },
  {
   "name": "Export page selects STEP by default",
   "title": "selects STEP by default",
   "passed": true,
   "api": false
  },
  {
   "name": "Export page shows the export file name",
   "title": "shows the export file name",
   "passed": true,
   "api": false
  },
  {
   "name": "Export page changes the file name with the format",
   "title": "changes the file name with the format",
   "passed": true,
   "api": false
  },
  {
   "name": "Export page starts an export",
   "title": "starts an export",
   "passed": true,
   "api": false
  },
  {
   "name": "Login API returns a session for a valid account",
   "title": "returns a session for a valid account",
   "passed": true,
   "api": true
  },
  {
   "name": "Login API refuses a wrong password",
   "title": "refuses a wrong password",
   "passed": true,
   "api": true
  },
  {
   "name": "Login API refuses an empty user name",
   "title": "refuses an empty user name",
   "passed": true,
   "api": true
  },
  {
   "name": "Login API signs out",
   "title": "signs out",
   "passed": true,
   "api": true
  },
  {
   "name": "Login page shows the sign-in form",
   "title": "shows the sign-in form",
   "passed": true,
   "api": false
  },
  {
   "name": "Login page signs in with a valid account",
   "title": "signs in with a valid account",
   "passed": true,
   "api": false
  },
  {
   "name": "Login page shows an error for a wrong password",
   "title": "shows an error for a wrong password",
   "passed": true,
   "api": false
  },
  {
   "name": "Login page hides the password while typing",
   "title": "hides the password while typing",
   "passed": true,
   "api": false
  },
  {
   "name": "Login page links to password help",
   "title": "links to password help",
   "passed": true,
   "api": false
  },
  {
   "name": "Part API returns the part name",
   "title": "returns the part name",
   "passed": true,
   "api": true
  },
  {
   "name": "Part API returns the part material",
   "title": "returns the part material",
   "passed": true,
   "api": true
  },
  {
   "name": "Part API returns the part mass in kg",
   "title": "returns the part mass in kg",
   "passed": false,
   "api": true
  },
  {
   "name": "Part API lists the part revisions",
   "title": "lists the part revisions",
   "passed": false,
   "api": true
  },
  {
   "name": "Part API returns 404 for an unknown part",
   "title": "returns 404 for an unknown part",
   "passed": true,
   "api": true
  },
  {
   "name": "Part page shows the page title",
   "title": "shows the page title",
   "passed": true,
   "api": false
  },
  {
   "name": "Part page shows the part name",
   "title": "shows the part name",
   "passed": true,
   "api": false
  },
  {
   "name": "Part page shows the material",
   "title": "shows the material",
   "passed": true,
   "api": false
  },
  {
   "name": "Part page shows the revision letter",
   "title": "shows the revision letter",
   "passed": true,
   "api": false
  },
  {
   "name": "Part page starts with status Ready",
   "title": "starts with status Ready",
   "passed": true,
   "api": false
  },
  {
   "name": "Part page exports the part",
   "title": "exports the part",
   "passed": true,
   "api": false
  },
  {
   "name": "Part page saves the part",
   "title": "saves the part",
   "passed": false,
   "api": false
  },
  {
   "name": "Part page shows the correct mass",
   "title": "shows the correct mass",
   "passed": false,
   "api": false
  },
  {
   "name": "Part page shows the preview",
   "title": "shows the preview",
   "passed": false,
   "api": false
  },
  {
   "name": "Part page reaches the material service",
   "title": "reaches the material service",
   "passed": false,
   "api": false
  }
 ],
 "reviews": [
  {
   "test": "Assembly API returns the total mass of the assembly",
   "title": "returns the total mass of the assembly",
   "label": "real_bug",
   "decidedBy": "Claude",
   "confidence": 0.85,
   "reason": "Part and assembly mass all return 0 instead of real values across API and UI, and the tests passed in all earlier builds. Possibly caused by the refactor that moved unit conversion into a helper.",
   "shortCause": "Part and assembly masses are reported as 0 kg",
   "reruns": [
    "failed"
   ],
   "result": "bug confirmed",
   "group": "needs_person",
   "output": "bugs/part-page-shows-the-correct-mass.md",
   "error": "Expected totalMassKg 17.21 but got 0",
   "causeGroup": [
    "Assembly API returns the total mass of the assembly",
    "Part API returns the part mass in kg",
    "Part page shows the correct mass"
   ],
   "groupedBy": "the same wrong value (mass = 0)",
   "suspectedCommit": "b72e4d1"
  },
  {
   "test": "Drawing API renders the drawing as PDF",
   "title": "renders the drawing as PDF",
   "label": "environment",
   "decidedBy": "rule",
   "confidence": 1,
   "reason": "The app answered 504 because the render service behind it did not answer in time. That service needs checking; the app itself reported it correctly.",
   "shortCause": "render service timed out",
   "reruns": [
    "failed",
    "failed",
    "failed"
   ],
   "result": "environment problem, still failing",
   "group": "needs_person",
   "error": "GET /api/drawings/DRW-1001/pdf returned 504 Gateway Timeout: Render service did not answer within 1000 ms"
  },
  {
   "test": "Drawing page shows the default scale",
   "title": "shows the default scale",
   "label": "expected_change",
   "decidedBy": "Claude",
   "confidence": 0.8,
   "reason": "The default scale became 1:2 for A3 sheets on purpose, and the test still expects 1:1. Possibly caused by the default scale change.",
   "shortCause": "Drawing default scale is now 1:2, test expects 1:1",
   "reruns": [],
   "result": "needs a test update",
   "group": "test_update",
   "output": "proposals/drawing-page-shows-the-default-scale.diff",
   "fix": {
    "verified": true,
    "note": "The test passed once with this change, in a temporary copy."
   },
   "error": "Expected scale 1:1 but got 1:2",
   "suspectedCommit": "d4e88f0"
  },
  {
   "test": "Export API returns the file type of an export",
   "title": "returns the file type of an export",
   "label": "expected_change",
   "decidedBy": "Claude",
   "confidence": 0.88,
   "reason": "The export API field was deliberately renamed from fileType to format, so the test reading fileType gets undefined. Possibly caused by that rename.",
   "shortCause": "Export response field renamed, test reads the old name",
   "reruns": [],
   "result": "needs a test update",
   "group": "test_update",
   "output": "proposals/export-api-returns-the-file-type-of-an-export.diff",
   "fix": {
    "verified": true,
    "note": "The test passed once with this change, in a temporary copy."
   },
   "error": "Expected fileType 'stl' but got undefined",
   "suspectedCommit": "e19b7c3"
  },
  {
   "test": "Export API finishes a STEP export",
   "title": "finishes a STEP export",
   "label": "flaky",
   "decidedBy": "Claude",
   "confidence": 0.85,
   "reason": "The test both passed and failed on the same commits (for example c02a9d5 and 8f4d2b6) and has passed_on_rerun results, with no related change.",
   "shortCause": "Export job sometimes takes longer than the 1 second wait",
   "reruns": [
    "passed"
   ],
   "result": "passed on rerun",
   "group": "passed_on_rerun",
   "error": "Export job job-4 was still running after 1000 ms",
   "flakyEvidence": "Failed, then passed on rerun, on commit 5c9b4f2 (build 117)"
  },
  {
   "test": "Export page lists the export formats",
   "title": "lists the export formats",
   "label": "unsure",
   "decidedBy": "Claude",
   "confidence": 0.5,
   "reason": "IGES is missing from the export list, possibly because of the change reading formats from the settings service, or from a planned IGES removal. The evidence does not show whether the removal is intended or a settings problem.",
   "shortCause": "IGES is missing from the export format list",
   "reruns": [],
   "result": "needs a person to check",
   "group": "needs_person",
   "error": "Expected formats STEP, IGES, STL, OBJ, PDF but got STEP, STL, OBJ, PDF",
   "suspectedCommit": "e7c21aa"
  },
  {
   "test": "Part API returns the part mass in kg",
   "title": "returns the part mass in kg",
   "label": "real_bug",
   "decidedBy": "Claude",
   "confidence": 0.85,
   "reason": "Part and assembly mass all return 0 instead of real values across API and UI, and the tests passed in all earlier builds. Possibly caused by the refactor that moved unit conversion into a helper.",
   "shortCause": "Part and assembly masses are reported as 0 kg",
   "reruns": [
    "failed"
   ],
   "result": "bug confirmed",
   "group": "needs_person",
   "output": "bugs/part-page-shows-the-correct-mass.md",
   "error": "Expected massKg 7.85 but got 0",
   "causeGroup": [
    "Assembly API returns the total mass of the assembly",
    "Part API returns the part mass in kg",
    "Part page shows the correct mass"
   ],
   "groupedBy": "the same wrong value (mass = 0)",
   "suspectedCommit": "b72e4d1"
  },
  {
   "test": "Part API lists the part revisions",
   "title": "lists the part revisions",
   "label": "environment",
   "decidedBy": "rule",
   "confidence": 1,
   "reason": "The API refused the test account with 401 because its session expired. The test account needs a new session; the app itself behaved correctly.",
   "shortCause": "test account session expired",
   "reruns": [
    "failed",
    "failed",
    "failed"
   ],
   "result": "environment problem, still failing",
   "group": "needs_person",
   "error": "GET /api/part/revisions returned 401 Unauthorized: Session expired"
  },
  {
   "test": "Part page saves the part",
   "title": "saves the part",
   "label": "expected_change",
   "decidedBy": "Claude",
   "confidence": 0.92,
   "reason": "The Save button was renamed to 'Save file', so the test's locator for text 'Save' finds nothing. Possibly caused by that rename.",
   "shortCause": "Save button renamed, test looks for old label",
   "reruns": [],
   "result": "needs a test update",
   "group": "test_update",
   "output": "proposals/part-page-saves-the-part.diff",
   "fix": {
    "verified": true,
    "note": "The test passed once with this change, in a temporary copy."
   },
   "error": "no such element: Unable to locate element: {\"method\":\"xpath\",\"selector\":\"//button[text()='Save']\"}",
   "suspectedCommit": "a1f3c09"
  },
  {
   "test": "Part page shows the correct mass",
   "title": "shows the correct mass",
   "label": "real_bug",
   "decidedBy": "Claude",
   "confidence": 0.85,
   "reason": "Part and assembly mass all return 0 instead of real values across API and UI, and the tests passed in all earlier builds. Possibly caused by the refactor that moved unit conversion into a helper.",
   "shortCause": "Part and assembly masses are reported as 0 kg",
   "reruns": [
    "failed"
   ],
   "result": "bug confirmed",
   "group": "needs_person",
   "output": "bugs/part-page-shows-the-correct-mass.md",
   "error": "Expected mass 7.85 but got 0",
   "causeGroup": [
    "Assembly API returns the total mass of the assembly",
    "Part API returns the part mass in kg",
    "Part page shows the correct mass"
   ],
   "groupedBy": "the same wrong value (mass = 0)",
   "suspectedCommit": "b72e4d1"
  },
  {
   "test": "Part page shows the preview",
   "title": "shows the preview",
   "label": "flaky",
   "decidedBy": "Claude",
   "confidence": 0.88,
   "reason": "The test has passed and failed on the same commits (7a2f4b1, 8f4d2b6, 5c9b4f2) and has several passed_on_rerun results, so it fails intermittently with a tight 1500 ms wait.",
   "shortCause": "Preview sometimes appears slower than the 1.5 second wait",
   "reruns": [
    "passed"
   ],
   "result": "passed on rerun",
   "group": "passed_on_rerun",
   "error": "Waiting for element to be located By(css selector, *[id=\"preview\"])",
   "flakyEvidence": "Passed and failed on commit 5c9b4f2 (builds 116 and 117)"
  },
  {
   "test": "Part page reaches the material service",
   "title": "reaches the material service",
   "label": "environment",
   "decidedBy": "rule",
   "confidence": 1,
   "reason": "Network error ECONNREFUSED: the service could not be reached.",
   "shortCause": "material service is down",
   "reruns": [
    "failed",
    "failed",
    "failed"
   ],
   "result": "environment problem, still failing",
   "group": "needs_person",
   "error": "connect ECONNREFUSED 127.0.0.1:5999"
  }
 ],
 "facts": {
  "triaged": 11,
  "toPerson": 1,
  "agentMs": 41143,
  "bugsReadyMs": 34759,
  "api": {
   "calls": 4,
   "inputTokens": 9900,
   "outputTokens": 1645,
   "costUsd": 0.03625
  },
  "groups": [
   {
    "label": "real_bug",
    "cause": "Part and assembly masses are reported as 0 kg",
    "tests": [
     "Assembly API returns the total mass of the assembly",
     "Part API returns the part mass in kg",
     "Part page shows the correct mass"
    ],
    "why": "the same wrong value (mass = 0)"
   },
   {
    "label": "environment",
    "cause": "render service timed out",
    "tests": [
     "Drawing API renders the drawing as PDF"
    ]
   },
   {
    "label": "expected_change",
    "cause": "Drawing default scale is now 1:2, test expects 1:1",
    "tests": [
     "Drawing page shows the default scale"
    ]
   },
   {
    "label": "expected_change",
    "cause": "Export response field renamed, test reads the old name",
    "tests": [
     "Export API returns the file type of an export"
    ]
   },
   {
    "label": "flaky",
    "cause": "Export job sometimes takes longer than the 1 second wait",
    "tests": [
     "Export API finishes a STEP export"
    ]
   },
   {
    "label": "unsure",
    "cause": "IGES is missing from the export format list",
    "tests": [
     "Export page lists the export formats"
    ]
   },
   {
    "label": "environment",
    "cause": "test account session expired",
    "tests": [
     "Part API lists the part revisions"
    ]
   },
   {
    "label": "expected_change",
    "cause": "Save button renamed, test looks for old label",
    "tests": [
     "Part page saves the part"
    ]
   },
   {
    "label": "flaky",
    "cause": "Preview sometimes appears slower than the 1.5 second wait",
    "tests": [
     "Part page shows the preview"
    ]
   },
   {
    "label": "environment",
    "cause": "material service is down",
    "tests": [
     "Part page reaches the material service"
    ]
   }
  ]
 },
 "exchanges": {
  "Assembly API returns the total mass of the assembly": {
   "request": {
    "method": "GET",
    "url": "http://localhost:3000/api/assemblies/hinge",
    "headers": {}
   },
   "response": {
    "status": 200,
    "statusText": "OK",
    "contentType": "application/json; charset=utf-8",
    "body": {
     "id": "hinge",
     "name": "Demo Hinge Assembly",
     "parts": [
      {
       "id": "bracket",
       "name": "Demo Bracket",
       "material": "Steel",
       "revision": "B",
       "massKg": 0,
       "quantity": 2
      },
      {
       "id": "pin",
       "name": "Demo Pin",
       "material": "Steel",
       "revision": "A",
       "massKg": 0,
       "quantity": 1
      },
      {
       "id": "plate",
       "name": "Demo Plate",
       "material": "Aluminium",
       "revision": "C",
       "massKg": 0,
       "quantity": 1
      }
     ],
     "partCount": 4,
     "totalMassKg": 0
    }
   }
  },
  "Drawing API renders the drawing as PDF": {
   "request": {
    "method": "GET",
    "url": "http://localhost:3000/api/drawings/DRW-1001/pdf",
    "headers": {}
   },
   "response": {
    "status": 504,
    "statusText": "Gateway Timeout",
    "contentType": "application/json; charset=utf-8",
    "body": {
     "error": "Render service did not answer within 1000 ms"
    }
   }
  },
  "Export API returns the file type of an export": {
   "request": {
    "method": "POST",
    "url": "http://localhost:3000/api/export",
    "headers": {
     "Content-Type": "application/json"
    },
    "body": {
     "format": "stl"
    }
   },
   "response": {
    "status": 202,
    "statusText": "Accepted",
    "contentType": "application/json; charset=utf-8",
    "body": {
     "jobId": "job-2",
     "format": "stl",
     "fileName": "demo-bracket.stl"
    }
   }
  },
  "Export API finishes a STEP export": {
   "request": {
    "method": "GET",
    "url": "http://localhost:3000/api/export/jobs/job-4",
    "headers": {}
   },
   "response": {
    "status": 200,
    "statusText": "OK",
    "contentType": "application/json; charset=utf-8",
    "body": {
     "jobId": "job-4",
     "state": "running"
    }
   }
  },
  "Part API returns the part mass in kg": {
   "request": {
    "method": "GET",
    "url": "http://localhost:3000/api/part",
    "headers": {}
   },
   "response": {
    "status": 200,
    "statusText": "OK",
    "contentType": "application/json; charset=utf-8",
    "body": {
     "id": "bracket",
     "name": "Demo Bracket",
     "material": "Steel",
     "revision": "B",
     "massKg": 0
    }
   }
  },
  "Part API lists the part revisions": {
   "request": {
    "method": "GET",
    "url": "http://localhost:3000/api/part/revisions",
    "headers": {
     "Authorization": "Bearer [hidden]"
    }
   },
   "response": {
    "status": 401,
    "statusText": "Unauthorized",
    "contentType": "application/json; charset=utf-8",
    "body": {
     "error": "Session expired",
     "expiredAt": "2026-12-15T00:00:00Z"
    }
   }
  }
 },
 "screenshots": {
  "Drawing page shows the default scale": "img/drawing-page-shows-the-default-scale.png",
  "Export page lists the export formats": "img/export-page-lists-the-export-formats.png",
  "Part page saves the part": "img/part-page-saves-the-part.png",
  "Part page shows the correct mass": "img/part-page-shows-the-correct-mass.png",
  "Part page shows the preview": "img/part-page-shows-the-preview.png",
  "Part page reaches the material service": "img/part-page-reaches-the-material-service.png"
 },
 "bugs": [
  {
   "tests": [
    "Assembly API returns the total mass of the assembly",
    "Part API returns the part mass in kg",
    "Part page shows the correct mass"
   ],
   "title": "Part and assembly masses are reported as 0 kg: 3 tests fail",
   "html": "<h3>Part and assembly masses are reported as 0 kg: 3 tests fail</h3>\n<p><strong>Build:</strong> local<br>\n<strong>Test run:</strong> 2026-12-15 17:43:30 UTC</p>\n<h4>Failing tests</h4>\n<p>These tests fail for the same reason, so they are one bug.</p>\n<table>\n<thead>\n<tr>\n<th>Test</th>\n<th>Type</th>\n<th>Error</th>\n</tr>\n</thead>\n<tbody>\n<tr>\n<td>Part page shows the correct mass</td>\n<td>Browser</td>\n<td>Expected mass 7.85 but got 0</td>\n</tr>\n<tr>\n<td>Assembly API returns the total mass of the assembly</td>\n<td>API</td>\n<td>Expected totalMassKg 17.21 but got 0</td>\n</tr>\n<tr>\n<td>Part API returns the part mass in kg</td>\n<td>API</td>\n<td>Expected massKg 7.85 but got 0</td>\n</tr>\n</tbody>\n</table>\n<h4>Suspected cause</h4>\n<p>Commit <code>b72e4d1</code> (2026-12-14, dev-two): &quot;Refactor the part and assembly API and move unit conversion into a helper&quot;<br>\nFiles changed: <code>app/server.js</code></p>\n<p>This is the agent's suggestion, based on the commit list. It has not read the app's code.</p>\n<h4>Steps to reproduce</h4>\n<ol>\n<li>Start the app with <code>npm start</code>.</li>\n<li>Open http://localhost:3000.</li>\n<li>Call GET /api/part and look at massKg; it shows 0 instead of 7.85. The part page Mass field also shows 0, and the hinge assembly totalMassKg is 0 instead of 17.21.</li>\n</ol>\n<p>To repeat the automated tests: <code>npx mocha --grep &quot;Part page shows the correct mass|Assembly API returns the total mass of the assembly|Part API returns the part mass in kg&quot;</code></p>\n<h4>Part page shows the correct mass (Browser)</h4>\n<h5>Expected result</h5>\n<p><code>7.85</code></p>\n<h5>Actual result</h5>\n<p><code>0</code></p>\n<h5>Log excerpt</h5>\n<pre><code>AssertionError [ERR_ASSERTION]: Expected mass 7.85 but got 0\n    at Context.&lt;anonymous&gt; (tests\\part-page.test.js:56:12)\n      + expected - actual\n      -0\n      +7.85\n</code></pre>\n<h5>History</h5>\n<table>\n<thead>\n<tr>\n<th>Date</th>\n<th>Build</th>\n<th>Result</th>\n</tr>\n</thead>\n<tbody>\n<tr>\n<td>2026-12-03</td>\n<td>109</td>\n<td>passed</td>\n</tr>\n<tr>\n<td>2026-12-04</td>\n<td>110</td>\n<td>passed</td>\n</tr>\n<tr>\n<td>2026-12-05</td>\n<td>111</td>\n<td>passed</td>\n</tr>\n<tr>\n<td>2026-12-07</td>\n<td>112</td>\n<td>passed</td>\n</tr>\n<tr>\n<td>2026-12-08</td>\n<td>113</td>\n<td>passed</td>\n</tr>\n<tr>\n<td>2026-12-09</td>\n<td>114</td>\n<td>passed</td>\n</tr>\n<tr>\n<td>2026-12-10</td>\n<td>115</td>\n<td>passed</td>\n</tr>\n<tr>\n<td>2026-12-11</td>\n<td>116</td>\n<td>passed</td>\n</tr>\n<tr>\n<td>2026-12-12</td>\n<td>117</td>\n<td>passed</td>\n</tr>\n<tr>\n<td>2026-12-13</td>\n<td>118</td>\n<td>passed</td>\n</tr>\n<tr>\n<td>2026-12-15</td>\n<td>local</td>\n<td>failed (this run)</td>\n</tr>\n</tbody>\n</table>\n<h4>Assembly API returns the total mass of the assembly (API)</h4>\n<h5>Expected result</h5>\n<p><code>17.21</code></p>\n<h5>Actual result</h5>\n<p><code>0</code></p>\n<h5>Request</h5>\n<pre><code class=\"language-http\">GET http://localhost:3000/api/assemblies/hinge\n</code></pre>\n<h5>Response</h5>\n<pre><code class=\"language-http\">200 OK\nContent-Type: application/json; charset=utf-8\n\n{\n  &quot;id&quot;: &quot;hinge&quot;,\n  &quot;name&quot;: &quot;Demo Hinge Assembly&quot;,\n  &quot;parts&quot;: [\n    {\n      &quot;id&quot;: &quot;bracket&quot;,\n      &quot;name&quot;: &quot;Demo Bracket&quot;,\n      &quot;material&quot;: &quot;Steel&quot;,\n      &quot;revision&quot;: &quot;B&quot;,\n      &quot;massKg&quot;: 0,\n      &quot;quantity&quot;: 2\n    },\n    {\n      &quot;id&quot;: &quot;pin&quot;,\n      &quot;name&quot;: &quot;Demo Pin&quot;,\n      &quot;material&quot;: &quot;Steel&quot;,\n      &quot;revision&quot;: &quot;A&quot;,\n      &quot;massKg&quot;: 0,\n      &quot;quantity&quot;: 1\n    },\n    {\n      &quot;id&quot;: &quot;plate&quot;,\n      &quot;name&quot;: &quot;Demo Plate&quot;,\n      &quot;material&quot;: &quot;Aluminium&quot;,\n      &quot;revision&quot;: &quot;C&quot;,\n      &quot;massKg&quot;: 0,\n      &quot;quantity&quot;: 1\n    }\n  ],\n  &quot;partCount&quot;: 4,\n  &quot;totalMassKg&quot;: 0\n}\n</code></pre>\n<h5>Log excerpt</h5>\n<pre><code>AssertionError [ERR_ASSERTION]: Expected totalMassKg 17.21 but got 0\n    at Context.&lt;anonymous&gt; (tests\\assembly-api.test.js:31:12)\n      + expected - actual\n      -0\n      +17.21\n</code></pre>\n<h5>History</h5>\n<table>\n<thead>\n<tr>\n<th>Date</th>\n<th>Build</th>\n<th>Result</th>\n</tr>\n</thead>\n<tbody>\n<tr>\n<td>2026-12-03</td>\n<td>109</td>\n<td>passed</td>\n</tr>\n<tr>\n<td>2026-12-04</td>\n<td>110</td>\n<td>passed</td>\n</tr>\n<tr>\n<td>2026-12-05</td>\n<td>111</td>\n<td>passed</td>\n</tr>\n<tr>\n<td>2026-12-07</td>\n<td>112</td>\n<td>passed</td>\n</tr>\n<tr>\n<td>2026-12-08</td>\n<td>113</td>\n<td>passed</td>\n</tr>\n<tr>\n<td>2026-12-09</td>\n<td>114</td>\n<td>passed</td>\n</tr>\n<tr>\n<td>2026-12-10</td>\n<td>115</td>\n<td>passed</td>\n</tr>\n<tr>\n<td>2026-12-11</td>\n<td>116</td>\n<td>passed</td>\n</tr>\n<tr>\n<td>2026-12-12</td>\n<td>117</td>\n<td>passed</td>\n</tr>\n<tr>\n<td>2026-12-13</td>\n<td>118</td>\n<td>passed</td>\n</tr>\n<tr>\n<td>2026-12-15</td>\n<td>local</td>\n<td>failed (this run)</td>\n</tr>\n</tbody>\n</table>\n<h4>Part API returns the part mass in kg (API)</h4>\n<h5>Expected result</h5>\n<p><code>7.85</code></p>\n<h5>Actual result</h5>\n<p><code>0</code></p>\n<h5>Request</h5>\n<pre><code class=\"language-http\">GET http://localhost:3000/api/part\n</code></pre>\n<h5>Response</h5>\n<pre><code class=\"language-http\">200 OK\nContent-Type: application/json; charset=utf-8\n\n{\n  &quot;id&quot;: &quot;bracket&quot;,\n  &quot;name&quot;: &quot;Demo Bracket&quot;,\n  &quot;material&quot;: &quot;Steel&quot;,\n  &quot;revision&quot;: &quot;B&quot;,\n  &quot;massKg&quot;: 0\n}\n</code></pre>\n<h5>Log excerpt</h5>\n<pre><code>AssertionError [ERR_ASSERTION]: Expected massKg 7.85 but got 0\n    at Context.&lt;anonymous&gt; (tests\\part-api.test.js:29:12)\n      + expected - actual\n      -0\n      +7.85\n</code></pre>\n<h5>History</h5>\n<table>\n<thead>\n<tr>\n<th>Date</th>\n<th>Build</th>\n<th>Result</th>\n</tr>\n</thead>\n<tbody>\n<tr>\n<td>2026-12-03</td>\n<td>109</td>\n<td>passed</td>\n</tr>\n<tr>\n<td>2026-12-04</td>\n<td>110</td>\n<td>passed</td>\n</tr>\n<tr>\n<td>2026-12-05</td>\n<td>111</td>\n<td>passed</td>\n</tr>\n<tr>\n<td>2026-12-07</td>\n<td>112</td>\n<td>passed</td>\n</tr>\n<tr>\n<td>2026-12-08</td>\n<td>113</td>\n<td>passed</td>\n</tr>\n<tr>\n<td>2026-12-09</td>\n<td>114</td>\n<td>passed</td>\n</tr>\n<tr>\n<td>2026-12-10</td>\n<td>115</td>\n<td>passed</td>\n</tr>\n<tr>\n<td>2026-12-11</td>\n<td>116</td>\n<td>passed</td>\n</tr>\n<tr>\n<td>2026-12-12</td>\n<td>117</td>\n<td>passed</td>\n</tr>\n<tr>\n<td>2026-12-13</td>\n<td>118</td>\n<td>passed</td>\n</tr>\n<tr>\n<td>2026-12-15</td>\n<td>local</td>\n<td>failed (this run)</td>\n</tr>\n</tbody>\n</table>\n<h4>Agent note</h4>\n<p>Draft written by the run-and-review agent. Please check it before filing.</p>\n<ul>\n<li>Label: real bug, decided by Claude</li>\n<li>Confidence: 0.85, 0.85, 0.85</li>\n<li>Reason: Part and assembly mass all return 0 instead of real values across API and UI, and the tests passed in all earlier builds. Possibly caused by the refactor that moved unit conversion into a helper.</li>\n<li>Each test failed again in one confirming rerun.</li>\n<li>Grouped because the triage gave these failures the same cause: <code>mass-shown-as-zero</code>.</li>\n</ul>\n"
  }
 ],
 "diffs": [
  {
   "test": "Drawing page shows the default scale",
   "text": "===================================================================\n--- a/tests/drawing-page.test.js\n+++ b/tests/drawing-page.test.js\n@@ -25,9 +25,9 @@\n   });\n \n   it('shows the default scale', async function () {\n     const scale = await textOf('scale');\n-    assert.strictEqual(scale, '1:1', `Expected scale 1:1 but got ${scale}`);\n+    assert.strictEqual(scale, '1:2', `Expected scale 1:2 but got ${scale}`);\n   });\n \n   it('shows the drawing revision', async function () {\n     assert.strictEqual(await textOf('revision'), 'B');\n",
   "fix": {
    "verified": true,
    "note": "The test passed once with this change, in a temporary copy."
   }
  },
  {
   "test": "Export API returns the file type of an export",
   "text": "===================================================================\n--- a/tests/export-api.test.js\n+++ b/tests/export-api.test.js\n@@ -15,9 +15,9 @@\n \n   it('returns the file type of an export', async function () {\n     const response = await call('POST', '/api/export', { body: { format: 'stl' } });\n     assert.strictEqual(response.status, 202, `POST /api/export returned ${response.status}`);\n-    assert.strictEqual(response.body.fileType, 'stl', `Expected fileType 'stl' but got ${response.body.fileType}`);\n+    assert.strictEqual(response.body.format, 'stl', `Expected format 'stl' but got ${response.body.format}`);\n   });\n \n   it('returns the export file name', async function () {\n     const response = await call('POST', '/api/export', { body: { format: 'pdf' } });\n",
   "fix": {
    "verified": true,
    "note": "The test passed once with this change, in a temporary copy."
   }
  },
  {
   "test": "Part page saves the part",
   "text": "===================================================================\n--- a/tests/part-page.test.js\n+++ b/tests/part-page.test.js\n@@ -43,9 +43,11 @@\n     assert.strictEqual(status, 'Exported');\n   });\n \n   it('saves the part', async function () {\n-    await driver.findElement(By.xpath(\"//button[text()='Save']\")).click();\n+    // Long-term fix: add a data-testid to this element in the app and select by that,\n+    // so that a label change does not break the test.\n+    await driver.findElement(By.xpath(\"//button[text()='Save file']\")).click();\n     const status = await driver.findElement(By.id('status')).getText();\n     assert.strictEqual(status, 'Saved');\n   });\n \n",
   "fix": {
    "verified": true,
    "note": "The test passed once with this change, in a temporary copy."
   }
  }
 ],
 "investigations": [
  {
   "time": "2026-12-15T17:45:09.775Z",
   "type": "investigation",
   "test": "Part page shows the correct mass",
   "runId": "2026-12-15T17:43:30",
   "from": "real",
   "dryRun": false,
   "steps": [
    {
     "number": 1,
     "tool": "check_recent_commits",
     "why": "See if a code change explains mass returning 0.",
     "status": "info",
     "outcome": "Read 7 recent commits."
    },
    {
     "number": 2,
     "tool": "read_test_code",
     "why": "See what the test checks.",
     "status": "info",
     "outcome": "Read 6 lines of test code."
    }
   ],
   "conclusion": {
    "label": "real_bug",
    "confidence": 0.88,
    "conclusion": "The part page now shows mass 0 instead of 7.85. The test is correct and passed in all 9 earlier builds. The only likely cause is the commit \"Refactor the part and assembly API and move unit conversion into a helper\", which changed the server code on 12-14. Part and assembly mass both return 0 across the API and UI, which fits a broken conversion.",
    "nextStep": "Ask dev-two to check the unit conversion helper in app/server.js (commit b72e4d1) and fix the mass calculation.",
    "by": "Claude"
   },
   "proposedFix": null,
   "seconds": 5,
   "api": {
    "calls": 2,
    "inputTokens": 5393,
    "outputTokens": 392,
    "costUsd": 0.014706
   }
  }
 ],
 "history": [
  {
   "date": "2026-11-24",
   "build": "101",
   "commit": "3c1d9e0",
   "author": "dev-one",
   "message": "Add the list of views to the drawing page",
   "results": {
    "Assembly API returns the assembly name": "passed",
    "Assembly API lists the assembly parts": "passed",
    "Assembly API returns the total part count": "passed",
    "Assembly API returns the total mass of the assembly": "passed",
    "Assembly API returns 404 for an unknown assembly": "passed",
    "Assembly page shows the assembly name": "passed",
    "Assembly page lists the parts of the assembly": "passed",
    "Assembly page shows the quantity of each part": "passed",
    "Assembly page shows the number of parts in total": "passed",
    "Assembly page highlights a part when it is clicked": "passed",
    "Drawing API returns the drawing number": "passed",
    "Drawing API returns the sheet size": "passed",
    "Drawing API returns the drawing views": "passed",
    "Drawing API renders the drawing as PDF": "passed",
    "Drawing API returns 404 for an unknown drawing": "passed",
    "Drawing page shows the drawing number": "passed",
    "Drawing page shows the sheet size": "passed",
    "Drawing page shows the default scale": "passed",
    "Drawing page shows the drawing revision": "passed",
    "Drawing page lists the drawing views": "passed",
    "Export API starts an export job": "passed",
    "Export API returns the file type of an export": "passed",
    "Export API returns the export file name": "passed",
    "Export API finishes a STEP export": "passed",
    "Export API refuses an unknown export format": "passed",
    "Export page lists the export formats": "passed",
    "Export page selects STEP by default": "passed",
    "Export page shows the export file name": "passed",
    "Export page changes the file name with the format": "passed",
    "Export page starts an export": "passed",
    "Login API returns a session for a valid account": "passed",
    "Login API refuses a wrong password": "passed",
    "Login API refuses an empty user name": "passed",
    "Login API signs out": "passed",
    "Login page shows the sign-in form": "passed",
    "Login page signs in with a valid account": "passed",
    "Login page shows an error for a wrong password": "passed",
    "Login page hides the password while typing": "passed",
    "Login page links to password help": "passed",
    "Part API returns the part name": "passed",
    "Part API returns the part material": "passed",
    "Part API returns the part mass in kg": "passed",
    "Part API lists the part revisions": "passed",
    "Part API returns 404 for an unknown part": "passed",
    "Part page shows the page title": "passed",
    "Part page shows the part name": "passed",
    "Part page shows the material": "passed",
    "Part page shows the revision letter": "passed",
    "Part page starts with status Ready": "passed",
    "Part page exports the part": "passed",
    "Part page saves the part": "passed",
    "Part page shows the correct mass": "passed",
    "Part page shows the preview": "passed",
    "Part page reaches the material service": "passed"
   }
  },
  {
   "date": "2026-11-25",
   "build": "102",
   "commit": "7a2f4b1",
   "author": "dev-three",
   "message": "Update the export page styles",
   "results": {
    "Assembly API returns the assembly name": "passed",
    "Assembly API lists the assembly parts": "passed",
    "Assembly API returns the total part count": "passed",
    "Assembly API returns the total mass of the assembly": "passed",
    "Assembly API returns 404 for an unknown assembly": "passed",
    "Assembly page shows the assembly name": "passed",
    "Assembly page lists the parts of the assembly": "passed",
    "Assembly page shows the quantity of each part": "passed",
    "Assembly page shows the number of parts in total": "passed",
    "Assembly page highlights a part when it is clicked": "passed",
    "Drawing API returns the drawing number": "passed",
    "Drawing API returns the sheet size": "passed",
    "Drawing API returns the drawing views": "passed",
    "Drawing API renders the drawing as PDF": "passed",
    "Drawing API returns 404 for an unknown drawing": "passed",
    "Drawing page shows the drawing number": "passed",
    "Drawing page shows the sheet size": "passed",
    "Drawing page shows the default scale": "passed",
    "Drawing page shows the drawing revision": "passed",
    "Drawing page lists the drawing views": "passed",
    "Export API starts an export job": "passed",
    "Export API returns the file type of an export": "passed",
    "Export API returns the export file name": "passed",
    "Export API finishes a STEP export": "passed",
    "Export API refuses an unknown export format": "passed",
    "Export page lists the export formats": "passed",
    "Export page selects STEP by default": "passed",
    "Export page shows the export file name": "passed",
    "Export page changes the file name with the format": "passed",
    "Export page starts an export": "passed",
    "Login API returns a session for a valid account": "passed",
    "Login API refuses a wrong password": "passed",
    "Login API refuses an empty user name": "passed",
    "Login API signs out": "passed",
    "Login page shows the sign-in form": "passed",
    "Login page signs in with a valid account": "passed",
    "Login page shows an error for a wrong password": "passed",
    "Login page hides the password while typing": "passed",
    "Login page links to password help": "passed",
    "Part API returns the part name": "passed",
    "Part API returns the part material": "passed",
    "Part API returns the part mass in kg": "passed",
    "Part API lists the part revisions": "passed",
    "Part API returns 404 for an unknown part": "passed",
    "Part page shows the page title": "passed",
    "Part page shows the part name": "passed",
    "Part page shows the material": "passed",
    "Part page shows the revision letter": "passed",
    "Part page starts with status Ready": "passed",
    "Part page exports the part": "passed",
    "Part page saves the part": "passed",
    "Part page shows the correct mass": "passed",
    "Part page shows the preview": "passed",
    "Part page reaches the material service": "passed"
   }
  },
  {
   "date": "2026-11-26",
   "build": "103",
   "commit": "7a2f4b1",
   "author": "dev-three",
   "message": "Update the export page styles",
   "results": {
    "Assembly API returns the assembly name": "passed",
    "Assembly API lists the assembly parts": "passed",
    "Assembly API returns the total part count": "passed",
    "Assembly API returns the total mass of the assembly": "passed",
    "Assembly API returns 404 for an unknown assembly": "passed",
    "Assembly page shows the assembly name": "passed",
    "Assembly page lists the parts of the assembly": "passed",
    "Assembly page shows the quantity of each part": "passed",
    "Assembly page shows the number of parts in total": "passed",
    "Assembly page highlights a part when it is clicked": "passed",
    "Drawing API returns the drawing number": "passed",
    "Drawing API returns the sheet size": "passed",
    "Drawing API returns the drawing views": "passed",
    "Drawing API renders the drawing as PDF": "passed",
    "Drawing API returns 404 for an unknown drawing": "passed",
    "Drawing page shows the drawing number": "passed",
    "Drawing page shows the sheet size": "passed",
    "Drawing page shows the default scale": "passed",
    "Drawing page shows the drawing revision": "passed",
    "Drawing page lists the drawing views": "passed",
    "Export API starts an export job": "passed",
    "Export API returns the file type of an export": "passed",
    "Export API returns the export file name": "passed",
    "Export API finishes a STEP export": "passed",
    "Export API refuses an unknown export format": "passed",
    "Export page lists the export formats": "passed",
    "Export page selects STEP by default": "passed",
    "Export page shows the export file name": "passed",
    "Export page changes the file name with the format": "passed",
    "Export page starts an export": "passed",
    "Login API returns a session for a valid account": "passed",
    "Login API refuses a wrong password": "passed",
    "Login API refuses an empty user name": "passed",
    "Login API signs out": "passed",
    "Login page shows the sign-in form": "passed",
    "Login page signs in with a valid account": "passed",
    "Login page shows an error for a wrong password": "passed",
    "Login page hides the password while typing": "passed",
    "Login page links to password help": "passed",
    "Part API returns the part name": "passed",
    "Part API returns the part material": "passed",
    "Part API returns the part mass in kg": "passed",
    "Part API lists the part revisions": "passed",
    "Part API returns 404 for an unknown part": "passed",
    "Part page shows the page title": "passed",
    "Part page shows the part name": "passed",
    "Part page shows the material": "passed",
    "Part page shows the revision letter": "passed",
    "Part page starts with status Ready": "passed",
    "Part page exports the part": "passed",
    "Part page saves the part": "passed",
    "Part page shows the correct mass": "passed",
    "Part page shows the preview": "failed",
    "Part page reaches the material service": "passed"
   }
  },
  {
   "date": "2026-11-27",
   "build": "104",
   "commit": "e5b03c7",
   "author": "dev-two",
   "message": "Load the assembly parts in one request",
   "results": {
    "Assembly API returns the assembly name": "passed",
    "Assembly API lists the assembly parts": "passed",
    "Assembly API returns the total part count": "passed",
    "Assembly API returns the total mass of the assembly": "passed",
    "Assembly API returns 404 for an unknown assembly": "passed",
    "Assembly page shows the assembly name": "passed",
    "Assembly page lists the parts of the assembly": "failed",
    "Assembly page shows the quantity of each part": "passed",
    "Assembly page shows the number of parts in total": "passed",
    "Assembly page highlights a part when it is clicked": "passed",
    "Drawing API returns the drawing number": "passed",
    "Drawing API returns the sheet size": "passed",
    "Drawing API returns the drawing views": "passed",
    "Drawing API renders the drawing as PDF": "passed",
    "Drawing API returns 404 for an unknown drawing": "passed",
    "Drawing page shows the drawing number": "passed",
    "Drawing page shows the sheet size": "passed",
    "Drawing page shows the default scale": "passed",
    "Drawing page shows the drawing revision": "passed",
    "Drawing page lists the drawing views": "passed",
    "Export API starts an export job": "passed",
    "Export API returns the file type of an export": "passed",
    "Export API returns the export file name": "passed",
    "Export API finishes a STEP export": "passed_on_rerun",
    "Export API refuses an unknown export format": "passed",
    "Export page lists the export formats": "passed",
    "Export page selects STEP by default": "passed",
    "Export page shows the export file name": "passed",
    "Export page changes the file name with the format": "passed",
    "Export page starts an export": "passed",
    "Login API returns a session for a valid account": "passed",
    "Login API refuses a wrong password": "passed",
    "Login API refuses an empty user name": "passed",
    "Login API signs out": "passed",
    "Login page shows the sign-in form": "passed",
    "Login page signs in with a valid account": "passed",
    "Login page shows an error for a wrong password": "passed",
    "Login page hides the password while typing": "passed",
    "Login page links to password help": "passed",
    "Part API returns the part name": "passed",
    "Part API returns the part material": "passed",
    "Part API returns the part mass in kg": "passed",
    "Part API lists the part revisions": "passed",
    "Part API returns 404 for an unknown part": "passed",
    "Part page shows the page title": "passed",
    "Part page shows the part name": "passed",
    "Part page shows the material": "passed",
    "Part page shows the revision letter": "passed",
    "Part page starts with status Ready": "passed",
    "Part page exports the part": "passed",
    "Part page saves the part": "passed",
    "Part page shows the correct mass": "passed",
    "Part page shows the preview": "passed",
    "Part page reaches the material service": "passed"
   }
  },
  {
   "date": "2026-11-28",
   "build": "105",
   "commit": "91d6a2f",
   "author": "dev-two",
   "message": "Fix the missing pin row in the assembly table",
   "results": {
    "Assembly API returns the assembly name": "passed",
    "Assembly API lists the assembly parts": "passed",
    "Assembly API returns the total part count": "passed",
    "Assembly API returns the total mass of the assembly": "passed",
    "Assembly API returns 404 for an unknown assembly": "passed",
    "Assembly page shows the assembly name": "passed",
    "Assembly page lists the parts of the assembly": "passed",
    "Assembly page shows the quantity of each part": "passed",
    "Assembly page shows the number of parts in total": "passed",
    "Assembly page highlights a part when it is clicked": "passed",
    "Drawing API returns the drawing number": "passed",
    "Drawing API returns the sheet size": "passed",
    "Drawing API returns the drawing views": "passed",
    "Drawing API renders the drawing as PDF": "passed",
    "Drawing API returns 404 for an unknown drawing": "passed",
    "Drawing page shows the drawing number": "passed",
    "Drawing page shows the sheet size": "passed",
    "Drawing page shows the default scale": "passed",
    "Drawing page shows the drawing revision": "passed",
    "Drawing page lists the drawing views": "passed",
    "Export API starts an export job": "passed",
    "Export API returns the file type of an export": "passed",
    "Export API returns the export file name": "passed",
    "Export API finishes a STEP export": "passed",
    "Export API refuses an unknown export format": "passed",
    "Export page lists the export formats": "passed",
    "Export page selects STEP by default": "passed",
    "Export page shows the export file name": "passed",
    "Export page changes the file name with the format": "passed",
    "Export page starts an export": "passed",
    "Login API returns a session for a valid account": "passed",
    "Login API refuses a wrong password": "passed",
    "Login API refuses an empty user name": "passed",
    "Login API signs out": "passed",
    "Login page shows the sign-in form": "passed",
    "Login page signs in with a valid account": "passed",
    "Login page shows an error for a wrong password": "passed",
    "Login page hides the password while typing": "passed",
    "Login page links to password help": "passed",
    "Part API returns the part name": "passed",
    "Part API returns the part material": "passed",
    "Part API returns the part mass in kg": "passed",
    "Part API lists the part revisions": "passed",
    "Part API returns 404 for an unknown part": "passed",
    "Part page shows the page title": "passed",
    "Part page shows the part name": "passed",
    "Part page shows the material": "passed",
    "Part page shows the revision letter": "passed",
    "Part page starts with status Ready": "passed",
    "Part page exports the part": "passed",
    "Part page saves the part": "passed",
    "Part page shows the correct mass": "passed",
    "Part page shows the preview": "passed_on_rerun",
    "Part page reaches the material service": "passed"
   }
  },
  {
   "date": "2026-11-30",
   "build": "106",
   "commit": "91d6a2f",
   "author": "dev-two",
   "message": "Fix the missing pin row in the assembly table",
   "results": {
    "Assembly API returns the assembly name": "passed",
    "Assembly API lists the assembly parts": "passed",
    "Assembly API returns the total part count": "passed",
    "Assembly API returns the total mass of the assembly": "passed",
    "Assembly API returns 404 for an unknown assembly": "passed",
    "Assembly page shows the assembly name": "passed",
    "Assembly page lists the parts of the assembly": "passed",
    "Assembly page shows the quantity of each part": "passed",
    "Assembly page shows the number of parts in total": "passed",
    "Assembly page highlights a part when it is clicked": "passed",
    "Drawing API returns the drawing number": "passed",
    "Drawing API returns the sheet size": "passed",
    "Drawing API returns the drawing views": "passed",
    "Drawing API renders the drawing as PDF": "passed",
    "Drawing API returns 404 for an unknown drawing": "passed",
    "Drawing page shows the drawing number": "passed",
    "Drawing page shows the sheet size": "passed",
    "Drawing page shows the default scale": "passed",
    "Drawing page shows the drawing revision": "passed",
    "Drawing page lists the drawing views": "passed",
    "Export API starts an export job": "passed",
    "Export API returns the file type of an export": "passed",
    "Export API returns the export file name": "passed",
    "Export API finishes a STEP export": "passed",
    "Export API refuses an unknown export format": "passed",
    "Export page lists the export formats": "passed",
    "Export page selects STEP by default": "passed",
    "Export page shows the export file name": "passed",
    "Export page changes the file name with the format": "passed",
    "Export page starts an export": "passed",
    "Login API returns a session for a valid account": "passed",
    "Login API refuses a wrong password": "passed",
    "Login API refuses an empty user name": "passed",
    "Login API signs out": "passed",
    "Login page shows the sign-in form": "passed",
    "Login page signs in with a valid account": "passed",
    "Login page shows an error for a wrong password": "passed",
    "Login page hides the password while typing": "passed",
    "Login page links to password help": "passed",
    "Part API returns the part name": "passed",
    "Part API returns the part material": "passed",
    "Part API returns the part mass in kg": "passed",
    "Part API lists the part revisions": "passed",
    "Part API returns 404 for an unknown part": "passed",
    "Part page shows the page title": "passed",
    "Part page shows the part name": "passed",
    "Part page shows the material": "passed",
    "Part page shows the revision letter": "passed",
    "Part page starts with status Ready": "passed",
    "Part page exports the part": "passed",
    "Part page saves the part": "passed",
    "Part page shows the correct mass": "passed",
    "Part page shows the preview": "passed",
    "Part page reaches the material service": "passed"
   }
  },
  {
   "date": "2026-12-01",
   "build": "107",
   "commit": "4f8e1b3",
   "author": "dev-five",
   "message": "Add a password help link to the sign-in page",
   "results": {
    "Assembly API returns the assembly name": "passed",
    "Assembly API lists the assembly parts": "passed",
    "Assembly API returns the total part count": "passed",
    "Assembly API returns the total mass of the assembly": "passed",
    "Assembly API returns 404 for an unknown assembly": "passed",
    "Assembly page shows the assembly name": "passed",
    "Assembly page lists the parts of the assembly": "passed",
    "Assembly page shows the quantity of each part": "passed",
    "Assembly page shows the number of parts in total": "passed",
    "Assembly page highlights a part when it is clicked": "passed",
    "Drawing API returns the drawing number": "passed",
    "Drawing API returns the sheet size": "passed",
    "Drawing API returns the drawing views": "passed",
    "Drawing API renders the drawing as PDF": "passed",
    "Drawing API returns 404 for an unknown drawing": "passed",
    "Drawing page shows the drawing number": "passed",
    "Drawing page shows the sheet size": "passed",
    "Drawing page shows the default scale": "passed",
    "Drawing page shows the drawing revision": "passed",
    "Drawing page lists the drawing views": "passed",
    "Export API starts an export job": "passed",
    "Export API returns the file type of an export": "passed",
    "Export API returns the export file name": "passed",
    "Export API finishes a STEP export": "failed",
    "Export API refuses an unknown export format": "passed",
    "Export page lists the export formats": "passed",
    "Export page selects STEP by default": "passed",
    "Export page shows the export file name": "passed",
    "Export page changes the file name with the format": "passed",
    "Export page starts an export": "passed",
    "Login API returns a session for a valid account": "passed",
    "Login API refuses a wrong password": "passed",
    "Login API refuses an empty user name": "passed",
    "Login API signs out": "passed",
    "Login page shows the sign-in form": "passed",
    "Login page signs in with a valid account": "passed",
    "Login page shows an error for a wrong password": "passed",
    "Login page hides the password while typing": "passed",
    "Login page links to password help": "passed",
    "Part API returns the part name": "passed",
    "Part API returns the part material": "passed",
    "Part API returns the part mass in kg": "passed",
    "Part API lists the part revisions": "passed",
    "Part API returns 404 for an unknown part": "passed",
    "Part page shows the page title": "passed",
    "Part page shows the part name": "passed",
    "Part page shows the material": "passed",
    "Part page shows the revision letter": "passed",
    "Part page starts with status Ready": "passed",
    "Part page exports the part": "passed",
    "Part page saves the part": "passed",
    "Part page shows the correct mass": "passed",
    "Part page shows the preview": "passed",
    "Part page reaches the material service": "passed"
   }
  },
  {
   "date": "2026-12-02",
   "build": "108",
   "commit": "c02a9d5",
   "author": "dev-four",
   "message": "Tidy the export job queue",
   "results": {
    "Assembly API returns the assembly name": "passed",
    "Assembly API lists the assembly parts": "passed",
    "Assembly API returns the total part count": "passed",
    "Assembly API returns the total mass of the assembly": "passed",
    "Assembly API returns 404 for an unknown assembly": "passed",
    "Assembly page shows the assembly name": "passed",
    "Assembly page lists the parts of the assembly": "passed",
    "Assembly page shows the quantity of each part": "passed",
    "Assembly page shows the number of parts in total": "passed",
    "Assembly page highlights a part when it is clicked": "passed",
    "Drawing API returns the drawing number": "passed",
    "Drawing API returns the sheet size": "passed",
    "Drawing API returns the drawing views": "passed",
    "Drawing API renders the drawing as PDF": "passed",
    "Drawing API returns 404 for an unknown drawing": "passed",
    "Drawing page shows the drawing number": "passed",
    "Drawing page shows the sheet size": "passed",
    "Drawing page shows the default scale": "passed",
    "Drawing page shows the drawing revision": "passed",
    "Drawing page lists the drawing views": "passed",
    "Export API starts an export job": "passed",
    "Export API returns the file type of an export": "passed",
    "Export API returns the export file name": "passed",
    "Export API finishes a STEP export": "passed",
    "Export API refuses an unknown export format": "passed",
    "Export page lists the export formats": "passed",
    "Export page selects STEP by default": "passed",
    "Export page shows the export file name": "passed",
    "Export page changes the file name with the format": "passed",
    "Export page starts an export": "passed",
    "Login API returns a session for a valid account": "passed",
    "Login API refuses a wrong password": "passed",
    "Login API refuses an empty user name": "passed",
    "Login API signs out": "passed",
    "Login page shows the sign-in form": "passed",
    "Login page signs in with a valid account": "passed",
    "Login page shows an error for a wrong password": "passed",
    "Login page hides the password while typing": "passed",
    "Login page links to password help": "passed",
    "Part API returns the part name": "passed",
    "Part API returns the part material": "passed",
    "Part API returns the part mass in kg": "passed",
    "Part API lists the part revisions": "passed",
    "Part API returns 404 for an unknown part": "passed",
    "Part page shows the page title": "passed",
    "Part page shows the part name": "passed",
    "Part page shows the material": "passed",
    "Part page shows the revision letter": "passed",
    "Part page starts with status Ready": "passed",
    "Part page exports the part": "passed",
    "Part page saves the part": "passed",
    "Part page shows the correct mass": "passed",
    "Part page shows the preview": "passed_on_rerun",
    "Part page reaches the material service": "passed"
   }
  },
  {
   "date": "2026-12-03",
   "build": "109",
   "commit": "c02a9d5",
   "author": "dev-four",
   "message": "Tidy the export job queue",
   "results": {
    "Assembly API returns the assembly name": "passed",
    "Assembly API lists the assembly parts": "passed",
    "Assembly API returns the total part count": "passed",
    "Assembly API returns the total mass of the assembly": "passed",
    "Assembly API returns 404 for an unknown assembly": "passed",
    "Assembly page shows the assembly name": "passed",
    "Assembly page lists the parts of the assembly": "passed",
    "Assembly page shows the quantity of each part": "passed",
    "Assembly page shows the number of parts in total": "passed",
    "Assembly page highlights a part when it is clicked": "passed",
    "Drawing API returns the drawing number": "passed",
    "Drawing API returns the sheet size": "passed",
    "Drawing API returns the drawing views": "passed",
    "Drawing API renders the drawing as PDF": "passed",
    "Drawing API returns 404 for an unknown drawing": "passed",
    "Drawing page shows the drawing number": "passed",
    "Drawing page shows the sheet size": "passed",
    "Drawing page shows the default scale": "passed",
    "Drawing page shows the drawing revision": "passed",
    "Drawing page lists the drawing views": "passed",
    "Export API starts an export job": "passed",
    "Export API returns the file type of an export": "passed",
    "Export API returns the export file name": "passed",
    "Export API finishes a STEP export": "failed",
    "Export API refuses an unknown export format": "passed",
    "Export page lists the export formats": "passed",
    "Export page selects STEP by default": "passed",
    "Export page shows the export file name": "passed",
    "Export page changes the file name with the format": "passed",
    "Export page starts an export": "passed",
    "Login API returns a session for a valid account": "passed",
    "Login API refuses a wrong password": "passed",
    "Login API refuses an empty user name": "passed",
    "Login API signs out": "passed",
    "Login page shows the sign-in form": "passed",
    "Login page signs in with a valid account": "passed",
    "Login page shows an error for a wrong password": "passed",
    "Login page hides the password while typing": "passed",
    "Login page links to password help": "passed",
    "Part API returns the part name": "passed",
    "Part API returns the part material": "passed",
    "Part API returns the part mass in kg": "passed",
    "Part API lists the part revisions": "passed",
    "Part API returns 404 for an unknown part": "passed",
    "Part page shows the page title": "passed",
    "Part page shows the part name": "passed",
    "Part page shows the material": "passed",
    "Part page shows the revision letter": "passed",
    "Part page starts with status Ready": "passed",
    "Part page exports the part": "passed",
    "Part page saves the part": "passed",
    "Part page shows the correct mass": "passed",
    "Part page shows the preview": "passed",
    "Part page reaches the material service": "passed"
   }
  },
  {
   "date": "2026-12-04",
   "build": "110",
   "commit": "6b7c3e8",
   "author": "dev-one",
   "message": "Show the revision letter on the part page",
   "results": {
    "Assembly API returns the assembly name": "passed",
    "Assembly API lists the assembly parts": "passed",
    "Assembly API returns the total part count": "passed",
    "Assembly API returns the total mass of the assembly": "passed",
    "Assembly API returns 404 for an unknown assembly": "passed",
    "Assembly page shows the assembly name": "passed",
    "Assembly page lists the parts of the assembly": "passed",
    "Assembly page shows the quantity of each part": "passed",
    "Assembly page shows the number of parts in total": "passed",
    "Assembly page highlights a part when it is clicked": "passed",
    "Drawing API returns the drawing number": "passed",
    "Drawing API returns the sheet size": "passed",
    "Drawing API returns the drawing views": "passed",
    "Drawing API renders the drawing as PDF": "passed",
    "Drawing API returns 404 for an unknown drawing": "passed",
    "Drawing page shows the drawing number": "passed",
    "Drawing page shows the sheet size": "passed",
    "Drawing page shows the default scale": "passed",
    "Drawing page shows the drawing revision": "passed",
    "Drawing page lists the drawing views": "passed",
    "Export API starts an export job": "passed",
    "Export API returns the file type of an export": "passed",
    "Export API returns the export file name": "passed",
    "Export API finishes a STEP export": "passed",
    "Export API refuses an unknown export format": "passed",
    "Export page lists the export formats": "passed",
    "Export page selects STEP by default": "passed",
    "Export page shows the export file name": "passed",
    "Export page changes the file name with the format": "passed",
    "Export page starts an export": "passed",
    "Login API returns a session for a valid account": "passed",
    "Login API refuses a wrong password": "passed",
    "Login API refuses an empty user name": "passed",
    "Login API signs out": "passed",
    "Login page shows the sign-in form": "passed",
    "Login page signs in with a valid account": "passed",
    "Login page shows an error for a wrong password": "passed",
    "Login page hides the password while typing": "passed",
    "Login page links to password help": "passed",
    "Part API returns the part name": "passed",
    "Part API returns the part material": "passed",
    "Part API returns the part mass in kg": "passed",
    "Part API lists the part revisions": "passed",
    "Part API returns 404 for an unknown part": "passed",
    "Part page shows the page title": "passed",
    "Part page shows the part name": "passed",
    "Part page shows the material": "passed",
    "Part page shows the revision letter": "passed",
    "Part page starts with status Ready": "passed",
    "Part page exports the part": "passed",
    "Part page saves the part": "passed",
    "Part page shows the correct mass": "passed",
    "Part page shows the preview": "passed",
    "Part page reaches the material service": "failed"
   }
  },
  {
   "date": "2026-12-05",
   "build": "111",
   "commit": "d93f1a4",
   "author": "dev-three",
   "message": "Add the sheet size to the drawing API",
   "results": {
    "Assembly API returns the assembly name": "passed",
    "Assembly API lists the assembly parts": "passed",
    "Assembly API returns the total part count": "passed",
    "Assembly API returns the total mass of the assembly": "passed",
    "Assembly API returns 404 for an unknown assembly": "passed",
    "Assembly page shows the assembly name": "passed",
    "Assembly page lists the parts of the assembly": "passed",
    "Assembly page shows the quantity of each part": "passed",
    "Assembly page shows the number of parts in total": "passed",
    "Assembly page highlights a part when it is clicked": "passed",
    "Drawing API returns the drawing number": "passed",
    "Drawing API returns the sheet size": "passed",
    "Drawing API returns the drawing views": "passed",
    "Drawing API renders the drawing as PDF": "failed",
    "Drawing API returns 404 for an unknown drawing": "passed",
    "Drawing page shows the drawing number": "passed",
    "Drawing page shows the sheet size": "passed",
    "Drawing page shows the default scale": "passed",
    "Drawing page shows the drawing revision": "passed",
    "Drawing page lists the drawing views": "passed",
    "Export API starts an export job": "passed",
    "Export API returns the file type of an export": "passed",
    "Export API returns the export file name": "passed",
    "Export API finishes a STEP export": "passed",
    "Export API refuses an unknown export format": "passed",
    "Export page lists the export formats": "passed",
    "Export page selects STEP by default": "passed",
    "Export page shows the export file name": "passed",
    "Export page changes the file name with the format": "passed",
    "Export page starts an export": "passed",
    "Login API returns a session for a valid account": "passed",
    "Login API refuses a wrong password": "passed",
    "Login API refuses an empty user name": "passed",
    "Login API signs out": "passed",
    "Login page shows the sign-in form": "passed",
    "Login page signs in with a valid account": "passed",
    "Login page shows an error for a wrong password": "passed",
    "Login page hides the password while typing": "passed",
    "Login page links to password help": "passed",
    "Part API returns the part name": "passed",
    "Part API returns the part material": "passed",
    "Part API returns the part mass in kg": "passed",
    "Part API lists the part revisions": "passed",
    "Part API returns 404 for an unknown part": "passed",
    "Part page shows the page title": "passed",
    "Part page shows the part name": "passed",
    "Part page shows the material": "passed",
    "Part page shows the revision letter": "passed",
    "Part page starts with status Ready": "passed",
    "Part page exports the part": "passed",
    "Part page saves the part": "passed",
    "Part page shows the correct mass": "passed",
    "Part page shows the preview": "passed_on_rerun",
    "Part page reaches the material service": "passed"
   }
  },
  {
   "date": "2026-12-07",
   "build": "112",
   "commit": "2e6a8c9",
   "author": "dev-five",
   "message": "Clearer error message on the sign-in page",
   "results": {
    "Assembly API returns the assembly name": "passed",
    "Assembly API lists the assembly parts": "passed",
    "Assembly API returns the total part count": "passed",
    "Assembly API returns the total mass of the assembly": "passed",
    "Assembly API returns 404 for an unknown assembly": "passed",
    "Assembly page shows the assembly name": "passed",
    "Assembly page lists the parts of the assembly": "passed",
    "Assembly page shows the quantity of each part": "passed",
    "Assembly page shows the number of parts in total": "passed",
    "Assembly page highlights a part when it is clicked": "passed",
    "Drawing API returns the drawing number": "passed",
    "Drawing API returns the sheet size": "passed",
    "Drawing API returns the drawing views": "passed",
    "Drawing API renders the drawing as PDF": "passed",
    "Drawing API returns 404 for an unknown drawing": "passed",
    "Drawing page shows the drawing number": "passed",
    "Drawing page shows the sheet size": "passed",
    "Drawing page shows the default scale": "passed",
    "Drawing page shows the drawing revision": "passed",
    "Drawing page lists the drawing views": "passed",
    "Export API starts an export job": "passed",
    "Export API returns the file type of an export": "passed",
    "Export API returns the export file name": "passed",
    "Export API finishes a STEP export": "passed_on_rerun",
    "Export API refuses an unknown export format": "passed",
    "Export page lists the export formats": "passed",
    "Export page selects STEP by default": "passed",
    "Export page shows the export file name": "passed",
    "Export page changes the file name with the format": "passed",
    "Export page starts an export": "passed",
    "Login API returns a session for a valid account": "passed",
    "Login API refuses a wrong password": "passed",
    "Login API refuses an empty user name": "passed",
    "Login API signs out": "passed",
    "Login page shows the sign-in form": "passed",
    "Login page signs in with a valid account": "passed",
    "Login page shows an error for a wrong password": "passed",
    "Login page hides the password while typing": "passed",
    "Login page links to password help": "passed",
    "Part API returns the part name": "passed",
    "Part API returns the part material": "passed",
    "Part API returns the part mass in kg": "passed",
    "Part API lists the part revisions": "passed",
    "Part API returns 404 for an unknown part": "passed",
    "Part page shows the page title": "passed",
    "Part page shows the part name": "passed",
    "Part page shows the material": "passed",
    "Part page shows the revision letter": "passed",
    "Part page starts with status Ready": "passed",
    "Part page exports the part": "passed",
    "Part page saves the part": "passed",
    "Part page shows the correct mass": "passed",
    "Part page shows the preview": "passed",
    "Part page reaches the material service": "passed"
   }
  },
  {
   "date": "2026-12-08",
   "build": "113",
   "commit": "8f4d2b6",
   "author": "dev-four",
   "message": "Load the part preview in the background",
   "results": {
    "Assembly API returns the assembly name": "passed",
    "Assembly API lists the assembly parts": "passed",
    "Assembly API returns the total part count": "passed",
    "Assembly API returns the total mass of the assembly": "passed",
    "Assembly API returns 404 for an unknown assembly": "passed",
    "Assembly page shows the assembly name": "passed",
    "Assembly page lists the parts of the assembly": "passed",
    "Assembly page shows the quantity of each part": "passed",
    "Assembly page shows the number of parts in total": "passed",
    "Assembly page highlights a part when it is clicked": "passed",
    "Drawing API returns the drawing number": "passed",
    "Drawing API returns the sheet size": "passed",
    "Drawing API returns the drawing views": "passed",
    "Drawing API renders the drawing as PDF": "passed",
    "Drawing API returns 404 for an unknown drawing": "passed",
    "Drawing page shows the drawing number": "passed",
    "Drawing page shows the sheet size": "passed",
    "Drawing page shows the default scale": "passed",
    "Drawing page shows the drawing revision": "passed",
    "Drawing page lists the drawing views": "passed",
    "Export API starts an export job": "passed",
    "Export API returns the file type of an export": "passed",
    "Export API returns the export file name": "passed",
    "Export API finishes a STEP export": "passed",
    "Export API refuses an unknown export format": "passed",
    "Export page lists the export formats": "passed",
    "Export page selects STEP by default": "passed",
    "Export page shows the export file name": "passed",
    "Export page changes the file name with the format": "passed",
    "Export page starts an export": "passed",
    "Login API returns a session for a valid account": "passed",
    "Login API refuses a wrong password": "passed",
    "Login API refuses an empty user name": "passed",
    "Login API signs out": "passed",
    "Login page shows the sign-in form": "passed",
    "Login page signs in with a valid account": "passed",
    "Login page shows an error for a wrong password": "passed",
    "Login page hides the password while typing": "passed",
    "Login page links to password help": "passed",
    "Part API returns the part name": "passed",
    "Part API returns the part material": "passed",
    "Part API returns the part mass in kg": "passed",
    "Part API lists the part revisions": "passed",
    "Part API returns 404 for an unknown part": "passed",
    "Part page shows the page title": "passed",
    "Part page shows the part name": "passed",
    "Part page shows the material": "passed",
    "Part page shows the revision letter": "passed",
    "Part page starts with status Ready": "passed",
    "Part page exports the part": "passed",
    "Part page saves the part": "passed",
    "Part page shows the correct mass": "passed",
    "Part page shows the preview": "failed",
    "Part page reaches the material service": "passed"
   }
  },
  {
   "date": "2026-12-09",
   "build": "114",
   "commit": "8f4d2b6",
   "author": "dev-four",
   "message": "Load the part preview in the background",
   "results": {
    "Assembly API returns the assembly name": "passed",
    "Assembly API lists the assembly parts": "passed",
    "Assembly API returns the total part count": "passed",
    "Assembly API returns the total mass of the assembly": "passed",
    "Assembly API returns 404 for an unknown assembly": "passed",
    "Assembly page shows the assembly name": "passed",
    "Assembly page lists the parts of the assembly": "passed",
    "Assembly page shows the quantity of each part": "passed",
    "Assembly page shows the number of parts in total": "passed",
    "Assembly page highlights a part when it is clicked": "passed",
    "Drawing API returns the drawing number": "passed",
    "Drawing API returns the sheet size": "passed",
    "Drawing API returns the drawing views": "passed",
    "Drawing API renders the drawing as PDF": "passed",
    "Drawing API returns 404 for an unknown drawing": "passed",
    "Drawing page shows the drawing number": "passed",
    "Drawing page shows the sheet size": "passed",
    "Drawing page shows the default scale": "passed",
    "Drawing page shows the drawing revision": "passed",
    "Drawing page lists the drawing views": "passed",
    "Export API starts an export job": "passed",
    "Export API returns the file type of an export": "passed",
    "Export API returns the export file name": "passed",
    "Export API finishes a STEP export": "failed",
    "Export API refuses an unknown export format": "passed",
    "Export page lists the export formats": "passed",
    "Export page selects STEP by default": "passed",
    "Export page shows the export file name": "passed",
    "Export page changes the file name with the format": "passed",
    "Export page starts an export": "passed",
    "Login API returns a session for a valid account": "passed",
    "Login API refuses a wrong password": "passed",
    "Login API refuses an empty user name": "passed",
    "Login API signs out": "passed",
    "Login page shows the sign-in form": "passed",
    "Login page signs in with a valid account": "passed",
    "Login page shows an error for a wrong password": "passed",
    "Login page hides the password while typing": "passed",
    "Login page links to password help": "passed",
    "Part API returns the part name": "passed",
    "Part API returns the part material": "passed",
    "Part API returns the part mass in kg": "passed",
    "Part API lists the part revisions": "passed",
    "Part API returns 404 for an unknown part": "passed",
    "Part page shows the page title": "passed",
    "Part page shows the part name": "passed",
    "Part page shows the material": "passed",
    "Part page shows the revision letter": "passed",
    "Part page starts with status Ready": "passed",
    "Part page exports the part": "passed",
    "Part page saves the part": "passed",
    "Part page shows the correct mass": "passed",
    "Part page shows the preview": "passed",
    "Part page reaches the material service": "passed"
   }
  },
  {
   "date": "2026-12-10",
   "build": "115",
   "commit": "a07e5d1",
   "author": "dev-two",
   "message": "Answer 404 for unknown assemblies",
   "results": {
    "Assembly API returns the assembly name": "passed",
    "Assembly API lists the assembly parts": "passed",
    "Assembly API returns the total part count": "passed",
    "Assembly API returns the total mass of the assembly": "passed",
    "Assembly API returns 404 for an unknown assembly": "passed",
    "Assembly page shows the assembly name": "passed",
    "Assembly page lists the parts of the assembly": "passed",
    "Assembly page shows the quantity of each part": "passed",
    "Assembly page shows the number of parts in total": "passed",
    "Assembly page highlights a part when it is clicked": "passed",
    "Drawing API returns the drawing number": "passed",
    "Drawing API returns the sheet size": "passed",
    "Drawing API returns the drawing views": "passed",
    "Drawing API renders the drawing as PDF": "passed",
    "Drawing API returns 404 for an unknown drawing": "passed",
    "Drawing page shows the drawing number": "passed",
    "Drawing page shows the sheet size": "passed",
    "Drawing page shows the default scale": "passed",
    "Drawing page shows the drawing revision": "passed",
    "Drawing page lists the drawing views": "passed",
    "Export API starts an export job": "passed",
    "Export API returns the file type of an export": "passed",
    "Export API returns the export file name": "passed",
    "Export API finishes a STEP export": "passed",
    "Export API refuses an unknown export format": "passed",
    "Export page lists the export formats": "passed",
    "Export page selects STEP by default": "passed",
    "Export page shows the export file name": "passed",
    "Export page changes the file name with the format": "passed",
    "Export page starts an export": "passed",
    "Login API returns a session for a valid account": "passed",
    "Login API refuses a wrong password": "passed",
    "Login API refuses an empty user name": "passed",
    "Login API signs out": "passed",
    "Login page shows the sign-in form": "passed",
    "Login page signs in with a valid account": "passed",
    "Login page shows an error for a wrong password": "passed",
    "Login page hides the password while typing": "passed",
    "Login page links to password help": "passed",
    "Part API returns the part name": "passed",
    "Part API returns the part material": "passed",
    "Part API returns the part mass in kg": "passed",
    "Part API lists the part revisions": "passed",
    "Part API returns 404 for an unknown part": "passed",
    "Part page shows the page title": "passed",
    "Part page shows the part name": "passed",
    "Part page shows the material": "passed",
    "Part page shows the revision letter": "passed",
    "Part page starts with status Ready": "passed",
    "Part page exports the part": "passed",
    "Part page saves the part": "passed",
    "Part page shows the correct mass": "passed",
    "Part page shows the preview": "passed",
    "Part page reaches the material service": "passed"
   }
  },
  {
   "date": "2026-12-11",
   "build": "116",
   "commit": "5c9b4f2",
   "author": "dev-one",
   "message": "Update the text on the export page",
   "results": {
    "Assembly API returns the assembly name": "passed",
    "Assembly API lists the assembly parts": "passed",
    "Assembly API returns the total part count": "passed",
    "Assembly API returns the total mass of the assembly": "passed",
    "Assembly API returns 404 for an unknown assembly": "passed",
    "Assembly page shows the assembly name": "passed",
    "Assembly page lists the parts of the assembly": "passed",
    "Assembly page shows the quantity of each part": "passed",
    "Assembly page shows the number of parts in total": "passed",
    "Assembly page highlights a part when it is clicked": "passed",
    "Drawing API returns the drawing number": "passed",
    "Drawing API returns the sheet size": "passed",
    "Drawing API returns the drawing views": "passed",
    "Drawing API renders the drawing as PDF": "passed",
    "Drawing API returns 404 for an unknown drawing": "passed",
    "Drawing page shows the drawing number": "passed",
    "Drawing page shows the sheet size": "passed",
    "Drawing page shows the default scale": "passed",
    "Drawing page shows the drawing revision": "passed",
    "Drawing page lists the drawing views": "passed",
    "Export API starts an export job": "passed",
    "Export API returns the file type of an export": "passed",
    "Export API returns the export file name": "passed",
    "Export API finishes a STEP export": "passed",
    "Export API refuses an unknown export format": "passed",
    "Export page lists the export formats": "passed",
    "Export page selects STEP by default": "passed",
    "Export page shows the export file name": "passed",
    "Export page changes the file name with the format": "passed",
    "Export page starts an export": "passed",
    "Login API returns a session for a valid account": "passed",
    "Login API refuses a wrong password": "passed",
    "Login API refuses an empty user name": "passed",
    "Login API signs out": "passed",
    "Login page shows the sign-in form": "passed",
    "Login page signs in with a valid account": "passed",
    "Login page shows an error for a wrong password": "passed",
    "Login page hides the password while typing": "passed",
    "Login page links to password help": "passed",
    "Part API returns the part name": "passed",
    "Part API returns the part material": "passed",
    "Part API returns the part mass in kg": "passed",
    "Part API lists the part revisions": "passed",
    "Part API returns 404 for an unknown part": "passed",
    "Part page shows the page title": "passed",
    "Part page shows the part name": "passed",
    "Part page shows the material": "passed",
    "Part page shows the revision letter": "passed",
    "Part page starts with status Ready": "passed",
    "Part page exports the part": "passed",
    "Part page saves the part": "passed",
    "Part page shows the correct mass": "passed",
    "Part page shows the preview": "failed",
    "Part page reaches the material service": "passed"
   }
  },
  {
   "date": "2026-12-12",
   "build": "117",
   "commit": "5c9b4f2",
   "author": "dev-one",
   "message": "Update the text on the export page",
   "results": {
    "Assembly API returns the assembly name": "passed",
    "Assembly API lists the assembly parts": "passed",
    "Assembly API returns the total part count": "passed",
    "Assembly API returns the total mass of the assembly": "passed",
    "Assembly API returns 404 for an unknown assembly": "passed",
    "Assembly page shows the assembly name": "passed",
    "Assembly page lists the parts of the assembly": "passed",
    "Assembly page shows the quantity of each part": "passed",
    "Assembly page shows the number of parts in total": "passed",
    "Assembly page highlights a part when it is clicked": "passed",
    "Drawing API returns the drawing number": "passed",
    "Drawing API returns the sheet size": "passed",
    "Drawing API returns the drawing views": "passed",
    "Drawing API renders the drawing as PDF": "passed",
    "Drawing API returns 404 for an unknown drawing": "passed",
    "Drawing page shows the drawing number": "passed",
    "Drawing page shows the sheet size": "passed",
    "Drawing page shows the default scale": "passed",
    "Drawing page shows the drawing revision": "passed",
    "Drawing page lists the drawing views": "passed",
    "Export API starts an export job": "passed",
    "Export API returns the file type of an export": "passed",
    "Export API returns the export file name": "passed",
    "Export API finishes a STEP export": "passed_on_rerun",
    "Export API refuses an unknown export format": "passed",
    "Export page lists the export formats": "passed",
    "Export page selects STEP by default": "passed",
    "Export page shows the export file name": "passed",
    "Export page changes the file name with the format": "passed",
    "Export page starts an export": "passed",
    "Login API returns a session for a valid account": "passed",
    "Login API refuses a wrong password": "passed",
    "Login API refuses an empty user name": "passed",
    "Login API signs out": "passed",
    "Login page shows the sign-in form": "passed",
    "Login page signs in with a valid account": "passed",
    "Login page shows an error for a wrong password": "passed",
    "Login page hides the password while typing": "passed",
    "Login page links to password help": "passed",
    "Part API returns the part name": "passed",
    "Part API returns the part material": "passed",
    "Part API returns the part mass in kg": "passed",
    "Part API lists the part revisions": "passed",
    "Part API returns 404 for an unknown part": "passed",
    "Part page shows the page title": "passed",
    "Part page shows the part name": "passed",
    "Part page shows the material": "passed",
    "Part page shows the revision letter": "passed",
    "Part page starts with status Ready": "passed",
    "Part page exports the part": "passed",
    "Part page saves the part": "passed",
    "Part page shows the correct mass": "passed",
    "Part page shows the preview": "passed",
    "Part page reaches the material service": "passed"
   }
  },
  {
   "date": "2026-12-13",
   "build": "118",
   "commit": "f1e6c80",
   "author": "dev-three",
   "message": "Show the export file name",
   "results": {
    "Assembly API returns the assembly name": "passed",
    "Assembly API lists the assembly parts": "passed",
    "Assembly API returns the total part count": "passed",
    "Assembly API returns the total mass of the assembly": "passed",
    "Assembly API returns 404 for an unknown assembly": "passed",
    "Assembly page shows the assembly name": "passed",
    "Assembly page lists the parts of the assembly": "passed",
    "Assembly page shows the quantity of each part": "passed",
    "Assembly page shows the number of parts in total": "passed",
    "Assembly page highlights a part when it is clicked": "passed",
    "Drawing API returns the drawing number": "passed",
    "Drawing API returns the sheet size": "passed",
    "Drawing API returns the drawing views": "passed",
    "Drawing API renders the drawing as PDF": "passed",
    "Drawing API returns 404 for an unknown drawing": "passed",
    "Drawing page shows the drawing number": "passed",
    "Drawing page shows the sheet size": "passed",
    "Drawing page shows the default scale": "passed",
    "Drawing page shows the drawing revision": "passed",
    "Drawing page lists the drawing views": "passed",
    "Export API starts an export job": "passed",
    "Export API returns the file type of an export": "passed",
    "Export API returns the export file name": "passed",
    "Export API finishes a STEP export": "passed",
    "Export API refuses an unknown export format": "passed",
    "Export page lists the export formats": "passed",
    "Export page selects STEP by default": "passed",
    "Export page shows the export file name": "passed",
    "Export page changes the file name with the format": "passed",
    "Export page starts an export": "passed",
    "Login API returns a session for a valid account": "passed",
    "Login API refuses a wrong password": "passed",
    "Login API refuses an empty user name": "passed",
    "Login API signs out": "passed",
    "Login page shows the sign-in form": "passed",
    "Login page signs in with a valid account": "passed",
    "Login page shows an error for a wrong password": "passed",
    "Login page hides the password while typing": "passed",
    "Login page links to password help": "passed",
    "Part API returns the part name": "passed",
    "Part API returns the part material": "passed",
    "Part API returns the part mass in kg": "passed",
    "Part API lists the part revisions": "passed",
    "Part API returns 404 for an unknown part": "passed",
    "Part page shows the page title": "passed",
    "Part page shows the part name": "passed",
    "Part page shows the material": "passed",
    "Part page shows the revision letter": "passed",
    "Part page starts with status Ready": "passed",
    "Part page exports the part": "passed",
    "Part page saves the part": "passed",
    "Part page shows the correct mass": "passed",
    "Part page shows the preview": "passed",
    "Part page reaches the material service": "passed"
   }
  },
  {
   "date": "2026-12-15",
   "build": "local",
   "results": {
    "Assembly API returns the assembly name": "passed",
    "Assembly API lists the assembly parts": "passed",
    "Assembly API returns the total part count": "passed",
    "Assembly API returns the total mass of the assembly": "failed",
    "Assembly API returns 404 for an unknown assembly": "passed",
    "Assembly page shows the assembly name": "passed",
    "Assembly page lists the parts of the assembly": "passed",
    "Assembly page shows the quantity of each part": "passed",
    "Assembly page shows the number of parts in total": "passed",
    "Assembly page highlights a part when it is clicked": "passed",
    "Drawing API returns the drawing number": "passed",
    "Drawing API returns the sheet size": "passed",
    "Drawing API returns the drawing views": "passed",
    "Drawing API renders the drawing as PDF": "failed",
    "Drawing API returns 404 for an unknown drawing": "passed",
    "Drawing page shows the drawing number": "passed",
    "Drawing page shows the sheet size": "passed",
    "Drawing page shows the default scale": "failed",
    "Drawing page shows the drawing revision": "passed",
    "Drawing page lists the drawing views": "passed",
    "Export API starts an export job": "passed",
    "Export API returns the file type of an export": "failed",
    "Export API returns the export file name": "passed",
    "Export API finishes a STEP export": "passed_on_rerun",
    "Export API refuses an unknown export format": "passed",
    "Export page lists the export formats": "failed",
    "Export page selects STEP by default": "passed",
    "Export page shows the export file name": "passed",
    "Export page changes the file name with the format": "passed",
    "Export page starts an export": "passed",
    "Login API returns a session for a valid account": "passed",
    "Login API refuses a wrong password": "passed",
    "Login API refuses an empty user name": "passed",
    "Login API signs out": "passed",
    "Login page shows the sign-in form": "passed",
    "Login page signs in with a valid account": "passed",
    "Login page shows an error for a wrong password": "passed",
    "Login page hides the password while typing": "passed",
    "Login page links to password help": "passed",
    "Part API returns the part name": "passed",
    "Part API returns the part material": "passed",
    "Part API returns the part mass in kg": "failed",
    "Part API lists the part revisions": "failed",
    "Part API returns 404 for an unknown part": "passed",
    "Part page shows the page title": "passed",
    "Part page shows the part name": "passed",
    "Part page shows the material": "passed",
    "Part page shows the revision letter": "passed",
    "Part page starts with status Ready": "passed",
    "Part page exports the part": "passed",
    "Part page saves the part": "failed",
    "Part page shows the correct mass": "failed",
    "Part page shows the preview": "passed_on_rerun",
    "Part page reaches the material service": "failed"
   }
  }
 ],
 "accuracy": {
  "time": "2026-12-15T17:45:01.798Z",
  "matched": 26,
  "checked": 28,
  "total": 28,
  "byLabel": {
   "environment": {
    "matched": 6,
    "total": 6
   },
   "expected_change": {
    "matched": 6,
    "total": 6
   },
   "real_bug": {
    "matched": 6,
    "total": 7
   },
   "flaky": {
    "matched": 5,
    "total": 5
   },
   "unsure": {
    "matched": 3,
    "total": 4
   }
  },
  "questions": 23,
  "costUsd": 0.054876,
  "mismatches": [
   {
    "name": "Order list sorts by date",
    "expected": "real_bug",
    "got": "unsure",
    "reason": "Claude suggested real_bug, but its confidence is below 0.6. The sort result is wrong (Jan before Feb in a descending list), and the failure started in build 4 with no related recent change in the list."
   },
   {
    "name": "Report page shows the monthly total",
    "expected": "unsure",
    "got": "environment",
    "reason": "The numbers come from a shared test database, and the total differs slightly (4,195 vs 4,210), pointing to changed test data rather than a code change."
   }
  ]
 },
 "sampleData": true,
 "recentChanges": [
  {
   "id": "a1f3c09",
   "date": "2026-12-14",
   "author": "dev-one",
   "message": "Rename the Save button to 'Save file' on the part page",
   "files": [
    "app/public/index.html"
   ]
  },
  {
   "id": "b72e4d1",
   "date": "2026-12-14",
   "author": "dev-two",
   "message": "Refactor the part and assembly API and move unit conversion into a helper",
   "files": [
    "app/server.js"
   ]
  },
  {
   "id": "d4e88f0",
   "date": "2026-12-14",
   "author": "dev-three",
   "message": "Make 1:2 the default drawing scale for A3 sheets",
   "files": [
    "app/server.js"
   ]
  },
  {
   "id": "e19b7c3",
   "date": "2026-12-14",
   "author": "dev-two",
   "message": "Rename the fileType field to format in the export API response",
   "files": [
    "app/server.js"
   ]
  },
  {
   "id": "e7c21aa",
   "date": "2026-12-14",
   "author": "dev-four",
   "message": "Read the export format list from the settings service instead of a fixed list",
   "files": [
    "app/server.js"
   ]
  },
  {
   "id": "f2b6a90",
   "date": "2026-12-14",
   "author": "dev-four",
   "message": "Docs: mark IGES export as legacy, removal planned for a later release",
   "files": [
    "docs/export-formats.md"
   ]
  },
  {
   "id": "c5580ab",
   "date": "2026-12-14",
   "author": "dev-one",
   "message": "Adjust page spacing and fonts",
   "files": [
    "app/public/sample.css"
   ]
  }
 ]
};
