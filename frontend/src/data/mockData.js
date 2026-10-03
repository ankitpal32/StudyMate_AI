// Mock Data layer for StudyMate AI frontend
// Provides immediate, rich fallback data when FastAPI backend is offline

export const demoQuestions = [
  {
    id: "php-var",
    label: "What is a PHP variable?",
    query: "What is a PHP variable?",
    answer:
      "In PHP, a variable is a named container used to store data such as strings, numbers, booleans, or arrays. All PHP variables begin with a dollar sign ($) followed by the variable name (e.g., $studentName = 'Alex';).\n\nKey characteristics:\n• Dynamically Typed: You do not need to declare data types before assigning values.\n• Case Sensitive: $name and $Name are treated as two distinct variables.\n• Memory Allocation: PHP automatically manages memory and garbage collection for declared variables.\n• Scope: Can be Local, Global (requiring the global keyword inside functions), or Static.",
    sources: [
      { page: 12, section: "Variable Syntax & Rules" },
      { page: 18, section: "Data Types & Type Juggling" },
      { page: 21, section: "Memory & Variable Scope" },
    ],
    confidence: "98%",
    suggestedFollowups: [
      "Explain arrays vs associative arrays",
      "How does variable scope work inside functions?",
      "What are PHP superglobals?",
    ],
  },
  {
    id: "php-arrays",
    label: "Explain arrays vs associative arrays",
    query: "Explain arrays vs associative arrays in PHP",
    answer:
      "In PHP, arrays can hold multiple values in a single variable, and they fall into two primary categories:\n\n1. Indexed Arrays: Elements are accessed via sequential numeric indices starting at 0.\n   Example: $fruits = ['Apple', 'Banana', 'Cherry']; // $fruits[0] is 'Apple'\n\n2. Associative Arrays: Elements use named keys (strings) instead of default integer indices.\n   Example: $student = ['name' => 'Alex', 'score' => 92]; // $student['name'] is 'Alex'\n\nPHP also supports multidimensional arrays (arrays containing other arrays), and provides utility functions like array_merge(), array_map(), and in_array().",
    sources: [
      { page: 24, section: "Indexed Arrays & Numeric Keys" },
      { page: 27, section: "Associative Key-Value Pairs" },
      { page: 31, section: "Iterating with foreach" },
    ],
    confidence: "96%",
    suggestedFollowups: [
      "How do I loop through associative arrays?",
      "What is array_push() vs [] syntax?",
    ],
  },
  {
    id: "func-scope",
    label: "How does scope work in functions?",
    query: "How does variable scope work in PHP functions?",
    answer:
      "PHP has distinct variable scope rules that differ from JavaScript or C++:\n\n• Local Scope: Variables defined inside a function only exist within that function execution.\n• Global Scope: Variables declared outside cannot be accessed inside a function directly.\n  To access them, you must use the 'global $varName;' declaration or access the superglobal '$GLOBALS['varName']'.\n• Static Scope: Prefixing a local variable with 'static' retains its value even after the function execution finishes across subsequent calls.",
    sources: [
      { page: 35, section: "Function Declaration & Arguments" },
      { page: 38, section: "Global vs Local Scope" },
      { page: 40, section: "Static Keywords in Recursion" },
    ],
    confidence: "99%",
    suggestedFollowups: [
      "Can functions return multiple values?",
      "What are anonymous functions / closures?",
    ],
  },
  {
    id: "get-post",
    label: "Difference between GET and POST",
    query: "What is the difference between GET and POST in PHP?",
    answer:
      "Both GET and POST are HTTP request methods used to send client data to a server:\n\n• GET ($_GET): Appends data directly to the URL query string (e.g., page.php?id=5). Has a length limit (~2048 chars), is cached by browsers, and should NEVER be used for sensitive credentials.\n\n• POST ($_POST): Sends data inside the HTTP request body. It has no strict size restrictions, is not visible in browser URLs or browser history, and is suitable for file uploads and user authentication.",
    sources: [
      { page: 44, section: "HTTP Form Handling" },
      { page: 47, section: "$_GET vs $_POST Security" },
      { page: 50, section: "Sanitizing Superglobal Inputs" },
    ],
    confidence: "97%",
    suggestedFollowups: [
      "How do I sanitize POST data against XSS?",
      "When should I use filter_input()?",
    ],
  },
];

export const mockDefaultSummary = {
  topic: "PHP Variables and Data Types",
  summary:
    "Variables in PHP are declared using the '$' prefix and dynamically hold values at runtime without explicit type declarations. PHP supports eight primitive data types categorized into scalar (int, float, string, boolean), compound (array, object), and special types (resource, NULL). Variable scope governs accessibility across local, global, and static lifecycles.",
  key_concepts: [
    "Dynamic typing: Types are determined automatically upon assignment and can mutate.",
    "Prefix syntax: Every variable must begin with '$' followed by an alphanumeric character or underscore.",
    "Superglobals: Predefined global arrays ($_GET, $_POST, $_SESSION) available in all execution contexts.",
    "String interpolation: Double quotation strings expand variables directly; single quotes treat them as literal text.",
  ],
  important_definitions: [
    "Scalar Types: Primitive data types holding single discrete values (integer, float, string, boolean).",
    "Variable Scope: The contextual boundary within which a variable exists and can be referenced.",
    "Type Juggling: PHP's automatic conversion of data types during operations (e.g., '10' + 5 = 15).",
    "Superglobals: Built-in associative arrays accessible anywhere in the script regardless of scope.",
  ],
  revision_points: [
    "Variable names are case-sensitive ($score ≠ $Score), but function names are case-insensitive.",
    "Use isset() to check whether a variable is declared and not null.",
    "Use empty() to check if a variable has a falsy value (0, false, null, empty string/array).",
    "Declare 'static $count = 0;' inside functions when state needs to persist between invocations.",
    "Always sanitize inputs from $_POST or $_GET before rendering to avoid Cross-Site Scripting (XSS).",
  ],
};

export const mockDefaultMCQs = {
  topic: "PHP Variables & Fundamentals",
  questions: [
    {
      id: 1,
      question: "Which of the following characters is used to declare a variable in PHP?",
      options: ["&", "#", "$", "@"],
      correct_answer: "$",
      explanation:
        "All variables in PHP must begin with the dollar sign ($) followed by the name of the variable.",
      difficulty: "Easy",
    },
    {
      id: 2,
      question: "Which of the following is NOT a scalar data type in PHP?",
      options: ["Integer", "String", "Array", "Boolean"],
      correct_answer: "Array",
      explanation:
        "Arrays are compound data types because they can hold collections of multiple values, whereas scalar types hold a single value.",
      difficulty: "Medium",
    },
    {
      id: 3,
      question:
        "How do you access a global variable inside a function without the $GLOBALS array?",
      options: [
        "use $varName;",
        "global $varName;",
        "import $varName;",
        "extern $varName;",
      ],
      correct_answer: "global $varName;",
      explanation:
        "The 'global' keyword instructs PHP to bind the local variable name to the variable in the global scope.",
      difficulty: "Medium",
    },
    {
      id: 4,
      question: "What does the '===' operator evaluate in PHP?",
      options: [
        "Values only after type coercion",
        "Both value equality and identical data type",
        "Assignment of reference",
        "String length comparison",
      ],
      correct_answer: "Both value equality and identical data type",
      explanation:
        "'===' is the strict comparison operator. It returns true only if both operands have the exact same value AND the same data type.",
      difficulty: "Easy",
    },
    {
      id: 5,
      question:
        "Which keyword preserves the value of a local variable between repeated function calls?",
      options: ["const", "persist", "static", "permanent"],
      correct_answer: "static",
      explanation:
        "When a variable is declared with the 'static' keyword inside a function, its value persists across multiple function calls.",
      difficulty: "Hard",
    },
  ],
};

export const mockDefaultFlashcards = {
  topic: "PHP Core Concepts",
  flashcards: [
    {
      id: 1,
      question: "What does PHP stand for originally and currently?",
      answer:
        "Originally: Personal Home Page.\nCurrently: PHP: Hypertext Preprocessor (a recursive acronym).",
      difficulty: "Easy",
      topic: "Fundamentals",
    },
    {
      id: 2,
      question: "What is the difference between single and double quotes in PHP strings?",
      answer:
        "Double quotes evaluate variables and escape sequences (e.g. \"Hello $name\"). Single quotes output the text literally without parsing variables.",
      difficulty: "Easy",
      topic: "Strings",
    },
    {
      id: 3,
      question: "What is the difference between isset() and empty()?",
      answer:
        "isset() returns true if a variable is set and not null. empty() returns true if the variable does not exist OR is falsy (empty string, 0, null, false, empty array).",
      difficulty: "Medium",
      topic: "Validation",
    },
    {
      id: 4,
      question: "What are Superglobals in PHP?",
      answer:
        "Specially designated built-in arrays that are accessible from any script, class, or function scope without needing the global keyword (e.g., $_GET, $_POST, $_SESSION, $_SERVER).",
      difficulty: "Medium",
      topic: "Superglobals",
    },
    {
      id: 5,
      question: "How does the 'static' variable keyword work in a function?",
      answer:
        "A static variable maintains its value across consecutive function calls instead of re-initializing to its default value on every execution.",
      difficulty: "Hard",
      topic: "Variable Scope",
    },
    {
      id: 6,
      question: "What does the spaceship operator (<=>) return in PHP?",
      answer:
        "It returns -1 if left < right, 0 if left == right, and 1 if left > right. Commonly used in custom sorting callbacks.",
      difficulty: "Hard",
      topic: "Operators",
    },
  ],
};

export const mockDefaultPerformance = {
  total_attempts: 6,
  average_score: 73.3,
  completed_quizzes: 6,
  study_streak_days: 4,
  attempts: [
    {
      topic: "PHP Variables",
      total_questions: 10,
      correct_answers: 8,
      wrong_answers: 2,
      score: 80.0,
      date: "2026-10-03 14:55:02",
      badge: "Great",
    },
    {
      topic: "PHP Arrays & Keys",
      total_questions: 10,
      correct_answers: 9,
      wrong_answers: 1,
      score: 90.0,
      date: "2026-10-02 18:20:10",
      badge: "Mastered",
    },
    {
      topic: "PHP Functions & Scope",
      total_questions: 10,
      correct_answers: 4,
      wrong_answers: 6,
      score: 40.0,
      date: "2026-10-02 11:15:45",
      badge: "Needs Practice",
    },
    {
      topic: "PHP Superglobals",
      total_questions: 5,
      correct_answers: 3,
      wrong_answers: 2,
      score: 60.0,
      date: "2026-10-01 16:40:00",
      badge: "Developing",
    },
    {
      topic: "PHP Data Types & Casting",
      total_questions: 5,
      correct_answers: 4,
      wrong_answers: 1,
      score: 80.0,
      date: "2026-09-30 09:30:12",
      badge: "Great",
    },
    {
      topic: "Form Handling & Security",
      total_questions: 5,
      correct_answers: 3,
      wrong_answers: 2,
      score: 60.0,
      date: "2026-09-29 14:10:00",
      badge: "Developing",
    },
  ],
};

export const mockDefaultWeakTopics = {
  weak_topics: [
    {
      topic: "PHP Functions & Scope",
      average_score: 40,
      attempts: 2,
      status: "Needs Practice",
      urgency: "High",
      recommendation:
        "Focus on local vs global scope rules, and practice using the 'global' keyword and $GLOBALS superglobal.",
    },
    {
      topic: "Form Handling & Security",
      average_score: 52,
      attempts: 3,
      status: "Needs Practice",
      urgency: "Medium",
      recommendation:
        "Review htmlspecialchars(), CSRF protection, and difference between $_GET and $_POST transmission.",
    },
  ],
  developing_topics: [
    {
      topic: "PHP Superglobals ($_SESSION, $_SERVER)",
      average_score: 60,
      attempts: 2,
      status: "Developing",
      urgency: "Low",
      recommendation:
        "Practice session_start(), cookie lifetimes, and header redirects.",
    },
    {
      topic: "PHP Variables & Type Juggling",
      average_score: 72,
      attempts: 4,
      status: "Developing",
      urgency: "Low",
      recommendation:
        "Understand strict type declarations (declare(strict_types=1)) and truthy/falsy evaluation.",
    },
  ],
  strong_topics: [
    {
      topic: "PHP Arrays & Foreach Loops",
      average_score: 90,
      attempts: 3,
      status: "Mastered",
      recommendation:
        "Excellent mastery of associative keys and iteration! Ready for advanced functional array methods.",
    },
  ],
};

export const mockDefaultStudyPlan = {
  title: "7-Day Targeted PHP Mastery Revision Plan",
  overview:
    "Tailored revision schedule designed to remediate weak topics (Functions, Scope, Form Handling) while cementing core concepts with active recall drills.",
  weak_topics: [
    "PHP Functions & Scope",
    "Form Handling & Security",
    "Superglobals",
  ],
  days: [
    {
      day: 1,
      topic: "Function Scopes & Variable Visibility",
      goal: "Understand why variables outside functions cannot be accessed directly without 'global'.",
      tasks: [
        "Review notes on local vs global scope in functions.",
        "Write 3 test functions demonstrating the 'global' and 'static' keywords.",
        "Generate and complete a 5-question MCQ practice drill.",
      ],
      estimated_minutes: 45,
    },
    {
      day: 2,
      topic: "PHP Superglobals & Request Lifecycle",
      goal: "Differentiate $_GET vs $_POST and master reading HTTP parameters.",
      tasks: [
        "Study the differences between GET query parameters and POST request bodies.",
        "Implement a simple mock form reader checking for isset() and empty().",
        "Summarize page 44-50 notes using StudyMate Summary.",
      ],
      estimated_minutes: 40,
    },
    {
      day: 3,
      topic: "Input Sanitization & Security Defenses",
      goal: "Learn to prevent Cross-Site Scripting (XSS) and SQL injection vulnerabilities.",
      tasks: [
        "Study htmlspecialchars() and filter_input().",
        "Test sanitize functions with dummy input strings containing <script> tags.",
        "Review 6 Flashcards in the Security deck.",
      ],
      estimated_minutes: 50,
    },
    {
      day: 4,
      topic: "Associative Arrays & Multidimensional Data",
      goal: "Comfortably navigate nested array structures and foreach key-value pairs.",
      tasks: [
        "Practice building a student grade book using associative arrays.",
        "Write a foreach loop with '$key => $val' destructuring.",
        "Take a quick 5-question quiz on array functions.",
      ],
      estimated_minutes: 35,
    },
    {
      day: 5,
      topic: "Type Juggling, Strict Typing & Operators",
      goal: "Eliminate unexpected comparison bugs with === and strict_types.",
      tasks: [
        "Compare '==' vs '===' on various truthy/falsy PHP values.",
        "Enable declare(strict_types=1) in a test script and observe type errors.",
        "Generate a targeted summary on dynamic typing.",
      ],
      estimated_minutes: 40,
    },
    {
      day: 6,
      topic: "Session Management & Cookies",
      goal: "Master session state persistence across requests.",
      tasks: [
        "Understand session_start(), $_SESSION array assignment, and session_destroy().",
        "Compare cookie storage limits and security flags (HttpOnly, Secure).",
        "Run an active recall session with StudyMate Flashcards.",
      ],
      estimated_minutes: 45,
    },
    {
      day: 7,
      topic: "Comprehensive Mock Exam & Weak Topic Retest",
      goal: "Validate that weak topics have progressed into 'Strong' mastery.",
      tasks: [
        "Take a full 15-question mixed MCQ assessment across all topics.",
        "Review weak topic analytics to verify score improvement (>80%).",
        "Export and bookmark summary notes for final exam preparation.",
      ],
      estimated_minutes: 60,
    },
  ],
};

export const testimonials = [
  {
    quote:
      "StudyMate makes revision much easier because I can turn a large topic into quick notes without spending hours writing manual flashcards.",
    name: "Aarav S.",
    role: "Computer Science Undergraduate",
    metric: "Saved 6 hrs/week on revision",
  },
  {
    quote:
      "The weak topic detector immediately showed me that I was failing function scope questions. Taking the tailored 5-day plan boosted my test score by 24%.",
    name: "Priya M.",
    role: "Software Engineering Student",
    metric: "Jumped from 64% to 88%",
  },
  {
    quote:
      "Having an interactive AI companion that cites exact page numbers from my lecture notes builds real confidence before midterm exams.",
    name: "Rohan D.",
    role: "B.Tech IT Student",
    metric: "Over 350+ MCQs practiced",
  },
];

export const faqs = [
  {
    question: "What is StudyMate AI?",
    answer:
      "StudyMate AI is a student-focused learning companion designed to turn your study material, lecture notes, and PDFs into instant answers, structured summaries, interactive MCQ drills, flashcards, and personalized revision schedules.",
  },
  {
    question: "Does StudyMate require an account?",
    answer:
      "No account, login, or signup is required. You can jump directly into the dashboard by clicking 'Start Learning' and begin studying immediately.",
  },
  {
    question: "What can I use StudyMate for?",
    answer:
      "You can ask direct questions from your course material, generate concise key-concept summaries, quiz yourself with active recall MCQs, flip through flashcards, diagnose your weak areas, and generate structured day-by-day study plans.",
  },
  {
    question: "Can I generate MCQs?",
    answer:
      "Yes. StudyMate analyzes any topic or note material to generate multiple-choice questions with 4 options, difficulty ratings, correct answers, and thorough explanations to reinforce understanding.",
  },
  {
    question: "Can StudyMate identify weak topics?",
    answer:
      "Yes! Based on your quiz attempts and practice history, StudyMate categorizes topics into 'Needs Practice', 'Developing', and 'Mastered' with targeted recommendations to guide your revision.",
  },
  {
    question: "Does the demo require a backend?",
    answer:
      "Yes, the interactive demo works entirely on the frontend using local mock data. If your local FastAPI server is running, StudyMate can connect to it; otherwise it seamlessly falls back to rich built-in simulation data without errors.",
  },
];
