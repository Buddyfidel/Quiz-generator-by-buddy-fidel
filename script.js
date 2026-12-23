const notesInput = document.getElementById("notes-input");
const quizTypeSelect = document.getElementById("quiz-type");
const generateBtn = document.getElementById("generate-btn");
const errorMsg = document.getElementById("error-msg");

const inputSection = document.getElementById("input-section");
const quizSection = document.getElementById("quiz-section");
const quizContainer = document.getElementById("quiz-container");
const submitBtn = document.getElementById("submit-btn");
const resetBtn = document.getElementById("reset-btn");

const resultSection = document.getElementById("result-section");
const scoreText = document.getElementById("score-text");
const retryBtn = document.getElementById("retry-btn");

let currentQuestions = [];

// Common words to ignore when selecting keywords to hide
const stopWords = new Set([
  "the", "and", "that", "have", "for", "not", "with", "you", "this", "but",
  "his", "from", "they", "say", "her", "she", "will", "one", "all", "would",
  "there", "their", "what", "out", "about", "who", "get", "which", "when",
  "make", "can", "like", "time", "just", "him", "know", "take", "into",
  "year", "your", "some", "could", "them", "see", "other", "than", "then",
  "now", "look", "only", "come", "its", "over", "think", "also", "back",
  "after", "use", "two", "how", "our", "work", "first", "well", "way",
  "even", "new", "want", "because", "any", "these", "give", "day", "most",
  "are", "was", "were", "been", "being", "has", "had", "does", "did"
]);

generateBtn.addEventListener("click", () => {
  const rawText = notesInput.value.trim();
  errorMsg.classList.add("hidden");

  if (!rawText) {
    showError("Please paste some notes first.");
    return;
  }

  const questions = buildQuestionsFromText(rawText, quizTypeSelect.value);

  if (questions.length === 0) {
    showError("Could not extract enough key facts. Try adding longer, complete sentences.");
    return;
  }

  currentQuestions = questions;
  renderQuiz(questions, quizTypeSelect.value);

  inputSection.classList.add("hidden");
  resultSection.classList.add("hidden");
  quizSection.classList.remove("hidden");
});

function buildQuestionsFromText(text, type) {
  // Split notes into clean sentences
  const sentences = text
    .split(/[.!?]+/)
    .map(s => s.trim())
    .filter(s => s.split(/\s+/).length >= 5);

  const allKeywords = [];
  const parsedItems = [];

  sentences.forEach(sentence => {
    const words = sentence.split(/\s+/);
    // Find candidate words (4+ letters, not a stop word)
    const candidates = words
      .map(w => w.replace(/[^a-zA-Z0-9-]/g, ""))
      .filter(w => w.length >= 4 && !stopWords.has(w.toLowerCase()));

    if (candidates.length > 0) {
      // Pick the longest word in the sentence as the key term
      const targetWord = candidates.reduce((a, b) => (a.length >= b.length ? a : b));
      allKeywords.push(targetWord);

      // Replace only the first occurrence of the target word with a blank
      const regex = new RegExp(`\\b${targetWord}\\b`);
      const prompt = sentence.replace(regex, "________");

      parsedItems.push({ prompt, answer: targetWord });
    }
  });

  // For Multiple Choice, build distractors from other keywords in the notes
  const fallbackDistractors = ["Process", "System", "Structure", "Function", "Concept", "Energy", "Method", "Theory"];

  return parsedItems.map((item, idx) => {
    if (type === "fill") {
      return item;
    }

    const distractors = new Set();
    const pool = [...allKeywords, ...fallbackDistractors];

    // Shuffle pool
    pool.sort(() => Math.random() - 0.5);

    for (const word of pool) {
      if (word.toLowerCase() !== item.answer.toLowerCase()) {
        distractors.add(word);
      }
      if (distractors.size === 3) break;
    }

    const options = [item.answer, ...Array.from(distractors)].sort(() => Math.random() - 0.5);
    return { ...item, options };
  });
}

function renderQuiz(questions, type) {
  quizContainer.innerHTML = "";

  questions.forEach((q, index) => {
    const qBlock = document.createElement("div");
    qBlock.className = "question-block";
    qBlock.id = `q-block-${index}`;

    const qTitle = document.createElement("p");
    qTitle.className = "question-text";
    qTitle.textContent = `${index + 1}. ${q.prompt}`;
    qBlock.appendChild(qTitle);

    if (type === "mcq") {
      const optionsDiv = document.createElement("div");
      optionsDiv.className = "options";

      q.options.forEach(opt => {
        const label = document.createElement("label");
        label.className = "option-label";

        const radio = document.createElement("input");
        radio.type = "radio";
        radio.name = `question-${index}`;
        radio.value = opt;

        label.appendChild(radio);
        label.appendChild(document.createTextNode(` ${opt}`));
        optionsDiv.appendChild(label);
      });

      qBlock.appendChild(optionsDiv);
    } else {
      const input = document.createElement("input");
      input.type = "text";
      input.className = "fill-input";
      input.id = `fill-${index}`;
      input.placeholder = "Type your answer...";
      qBlock.appendChild(input);
    }

    const feedback = document.createElement("p");
    feedback.className = "feedback hidden";
    feedback.id = `feedback-${index}`;
    qBlock.appendChild(feedback);

    quizContainer.appendChild(qBlock);
  });
}

submitBtn.addEventListener("click", () => {
  let score = 0;
  const type = quizTypeSelect.value;

  currentQuestions.forEach((q, index) => {
    let userAnswer = "";

    if (type === "mcq") {
      const selected = document.querySelector(`input[name="question-${index}"]:checked`);
      if (selected) userAnswer = selected.value;
    } else {
      const input = document.getElementById(`fill-${index}`);
      userAnswer = input.value.trim();
    }

    const feedback = document.getElementById(`feedback-${index}`);
    feedback.classList.remove("hidden", "correct", "incorrect");

    if (userAnswer.toLowerCase() === q.answer.toLowerCase()) {
      score++;
      feedback.textContent = "Correct!";
      feedback.classList.add("correct");
    } else {
      feedback.textContent = `Incorrect. Correct answer: ${q.answer}`;
      feedback.classList.add("incorrect");
    }
  });

  scoreText.textContent = `You scored ${score} out of ${currentQuestions.length} (${Math.round((score / currentQuestions.length) * 100)}%)`;
  resultSection.classList.remove("hidden");
  submitBtn.classList.add("hidden");
});

retryBtn.addEventListener("click", () => {
  submitBtn.classList.remove("hidden");
  resultSection.classList.add("hidden");
  renderQuiz(currentQuestions, quizTypeSelect.value);
});

resetBtn.addEventListener("click", () => {
  quizSection.classList.add("hidden");
  resultSection.classList.add("hidden");
  submitBtn.classList.remove("hidden");
  inputSection.classList.remove("hidden");
});

function showError(msg) {
  errorMsg.textContent = msg;
  errorMsg.classList.remove("hidden");
}
