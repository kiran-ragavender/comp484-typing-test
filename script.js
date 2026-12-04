const testWrapper = document.querySelector(".test-wrapper");
const testArea = document.querySelector("#test-area");
const originParagraph = document.querySelector("#origin-text p");
const resetButton = document.querySelector("#reset");
const theTimer = document.querySelector(".timer");
const wpmDisplay = document.querySelector("#wpm");
const errorDisplay = document.querySelector("#errors");
const scoreList = document.querySelector("#top-scores");

const SCORES_KEY = "typingTestTopScores";
const MAX_SCORES = 3;

// Paragraphs are close in length so that finishing times can be compared fairly.
const paragraphs = [
    "The morning train was late again, so we shared a warm pretzel on the platform and watched the rain roll in.",
    "A good garden needs patience, rich soil, and plenty of sun, but most of all it needs someone who keeps going.",
    "Every program starts as a rough idea, and it only becomes useful after a lot of testing, fixing, and trying.",
    "The old lighthouse still guides small boats home at night, even though its keeper moved away many years ago.",
    "She packed two books, a flashlight, and a map, then set off to find the quiet lake beyond the northern hills.",
    "Fresh bread fills the whole kitchen with a smell so good that nobody ever waits for it to cool down properly."
];

let originText = "";
let timerInterval = null;
let startTime = 0;
let elapsedTime = 0; // milliseconds
let errorCount = 0;
let hasTypo = false;


// Add leading zero to numbers 9 or below (purely for aesthetics):
function leadingZero(number) {
    return String(number).padStart(2, "0");
}

// Turn milliseconds into a minutes:seconds:hundredths string:
function formatTime(milliseconds) {
    const minutes = Math.floor(milliseconds / 60000);
    const seconds = Math.floor(milliseconds / 1000) % 60;
    const hundredths = Math.floor(milliseconds / 10) % 100;
    return `${leadingZero(minutes)}:${leadingZero(seconds)}:${leadingZero(hundredths)}`;
}


// Run a standard minute/second/hundredths timer:
function runTimer() {
    // Measure from the start time, because setInterval alone drifts.
    elapsedTime = performance.now() - startTime;
    theTimer.textContent = formatTime(elapsedTime);
    wpmDisplay.textContent = calculateWpm();
}

// WPM = (total characters / 5) / (total seconds / 60):
function calculateWpm() {
    const totalSeconds = elapsedTime / 1000;
    if (totalSeconds === 0) {
        return 0;
    }
    return Math.round((testArea.value.length / 5) / (totalSeconds / 60));
}


// Match the text entered with the provided text on the page:
function checkText() {
    const typedText = testArea.value;

    if (typedText === originText) {
        finishTest();
        return;
    }

    const isMatching = originText.startsWith(typedText);

    // Count a mistake once, when it first appears, not on every key after it.
    if (!isMatching && !hasTypo) {
        errorCount++;
        errorDisplay.textContent = errorCount;
    }
    hasTypo = !isMatching;

    if (hasTypo) {
        setBorderState("typo");
    } else if (typedText === "") {
        setBorderState("");
    } else {
        setBorderState("typing");
    }
}

// Set the border color using a CSS class ("" is the default grey):
function setBorderState(state) {
    testWrapper.classList.remove("typing", "typo", "complete");
    if (state) {
        testWrapper.classList.add(state);
    }
}

// Stop the clock, lock the text area, and record the score:
function finishTest() {
    runTimer();
    stopTimer();
    setBorderState("complete");
    testArea.readOnly = true;
    saveScore({ time: elapsedTime, wpm: calculateWpm() });
    showScores();
}


// Start the timer:
function startTimer() {
    startTime = performance.now();
    timerInterval = setInterval(runTimer, 10);
}

function stopTimer() {
    clearInterval(timerInterval);
    timerInterval = null;
}


// Load, save, and display the fastest scores:
function loadScores() {
    return JSON.parse(localStorage.getItem(SCORES_KEY)) || [];
}

function saveScore(newScore) {
    const scores = [...loadScores(), newScore];
    scores.sort((a, b) => a.time - b.time);
    localStorage.setItem(SCORES_KEY, JSON.stringify(scores.slice(0, MAX_SCORES)));
}

function showScores() {
    const scores = loadScores();
    scoreList.innerHTML = "";

    for (let i = 0; i < MAX_SCORES; i++) {
        const item = document.createElement("li");
        const score = scores[i];
        item.textContent = score ? `${formatTime(score.time)} (${score.wpm} WPM)` : "No score yet";
        scoreList.appendChild(item);
    }
}


// Show a random paragraph, never the same one twice in a row:
function showRandomParagraph() {
    const choices = paragraphs.filter((paragraph) => paragraph !== originText);
    originText = choices[Math.floor(Math.random() * choices.length)];
    originParagraph.textContent = originText;
}


// Reset everything:
function resetTest() {
    stopTimer();
    elapsedTime = 0;
    errorCount = 0;
    hasTypo = false;

    testArea.value = "";
    testArea.readOnly = false;
    theTimer.textContent = formatTime(0);
    wpmDisplay.textContent = 0;
    errorDisplay.textContent = 0;
    setBorderState("");

    showRandomParagraph();
    testArea.focus();
}

// Start the clock on the first character, then check the text on every change:
function handleTyping() {
    if (timerInterval === null) {
        startTimer();
    }
    checkText();
}


// Event listeners for keyboard input and the reset button:
testArea.addEventListener("input", handleTyping);
testArea.addEventListener("paste", (event) => event.preventDefault()); // No pasting the answer
resetButton.addEventListener("click", resetTest);

// Set up the page when it first loads:
showRandomParagraph();
showScores();
