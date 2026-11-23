/**
 * Entry of the phone bundle (www/assets/studyapp.js, an IIFE loaded as a classic script):
 * index.html → the start screen; course.html → the desktop course UI's hooks, set up
 * before static/app.js runs.
 */
import { startCourse } from "./ui/course";
import { startHub } from "./ui/hub";

if (document.body.dataset.page === "course") startCourse();
else startHub();
