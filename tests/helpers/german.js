/**
 * Runs the app in German, the language these tests' expected texts are written in.
 * Import this module before any app module, so texts built at import time are German too.
 */
import { activateLanguage } from "../../src/i18n/i18n.js";

activateLanguage("de");
