const state = {
  data: { letters: [], numbers: [] },
  letterIndex: 0,
  numberIndex: 0,
  autoTimer: null,
  gameMode: "letter",
  gameAnswer: null,
};

const screens = document.querySelectorAll(".screen");
const navButtons = document.querySelectorAll("[data-screen]");
const letterDisplay = document.querySelector("#letterDisplay");
const letterImage = document.querySelector("#letterImage");
const letterWord = document.querySelector("#letterWord");
const letterHint = document.querySelector("#letterHint");
const numberDisplay = document.querySelector("#numberDisplay");
const numberWord = document.querySelector("#numberWord");
const objectGrid = document.querySelector("#objectGrid");
const gameQuestion = document.querySelector("#gameQuestion");
const gameOptions = document.querySelector("#gameOptions");
const gameFeedback = document.querySelector("#gameFeedback");
const fireworks = document.querySelector("#fireworks");
const autoLetters = document.querySelector("#autoLetters");

const colors = ["#ff5fa2", "#ffd84d", "#51b6ff", "#55d66b", "#9d74ff", "#ff9f43"];
const spokenNumbers = ["không", "một", "hai", "ba", "bốn", "năm", "sáu", "bảy", "tám", "chín", "mười"];

async function init() {
  try {
    const response = await fetch("data.json");
    state.data = await response.json();
  } catch (error) {
    state.data = getFallbackData();
  }

  bindEvents();
  renderLetter();
  renderNumber();
  startGame("letter");
}

function bindEvents() {
  navButtons.forEach((button) => {
    button.addEventListener("click", () => showScreen(button.dataset.screen));
  });

  document.querySelector("#prevLetter").addEventListener("click", () => changeLetter(-1));
  document.querySelector("#nextLetter").addEventListener("click", () => changeLetter(1));
  document.querySelector("#speakLetter").addEventListener("click", speakCurrentLetter);
  autoLetters.addEventListener("click", toggleAutoLetters);

  document.querySelector("#prevNumber").addEventListener("click", () => changeNumber(-1));
  document.querySelector("#nextNumber").addEventListener("click", () => changeNumber(1));
  document.querySelector("#speakNumber").addEventListener("click", speakCurrentNumber);

  document.querySelector("#letterGameMode").addEventListener("click", () => startGame("letter"));
  document.querySelector("#numberGameMode").addEventListener("click", () => startGame("number"));
  document.querySelector("#repeatQuestion").addEventListener("click", speakGameQuestion);
}

function showScreen(screenName) {
  screens.forEach((screen) => screen.classList.toggle("active", screen.id === screenName));
  navButtons.forEach((button) => button.classList.toggle("active", button.dataset.screen === screenName));

  if (screenName !== "letters") {
    stopAutoLetters();
  }

  if (screenName === "letters") speakCurrentLetter();
  if (screenName === "numbers") speakCurrentNumber();
  if (screenName === "game") speakGameQuestion();
}

function renderLetter() {
  const item = state.data.letters[state.letterIndex];
  letterDisplay.textContent = item.letter;
  letterImage.textContent = item.emoji;
  letterWord.textContent = item.word;
  letterHint.textContent = item.sound;
}

function changeLetter(step) {
  const total = state.data.letters.length;
  state.letterIndex = (state.letterIndex + step + total) % total;
  renderLetter();
  speakCurrentLetter();
}

function speakCurrentLetter() {
  const item = state.data.letters[state.letterIndex];
  speakVietnamese(item.sound);
}

function toggleAutoLetters() {
  if (state.autoTimer) {
    stopAutoLetters();
    return;
  }

  autoLetters.classList.add("running");
  autoLetters.textContent = "⏸️ Dừng tự động";
  speakCurrentLetter();
  state.autoTimer = window.setInterval(() => changeLetter(1), 3200);
}

function stopAutoLetters() {
  window.clearInterval(state.autoTimer);
  state.autoTimer = null;
  autoLetters.classList.remove("running");
  autoLetters.textContent = "▶️ Tự động phát";
}

function renderNumber() {
  const item = state.data.numbers[state.numberIndex];
  numberDisplay.textContent = item.number;
  numberWord.textContent = item.word;
  objectGrid.innerHTML = "";

  Array.from({ length: item.number }).forEach((_, index) => {
    const object = document.createElement("button");
    object.className = "count-object";
    object.type = "button";
    object.textContent = item.object;
    object.setAttribute("aria-label", `Đồ vật số ${index + 1}`);
    object.addEventListener("click", () => {
      object.classList.remove("tapped");
      void object.offsetWidth;
      object.classList.add("tapped");
      speakVietnamese(numberToVietnamese(index + 1));
    });
    objectGrid.appendChild(object);
  });
}

function changeNumber(step) {
  const total = state.data.numbers.length;
  state.numberIndex = (state.numberIndex + step + total) % total;
  renderNumber();
  speakCurrentNumber();
}

function speakCurrentNumber() {
  const item = state.data.numbers[state.numberIndex];
  const countText = Array.from({ length: item.number }, (_, index) => numberToVietnamese(index + 1)).join(", ");
  speakVietnamese(`${countText}. ${item.word}. Có ${numberToVietnamese(item.number)} đồ vật`);
}

function startGame(mode) {
  state.gameMode = mode;
  document.querySelector("#letterGameMode").classList.toggle("active", mode === "letter");
  document.querySelector("#numberGameMode").classList.toggle("active", mode === "number");
  gameFeedback.textContent = "";

  if (mode === "letter") setupLetterGame();
  else setupNumberGame();
}

function setupLetterGame() {
  const answer = randomItem(state.data.letters);
  state.gameAnswer = answer.letter;
  gameQuestion.textContent = `Chọn chữ ${answer.letter}`;
  const options = shuffle([answer, ...pickDifferent(state.data.letters, answer, 3)]);

  gameOptions.innerHTML = "";
  options.forEach((item) => {
    const option = document.createElement("button");
    option.className = "game-option";
    option.type = "button";
    option.textContent = item.letter;
    option.addEventListener("click", () => checkAnswer(option, item.letter));
    gameOptions.appendChild(option);
  });

  speakGameQuestion();
}

function setupNumberGame() {
  const answer = randomItem(state.data.numbers);
  state.gameAnswer = answer.number;
  gameQuestion.textContent = `Chọn nhóm có ${answer.word.toLowerCase()} đồ vật`;
  const options = shuffle([answer, ...pickDifferent(state.data.numbers, answer, 3)]);

  gameOptions.innerHTML = "";
  options.forEach((item) => {
    const option = document.createElement("button");
    option.className = "game-option option-object";
    option.type = "button";
    option.textContent = item.object.repeat(item.number);
    option.setAttribute("aria-label", `${item.number} đồ vật`);
    option.addEventListener("click", () => checkAnswer(option, item.number));
    gameOptions.appendChild(option);
  });

  speakGameQuestion();
}

function checkAnswer(button, value) {
  const isCorrect = value === state.gameAnswer;
  button.classList.add(isCorrect ? "correct" : "wrong");

  if (isCorrect) {
    gameFeedback.textContent = "Giỏi quá! Bé chọn đúng rồi! 🌟";
    speakVietnamese("Giỏi quá. Bé chọn đúng rồi");
    launchFireworks();
    window.setTimeout(() => startGame(state.gameMode), 1800);
  } else {
    gameFeedback.textContent = "Thử lại nhé bé yêu! 💕";
    speakVietnamese("Thử lại nhé bé yêu");
    window.setTimeout(() => button.classList.remove("wrong"), 700);
  }
}

function speakGameQuestion() {
  if (state.gameMode === "letter") {
    speakVietnamese(gameQuestion.textContent.replace("Chọn", "Con hãy chọn"));
  } else {
    speakVietnamese(gameQuestion.textContent.replace("Chọn", "Con hãy chọn"));
  }
}

function numberToVietnamese(number) {
  return spokenNumbers[number] || String(number);
}

function speakVietnamese(text) {
  if (!("speechSynthesis" in window)) return;

  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  const voices = window.speechSynthesis.getVoices();
  utterance.lang = "vi-VN";
  utterance.rate = 0.82;
  utterance.pitch = 1.25;
  utterance.voice = voices.find((voice) => voice.lang.toLowerCase().startsWith("vi")) || null;
  window.speechSynthesis.speak(utterance);
}

function launchFireworks() {
  fireworks.innerHTML = "";
  const centerX = window.innerWidth / 2;
  const centerY = window.innerHeight / 2;

  Array.from({ length: 48 }).forEach((_, index) => {
    const spark = document.createElement("span");
    const angle = (Math.PI * 2 * index) / 48;
    const distance = 90 + Math.random() * 180;
    spark.className = "spark";
    spark.style.left = `${centerX}px`;
    spark.style.top = `${centerY}px`;
    spark.style.setProperty("--x", `${Math.cos(angle) * distance}px`);
    spark.style.setProperty("--y", `${Math.sin(angle) * distance}px`);
    spark.style.setProperty("--spark-color", colors[index % colors.length]);
    fireworks.appendChild(spark);
  });

  window.setTimeout(() => {
    fireworks.innerHTML = "";
  }, 1000);
}

function randomItem(items) {
  return items[Math.floor(Math.random() * items.length)];
}

function pickDifferent(items, selected, count) {
  return shuffle(items.filter((item) => item !== selected)).slice(0, count);
}

function shuffle(items) {
  return [...items].sort(() => Math.random() - 0.5);
}

function getFallbackData() {
  return {
    letters: [
      { letter: "A", word: "Áo", emoji: "👕", sound: "A như Áo" },
      { letter: "B", word: "Bóng", emoji: "⚽", sound: "Bờ như Bóng" },
      { letter: "C", word: "Cá", emoji: "🐟", sound: "Cờ như Cá" },
    ],
    numbers: [
      { number: 1, word: "Một", object: "🍎", sound: "Một" },
      { number: 2, word: "Hai", object: "⭐", sound: "Hai" },
      { number: 3, word: "Ba", object: "🐥", sound: "Ba" },
    ],
  };
}

window.speechSynthesis?.addEventListener?.("voiceschanged", () => {});
init();
