/* The engine's default config: the expert template's defaults as of Dec 8, 2026 (DREAMS_Assessment_Engine_Template.xlsx),
 * with the kindergarten standards master list (final list, Dec 9: 28 codes, 21 skills and 7 SEL and executive-function
 * observations, plus five executive-function observations, each tied to a related DEPR task) and the
 * Measures tab (target language and response modes per measure).
 * NOT YET REVIEWED BY THE EXPERTS. Pages that show a plan built from it must say "default, not expert-reviewed".
 * When the experts return the filled template, run scripts/template_to_config.py on it and store the result as a new
 * engine_config version; do not hand-edit numbers here. The unit map is empty: it comes from each unit's Unit_Map
 * (the template's Unit3_Map_proposed is the proposal for Unit 3). */
import type { Config } from './engine.ts';

export const DEFAULT_CONFIG: Config = {
 "version": "defaults-2026-12-09-k-standards-final",
 "settings": {
  "Bar": 0.8,
  "Conf": 0.9,
  "NotYetCeil": 0.5,
  "MinEvidence": 3,
  "MinDays": 3,
  "Window": 20,
  "DecayRecent": 0.8,
  "WatchN": 2,
  "GenChecks": 2,
  "MaintR": 5,
  "MaintChecks": 2,
  "CoverageD": 5,
  "WaitW": 3,
  "EscMin": 3,
  "EscOptions": 2,
  "ReteachShare": 0.5,
  "MinScanShare": 0.8,
  "GroupMin": 2,
  "ChangesPerDay": 3,
  "FocusSlots": 4,
  "ClassSize": 15,
  "NoRespCounts": false,
  "AccessShare": 0.5,
  "AccessStd": 3,
  "AccessDays": 5,
  "WellLow": 3,
  "IndConf": 0.8,
  "DecayInd": 0.9
 },
 "holidays": [
  "2026-12-24",
  "2026-12-25"
 ],
 "standards": [
  {
   "code": "K.LS.4.1",
   "prereq": null,
   "kind": "Skill",
   "target": "English"
  },
  {
   "code": "K.LS.3.1",
   "prereq": "K.LS.4.1",
   "kind": "Skill",
   "target": "English"
  },
  {
   "code": "K.LS.1.1b",
   "prereq": null,
   "kind": "Skill",
   "target": "English"
  },
  {
   "code": "K.FS.2.1",
   "prereq": null,
   "kind": "Skill",
   "target": "English"
  },
  {
   "code": "K.LS.5.1a",
   "prereq": "K.LS.3.1",
   "kind": "Skill",
   "target": "English"
  },
  {
   "code": "K.FS.3.1a",
   "prereq": null,
   "kind": "Skill",
   "target": "English"
  },
  {
   "code": "K.LS.1.1d",
   "prereq": null,
   "kind": "Skill",
   "target": "English"
  },
  {
   "code": "K.LS.7.1a",
   "prereq": "K.R.3.1L",
   "kind": "Skill",
   "target": "English (card order: either)"
  },
  {
   "code": "K.R.3.1L",
   "prereq": null,
   "kind": "Skill",
   "target": "English"
  },
  {
   "code": "K.W.8.1",
   "prereq": null,
   "kind": "Skill",
   "target": "English"
  },
  {
   "code": "K.LA.6.1",
   "prereq": "K.LS.3.1",
   "kind": "Skill",
   "target": "English"
  },
  {
   "code": "K.L.5.1c",
   "prereq": null,
   "kind": "Skill",
   "target": "Spanish"
  },
  {
   "code": "K.L.5.1e",
   "prereq": "K.L.5.1c",
   "kind": "Skill",
   "target": "Spanish"
  },
  {
   "code": "K.AO.4.1",
   "prereq": null,
   "kind": "Skill",
   "target": "Spanish"
  },
  {
   "code": "K.L.2.1l",
   "prereq": null,
   "kind": "Skill",
   "target": "Spanish"
  },
  {
   "code": "K.L.1.1a",
   "prereq": null,
   "kind": "Skill",
   "target": "Spanish"
  },
  {
   "code": "K.AO.5.1",
   "prereq": "K.L.1.1a",
   "kind": "Skill",
   "target": "Spanish"
  },
  {
   "code": "K.LLI.3.1",
   "prereq": null,
   "kind": "Skill",
   "target": "Spanish"
  },
  {
   "code": "K.L.1.1f",
   "prereq": null,
   "kind": "Skill",
   "target": "Spanish"
  },
  {
   "code": "K.CC.3.1",
   "prereq": null,
   "kind": "Skill",
   "target": "Either"
  },
  {
   "code": "K.DP.5.2",
   "prereq": "K.CC.3.1",
   "kind": "Skill",
   "target": "Either"
  },
  {
   "code": "K.F.5",
   "prereq": null,
   "kind": "Observation",
   "target": "n/a"
  },
  {
   "code": "K.P.1",
   "prereq": null,
   "kind": "Observation",
   "target": "n/a"
  },
  {
   "code": "K.P.5",
   "prereq": null,
   "kind": "Observation",
   "target": "n/a"
  },
  {
   "code": "K.DP.6.1",
   "prereq": null,
   "kind": "Observation",
   "target": "n/a"
  },
  {
   "code": "K.CCD.4.1",
   "prereq": null,
   "kind": "Observation",
   "target": "n/a"
  },
  {
   "code": "K.CR1.1.E",
   "prereq": null,
   "kind": "Observation",
   "target": "n/a"
  },
  {
   "code": "K.AF1.4.E",
   "prereq": null,
   "kind": "Observation",
   "target": "n/a"
  }
 ],
 "measures": [
  {
   "id": "item:3",
   "part": "Initial screen",
   "standard": "K.LS.4.1",
   "target": "English",
   "modes": [
    "Point",
    "eye gaze",
    "gesture",
    "AAC"
   ],
   "kind": "Skill"
  },
  {
   "id": "item:4",
   "part": "Initial screen",
   "standard": "K.LS.3.1",
   "target": "English",
   "modes": [
    "Speech",
    "sign",
    "gesture",
    "AAC"
   ],
   "kind": "Skill"
  },
  {
   "id": "item:5",
   "part": "Initial screen",
   "standard": "K.LS.1.1b",
   "target": "English",
   "modes": [
    "Act",
    "point"
   ],
   "kind": "Skill"
  },
  {
   "id": "item:6",
   "part": "Initial screen",
   "standard": "K.FS.2.1",
   "target": "English",
   "modes": [
    "Speech",
    "point",
    "sign",
    "AAC"
   ],
   "kind": "Skill"
  },
  {
   "id": "item:7",
   "part": "Initial screen",
   "standard": "K.LS.3.1",
   "target": "English",
   "modes": [
    "Speech",
    "sign",
    "gesture",
    "AAC"
   ],
   "kind": "Skill"
  },
  {
   "id": "item:8",
   "part": "Initial screen",
   "standard": "K.LS.5.1a",
   "target": "English",
   "modes": [
    "Speech",
    "build",
    "sign",
    "AAC"
   ],
   "kind": "Skill"
  },
  {
   "id": "EXIT-V",
   "part": "Closing",
   "standard": "K.LS.4.1",
   "target": "English",
   "modes": [
    "Point",
    "eye gaze",
    "AAC"
   ],
   "kind": "Skill"
  },
  {
   "id": "EXIT-SAY",
   "part": "Closing",
   "standard": "K.LS.3.1",
   "target": "English",
   "modes": [
    "Speech",
    "sign",
    "AAC"
   ],
   "kind": "Skill"
  },
  {
   "id": "EXIT-LETTER",
   "part": "Closing",
   "standard": "K.FS.3.1a",
   "target": "English",
   "modes": [
    "Speech",
    "point",
    "sign",
    "AAC"
   ],
   "kind": "Skill"
  },
  {
   "id": "EXIT-SENT",
   "part": "Closing",
   "standard": "K.LS.5.1a",
   "target": "English",
   "modes": [
    "Speech",
    "build",
    "sign",
    "AAC"
   ],
   "kind": "Skill"
  },
  {
   "id": "EXIT-SOUND",
   "part": "Closing",
   "standard": "K.FS.2.1",
   "target": "English",
   "modes": [
    "Speech",
    "point",
    "sign",
    "AAC"
   ],
   "kind": "Skill"
  },
  {
   "id": "EXIT-STORY",
   "part": "Closing",
   "standard": "K.LA.6.1",
   "target": "English",
   "modes": [
    "Speech",
    "sign",
    "AAC"
   ],
   "kind": "Skill"
  },
  {
   "id": "PEP-WORDS",
   "part": "Learn with Pep",
   "standard": "K.LS.3.1",
   "target": "English",
   "modes": [
    "Speech",
    "sign",
    "AAC"
   ],
   "kind": "Skill"
  },
  {
   "id": "PEP-WORDS-R",
   "part": "Learn with Pep",
   "standard": "K.LS.4.1",
   "target": "English",
   "modes": [
    "Point",
    "eye gaze"
   ],
   "kind": "Skill"
  },
  {
   "id": "PEP-SOUND",
   "part": "Learn with Pep",
   "standard": "K.FS.2.1",
   "target": "English",
   "modes": [
    "Speech",
    "point to a picture"
   ],
   "kind": "Skill"
  },
  {
   "id": "PEP-LETTER",
   "part": "Learn with Pep",
   "standard": "K.FS.3.1a",
   "target": "English",
   "modes": [
    "Speech",
    "point to a letter"
   ],
   "kind": "Skill"
  },
  {
   "id": "SCAN-PEP",
   "part": "Learn with Pep",
   "standard": "per item",
   "target": "English",
   "modes": [
    "Hold up a card"
   ],
   "kind": "Skill"
  },
  {
   "id": "MOVE-DIR",
   "part": "Move together",
   "standard": "K.LS.1.1b",
   "target": "Either",
   "modes": [
    "Act"
   ],
   "kind": "Skill"
  },
  {
   "id": "CHANT",
   "part": "Move together",
   "standard": "K.LS.1.1d",
   "target": "English",
   "modes": [
    "Voice",
    "sign",
    "gesture",
    "clap",
    "AAC"
   ],
   "kind": "Skill"
  },
  {
   "id": "SS-JOBS",
   "part": "Move together",
   "standard": "K.CC.3.1",
   "target": "Either",
   "modes": [
    "Point",
    "act",
    "speech",
    "sign",
    "AAC"
   ],
   "kind": "Skill"
  },
  {
   "id": "SS-PUBLIC",
   "part": "Move together",
   "standard": "K.DP.5.2",
   "target": "Either",
   "modes": [
    "Point",
    "act",
    "speech",
    "sign",
    "AAC"
   ],
   "kind": "Skill"
  },
  {
   "id": "SENT",
   "part": "Make Sentences",
   "standard": "K.LS.5.1a",
   "target": "English",
   "modes": [
    "Speech",
    "build",
    "point to the word bank",
    "sign",
    "AAC",
    "dictate"
   ],
   "kind": "Skill"
  },
  {
   "id": "WRITE",
   "part": "Make Sentences",
   "standard": "K.W.8.1",
   "target": "English",
   "modes": [
    "Draw",
    "dictate",
    "label",
    "write",
    "AAC"
   ],
   "kind": "Skill"
  },
  {
   "id": "READ-Q",
   "part": "Read together",
   "standard": "K.R.3.1L",
   "target": "English",
   "modes": [
    "Point",
    "speech",
    "sign",
    "AAC"
   ],
   "kind": "Skill"
  },
  {
   "id": "comp:C0-C2",
   "part": "Comprehension",
   "standard": "K.R.3.1L",
   "target": "English",
   "modes": [
    "Cards",
    "point",
    "eye gaze",
    "speech",
    "sign",
    "AAC"
   ],
   "kind": "Skill"
  },
  {
   "id": "comp:C3",
   "part": "Comprehension",
   "standard": "K.LS.7.1a",
   "target": "English",
   "modes": [
    "Move cards",
    "point",
    "eye gaze",
    "speech",
    "sign",
    "AAC"
   ],
   "kind": "Skill"
  },
  {
   "id": "comp:C4",
   "part": "Comprehension",
   "standard": "K.CC.3.1",
   "target": "Either",
   "modes": [
    "Point",
    "act",
    "speech",
    "sign",
    "AAC"
   ],
   "kind": "Skill"
  },
  {
   "id": "ES-WORD-R",
   "part": "Learn with Pep (Spanish)",
   "standard": "K.L.5.1c",
   "target": "Spanish",
   "modes": [
    "Point",
    "eye gaze",
    "gesture",
    "AAC"
   ],
   "kind": "Skill"
  },
  {
   "id": "ES-WORD",
   "part": "Learn with Pep (Spanish)",
   "standard": "K.L.5.1e",
   "target": "Spanish",
   "modes": [
    "Speech",
    "sign",
    "AAC"
   ],
   "kind": "Skill"
  },
  {
   "id": "ES-DIR",
   "part": "Move together (Spanish)",
   "standard": "K.AO.4.1",
   "target": "Spanish",
   "modes": [
    "Act",
    "point"
   ],
   "kind": "Skill"
  },
  {
   "id": "ES-LETTER",
   "part": "Learn with Pep (Spanish)",
   "standard": "K.L.2.1l",
   "target": "Spanish",
   "modes": [
    "Speech",
    "sign",
    "AAC"
   ],
   "kind": "Skill"
  },
  {
   "id": "ES-SENT",
   "part": "Closing (Spanish)",
   "standard": "K.L.1.1a",
   "target": "Spanish",
   "modes": [
    "Speech",
    "sign",
    "AAC"
   ],
   "kind": "Skill"
  },
  {
   "id": "ES-DESCRIBE",
   "part": "Make Sentences (Spanish)",
   "standard": "K.AO.5.1",
   "target": "Spanish",
   "modes": [
    "Speech",
    "build",
    "sign",
    "AAC"
   ],
   "kind": "Skill"
  },
  {
   "id": "ES-STORY",
   "part": "Read together (Spanish)",
   "standard": "K.LLI.3.1",
   "target": "Spanish",
   "modes": [
    "Point",
    "speech",
    "sign",
    "AAC"
   ],
   "kind": "Skill"
  },
  {
   "id": "ES-NARRATE",
   "part": "Move together (Spanish)",
   "standard": "K.L.1.1f",
   "target": "Spanish",
   "modes": [
    "Speech",
    "sign",
    "AAC"
   ],
   "kind": "Skill"
  },
  {
   "id": "OBS-FEEL",
   "part": "Intro",
   "standard": "K.F.5",
   "target": "n/a",
   "modes": [
    "Point to a face",
    "sign",
    "speech",
    "AAC"
   ],
   "kind": "Observation"
  },
  {
   "id": "OBS-CALM",
   "part": "Brain Break",
   "standard": "K.P.1",
   "target": "n/a",
   "modes": [
    "Show",
    "point",
    "act",
    "speech",
    "AAC"
   ],
   "kind": "Observation"
  },
  {
   "id": "OBS-EMPATHY",
   "part": "Read together",
   "standard": "K.P.5",
   "target": "n/a",
   "modes": [
    "Act",
    "point to a face",
    "speech",
    "AAC"
   ],
   "kind": "Observation"
  },
  {
   "id": "OBS-COURTESY",
   "part": "Make Sentences",
   "standard": "K.DP.6.1",
   "target": "n/a",
   "modes": [
    "Speech",
    "sign",
    "AAC",
    "gesture"
   ],
   "kind": "Observation"
  },
  {
   "id": "OBS-DECIDE",
   "part": "Move together",
   "standard": "K.CCD.4.1",
   "target": "n/a",
   "modes": [
    "Act",
    "point",
    "speech",
    "AAC"
   ],
   "kind": "Observation"
  },
  {
   "id": "EF-WM",
   "part": "Initial screen / Move together",
   "standard": "(executive function; related DEPR task K.LS.1.1b)",
   "target": "n/a",
   "modes": [
    "Act"
   ],
   "kind": "Observation"
  },
  {
   "id": "EF-ATTN",
   "part": "Read together",
   "standard": "(executive function; related DEPR task K.R.3.1L)",
   "target": "n/a",
   "modes": [
    "Point",
    "sign",
    "comment",
    "eye gaze"
   ],
   "kind": "Observation"
  },
  {
   "id": "EF-REG",
   "part": "Any",
   "standard": "(executive function; related DEPR task K.P.1)",
   "target": "n/a",
   "modes": [
    "Asks for help",
    "takes a break",
    "breathes",
    "AAC"
   ],
   "kind": "Observation"
  },
  {
   "id": "EF-STOP",
   "part": "Move together",
   "standard": "K.CR1.1.E",
   "target": "n/a",
   "modes": [
    "Freeze",
    "hands down",
    "eyes closed"
   ],
   "kind": "Observation"
  },
  {
   "id": "EF-SWITCH",
   "part": "Brain Break",
   "standard": "K.AF1.4.E",
   "target": "n/a",
   "modes": [
    "Stomp",
    "clap",
    "tap",
    "seated equivalents"
   ],
   "kind": "Observation"
  }
 ],
 "unitMap": [],
 "menu": [
  {
   "stage": "Not enough evidence",
   "reason": "Any",
   "part": "Any",
   "options": [
    "Focus check tomorrow on this standard"
   ]
  },
  {
   "stage": "Not yet",
   "reason": "Any",
   "part": "Any",
   "options": [
    "Reteach with modeling and prompts",
    "Smaller step: go down one level",
    "Different format (gesture, picture, partner)"
   ]
  },
  {
   "stage": "Acquiring",
   "reason": "Any",
   "part": "Any",
   "options": [
    "Fade one support at a time",
    "Practice with quick feedback",
    "Model only if accuracy drops"
   ]
  },
  {
   "stage": "Independent",
   "reason": "Any",
   "part": "Any",
   "options": [
    "Move up a level; check this level with new materials",
    "Practice in another lesson part"
   ]
  },
  {
   "stage": "Generalized",
   "reason": "Any",
   "part": "Any",
   "options": [
    "Retention check after R school days with no checks on this level"
   ]
  },
  {
   "stage": "Maintained",
   "reason": "Any",
   "part": "Any",
   "options": [
    "Done at this level"
   ]
  },
  {
   "stage": "Not yet",
   "reason": "Correct in Spanish",
   "part": "Learn with Pep",
   "options": [
    "Language bridge: Spanish word, then English, with the picture",
    "Pair with a bilingual partner"
   ]
  },
  {
   "stage": "Not yet",
   "reason": "Any",
   "part": "Learn with Pep",
   "options": [
    "Pre-teach the missed Power Words with picture cards before the reader",
    "2-minute sound game in a small group"
   ]
  },
  {
   "stage": "Not yet",
   "reason": "Any",
   "part": "Move Together",
   "options": [
    "First · Next cards; model each action before GO",
    "A partner to copy"
   ]
  },
  {
   "stage": "Not yet",
   "reason": "Any",
   "part": "Comprehension",
   "options": [
    "Retell with the three cards: First · Next · Last, adult models",
    "Order 2 cards before 3"
   ]
  },
  {
   "stage": "Not yet",
   "reason": "Any",
   "part": "Read together",
   "options": [
    "Reread the same pages with a who/where question and picture choices"
   ]
  },
  {
   "stage": "Not yet",
   "reason": "Any",
   "part": "Make Sentences",
   "options": [
    "Frame with a picture card (Level 1)",
    "Partner builds, child points"
   ]
  },
  {
   "stage": "Not yet",
   "reason": "Sound substitution",
   "part": "Learn with Pep",
   "options": [
    "/h/ contrast game: Spanish h is silent, English /h/ is a breath"
   ]
  },
  {
   "stage": "Not enough evidence",
   "reason": "No response",
   "part": "Any",
   "options": [
    "Re-probe by pointing or in Spanish with a familiar adult"
   ]
  }
 ]
};
export const DEFAULTS_REVIEWED = false;
