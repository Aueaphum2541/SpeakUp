const STORAGE_KEY = "speakup-clinical-demo-v2";

const icons = {
  play: '<svg viewBox="0 0 24 24"><path d="m9 7 8 5-8 5Z"/></svg>',
  speaker: '<svg viewBox="0 0 24 24"><path d="M4 10v4h4l5 4V6L8 10z"/><path d="M16 9a4 4 0 0 1 0 6m2-9a8 8 0 0 1 0 12"/></svg>',
  shield: '<svg viewBox="0 0 24 24"><path d="M12 3 4 6v6c0 5 3.4 8.2 8 9 4.6-.8 8-4 8-9V6z"/><path d="m9 12 2 2 4-5"/></svg>',
  lock: '<svg viewBox="0 0 24 24"><path d="M6 10V8a6 6 0 0 1 12 0v2M5 10h14v11H5z"/></svg>',
  check: '<svg viewBox="0 0 24 24"><path d="m5 12 4 4L19 6"/></svg>',
  mic: '<svg viewBox="0 0 24 24"><path d="M12 3a3 3 0 0 0-3 3v6a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3Z"/><path d="M5.5 11.5v.5a6.5 6.5 0 0 0 13 0v-.5M12 18.5V22"/></svg>',
  chart: '<svg viewBox="0 0 24 24"><path d="M4 19V9m6 10V5m6 14v-7m4 7H2"/></svg>',
  alert: '<svg viewBox="0 0 24 24"><path d="M12 3 2.5 20h19zM12 9v4m0 3h.01"/></svg>',
  close: '<svg viewBox="0 0 24 24"><path d="m6 6 12 12M18 6 6 18"/></svg>',
  phone: '<svg viewBox="0 0 24 24"><path d="M5 3h4l2 5-2.5 1.5a15 15 0 0 0 6 6L16 13l5 2v4c0 1.1-.9 2-2 2C10.2 20.5 3.5 13.8 3 5c0-1.1.9-2 2-2Z"/></svg>',
  message: '<svg viewBox="0 0 24 24"><path d="M21 12a8 8 0 0 1-8 8H6l-4 2 1.4-4A9 9 0 1 1 21 12Z"/></svg>',
  info: '<svg viewBox="0 0 24 24"><path d="M12 8v4m0 4h.01M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z"/></svg>',
  wave: '<svg viewBox="0 0 24 24"><path d="M3 12h2l2-7 3 14 3-11 3 8 2-4h3"/></svg>',
  download: '<svg viewBox="0 0 24 24"><path d="M12 3v12m-4-4 4 4 4-4M4 20h16"/></svg>'
};

const defaultState = {
  version: 3,
  onboardingComplete: false,
  onboardingStep: 0,
  profile: {
    name: "Alex Morgan",
    dateOfBirth: "1968-04-22",
    recordId: "SPK-20481",
    language: "English",
    condition: "Post-stroke speech and swallowing rehabilitation",
    emergencyContact: "Jamie Morgan",
    emergencyPhone: "(555) 014-2038"
  },
  consent: {
    care: false,
    privacy: false,
    microphone: false
  },
  carePlan: {
    status: "Clinician approved",
    reviewedAt: "2026-06-12T09:30:00",
    nextReview: "2026-06-26",
    clinician: "Maya Chen, MS, CCC-SLP",
    voiceClearedByPhysician: true,
    restrictions: {
      intake: "Regular solids and thin liquids - demo clinician order",
      position: "Upright at 90 degrees during intake and for 30 minutes after",
      supervision: "Independent; stop and contact team if symptoms change",
      medication: "Take using the method prescribed by the medical team",
      oralCare: "Complete oral care before swallowing practice"
    },
    exercises: [
      {
        id: "easy-voice",
        domain: "Voice",
        title: "Easy voice onset",
        dose: "5 repetitions",
        frequency: "1 session daily",
        instruction: "Begin gently at a comfortable pitch. Do not push for loudness.",
        safety: "Stop for pain, marked strain, dizziness, or shortness of breath.",
        prescribed: true
      },
      {
        id: "clear-speech",
        domain: "Motor speech",
        title: "Clear speech pacing",
        dose: "5 phrases",
        frequency: "1 session daily",
        instruction: "Pause before speaking, use a comfortable breath, and separate key words.",
        safety: "Rest if speech becomes more effortful or fatigue rises.",
        prescribed: true
      },
      {
        id: "swallow-practice",
        domain: "Swallowing",
        title: "Clinician-prescribed dry swallow",
        dose: "3 repetitions",
        frequency: "1 session daily",
        instruction: "Dry practice only. No food or liquid is used in this demo exercise.",
        safety: "Do not continue with coughing, choking, wet voice, chest discomfort, or breathing change.",
        prescribed: true
      }
    ]
  },
  latestCheckin: null,
  sessionLogs: [],
  speechAssessments: [],
  messages: [
    {
      from: "Maya Chen, SLP",
      text: "Your updated home program is ready. Please complete a safety check-in before the next session.",
      at: "2026-06-14T08:10:00",
      mine: false
    }
  ],
  requests: [],
  audit: [
    { action: "Demo care plan reviewed by clinician", at: "2026-06-12T09:30:00" },
    { action: "Patient record created", at: "2026-06-10T14:05:00" }
  ]
};

let state = loadState();
let currentRoute = "dashboard";
let toastTimer = null;
let micStream = null;
let audioContext = null;
let analyser = null;
let micAnimation = null;
let sessionTimerId = null;
let sessionSeconds = 0;
let sessionStartedAt = null;
let sessionStep = 0;
let voiceReps = 0;
let speechReps = 0;
let swallowReps = 0;
let sessionDraft = { effort: 2, discomfort: 0, symptoms: [] };
let speechStream = null;
let speechRecorder = null;
let speechChunks = [];
let speechAudioContext = null;
let speechAnalyser = null;
let speechAnimation = null;
let speechTimerId = null;
let speechSeconds = 0;
let activeSpeechTask = null;
let currentSpeechRecording = null;
let currentSpeechAnalysis = null;
let currentSpeechObjectUrl = null;
let currentSpeechReportId = null;
let speechDiscardCapture = false;

const speechTasks = {
  vowel: {
    id: "vowel",
    domain: "Phonation",
    title: "Sustained vowel /a/",
    target: "Take a comfortable breath and sustain /a/ at a normal pitch and loudness.",
    duration: 10,
    prompt: "Say: Aaaaa...",
    measures: "Duration, estimated F0, F0 variability, periodicity, level, clipping, and voiced proportion.",
    purpose: "Samples respiratory-phonatory support and acoustic stability for clinician interpretation."
  },
  ddk: {
    id: "ddk",
    domain: "Motor speech",
    title: "Pa-ta-ka sequence",
    target: "Repeat pa-ta-ka clearly and evenly at your fastest comfortable rate.",
    duration: 10,
    prompt: "Say: pa-ta-ka, pa-ta-ka, pa-ta-ka...",
    measures: "Estimated syllable peaks, rate, interval variability, pause proportion, and level consistency.",
    purpose: "Samples alternating and sequential articulatory movement. It does not classify dysarthria or apraxia."
  },
  reading: {
    id: "reading",
    domain: "Connected speech",
    title: "Standard reading sample",
    target: "Read the passage at your usual comfortable speaking rate.",
    duration: 30,
    prompt: "Every morning, Mina opens the window and listens to the city wake up. She plans her day, calls a friend, and prepares a warm drink before leaving home. Today, she will visit the market and ask the shopkeeper for three red apples.",
    measures: "Speaking activity, estimated syllabic rhythm, pause proportion, pitch range, level range, and duration.",
    purpose: "Provides a repeatable connected-speech sample for comparison over time."
  },
  functional: {
    id: "functional",
    domain: "Functional communication",
    title: "Everyday message",
    target: "Respond naturally as if you were speaking to another person.",
    duration: 30,
    prompt: "Explain how you would ask for help if you felt unwell while away from home.",
    measures: "Sample duration, speaking activity, pause pattern, pitch and level variation, and self-rated effort.",
    purpose: "Samples communication in a personally meaningful situation."
  }
};

const view = document.querySelector("#app-view");
const modalLayer = document.querySelector("#modal-layer");
const toast = document.querySelector("#toast");

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

function loadState() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (!saved) return clone(defaultState);
    const base = clone(defaultState);
    return {
      ...base,
      ...saved,
      version: 3,
      profile: { ...base.profile, ...(saved.profile || {}) },
      consent: { ...base.consent, ...(saved.consent || {}) },
      carePlan: {
        ...base.carePlan,
        ...(saved.carePlan || {}),
        restrictions: { ...base.carePlan.restrictions, ...(saved.carePlan?.restrictions || {}) },
        exercises: saved.carePlan?.exercises || base.carePlan.exercises
      },
      sessionLogs: saved.sessionLogs || [],
      speechAssessments: saved.speechAssessments || [],
      messages: saved.messages || base.messages,
      requests: saved.requests || [],
      audit: saved.audit || base.audit
    };
  } catch {
    return clone(defaultState);
  }
}

function saveState(action) {
  if (action) {
    state.audit.unshift({ action, at: new Date().toISOString() });
    state.audit = state.audit.slice(0, 30);
  }
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  updateShell();
}

function formatDate(value, options = {}) {
  if (!value) return "Not recorded";
  const { year, ...dateOptions } = options;
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: year ? "numeric" : undefined,
    ...dateOptions
  }).format(new Date(value));
}

function formatTime(value) {
  return new Intl.DateTimeFormat("en-US", { hour: "numeric", minute: "2-digit" }).format(new Date(value));
}

function firstName() {
  return (state.profile.name || "Patient").trim().split(/\s+/)[0];
}

function initials() {
  return (state.profile.name || "Patient")
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();
}

function showToast(title, message) {
  toast.innerHTML = `<span class="toast-icon">${icons.check}</span><div><strong>${title}</strong><small>${message}</small></div>`;
  toast.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("show"), 3000);
}

function updateShell() {
  document.querySelector("#sidebar-name").textContent = state.profile.name;
  document.querySelectorAll(".avatar-sienna").forEach((item) => item.textContent = initials());
  document.querySelector("#team-badge").textContent = String(Math.max(1, state.messages.filter((item) => !item.mine).length));
}

function setPageTitle(title, label) {
  document.querySelector("#page-title").textContent = title;
  document.querySelector("#today-label").textContent = label;
  document.title = `${title} - SpeakUp Clinical`;
}

function navigate(route, focus = true) {
  currentRoute = route;
  document.querySelectorAll("[data-route]").forEach((item) => {
    item.classList.toggle("active", item.dataset.route === route);
    if (item.dataset.route === route) item.setAttribute("aria-current", "page");
    else item.removeAttribute("aria-current");
  });

  const renderers = {
    dashboard: renderDashboard,
    checkin: renderCheckin,
    careplan: renderCarePlan,
    therapy: renderTherapy,
    speechlab: renderSpeechLab,
    progress: renderProgress,
    team: renderTeam,
    profile: renderProfile
  };
  (renderers[route] || renderDashboard)();
  view.classList.remove("view-enter");
  requestAnimationFrame(() => view.classList.add("view-enter"));
  if (focus) {
    view.focus({ preventScroll: true });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }
}

function safetyStatus() {
  if (!state.latestCheckin) return { level: "warning", label: "Check-in due", detail: "Complete before therapy" };
  if (state.latestCheckin.triage === "emergency") return { level: "danger", label: "Emergency symptoms", detail: "Do not begin therapy" };
  if (state.latestCheckin.triage === "urgent") return { level: "warning", label: "Clinician review needed", detail: "Therapy paused" };
  return { level: "good", label: "Ready for prescribed plan", detail: `Checked ${formatTime(state.latestCheckin.at)}` };
}

function renderDashboard() {
  const safety = safetyStatus();
  const completedToday = state.sessionLogs.some((log) => new Date(log.at).toDateString() === new Date().toDateString());
  const lastSession = state.sessionLogs[0];
  setPageTitle(`Good morning, ${firstName()}.`, formatDate(new Date(), { weekday: "long", year: true }));

  view.innerHTML = `
    <section class="page-grid">
      <div class="page-column">
        <article class="clinical-hero">
          <div class="hero-top">
            <span class="eyebrow"><i></i> Clinical home program</span>
            <span class="clinician-verified">${icons.shield} Verified by ${state.carePlan.clinician}</span>
          </div>
          <div class="hero-content">
            <h2>${completedToday ? "Today's prescribed session is complete." : "Your prescribed therapy is ready."}</h2>
            <p>${safety.level === "good" ? "Your latest safety check supports continuing the current clinician-approved home program. The app will monitor symptoms before, during, and after practice." : "Complete the clinical safety check before starting. Therapy remains paused when urgent or emergency symptoms are reported."}</p>
            <div class="hero-actions">
              <button class="primary-button" data-action="${safety.level === "good" ? "open-session" : "go-checkin"}">${safety.level === "good" ? icons.play + "Start guided session" : icons.shield + "Complete safety check"}</button>
              <button class="secondary-button" data-route="careplan">Review clinician orders</button>
            </div>
          </div>
          <div class="hero-safety-meter">
            <span>Current safety status</span>
            <strong>${safety.label}</strong>
            <div class="meter-bar"><i style="width:${safety.level === "good" ? 100 : 42}%"></i></div>
          </div>
        </article>

        <div class="clinical-strip">
          <article class="metric-card"><span>Care plan</span><strong>Active</strong><small>Reviewed ${formatDate(state.carePlan.reviewedAt)}</small></article>
          <article class="metric-card"><span>Today's sessions</span><strong>${completedToday ? "1 complete" : "0 of 1"}</strong><small>Clinician dose: once daily</small></article>
          <article class="metric-card"><span>Last effort</span><strong>${lastSession ? `${lastSession.effort}/5` : "No data"}</strong><small>${lastSession ? formatDate(lastSession.at) : "Complete a session"}</small></article>
          <article class="metric-card"><span>Next review</span><strong>${formatDate(state.carePlan.nextReview)}</strong><small>${state.carePlan.clinician}</small></article>
        </div>

        <article class="card">
          <div class="card-header">
            <div><span class="eyebrow">Required workflow</span><h2>Continue care safely.</h2><p>Each stage documents a specific part of the home program.</p></div>
            <span class="status-pill ${safety.level}"><i></i>${safety.detail}</span>
          </div>
          <div class="workflow-list">
            <div class="workflow-item">
              <span class="workflow-icon mint">${icons.shield}</span>
              <div class="workflow-copy"><strong>1. Clinical safety check-in</strong><small>Screen for changes that require emergency or clinician review.</small></div>
              <button class="workflow-action" data-route="checkin">${state.latestCheckin ? "Update" : "Start"}</button>
            </div>
            <div class="workflow-item">
              <span class="workflow-icon">${icons.lock}</span>
              <div class="workflow-copy"><strong>2. Confirm clinician orders</strong><small>Review prescribed dose, intake guidance, and stop rules.</small></div>
              <button class="workflow-action" data-route="careplan">Review</button>
            </div>
            <div class="workflow-item">
              <span class="workflow-icon coral">${icons.mic}</span>
              <div class="workflow-copy"><strong>3. Complete guided therapy</strong><small>Voice, clear speech, and clinician-prescribed dry swallow practice.</small></div>
              <button class="workflow-action" data-action="open-session" ${safety.level !== "good" ? "disabled" : ""}>${completedToday ? "Repeat" : "Begin"}</button>
            </div>
            <div class="workflow-item">
              <span class="workflow-icon">${icons.chart}</span>
              <div class="workflow-copy"><strong>4. Review and share outcomes</strong><small>Session effort and symptoms are available for clinician review.</small></div>
              <button class="workflow-action" data-route="progress">Open</button>
            </div>
          </div>
        </article>
      </div>

      <aside class="page-column">
        <article class="card alert-card">
          <div class="alert-row">
            <span class="alert-icon">${icons.alert}</span>
            <div><strong>This app does not diagnose aspiration.</strong><p>Silent aspiration can occur without obvious coughing. New or worsening swallowing symptoms need assessment by the care team; instrumental assessment may be required.</p></div>
          </div>
          <button class="secondary-button" data-action="open-safety" style="width:100%;margin-top:14px">Open safety center</button>
        </article>

        <article class="card">
          <div class="card-header"><div><span class="eyebrow">Care team</span><h3>Connected care</h3></div><button class="quiet-button" data-route="team">Open</button></div>
          <div class="mini-team">
            <div class="team-row"><span class="avatar team-avatar avatar-teal">MC</span><div><strong>Maya Chen</strong><small>Speech-language pathologist</small></div><i class="status-dot"></i></div>
            <div class="team-row"><span class="avatar team-avatar avatar-violet">RP</span><div><strong>Ravi Patel</strong><small>Otolaryngology</small></div><i class="status-dot"></i></div>
          </div>
        </article>

        <article class="card">
          <div class="card-header"><div><span class="eyebrow">Upcoming</span><h3>Live SLP review</h3><p>Tuesday, June 16 at 10:30 AM</p></div><span class="status-pill info"><i></i>Video</span></div>
          <button class="secondary-button" data-action="appointment-details" style="width:100%;margin-top:16px">View appointment</button>
        </article>
      </aside>
    </section>
  `;
}

function renderCheckin() {
  setPageTitle("Clinical safety check-in", "Before every therapy session");
  const previous = state.latestCheckin || {};
  view.innerHTML = `
    <section class="page-grid">
      <div class="page-column">
        <article class="card form-card">
          <div class="card-header">
            <div><span class="eyebrow">Patient-reported screening</span><h2>Has anything changed today?</h2><p>This screen supports escalation and care coordination. It is not a diagnosis or a swallowing test.</p></div>
            <span class="status-pill info"><i></i>Required</span>
          </div>
          <form class="clinical-form" id="checkin-form">
            <section class="form-section">
              <h3>Emergency changes</h3>
              <p>Select any symptom that is new, sudden, or happening now.</p>
              <div class="choice-grid">
                ${choice("suddenSpeech","Sudden trouble speaking or understanding","New slurring, confusion, or inability to communicate","critical")}
                ${choice("oneSidedWeakness","Sudden face, arm, or leg weakness","Especially affecting one side of the body","critical")}
                ${choice("breathingEmergency","Severe breathing difficulty or active choking","Unable to breathe, speak, or cough effectively","critical")}
                ${choice("suddenBalanceVision","Sudden balance, vision, or severe headache change","New dizziness, vision loss, or severe unexplained headache","critical")}
              </div>
            </section>

            <section class="form-section">
              <h3>Swallowing and respiratory changes</h3>
              <p>These symptoms may require prompt review by the SLP or medical team.</p>
              <div class="choice-grid">
                ${choice("coughMeals","New or increased coughing during meals","Coughing or throat clearing with food or drink","urgent")}
                ${choice("wetVoice","New wet or gurgly voice after swallowing","Voice quality changes after eating or drinking","urgent")}
                ${choice("feverChest","Fever, chest congestion, or repeated infection","Especially with a change in swallowing","urgent")}
                ${choice("painSticking","Pain or food feeling stuck","Painful swallowing or fullness in the neck","urgent")}
                ${choice("weightHydration","Unplanned weight loss or dehydration concern","Eating or drinking less than needed","urgent")}
                ${choice("fatigueBreath","More fatigue or breathing-swallow difficulty","Harder to coordinate breathing and swallowing","urgent")}
              </div>
            </section>

            <section class="form-section">
              <h3>Current function</h3>
              <div class="field-grid three">
                <div class="field"><label for="voice-effort">Voice effort</label><select id="voice-effort" name="voiceEffort"><option value="0">0 - none</option><option value="1">1 - very mild</option><option value="2" selected>2 - mild</option><option value="3">3 - moderate</option><option value="4">4 - high</option><option value="5">5 - severe</option></select></div>
                <div class="field"><label for="speech-fatigue">Speech fatigue</label><select id="speech-fatigue" name="speechFatigue"><option value="0">0 - none</option><option value="1">1 - very mild</option><option value="2" selected>2 - mild</option><option value="3">3 - moderate</option><option value="4">4 - high</option><option value="5">5 - severe</option></select></div>
                <div class="field"><label for="swallow-comfort">Swallow comfort</label><select id="swallow-comfort" name="swallowComfort"><option value="5">5 - comfortable</option><option value="4" selected>4 - mostly comfortable</option><option value="3">3 - some difficulty</option><option value="2">2 - difficult</option><option value="1">1 - very difficult</option><option value="0">0 - unable</option></select></div>
              </div>
              <div class="field" style="margin-top:12px"><label for="checkin-note">Anything else your care team should know?</label><textarea id="checkin-note" name="note" placeholder="Describe when symptoms happen, what changed, and any concerns.">${previous.note || ""}</textarea></div>
            </section>
            <div class="inline-note">${icons.info}<span>If you are unsure whether a symptom is urgent, pause therapy and contact your care team. For emergency symptoms, call your local emergency number.</span></div>
            <div id="triage-result"></div>
            <div class="form-actions"><button type="button" class="quiet-button" data-route="dashboard">Cancel</button><button type="submit" class="primary-button">${icons.shield}Save and review safety</button></div>
          </form>
        </article>
      </div>
      <aside class="page-column">
        <article class="card alert-card"><div class="alert-row"><span class="alert-icon">${icons.alert}</span><div><strong>Do not test swallowing with food or water here.</strong><p>Bedside screening cannot reliably rule out aspiration. Follow only the current intake order from your treating team.</p></div></div></article>
        <article class="card"><div class="card-header"><div><span class="eyebrow">Last check-in</span><h3>${state.latestCheckin ? formatDate(state.latestCheckin.at, { year: true }) : "No check-in yet"}</h3><p>${state.latestCheckin ? `Result: ${state.latestCheckin.triage}` : "Complete the form before therapy."}</p></div></div></article>
      </aside>
    </section>
  `;
}

function choice(name, title, detail, type) {
  return `<label class="choice-card ${type}"><input type="checkbox" name="${name}"><strong>${title}</strong><small>${detail}</small></label>`;
}

function renderCarePlan() {
  setPageTitle("Clinician-approved care plan", "Orders and home program");
  view.innerHTML = `
    <section class="page-column">
      <div class="order-banner">${icons.shield}<div><strong>Active plan verified by ${state.carePlan.clinician}</strong><small>Reviewed ${formatDate(state.carePlan.reviewedAt, { year: true })}. Patient fields are read-only; request changes from the care team.</small></div><em>CLINICIAN LOCKED</em></div>

      <article class="card">
        <div class="card-header"><div><span class="eyebrow">Safety and intake orders</span><h2>Follow these instructions exactly.</h2><p>The app does not independently change diet texture, liquid thickness, supervision, or exercise dose.</p></div><button class="secondary-button" data-action="request-plan-review">Request review</button></div>
        <table class="restriction-table">
          <tr><th>Food and liquid</th><td>${state.carePlan.restrictions.intake}</td></tr>
          <tr><th>Position</th><td>${state.carePlan.restrictions.position}</td></tr>
          <tr><th>Supervision</th><td>${state.carePlan.restrictions.supervision}</td></tr>
          <tr><th>Medication</th><td>${state.carePlan.restrictions.medication}</td></tr>
          <tr><th>Oral care</th><td>${state.carePlan.restrictions.oralCare}</td></tr>
        </table>
        <div class="inline-note">${icons.alert}<span>Texture and liquid recommendations are clinical orders. Do not make them more restrictive or less restrictive without review by the treating team.</span></div>
      </article>

      <section>
        <div class="card-header" style="margin-bottom:13px"><div><span class="eyebrow">Prescribed exercises</span><h2>Home therapy program</h2></div><span class="status-pill good"><i></i>${state.carePlan.exercises.length} active orders</span></div>
        <div class="orders-grid">
          ${state.carePlan.exercises.map((exercise) => `
            <article class="order-card">
              <span class="lock-icon">${icons.lock}</span>
              <span class="eyebrow">${exercise.domain}</span>
              <h3>${exercise.title}</h3>
              <p>${exercise.instruction}</p>
              <div class="dose-row"><span>Dose <strong>${exercise.dose}</strong></span><span>Frequency <strong>${exercise.frequency}</strong></span></div>
              <div class="inline-note">${icons.info}<span>${exercise.safety}</span></div>
            </article>
          `).join("")}
        </div>
      </section>

      <article class="card">
        <div class="card-header"><div><span class="eyebrow">Clinical prerequisites</span><h2>Assessment status</h2></div></div>
        <table class="restriction-table">
          <tr><th>SLP evaluation</th><td>Completed - home program approved</td></tr>
          <tr><th>Physician / ENT voice exam</th><td>${state.carePlan.voiceClearedByPhysician ? "Documented in demo record" : "Required before voice treatment"}</td></tr>
          <tr><th>Instrumental swallow assessment</th><td>Not represented as completed in this demo; VFSS or FEES may be ordered when clinically indicated</td></tr>
          <tr><th>Next formal review</th><td>${formatDate(state.carePlan.nextReview, { year: true })}</td></tr>
        </table>
      </article>
    </section>
  `;
}

function renderTherapy() {
  const safety = safetyStatus();
  setPageTitle("Guided home therapy", "Clinician-prescribed session");
  view.innerHTML = `
    <section class="page-column">
      <article class="card therapy-intro">
        <div>
          <span class="eyebrow">Today's home program</span>
          <h2>Practice with clinical guardrails.</h2>
          <p>The session confirms safety, follows the locked dose, monitors effort and symptoms, and writes a structured note for your care team. Microphone input is used only for a live volume display and is not recorded.</p>
          <div class="hero-actions">
            <button class="primary-button" data-action="${safety.level === "good" ? "open-session" : "go-checkin"}">${safety.level === "good" ? icons.play + "Begin 12-minute session" : icons.shield + "Complete check-in first"}</button>
            <button class="secondary-button" data-route="careplan">Review orders</button>
          </div>
        </div>
        <div class="session-readiness"><span>Safety status</span><strong>${safety.label}</strong><small>${safety.detail}. Therapy pauses automatically when concerning symptoms are reported.</small></div>
      </article>

      <div class="therapy-list">
        ${state.carePlan.exercises.map((exercise, index) => `
          <article class="therapy-card">
            <span class="therapy-number">0${index + 1}</span>
            <h3>${exercise.title}</h3>
            <p>${exercise.instruction}</p>
            <div class="therapy-meta"><span>${exercise.domain}</span><strong>${exercise.dose}</strong></div>
          </article>
        `).join("")}
      </div>

      <article class="card alert-card">
        <div class="alert-row"><span class="alert-icon">${icons.alert}</span><div><strong>Stop rules apply throughout the session.</strong><p>Stop and seek help for new neurological symptoms, severe breathing difficulty, active choking, chest pain, severe pain, new wet voice, or repeated coughing. Do not use food or liquid in the demo swallow exercise.</p></div></div>
      </article>
    </section>
  `;
}

function renderSpeechLab() {
  const safety = safetyStatus();
  const assessments = state.speechAssessments || [];
  const latest = assessments[0];
  setPageTitle("Speech Lab", "Structured speech assessment support");
  view.innerHTML = `
    <section class="page-grid">
      <div class="page-column">
        <article class="speech-lab-hero">
          <span class="eyebrow">Acoustic assessment workspace</span>
          <h2>Record, visualize, and compare speech samples.</h2>
          <p>Complete standardized speech tasks with clear prompts. SpeakUp creates a waveform, spectrogram, and acoustic feature profile for clinician review. It does not independently diagnose dysarthria, apraxia, aphasia, or a voice disorder.</p>
          <div class="lab-hero-actions">
            <button class="primary-button" data-action="${safety.level === "danger" ? "go-checkin" : "start-speech-battery"}">${icons.wave}${safety.level === "danger" ? "Resolve safety warning first" : "Start full speech battery"}</button>
            <button class="secondary-button" data-action="speech-lab-guide">How assessment works</button>
          </div>
          <div class="lab-signal">${Array.from({ length: 25 }, (_, index) => `<i style="--h:${18 + ((index * 19) % 58)}px"></i>`).join("")}</div>
        </article>

        <section>
          <div class="card-header" style="margin-bottom:13px"><div><span class="eyebrow">Assessment protocol</span><h2>What to say and what we measure</h2><p>Use the same microphone distance and room when comparing results over time.</p></div><span class="status-pill info"><i></i>4 tasks</span></div>
          <div class="protocol-grid">
            ${Object.values(speechTasks).map((task, index) => `
              <article class="protocol-card">
                <span class="protocol-number">0${index + 1}</span>
                <h3>${task.title}</h3>
                <p>${task.purpose}</p>
                <div class="protocol-prompt"><strong>${task.prompt}</strong></div>
                <div class="protocol-meta"><span>${task.domain}</span><strong>${task.duration}s target</strong></div>
                <button class="secondary-button" data-action="start-speech-test" data-task="${task.id}" ${safety.level === "danger" ? "disabled" : ""}>Open test</button>
              </article>
            `).join("")}
          </div>
        </section>

        <article class="card">
          <div class="card-header"><div><span class="eyebrow">Assessment history</span><h2>Recorded acoustic profiles</h2><p>Audio is stored in this browser when IndexedDB is available. Metric summaries remain in the local demo record.</p></div><span class="status-pill ${assessments.length ? "good" : "warning"}"><i></i>${assessments.length} samples</span></div>
          ${assessments.length ? `<div class="lab-history">${assessments.slice(0,10).map((item) => `
            <div class="lab-history-row">
              <span class="lab-history-icon">${icons.wave}</span>
              <div><strong>${speechTasks[item.taskId]?.title || item.taskId}</strong><small>${formatDate(item.at, { year: true })} at ${formatTime(item.at)} - ${item.metrics.duration.toFixed(1)}s - ${item.source === "demo" ? "synthetic demo" : "microphone recording"}</small></div>
              <button data-action="open-speech-report" data-id="${item.id}">Open report</button>
            </div>`).join("")}</div>` : `<div class="empty-state"><span>${icons.wave}</span><h3>No speech samples yet</h3><p>Start an individual task or the full battery. A demo signal is available without microphone access.</p></div>`}
        </article>
      </div>

      <aside class="page-column">
        <article class="card">
          <div class="clinical-boundary"><span>${icons.alert}</span><div><strong>Acoustic analysis is decision support, not diagnosis.</strong><p>Microphone, room, language, age, hearing, fatigue, and task performance affect results. Diagnosis requires case history, oral mechanism and perceptual examination, functional testing, and appropriate medical assessment.</p></div></div>
        </article>
        <article class="card">
          <div class="card-header"><div><span class="eyebrow">Latest profile</span><h3>${latest ? speechTasks[latest.taskId]?.title : "No sample"}</h3><p>${latest ? `${latest.metrics.quality} signal quality - ${latest.metrics.duration.toFixed(1)} seconds` : "Complete a test to create an acoustic profile."}</p></div></div>
          ${latest ? `<button class="secondary-button" data-action="open-speech-report" data-id="${latest.id}" style="width:100%;margin-top:15px">Open latest report</button>` : ""}
        </article>
        <article class="card">
          <div class="card-header"><div><span class="eyebrow">Recording setup</span><h3>Improve measurement quality</h3></div></div>
          <div class="workflow-list">
            <div class="workflow-item"><span class="workflow-icon">${icons.mic}</span><div class="workflow-copy"><strong>Quiet room</strong><small>Turn off fans, music, and nearby speech.</small></div></div>
            <div class="workflow-item"><span class="workflow-icon">${icons.wave}</span><div class="workflow-copy"><strong>15-20 cm distance</strong><small>Keep the microphone position stable.</small></div></div>
            <div class="workflow-item"><span class="workflow-icon">${icons.shield}</span><div class="workflow-copy"><strong>Comfort first</strong><small>Stop for pain, dizziness, breathing change, or marked strain.</small></div></div>
          </div>
        </article>
      </aside>
    </section>
  `;
}

function openSpeechGuide() {
  const body = `
    <div class="workflow-list">
      <div class="workflow-item"><span class="workflow-icon">${icons.mic}</span><div class="workflow-copy"><strong>1. Follow the task prompt</strong><small>Each task samples a different speech domain using a repeatable instruction.</small></div></div>
      <div class="workflow-item"><span class="workflow-icon">${icons.wave}</span><div class="workflow-copy"><strong>2. Record or use the synthetic demo</strong><small>Microphone audio is captured only after you press Record. Demo mode tests the analyzer without recording you.</small></div></div>
      <div class="workflow-item"><span class="workflow-icon">${icons.chart}</span><div class="workflow-copy"><strong>3. Inspect waveform and spectrogram</strong><small>The spectrogram shows energy over time and frequency. It is not a diagnosis by itself.</small></div></div>
      <div class="workflow-item"><span class="workflow-icon">${icons.shield}</span><div class="workflow-copy"><strong>4. Send patterns for clinician review</strong><small>Measured features are combined with perceptual, motor, language, and medical assessment.</small></div></div>
    </div>
    <div class="inline-note">${icons.info}<span>For meaningful comparison, use the same device, distance, room, task, and comfortable speaking style across sessions.</span></div>`;
  openModal(modalFrame("How Speech Lab works", "A structured acoustic assessment workflow with clinical boundaries.", body, `<span></span><button class="primary-button" data-action="close-modal">Got it</button>`));
}

function startSpeechTest(taskId, battery = false) {
  if (!speechTasks[taskId]) return;
  if (safetyStatus().level === "danger") {
    navigate("checkin");
    showToast("Assessment paused", "Resolve emergency warning signs before recording a speech sample.");
    return;
  }
  activeSpeechTask = speechTasks[taskId];
  if (battery) speechBatteryQueue = Object.keys(speechTasks).filter((id) => id !== taskId);
  speechSeconds = 0;
  currentSpeechRecording = null;
  currentSpeechAnalysis = null;
  if (currentSpeechObjectUrl) URL.revokeObjectURL(currentSpeechObjectUrl);
  currentSpeechObjectUrl = null;
  renderSpeechRecorder();
}

let speechBatteryQueue = [];
let speechAutoStopId = null;

function renderSpeechRecorder() {
  const task = activeSpeechTask;
  const body = `
    <div class="speech-task-header">
      <div><span class="eyebrow">${task.domain}</span><h3>${task.title}</h3><p>${task.target}</p></div>
      <div class="task-time-chip"><strong>${task.duration}s</strong><small>target</small></div>
    </div>
    <div class="speech-prompt-panel"><span>Say this</span><strong>${task.prompt}</strong></div>
    <div class="recording-stage">
      <div class="recording-top"><span class="recording-status" id="speech-recording-status"><i></i><span>Ready to record</span></span><strong class="recording-clock" id="speech-clock">00:00</strong></div>
      <canvas class="live-spectrum" id="live-spectrum" width="780" height="116" aria-label="Live input spectrum"></canvas>
      <div class="recording-controls">
        <button class="primary-button" data-action="begin-speech-recording">${icons.mic}Record microphone</button>
        <button class="secondary-button" data-action="use-demo-signal">${icons.wave}Use demo signal</button>
      </div>
    </div>
    <div class="inline-note">${icons.lock}<span>Microphone recording begins only after you press Record. This prototype stores the resulting audio in this browser for report playback. Do not record identifiable third parties.</span></div>
    <div class="report-panel" style="margin-top:12px"><h3>Features in this task</h3><p>${task.measures}</p></div>`;
  openModal(modalFrame(task.title, "Structured speech sample", body, `<button class="quiet-button" data-action="close-modal">Cancel</button><span></span>`, "speech-modal"));
  drawIdleSpectrum();
}

function drawIdleSpectrum() {
  const canvas = document.querySelector("#live-spectrum");
  if (!canvas) return;
  const context = canvas.getContext("2d");
  context.clearRect(0, 0, canvas.width, canvas.height);
  const gradient = context.createLinearGradient(0, 0, canvas.width, 0);
  gradient.addColorStop(0, "#62dfaa");
  gradient.addColorStop(.55, "#8c7eff");
  gradient.addColorStop(1, "#ef7562");
  context.strokeStyle = gradient;
  context.lineWidth = 2;
  context.beginPath();
  for (let x = 0; x < canvas.width; x += 5) {
    const y = canvas.height / 2 + Math.sin(x * .035) * 6 + Math.sin(x * .009) * 4;
    if (x === 0) context.moveTo(x, y);
    else context.lineTo(x, y);
  }
  context.stroke();
}

async function beginSpeechRecording() {
  if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
    showToast("Recording is not supported", "Use the demo signal or open the app in a current browser over localhost or HTTPS.");
    return;
  }
  try {
    speechDiscardCapture = false;
    speechStream = await navigator.mediaDevices.getUserMedia({
      audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false, channelCount: 1 }
    });
    speechChunks = [];
    const preferred = ["audio/webm;codecs=opus", "audio/webm", "audio/ogg;codecs=opus"].find((type) => MediaRecorder.isTypeSupported(type));
    speechRecorder = preferred ? new MediaRecorder(speechStream, { mimeType: preferred }) : new MediaRecorder(speechStream);
    speechRecorder.ondataavailable = (event) => { if (event.data.size) speechChunks.push(event.data); };
    speechRecorder.onstop = async () => {
      const blob = new Blob(speechChunks, { type: speechRecorder.mimeType || "audio/webm" });
      cleanupSpeechCapture();
      if (speechDiscardCapture) {
        speechDiscardCapture = false;
        return;
      }
      await processSpeechBlob(blob, "microphone");
    };
    speechAudioContext = new (window.AudioContext || window.webkitAudioContext)();
    speechAnalyser = speechAudioContext.createAnalyser();
    speechAnalyser.fftSize = 1024;
    const source = speechAudioContext.createMediaStreamSource(speechStream);
    source.connect(speechAnalyser);
    speechRecorder.start(200);
    speechSeconds = 0;
    const status = document.querySelector("#speech-recording-status");
    status?.classList.add("active");
    if (status) status.querySelector("span").textContent = "Recording";
    const controls = document.querySelector(".recording-controls");
    if (controls) controls.innerHTML = `<button class="primary-button record-button-live" data-action="stop-speech-recording">${icons.mic}Stop and analyze</button>`;
    speechTimerId = setInterval(() => {
      speechSeconds += 1;
      const clock = document.querySelector("#speech-clock");
      if (clock) clock.textContent = `${String(Math.floor(speechSeconds / 60)).padStart(2,"0")}:${String(speechSeconds % 60).padStart(2,"0")}`;
    }, 1000);
    speechAutoStopId = setTimeout(stopSpeechRecording, (activeSpeechTask.duration + 5) * 1000);
    drawLiveSpectrum();
  } catch {
    showToast("Microphone permission unavailable", "Use the demo signal or allow microphone access for this page.");
  }
}

function drawLiveSpectrum() {
  const canvas = document.querySelector("#live-spectrum");
  if (!canvas || !speechAnalyser) return;
  const context = canvas.getContext("2d");
  const frequency = new Uint8Array(speechAnalyser.frequencyBinCount);
  const draw = () => {
    if (!speechAnalyser || !document.querySelector("#live-spectrum")) return;
    speechAnalyser.getByteFrequencyData(frequency);
    context.fillStyle = "#101916";
    context.fillRect(0, 0, canvas.width, canvas.height);
    const bars = 90;
    const width = canvas.width / bars;
    for (let index = 0; index < bars; index += 1) {
      const value = frequency[Math.floor(index * frequency.length / bars)] / 255;
      const height = Math.max(2, value * canvas.height * .92);
      const hue = 155 + index * 1.25;
      context.fillStyle = `hsl(${hue} 65% ${54 + value * 15}%)`;
      context.fillRect(index * width, canvas.height - height, Math.max(2, width - 2), height);
    }
    speechAnimation = requestAnimationFrame(draw);
  };
  draw();
}

function stopSpeechRecording() {
  clearTimeout(speechAutoStopId);
  speechAutoStopId = null;
  if (speechRecorder?.state === "recording") {
    const status = document.querySelector("#speech-recording-status");
    if (status) status.querySelector("span").textContent = "Preparing analysis";
    speechRecorder.stop();
  }
}

function cleanupSpeechCapture() {
  clearInterval(speechTimerId);
  clearTimeout(speechAutoStopId);
  speechTimerId = null;
  speechAutoStopId = null;
  if (speechAnimation) cancelAnimationFrame(speechAnimation);
  speechAnimation = null;
  if (speechStream) speechStream.getTracks().forEach((track) => track.stop());
  speechStream = null;
  speechAnalyser = null;
  if (speechAudioContext) speechAudioContext.close().catch(() => {});
  speechAudioContext = null;
  speechRecorder = null;
}

async function useDemoSignal() {
  const blob = createDemoSpeechBlob(activeSpeechTask.id, Math.min(activeSpeechTask.duration, 8));
  await processSpeechBlob(blob, "demo");
}

function createDemoSpeechBlob(taskId, duration) {
  const sampleRate = 16000;
  const length = Math.floor(sampleRate * duration);
  const samples = new Float32Array(length);
  const basePitch = taskId === "vowel" ? 145 : 128;
  let oscillatorPhase = 0;
  for (let index = 0; index < length; index += 1) {
    const time = index / sampleRate;
    let envelope = 1;
    if (taskId === "ddk") {
      const phase = time % .19;
      envelope = phase < .1 ? Math.sin(Math.PI * phase / .1) : .02;
    } else if (taskId === "reading" || taskId === "functional") {
      const phrase = time % 2.2;
      envelope = phrase < 1.55 ? (.55 + .35 * Math.sin(time * 13) ** 2) : .015;
    } else {
      envelope = Math.min(1, time * 4, (duration - time) * 4);
    }
    const frequency = basePitch * (1 + .008 * Math.sin(2 * Math.PI * 5.2 * time));
    oscillatorPhase += 2 * Math.PI * frequency / sampleRate;
    const voice = Math.sin(oscillatorPhase) + .42 * Math.sin(oscillatorPhase * 2) + .18 * Math.sin(oscillatorPhase * 3);
    const noise = (Math.random() * 2 - 1) * .018;
    samples[index] = Math.max(-1, Math.min(1, envelope * voice * .22 + noise));
  }
  return encodeWav(samples, sampleRate);
}

function encodeWav(samples, sampleRate) {
  const buffer = new ArrayBuffer(44 + samples.length * 2);
  const view = new DataView(buffer);
  const write = (offset, text) => [...text].forEach((character, index) => view.setUint8(offset + index, character.charCodeAt(0)));
  write(0, "RIFF");
  view.setUint32(4, 36 + samples.length * 2, true);
  write(8, "WAVE");
  write(12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  write(36, "data");
  view.setUint32(40, samples.length * 2, true);
  samples.forEach((sample, index) => view.setInt16(44 + index * 2, Math.max(-1, Math.min(1, sample)) * 0x7fff, true));
  return new Blob([view], { type: "audio/wav" });
}

async function processSpeechBlob(blob, source) {
  openModal(modalFrame("Analyzing speech sample", "Signal processing runs locally in this browser.", `<div class="analysis-loading"><div class="analysis-spinner"></div><strong>Building acoustic profile</strong><small>Decoding audio, estimating pitch and activity, and rendering the spectrogram.</small></div>`, "", "speech-modal"), { dismissible: false });
  try {
    const decoded = await decodeSpeechBlob(blob);
    const analysis = analyzeSpeechBuffer(decoded, activeSpeechTask);
    const id = `speech-${Date.now()}-${Math.random().toString(36).slice(2,7)}`;
    const stored = await storeSpeechBlob(id, blob);
    const summary = {
      id,
      taskId: activeSpeechTask.id,
      at: new Date().toISOString(),
      source,
      selfEffort: 2,
      metrics: analysis.metrics,
      findings: analysis.findings,
      recordingStored: stored
    };
    state.speechAssessments.unshift(summary);
    state.speechAssessments = state.speechAssessments.slice(0, 30);
    saveState(`Speech assessment completed: ${activeSpeechTask.title}`);
    currentSpeechRecording = { id, blob, buffer: decoded, source };
    currentSpeechAnalysis = analysis;
    if (currentSpeechObjectUrl) URL.revokeObjectURL(currentSpeechObjectUrl);
    currentSpeechObjectUrl = URL.createObjectURL(blob);
    renderSpeechReport(summary);
  } catch (error) {
    openModal(modalFrame("Analysis could not be completed", "The recording could not be decoded in this browser.", `<div class="triage-result urgent"><span class="result-icon">!</span><div><strong>Try another recording</strong><small>${escapeHtml(error.message || "Unsupported audio format")}</small></div></div>`, `<button class="quiet-button" data-action="close-modal">Close</button><button class="primary-button" data-action="retry-speech-test">Try again</button>`, "speech-modal"));
  }
}

async function decodeSpeechBlob(blob) {
  const context = new (window.AudioContext || window.webkitAudioContext)();
  try {
    return await context.decodeAudioData(await blob.arrayBuffer());
  } finally {
    context.close().catch(() => {});
  }
}

function analyzeSpeechBuffer(buffer, task) {
  const original = buffer.getChannelData(0);
  const samples = new Float32Array(original.length);
  samples.set(original);
  const sampleRate = buffer.sampleRate;
  const duration = buffer.duration;
  let sumSquares = 0;
  let peak = 0;
  let clipped = 0;
  for (const sample of samples) {
    const absolute = Math.abs(sample);
    sumSquares += sample * sample;
    peak = Math.max(peak, absolute);
    if (absolute >= .98) clipped += 1;
  }
  const rms = Math.sqrt(sumSquares / Math.max(1, samples.length));
  const rmsDb = 20 * Math.log10(Math.max(rms, 1e-7));
  const peakDb = 20 * Math.log10(Math.max(peak, 1e-7));
  const clippingPercent = clipped / Math.max(1, samples.length) * 100;

  const frameLength = Math.max(128, Math.floor(sampleRate * .02));
  const frameHop = Math.max(64, Math.floor(sampleRate * .01));
  const envelope = [];
  for (let start = 0; start + frameLength <= samples.length; start += frameHop) {
    let energy = 0;
    for (let index = 0; index < frameLength; index += 1) energy += samples[start + index] ** 2;
    envelope.push(Math.sqrt(energy / frameLength));
  }
  const low = percentile(envelope, .15);
  const high = percentile(envelope, .9);
  const activityThreshold = Math.max(.006, low + (high - low) * .22);
  const activeFrames = envelope.filter((value) => value > activityThreshold);
  const activeRatio = activeFrames.length / Math.max(1, envelope.length);
  const pauseRatio = 1 - activeRatio;
  const snrProxy = 20 * Math.log10(Math.max(high, 1e-7) / Math.max(low, 1e-5));
  const activeDb = activeFrames.map((value) => 20 * Math.log10(Math.max(value, 1e-7)));
  const levelVariation = standardDeviation(activeDb);

  const pitch = estimatePitchTrack(samples, sampleRate, activityThreshold);
  const f0Median = median(pitch.values);
  const f0Low = percentile(pitch.values, .1);
  const f0High = percentile(pitch.values, .9);
  const f0Cv = f0Median ? standardDeviation(pitch.values) / f0Median : 0;
  const f0RangeSt = f0Low > 0 ? 12 * Math.log2(f0High / f0Low) : 0;
  const pulse = estimateSyllabicPulses(envelope, frameHop / sampleRate, activityThreshold, task.id);
  const centroid = estimateSpectralCentroid(samples, sampleRate);

  let quality = "Good";
  if (clippingPercent > 1 || rmsDb < -45 || peakDb < -30 || duration < 1.5) quality = "Limited";
  else if (clippingPercent > .2 || rmsDb < -35 || peakDb < -18) quality = "Fair";

  const metrics = {
    duration,
    sampleRate,
    rmsDb,
    peakDb,
    clippingPercent,
    activeRatio,
    pauseRatio,
    snrProxy,
    levelVariation,
    f0Median: Number.isFinite(f0Median) ? f0Median : 0,
    f0RangeSt: Number.isFinite(f0RangeSt) ? f0RangeSt : 0,
    f0Cv: Number.isFinite(f0Cv) ? f0Cv : 0,
    periodicity: pitch.periodicity,
    pitchCoverage: pitch.coverage,
    syllablePeaks: pulse.count,
    estimatedSyllablesPerMinute: pulse.rate,
    rhythmCv: pulse.regularity,
    spectralCentroid: centroid,
    quality
  };
  return { metrics, findings: buildSpeechFindings(task, metrics), samples, sampleRate };
}

function estimatePitchTrack(samples, sampleRate, activityThreshold) {
  const targetRate = 12000;
  const factor = Math.max(1, Math.round(sampleRate / targetRate));
  const downRate = sampleRate / factor;
  const down = new Float32Array(Math.floor(samples.length / factor));
  for (let index = 0; index < down.length; index += 1) down[index] = samples[index * factor];
  const frameSize = 512;
  const totalFrames = Math.max(1, Math.floor((down.length - frameSize) / frameSize));
  const stride = Math.max(1, Math.ceil(totalFrames / 140));
  const minLag = Math.floor(downRate / 400);
  const maxLag = Math.min(frameSize - 5, Math.ceil(downRate / 65));
  let values = [];
  const strengths = [];
  let considered = 0;
  for (let frameIndex = 0; frameIndex < totalFrames; frameIndex += stride) {
    const start = frameIndex * frameSize;
    let mean = 0;
    let energy = 0;
    for (let index = 0; index < frameSize; index += 1) mean += down[start + index];
    mean /= frameSize;
    for (let index = 0; index < frameSize; index += 1) energy += (down[start + index] - mean) ** 2;
    const frameRms = Math.sqrt(energy / frameSize);
    if (frameRms < Math.max(.006, activityThreshold * .65)) continue;
    considered += 1;
    let bestLag = 0;
    let bestCorrelation = 0;
    for (let lag = minLag; lag <= maxLag; lag += 1) {
      let numerator = 0;
      let leftEnergy = 0;
      let rightEnergy = 0;
      const limit = frameSize - lag;
      for (let index = 0; index < limit; index += 1) {
        const left = down[start + index] - mean;
        const right = down[start + index + lag] - mean;
        numerator += left * right;
        leftEnergy += left * left;
        rightEnergy += right * right;
      }
      const correlation = numerator / Math.sqrt(Math.max(1e-12, leftEnergy * rightEnergy));
      if (correlation > bestCorrelation) {
        bestCorrelation = correlation;
        bestLag = lag;
      }
    }
    if (bestCorrelation >= .32 && bestLag) {
      values.push(downRate / bestLag);
      strengths.push(bestCorrelation);
    }
  }
  if (values.length) {
    let center = median(values);
    for (let pass = 0; pass < 2; pass += 1) {
      values = values.map((value) => {
        const candidates = [value / 2, value, value * 2].filter((candidate) => candidate >= 65 && candidate <= 400);
        return candidates.reduce((best, candidate) =>
          Math.abs(Math.log2(candidate / center)) < Math.abs(Math.log2(best / center)) ? candidate : best
        );
      });
      center = median(values);
    }
  }
  return {
    values,
    periodicity: strengths.length ? strengths.reduce((sum, value) => sum + value, 0) / strengths.length : 0,
    coverage: values.length / Math.max(1, considered)
  };
}

function estimateSyllabicPulses(envelope, frameSeconds, threshold, taskId) {
  const smoothed = envelope.map((_, index) => {
    let sum = 0;
    let count = 0;
    for (let offset = -2; offset <= 2; offset += 1) {
      if (envelope[index + offset] !== undefined) {
        sum += envelope[index + offset];
        count += 1;
      }
    }
    return sum / count;
  });
  const peakThreshold = Math.max(threshold * 1.15, percentile(smoothed, .65));
  const minimumGap = Math.max(3, Math.round((taskId === "ddk" ? .09 : .14) / frameSeconds));
  const peaks = [];
  for (let index = 1; index < smoothed.length - 1; index += 1) {
    if (smoothed[index] > peakThreshold && smoothed[index] >= smoothed[index - 1] && smoothed[index] > smoothed[index + 1]) {
      if (!peaks.length || index - peaks[peaks.length - 1] >= minimumGap) peaks.push(index);
      else if (smoothed[index] > smoothed[peaks[peaks.length - 1]]) peaks[peaks.length - 1] = index;
    }
  }
  const intervals = peaks.slice(1).map((peak, index) => (peak - peaks[index]) * frameSeconds);
  const activeDuration = smoothed.length * frameSeconds;
  return {
    count: peaks.length,
    rate: peaks.length / Math.max(.2, activeDuration) * 60,
    regularity: intervals.length > 1 ? standardDeviation(intervals) / Math.max(.001, intervals.reduce((sum, value) => sum + value, 0) / intervals.length) : 0
  };
}

function estimateSpectralCentroid(samples, sampleRate) {
  const fftSize = 512;
  const frameCount = Math.min(60, Math.floor(samples.length / fftSize));
  if (!frameCount) return 0;
  const stride = Math.max(fftSize, Math.floor((samples.length - fftSize) / frameCount));
  let centroidSum = 0;
  let used = 0;
  for (let frame = 0; frame < frameCount; frame += 1) {
    const start = Math.min(samples.length - fftSize, frame * stride);
    const segment = new Float32Array(fftSize);
    let energy = 0;
    for (let index = 0; index < fftSize; index += 1) {
      segment[index] = samples[start + index] * (.5 - .5 * Math.cos(2 * Math.PI * index / (fftSize - 1)));
      energy += segment[index] ** 2;
    }
    if (energy < 1e-5) continue;
    const magnitudes = fftMagnitudes(segment);
    let weighted = 0;
    let total = 0;
    for (let bin = 1; bin < magnitudes.length; bin += 1) {
      const frequency = bin * sampleRate / fftSize;
      weighted += frequency * magnitudes[bin];
      total += magnitudes[bin];
    }
    if (total) {
      centroidSum += weighted / total;
      used += 1;
    }
  }
  return used ? centroidSum / used : 0;
}

function fftMagnitudes(input) {
  const size = input.length;
  const real = new Float64Array(size);
  const imaginary = new Float64Array(size);
  real.set(input);
  for (let index = 1, reverse = 0; index < size; index += 1) {
    let bit = size >> 1;
    for (; reverse & bit; bit >>= 1) reverse ^= bit;
    reverse ^= bit;
    if (index < reverse) {
      [real[index], real[reverse]] = [real[reverse], real[index]];
      [imaginary[index], imaginary[reverse]] = [imaginary[reverse], imaginary[index]];
    }
  }
  for (let length = 2; length <= size; length <<= 1) {
    const angle = -2 * Math.PI / length;
    const wLengthReal = Math.cos(angle);
    const wLengthImaginary = Math.sin(angle);
    for (let start = 0; start < size; start += length) {
      let wReal = 1;
      let wImaginary = 0;
      for (let offset = 0; offset < length / 2; offset += 1) {
        const even = start + offset;
        const odd = even + length / 2;
        const oddReal = real[odd] * wReal - imaginary[odd] * wImaginary;
        const oddImaginary = real[odd] * wImaginary + imaginary[odd] * wReal;
        real[odd] = real[even] - oddReal;
        imaginary[odd] = imaginary[even] - oddImaginary;
        real[even] += oddReal;
        imaginary[even] += oddImaginary;
        const nextReal = wReal * wLengthReal - wImaginary * wLengthImaginary;
        wImaginary = wReal * wLengthImaginary + wImaginary * wLengthReal;
        wReal = nextReal;
      }
    }
  }
  const magnitudes = new Float32Array(size / 2);
  for (let index = 0; index < magnitudes.length; index += 1) magnitudes[index] = Math.hypot(real[index], imaginary[index]);
  return magnitudes;
}

function buildSpeechFindings(task, metrics) {
  const findings = [];
  if (metrics.quality === "Good") findings.push({ level: "info", title: "Recording quality supports review", detail: `Average level ${metrics.rmsDb.toFixed(1)} dBFS with ${metrics.clippingPercent.toFixed(2)}% clipped samples. Background-noise calibration is still needed for a true SNR measurement.` });
  else findings.push({ level: "warning", title: "Interpret with caution", detail: `Signal quality is ${metrics.quality.toLowerCase()}. Repeat in a quieter room or adjust microphone distance before comparing change.` });
  if (metrics.duration < task.duration * .55) findings.push({ level: "warning", title: "Sample shorter than the task target", detail: `Recorded ${metrics.duration.toFixed(1)} seconds of a ${task.duration}-second target. Fatigue, breath support, task understanding, or early stopping should be reviewed.` });
  if (task.id === "vowel") {
    const trackingDetail = metrics.pitchCoverage < .45
      ? "Low tracking may reflect signal quality or aperiodicity and needs perceptual review."
      : "Tracking was sufficient for a descriptive within-speaker profile; perceptual review is still required.";
    findings.push({ level: metrics.pitchCoverage < .45 ? "warning" : "info", title: "Phonation and periodicity profile", detail: `Pitch was trackable in ${(metrics.pitchCoverage * 100).toFixed(0)}% of analyzed active frames; mean periodicity index ${metrics.periodicity.toFixed(2)}. ${trackingDetail}` });
    findings.push({ level: metrics.f0Cv > .14 ? "warning" : "info", title: "Pitch stability", detail: `Estimated median F0 ${metrics.f0Median ? metrics.f0Median.toFixed(0) + " Hz" : "not reliable"} with ${metrics.f0RangeSt.toFixed(1)} semitone central range. Do not compare with population norms without appropriate age, anatomy, task, and equipment context.` });
  } else if (task.id === "ddk") {
    findings.push({ level: metrics.rhythmCv > .28 ? "warning" : "info", title: "Sequential motion timing", detail: `Experimental detector estimated ${metrics.estimatedSyllablesPerMinute.toFixed(0)} acoustic pulses/min with interval variability ${metrics.rhythmCv.toFixed(2)}. SLP perceptual scoring and accurate syllable counting are required.` });
  } else {
    findings.push({ level: metrics.pauseRatio > .5 ? "warning" : "info", title: "Speaking activity and pausing", detail: `${(metrics.activeRatio * 100).toFixed(0)}% of the sample was classified as active speech and ${(metrics.pauseRatio * 100).toFixed(0)}% as pause or low energy. Language formulation, reading, breath groups, and recording noise can all affect this estimate.` });
    findings.push({ level: "info", title: "Prosodic variation", detail: `Estimated F0 central range ${metrics.f0RangeSt.toFixed(1)} semitones and active-level variation ${metrics.levelVariation.toFixed(1)} dB. These features require comparison with the same speaker and task over time.` });
  }
  findings.push({ level: "info", title: "Differential diagnosis remains clinical", detail: "Acoustic features alone cannot distinguish dysarthria, apraxia of speech, aphasia, cognitive-communication disorder, hearing effects, or laryngeal pathology." });
  return findings;
}

function median(values) {
  return percentile(values, .5);
}

function percentile(values, quantile) {
  if (!values?.length) return 0;
  const sorted = [...values].sort((left, right) => left - right);
  const position = (sorted.length - 1) * quantile;
  const lower = Math.floor(position);
  const upper = Math.ceil(position);
  if (lower === upper) return sorted[lower];
  return sorted[lower] + (sorted[upper] - sorted[lower]) * (position - lower);
}

function standardDeviation(values) {
  if (!values?.length) return 0;
  const mean = values.reduce((sum, value) => sum + value, 0) / values.length;
  return Math.sqrt(values.reduce((sum, value) => sum + (value - mean) ** 2, 0) / values.length);
}

function renderSpeechReport(summary) {
  currentSpeechReportId = summary.id;
  const metrics = currentSpeechAnalysis?.metrics || summary.metrics;
  const findings = currentSpeechAnalysis?.findings || summary.findings;
  const task = speechTasks[summary.taskId];
  const audio = currentSpeechObjectUrl ? `<div class="audio-preview"><audio controls src="${currentSpeechObjectUrl}"></audio><small>${summary.source === "demo" ? "Synthetic demo audio" : "Recorded microphone sample"} - Audio remains in this browser when storage is available.</small></div>` : "";
  const body = `
    <div class="speech-task-header"><div><span class="eyebrow">${task.domain} report</span><h3>${task.title}</h3><p>${formatDate(summary.at, { year: true })} at ${formatTime(summary.at)} - ${summary.source === "demo" ? "Synthetic test signal" : "Microphone recording"}</p></div><span class="status-pill ${metrics.quality === "Good" ? "good" : "warning"}"><i></i>${metrics.quality} signal</span></div>
    ${audio}
    <div class="acoustic-summary" style="margin-top:14px">
      ${acousticMetric("Duration", `${metrics.duration.toFixed(1)} s`, `${task.duration}s task target`)}
      ${acousticMetric("Estimated F0", metrics.f0Median ? `${metrics.f0Median.toFixed(0)} Hz` : "Unreliable", `${(metrics.pitchCoverage * 100).toFixed(0)}% track coverage`)}
      ${acousticMetric(task.id === "ddk" ? "Pulse rate" : "Active speech", task.id === "ddk" ? `${metrics.estimatedSyllablesPerMinute.toFixed(0)}/min` : `${(metrics.activeRatio * 100).toFixed(0)}%`, task.id === "ddk" ? "experimental estimate" : `${(metrics.pauseRatio * 100).toFixed(0)}% pause`)}
      ${acousticMetric("Level", `${metrics.rmsDb.toFixed(1)} dBFS`, `${metrics.clippingPercent.toFixed(2)}% clipped`)}
    </div>
    <div class="visualization-tabs"><button class="active" data-action="show-spectrogram">Spectrogram</button><button data-action="show-waveform">Waveform</button></div>
    <div class="acoustic-visual"><canvas id="acoustic-canvas" width="900" height="280" aria-label="Speech spectrogram"></canvas><div class="visual-caption"><strong id="visual-label">Spectrogram - 0-${Math.min(8000, metrics.sampleRate / 2).toFixed(0)} Hz</strong><span>Time &gt;</span></div></div>
    <div class="report-columns">
      <section class="report-panel"><h3>Clinician review findings</h3><div class="finding-list">${findings.map((finding, index) => `<div class="finding ${finding.level}"><span>${index + 1}</span><div><strong>${finding.title}</strong><small>${finding.detail}</small></div></div>`).join("")}</div></section>
      <section class="report-panel"><h3>Acoustic feature table</h3>
        <table class="restriction-table">
          <tr><th>Periodicity</th><td>${metrics.periodicity.toFixed(2)}</td></tr>
          <tr><th>F0 central range</th><td>${metrics.f0RangeSt.toFixed(1)} semitones</td></tr>
          <tr><th>Level variation</th><td>${metrics.levelVariation.toFixed(1)} dB</td></tr>
          <tr><th>Level contrast proxy</th><td>${metrics.snrProxy.toFixed(1)} dB</td></tr>
          <tr><th>Spectral centroid</th><td>${metrics.spectralCentroid.toFixed(0)} Hz</td></tr>
          <tr><th>Rhythm variability</th><td>${metrics.rhythmCv.toFixed(2)}</td></tr>
        </table>
        <div class="confidence-strip"><span>Interpretation confidence</span><strong>${metrics.quality === "Good" ? "Reviewable" : "Repeat suggested"}</strong></div>
        <div class="field"><label for="speech-effort-rating">Self-rated speaking effort</label><select id="speech-effort-rating">${[
          "0 - none",
          "1 - very mild",
          "2 - mild",
          "3 - moderate",
          "4 - high",
          "5 - severe"
        ].map((label, value) => `<option value="${value}" ${value === Number(summary.selfEffort ?? 2) ? "selected" : ""}>${label}</option>`).join("")}</select></div>
      </section>
    </div>
    <div class="inline-note">${icons.alert}<span>This report describes signal features. It does not provide a medical diagnosis or replace perceptual speech assessment, language testing, oral mechanism examination, hearing review, or laryngeal evaluation.</span></div>`;
  const next = speechBatteryQueue.length ? `<button class="primary-button" data-action="next-speech-test">Next battery task (${speechBatteryQueue.length} left)</button>` : `<button class="primary-button" data-action="close-speech-report">Done</button>`;
  openModal(modalFrame("Acoustic speech report", "Deep signal profile for qualified clinician interpretation.", body, `<button class="secondary-button" data-action="download-speech-recording">${icons.download}Download audio</button>${next}`, "speech-modal"));
  requestAnimationFrame(() => drawSpeechSpectrogram(currentSpeechAnalysis));
}

function acousticMetric(label, value, detail) {
  return `<div class="acoustic-metric"><span>${label}</span><strong>${value}</strong><small>${detail}</small></div>`;
}

function drawSpeechSpectrogram(analysis) {
  const canvas = document.querySelector("#acoustic-canvas");
  if (!canvas || !analysis?.samples) return;
  const context = canvas.getContext("2d");
  const { samples, sampleRate } = analysis;
  const width = canvas.width;
  const height = canvas.height;
  const fftSize = 512;
  const maxHz = Math.min(8000, sampleRate / 2);
  const maxBin = Math.max(2, Math.floor(maxHz / sampleRate * fftSize));
  context.fillStyle = "#0d1513";
  context.fillRect(0, 0, width, height);
  const columns = Math.min(width, 360);
  const hop = Math.max(1, Math.floor((samples.length - fftSize) / Math.max(1, columns - 1)));
  for (let column = 0; column < columns; column += 1) {
    const start = Math.min(Math.max(0, samples.length - fftSize), column * hop);
    const segment = new Float32Array(fftSize);
    for (let index = 0; index < fftSize; index += 1) segment[index] = (samples[start + index] || 0) * (.5 - .5 * Math.cos(2 * Math.PI * index / (fftSize - 1)));
    const magnitudes = fftMagnitudes(segment);
    for (let bin = 1; bin < maxBin; bin += 1) {
      const db = 20 * Math.log10(Math.max(1e-7, magnitudes[bin] / fftSize));
      const normalized = Math.max(0, Math.min(1, (db + 75) / 65));
      const color = spectrogramColor(normalized);
      const x = Math.floor(column / columns * width);
      const nextX = Math.ceil((column + 1) / columns * width);
      const y = height - Math.ceil(bin / maxBin * height);
      const nextY = height - Math.floor((bin - 1) / maxBin * height);
      context.fillStyle = color;
      context.fillRect(x, y, Math.max(1, nextX - x), Math.max(1, nextY - y));
    }
  }
  context.fillStyle = "rgba(255,255,255,.7)";
  context.font = "10px DM Sans";
  [0, 2000, 4000, 6000, 8000].filter((hz) => hz <= maxHz).forEach((hz) => {
    const y = height - hz / maxHz * height;
    context.fillText(hz === 0 ? "0 Hz" : `${hz / 1000}k`, 7, Math.max(12, y - 4));
    context.fillStyle = "rgba(255,255,255,.09)";
    context.fillRect(0, y, width, 1);
    context.fillStyle = "rgba(255,255,255,.7)";
  });
}

function spectrogramColor(value) {
  if (value < .15) return `rgba(12,24,27,${.7 + value})`;
  const hue = 245 - value * 220;
  const light = 18 + value * 57;
  return `hsl(${hue} 82% ${light}%)`;
}

function drawSpeechWaveform(analysis) {
  const canvas = document.querySelector("#acoustic-canvas");
  if (!canvas || !analysis?.samples) return;
  const context = canvas.getContext("2d");
  const samples = analysis.samples;
  context.fillStyle = "#0d1513";
  context.fillRect(0, 0, canvas.width, canvas.height);
  const center = canvas.height / 2;
  context.strokeStyle = "rgba(255,255,255,.1)";
  context.beginPath();
  context.moveTo(0, center);
  context.lineTo(canvas.width, center);
  context.stroke();
  const gradient = context.createLinearGradient(0, 0, canvas.width, 0);
  gradient.addColorStop(0, "#78e3b4");
  gradient.addColorStop(.55, "#8c7eff");
  gradient.addColorStop(1, "#f07562");
  context.strokeStyle = gradient;
  context.lineWidth = 1.5;
  context.beginPath();
  const step = Math.max(1, Math.floor(samples.length / canvas.width));
  for (let x = 0; x < canvas.width; x += 1) {
    let min = 1;
    let max = -1;
    for (let index = 0; index < step; index += 1) {
      const sample = samples[x * step + index] || 0;
      min = Math.min(min, sample);
      max = Math.max(max, sample);
    }
    context.moveTo(x, center + min * center * .9);
    context.lineTo(x, center + max * center * .9);
  }
  context.stroke();
}

async function openStoredSpeechReport(id) {
  const summary = state.speechAssessments.find((item) => item.id === id);
  if (!summary) return;
  activeSpeechTask = speechTasks[summary.taskId];
  const blob = await getSpeechBlob(id);
  if (blob) {
    try {
      const decoded = await decodeSpeechBlob(blob);
      currentSpeechRecording = { id, blob, buffer: decoded, source: summary.source };
      currentSpeechAnalysis = analyzeSpeechBuffer(decoded, activeSpeechTask);
      if (currentSpeechObjectUrl) URL.revokeObjectURL(currentSpeechObjectUrl);
      currentSpeechObjectUrl = URL.createObjectURL(blob);
    } catch {
      currentSpeechRecording = null;
      currentSpeechAnalysis = { metrics: summary.metrics, findings: summary.findings };
      currentSpeechObjectUrl = null;
    }
  } else {
    currentSpeechRecording = null;
    currentSpeechAnalysis = { metrics: summary.metrics, findings: summary.findings };
    currentSpeechObjectUrl = null;
  }
  speechBatteryQueue = [];
  renderSpeechReport(summary);
}

function downloadSpeechRecording() {
  if (!currentSpeechRecording?.blob) {
    showToast("Audio is unavailable", "Only the metric summary was found for this historical sample.");
    return;
  }
  const link = document.createElement("a");
  link.href = URL.createObjectURL(currentSpeechRecording.blob);
  link.download = `${activeSpeechTask.id}-${new Date().toISOString().slice(0,10)}.${currentSpeechRecording.blob.type.includes("wav") ? "wav" : "webm"}`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}

function openSpeechDatabase() {
  return new Promise((resolve, reject) => {
    if (!window.indexedDB) return reject(new Error("IndexedDB unavailable"));
    const request = indexedDB.open("SpeakUpSpeechLab", 1);
    request.onupgradeneeded = () => {
      const database = request.result;
      if (!database.objectStoreNames.contains("recordings")) database.createObjectStore("recordings", { keyPath: "id" });
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function storeSpeechBlob(id, blob) {
  try {
    const database = await openSpeechDatabase();
    await new Promise((resolve, reject) => {
      const transaction = database.transaction("recordings", "readwrite");
      transaction.objectStore("recordings").put({ id, blob, createdAt: new Date().toISOString() });
      transaction.oncomplete = resolve;
      transaction.onerror = () => reject(transaction.error);
    });
    database.close();
    return true;
  } catch {
    return false;
  }
}

async function getSpeechBlob(id) {
  try {
    const database = await openSpeechDatabase();
    const result = await new Promise((resolve, reject) => {
      const request = database.transaction("recordings", "readonly").objectStore("recordings").get(id);
      request.onsuccess = () => resolve(request.result?.blob || null);
      request.onerror = () => reject(request.error);
    });
    database.close();
    return result;
  } catch {
    return null;
  }
}

function renderProgress() {
  setPageTitle("Progress and clinical record", "Patient-reported outcomes");
  const logs = state.sessionLogs;
  const speechAssessments = state.speechAssessments || [];
  const averageEffort = logs.length ? (logs.reduce((sum, item) => sum + Number(item.effort), 0) / logs.length).toFixed(1) : "-";
  const averageComfort = logs.length ? (logs.reduce((sum, item) => sum + (5 - Number(item.discomfort)), 0) / logs.length).toFixed(1) : "-";
  const lastSeven = Array.from({ length: 7 }, (_, index) => {
    const date = new Date();
    date.setDate(date.getDate() - (6 - index));
    const dayLogs = logs.filter((item) => new Date(item.at).toDateString() === date.toDateString());
    return { label: new Intl.DateTimeFormat("en-US", { weekday: "short" }).format(date), count: dayLogs.length };
  });

  view.innerHTML = `
    <section class="page-column">
      <div class="progress-hero">
        <article class="progress-stat"><span>Sessions completed</span><strong>${logs.length}</strong><small>Stored in this local demo record</small></article>
        <article class="progress-stat"><span>Average effort</span><strong>${averageEffort}${logs.length ? "/5" : ""}</strong><small>Patient-reported after practice</small></article>
        <article class="progress-stat"><span>Average comfort</span><strong>${averageComfort}${logs.length ? "/5" : ""}</strong><small>Higher means more comfortable</small></article>
        <article class="progress-stat"><span>Speech samples</span><strong>${speechAssessments.length}</strong><small>Acoustic profiles available for review</small></article>
      </div>

      <article class="card">
        <div class="card-header"><div><span class="eyebrow">Adherence</span><h2>Sessions over the last 7 days</h2><p>Adherence does not prove clinical improvement; clinician interpretation remains required.</p></div></div>
        <div class="chart-box"><div class="bar-chart">${lastSeven.map((day) => `<div class="bar-column"><strong>${day.count}</strong><i class="bar" style="--height:${Math.max(8, day.count * 62)}%"></i><span>${day.label}</span></div>`).join("")}</div></div>
      </article>

      <article class="card">
        <div class="card-header"><div><span class="eyebrow">Session documentation</span><h2>Home program record</h2></div><button class="secondary-button" data-action="request-progress-review">Request clinician review</button></div>
        ${logs.length ? `<div class="record-list">${logs.map((log) => `
          <div class="record-row">
            <time>${formatDate(log.at)}<br>${formatTime(log.at)}</time>
            <div><strong>Prescribed home session</strong><small>${log.duration}s active practice; symptoms: ${log.symptoms.length ? log.symptoms.join(", ") : "none reported"}</small></div>
            <span class="record-score">Effort ${log.effort}/5</span>
          </div>
        `).join("")}</div>` : `<div class="empty-state"><span>${icons.chart}</span><h3>No sessions documented yet</h3><p>Complete a guided session to create the first structured home-practice record.</p></div>`}
      </article>
    </section>
  `;
}

function renderTeam() {
  setPageTitle("Your care team", "Secure demo communication");
  view.innerHTML = `
    <section class="page-grid">
      <div class="page-column">
        <div class="care-team-grid">
          <article class="clinician-card">
            <div class="clinician-head"><span class="avatar avatar-teal">MC</span><div><strong>Maya Chen, MS, CCC-SLP</strong><small>Speech-language pathologist</small></div><span class="status-pill good"><i></i>Lead</span></div>
            <p>Manages speech, voice, swallowing assessment, home-program dose, and functional outcomes.</p>
            <div class="clinician-actions"><button class="secondary-button" data-action="message-maya">Message</button><button class="secondary-button" data-action="appointment-details">Appointment</button></div>
          </article>
          <article class="clinician-card">
            <div class="clinician-head"><span class="avatar avatar-violet">RP</span><div><strong>Ravi Patel, MD</strong><small>Otolaryngology</small></div><span class="status-pill info"><i></i>Consult</span></div>
            <p>Provides medical evaluation of laryngeal structure and pathology relevant to voice symptoms.</p>
            <div class="clinician-actions"><button class="secondary-button" data-action="request-ent-review">Request review</button></div>
          </article>
        </div>

        <article class="card">
          <div class="card-header"><div><span class="eyebrow">Messages</span><h2>Care coordination</h2><p>This prototype stores messages only in this browser. A real deployment requires authenticated, encrypted clinical messaging.</p></div></div>
          <div class="message-list">
            ${state.messages.map((message) => `<div class="message ${message.mine ? "mine" : ""}"><strong>${message.mine ? "You" : message.from}</strong><p>${escapeHtml(message.text)}</p><small>${formatDate(message.at)} at ${formatTime(message.at)}</small></div>`).join("")}
          </div>
          <form class="composer" id="message-form"><textarea name="message" aria-label="Message to care team" placeholder="Describe the change, when it started, and what makes it better or worse." required></textarea><button class="primary-button" type="submit">${icons.message}Queue message</button></form>
        </article>
      </div>
      <aside class="page-column">
        <article class="card">
          <div class="card-header"><div><span class="eyebrow">Next visit</span><h3>Live SLP review</h3><p>Tuesday, June 16<br>10:30 AM - 35 minutes</p></div><span class="status-pill info"><i></i>Video</span></div>
          <button class="primary-button" data-action="appointment-details" style="width:100%;margin-top:17px">View preparation</button>
        </article>
        <article class="card alert-card"><div class="alert-row"><span class="alert-icon">${icons.alert}</span><div><strong>Messages are not for emergencies.</strong><p>Use the safety center for emergency warning signs or urgent clinical changes.</p></div></div></article>
      </aside>
    </section>
  `;
}

function renderProfile() {
  setPageTitle("Patient profile and privacy", "Record settings");
  view.innerHTML = `
    <section class="profile-grid">
      <article class="card profile-summary">
        <span class="avatar avatar-sienna">${initials()}</span>
        <h2>${state.profile.name}</h2>
        <p>Record ${state.profile.recordId}</p>
        <div class="profile-facts">
          <div class="profile-fact"><span>Date of birth</span><strong>${formatDate(state.profile.dateOfBirth, { year: true })}</strong></div>
          <div class="profile-fact"><span>Primary language</span><strong>${state.profile.language}</strong></div>
          <div class="profile-fact"><span>Program</span><strong>${state.profile.condition}</strong></div>
          <div class="profile-fact"><span>Emergency contact</span><strong>${state.profile.emergencyContact}<br>${state.profile.emergencyPhone}</strong></div>
        </div>
        <button class="secondary-button" data-action="edit-profile" style="width:100%;margin-top:13px">Edit contact details</button>
      </article>
      <div class="page-column">
        <article class="card">
          <div class="card-header"><div><span class="eyebrow">Privacy status</span><h2>Demo data controls</h2><p>This build uses browser local storage only. It is not a HIPAA-compliant clinical system.</p></div><span class="status-pill warning"><i></i>Prototype</span></div>
          <table class="restriction-table">
            <tr><th>Storage</th><td>Current browser only</td></tr>
            <tr><th>Therapy audio</th><td>Live amplitude visualization only; no therapy audio file saved</td></tr>
            <tr><th>Speech Lab audio</th><td>Saved locally in browser IndexedDB after the patient presses Record; downloadable and not transmitted by this static prototype</td></tr>
            <tr><th>Clinical access</th><td>No real clinician connection in this static demo</td></tr>
            <tr><th>Production requirement</th><td>Authentication, encryption, role-based access, audit logging, consent policy, retention policy, and validated infrastructure</td></tr>
          </table>
          <div class="form-actions"><button class="danger-button" data-action="reset-demo">Reset demo record</button></div>
        </article>
        <article class="card">
          <div class="card-header"><div><span class="eyebrow">Audit trail</span><h2>Recent record activity</h2></div></div>
          <div class="audit-list">${state.audit.slice(0,10).map((item) => `<div class="audit-row"><i class="audit-dot"></i><div><strong>${escapeHtml(item.action)}</strong><small>${formatDate(item.at, { year: true })} at ${formatTime(item.at)}</small></div></div>`).join("")}</div>
        </article>
      </div>
    </section>
  `;
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (character) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;" })[character]);
}

function openModal(content, options = {}) {
  modalLayer.innerHTML = content;
  modalLayer.classList.add("open");
  modalLayer.setAttribute("aria-hidden", "false");
  document.body.style.overflow = "hidden";
  const focusTarget = modalLayer.querySelector("[data-autofocus], button, input");
  if (focusTarget) setTimeout(() => focusTarget.focus(), 40);
  modalLayer.dataset.dismissible = options.dismissible === false ? "false" : "true";
}

function closeModal() {
  stopMicrophone();
  window.speechSynthesis?.cancel();
  if (speechRecorder?.state === "recording") {
    speechDiscardCapture = true;
    speechRecorder.stop();
  }
  cleanupSpeechCapture();
  clearInterval(sessionTimerId);
  sessionTimerId = null;
  modalLayer.classList.remove("open");
  modalLayer.setAttribute("aria-hidden", "true");
  document.body.style.overflow = "";
  setTimeout(() => modalLayer.innerHTML = "", 260);
}

function modalFrame(title, subtitle, body, footer = "", className = "") {
  return `<section class="modal ${className}" role="dialog" aria-modal="true" aria-labelledby="modal-title">
    <header class="modal-header"><div><span class="eyebrow">SpeakUp Clinical</span><h2 id="modal-title">${title}</h2><p>${subtitle}</p></div><button class="modal-close" data-action="close-modal" aria-label="Close">${icons.close}</button></header>
    <div class="modal-body">${body}</div>
    ${footer ? `<footer class="modal-footer">${footer}</footer>` : ""}
  </section>`;
}

function openSafetyCenter(kind = "general") {
  const body = `
    <div class="emergency-banner">
      <h3>Emergency warning signs</h3>
      <p>Call your local emergency number now for sudden trouble speaking, one-sided weakness, sudden balance or vision change, severe unexplained headache, severe breathing difficulty, or active choking.</p>
      <div class="emergency-actions"><a class="call-button" href="tel:911">${icons.phone}Call 911 in the U.S.</a><button class="call-button" data-action="copy-emergency">Copy emergency details</button></div>
    </div>
    <div class="safety-columns">
      <section class="safety-box urgent"><h3>Contact the clinical team promptly</h3><ul><li>New coughing or throat clearing with meals</li><li>Wet or gurgly voice after swallowing</li><li>Fever, chest congestion, or repeated respiratory infection</li><li>Painful swallowing or food feeling stuck</li><li>Unplanned weight loss or dehydration concern</li></ul></section>
      <section class="safety-box"><h3>While waiting for advice</h3><ul><li>Pause the therapy session</li><li>Follow the latest clinician-issued intake order</li><li>Do not try new food or liquid textures</li><li>Record when symptoms started</li><li>Do not use app messaging for emergencies</li></ul></section>
    </div>
    <div class="inline-note">${icons.info}<span>This app cannot detect silent aspiration, diagnose stroke, or determine a safe diet. Symptoms require professional assessment.</span></div>
  `;
  openModal(modalFrame(kind === "emergency" ? "Stop therapy and get help" : "Safety center", "Clear escalation paths for speech, voice, and swallowing concerns.", body, `<span></span><button class="secondary-button" data-action="close-modal">Close</button>`, "safety-modal"));
}

function showOnboarding() {
  const step = state.onboardingStep || 0;
  const steps = [
    {
      title: "Welcome to safer home therapy",
      subtitle: "SpeakUp supports a clinician-prescribed plan. It does not diagnose or replace emergency or medical care.",
      body: `<div class="onboarding-visual">${icons.shield}</div><div class="inline-note">${icons.alert}<span>For sudden speech changes, one-sided weakness, severe breathing difficulty, or active choking, call your local emergency number. Do not continue in the app.</span></div>`
    },
    {
      title: "Consent and privacy",
      subtitle: "Review how this local clinical prototype handles information.",
      body: `<div class="consent-list">
        <label class="consent-item"><input type="checkbox" name="care-consent" ${state.consent.care ? "checked" : ""}><strong>I understand this supports, but does not replace, professional care.</strong><small>Clinical decisions remain with qualified treating professionals.</small></label>
        <label class="consent-item"><input type="checkbox" name="privacy-consent" ${state.consent.privacy ? "checked" : ""}><strong>I understand this demo stores information in this browser.</strong><small>It is not a production clinical record or HIPAA-compliant service.</small></label>
        <label class="consent-item"><input type="checkbox" name="microphone-consent" ${state.consent.microphone ? "checked" : ""}><strong>I understand microphone access is optional.</strong><small>Therapy uses a live meter without saving audio. Speech Lab saves a recording in this browser only after I press Record.</small></label>
      </div>`
    },
    {
      title: "Confirm the patient record",
      subtitle: "Use accurate contact information so the care workflow is understandable.",
      body: `<div class="field-grid">
        <div class="field"><label for="onboard-name">Full name</label><input id="onboard-name" value="${escapeHtml(state.profile.name)}"></div>
        <div class="field"><label for="onboard-dob">Date of birth</label><input id="onboard-dob" type="date" value="${state.profile.dateOfBirth}"></div>
        <div class="field"><label for="onboard-contact">Emergency contact</label><input id="onboard-contact" value="${escapeHtml(state.profile.emergencyContact)}"></div>
        <div class="field"><label for="onboard-phone">Emergency phone</label><input id="onboard-phone" value="${escapeHtml(state.profile.emergencyPhone)}"></div>
      </div><div class="inline-note">${icons.lock}<span>In a production system, identity verification and authorization would be required before clinical data is shown.</span></div>`
    },
    {
      title: "Baseline safety confirmation",
      subtitle: "Do not begin the program if any emergency symptom is happening now.",
      body: `<div class="choice-grid">
        ${choice("onboardEmergency","Sudden speech or understanding change","New slurring, confusion, or inability to communicate","critical")}
        ${choice("onboardWeakness","Sudden one-sided weakness","Face, arm, or leg weakness or numbness","critical")}
        ${choice("onboardBreathing","Severe breathing difficulty or active choking","Unable to breathe, speak, or cough effectively","critical")}
        ${choice("onboardBalance","Sudden balance, vision, or severe headache change","New and unexplained","critical")}
      </div><div class="inline-note">${icons.info}<span>If none apply, finish setup and complete the detailed clinical check-in before therapy.</span></div>`
    }
  ];
  const current = steps[step];
  const progress = `<div class="onboarding-progress">${steps.map((_, index) => `<i class="${index <= step ? "active" : ""}"></i>`).join("")}</div>`;
  const back = step ? `<button class="quiet-button" data-action="onboarding-back">Back</button>` : `<span></span>`;
  const nextLabel = step === steps.length - 1 ? "Finish setup" : "Continue";
  openModal(modalFrame(current.title, current.subtitle, `${progress}<div style="height:18px"></div>${current.body}`, `${back}<button class="primary-button" data-action="onboarding-next">${nextLabel}</button>`), { dismissible: false });
  modalLayer.querySelector(".modal-close").style.display = "none";
}

function onboardingNext() {
  const step = state.onboardingStep || 0;
  if (step === 1) {
    const care = modalLayer.querySelector('[name="care-consent"]').checked;
    const privacy = modalLayer.querySelector('[name="privacy-consent"]').checked;
    const microphone = modalLayer.querySelector('[name="microphone-consent"]').checked;
    if (!care || !privacy) {
      showToast("Consent required", "Review and accept the care and local-storage statements.");
      return;
    }
    state.consent = { care, privacy, microphone };
  }
  if (step === 2) {
    const name = modalLayer.querySelector("#onboard-name").value.trim();
    const dob = modalLayer.querySelector("#onboard-dob").value;
    if (!name || !dob) {
      showToast("Missing information", "Name and date of birth are required for this demo record.");
      return;
    }
    state.profile.name = name;
    state.profile.dateOfBirth = dob;
    state.profile.emergencyContact = modalLayer.querySelector("#onboard-contact").value.trim();
    state.profile.emergencyPhone = modalLayer.querySelector("#onboard-phone").value.trim();
  }
  if (step === 3) {
    const emergency = ["onboardEmergency","onboardWeakness","onboardBreathing","onboardBalance"].some((name) => modalLayer.querySelector(`[name="${name}"]`).checked);
    if (emergency) {
      openSafetyCenter("emergency");
      return;
    }
    state.onboardingComplete = true;
    state.onboardingStep = 0;
    saveState("Onboarding and consent completed");
    closeModal();
    navigate("checkin");
    showToast("Setup complete", "Complete the clinical check-in before therapy.");
    return;
  }
  state.onboardingStep = step + 1;
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  showOnboarding();
}

function submitCheckin(form) {
  const data = new FormData(form);
  const emergencyFields = ["suddenSpeech","oneSidedWeakness","breathingEmergency","suddenBalanceVision"];
  const urgentFields = ["coughMeals","wetVoice","feverChest","painSticking","weightHydration","fatigueBreath"];
  const emergencySymptoms = emergencyFields.filter((name) => data.has(name));
  const urgentSymptoms = urgentFields.filter((name) => data.has(name));
  const triage = emergencySymptoms.length ? "emergency" : urgentSymptoms.length ? "urgent" : "routine";
  state.latestCheckin = {
    at: new Date().toISOString(),
    triage,
    emergencySymptoms,
    urgentSymptoms,
    voiceEffort: Number(data.get("voiceEffort")),
    speechFatigue: Number(data.get("speechFatigue")),
    swallowComfort: Number(data.get("swallowComfort")),
    note: data.get("note").trim()
  };
  saveState(`Clinical check-in saved: ${triage}`);

  const result = document.querySelector("#triage-result");
  if (triage === "emergency") {
    result.innerHTML = `<div class="triage-result emergency"><span class="result-icon">!</span><div><strong>Emergency warning signs reported</strong><small>Do not begin therapy. Call your local emergency number now. In the U.S., call 911 and do not drive yourself.</small></div></div>`;
    setTimeout(() => openSafetyCenter("emergency"), 350);
  } else if (triage === "urgent") {
    result.innerHTML = `<div class="triage-result urgent"><span class="result-icon">!</span><div><strong>Therapy paused for clinician review</strong><small>Your report includes symptoms that may need prompt SLP or medical review. Follow the current intake order and contact the care team.</small></div></div>`;
    state.requests.unshift({ type: "urgent symptom review", at: new Date().toISOString(), status: "queued" });
    saveState("Urgent clinician review queued");
  } else {
    result.innerHTML = `<div class="triage-result routine"><span class="result-icon">${icons.check}</span><div><strong>No new warning signs reported</strong><small>You may continue only with the current clinician-approved plan. Stop if symptoms change during therapy.</small></div></div>`;
    setTimeout(() => {
      showToast("Check-in complete", "The prescribed therapy session is now available.");
      navigate("therapy");
    }, 900);
  }
}

function openSession() {
  const safety = safetyStatus();
  if (safety.level !== "good") {
    navigate("checkin");
    showToast("Safety check required", "Complete a routine check-in before therapy.");
    return;
  }
  sessionStep = 0;
  sessionSeconds = 0;
  sessionStartedAt = Date.now();
  voiceReps = 0;
  speechReps = 0;
  swallowReps = 0;
  sessionDraft = { effort: 2, discomfort: 0, symptoms: [] };
  renderSessionModal();
}

function renderSessionModal() {
  const totalSteps = 5;
  const stepNames = ["Safety check", "Voice practice", "Speech practice", "Dry swallow", "Session review"];
  const stepper = `<div class="session-stepper">${Array.from({ length: totalSteps }, (_, index) => `<i class="${index <= sessionStep ? "active" : ""}"></i>`).join("")}</div>`;
  const steps = [sessionPreflight, sessionVoice, sessionSpeech, sessionSwallow, sessionCheckout];
  const content = steps[sessionStep]();
  const back = sessionStep ? `<button class="quiet-button" data-action="session-back">Back</button>` : `<button class="quiet-button" data-action="close-modal">Exit session</button>`;
  const requirements = [
    "",
    `${voiceReps} of 5 voice rounds complete`,
    `${speechReps} of 5 speaking rounds complete`,
    `${swallowReps} of 3 dry swallows complete`,
    ""
  ];
  const incomplete = (sessionStep === 1 && voiceReps < 5) || (sessionStep === 2 && speechReps < 5) || (sessionStep === 3 && swallowReps < 3);
  const next = sessionStep === 4
    ? `<button class="primary-button" data-action="save-session">Save session note</button>`
    : `<div class="session-footer-action">${requirements[sessionStep] ? `<small>${requirements[sessionStep]}</small>` : ""}<button class="primary-button" data-action="session-next" ${incomplete ? "disabled" : ""}>${sessionStep === 0 ? "Confirm and begin" : "Continue to next step"}</button></div>`;
  openModal(modalFrame(`Step ${sessionStep + 1} of ${totalSteps}: ${stepNames[sessionStep]}`, "One instruction at a time. The counters show completed rounds, not a score.", `${stepper}${content}`, `${back}${next}`, "dark"));
}

function sessionPreflight() {
  return `<div class="session-instruction">
    <span class="exercise-icon">${icons.shield}</span>
    <h3>Pre-session safety pause</h3>
    <p>Confirm each statement before beginning. If any statement is not true, exit and contact the care team.</p>
    <div class="preflight-list">
      <label><input type="checkbox" name="preflight">I have no new emergency or urgent symptoms since my check-in.</label>
      <label><input type="checkbox" name="preflight">I reviewed the current clinician orders and stop rules.</label>
      <label><input type="checkbox" name="preflight">I am seated or standing safely and can rest when needed.</label>
      <label><input type="checkbox" name="preflight">No food or liquid will be used in the demo swallow exercise.</label>
    </div>
  </div>`;
}

function sessionVoice() {
  return `<div class="session-instruction">
    <span class="exercise-icon">${icons.mic}</span>
    <span class="task-kicker">WHAT TO DO NOW</span>
    <h3>Say "Ah" gently 5 times</h3>
    <p>One round means: breathe comfortably, say the sound once for 3-5 seconds, then rest.</p>
    <div class="session-guide-grid">
      <div class="say-card">
        <span>SAY THIS</span>
        <strong>"Ahhhhh..."</strong>
        <small>Comfortable pitch and loudness. Do not push or strain.</small>
        <button class="guide-audio-button" data-action="play-session-guide" data-guide="voice">${icons.speaker}Hear the instructions</button>
      </div>
      <div class="do-card">
        <span>DO THESE 3 THINGS</span>
        <ol><li>Take one easy breath.</li><li>Say "Ah" gently for 3-5 seconds.</li><li>Rest, then tap the completed button.</li></ol>
      </div>
    </div>
    ${sessionDoseStatus(voiceReps, 5, "voice round", "This is the prescribed number of repetitions, not a score.")}
    <div class="mic-panel">
      <div class="mic-meter">${Array.from({ length: 17 }, (_, index) => `<i style="--level:${index % 4 / 10}"></i>`).join("")}</div>
      <div class="mic-status"><span id="mic-label">Optional microphone guide is off</span><strong class="session-timer" id="session-timer">${formatSessionClock(sessionElapsedSeconds())}</strong></div>
      <button class="secondary-button dark-secondary" data-action="toggle-mic" style="width:100%;margin-top:13px">${icons.mic}Turn on level guide - audio is not saved</button>
    </div>
    <button class="primary-button session-complete-button ${voiceReps >= 5 ? "complete" : ""}" data-action="add-voice-rep" ${voiceReps >= 5 ? "disabled" : ""}>${voiceReps >= 5 ? icons.check + "All 5 voice rounds complete" : `I finished voice round ${voiceReps + 1}`}</button>
    <div class="session-safety"><strong>Stop immediately</strong> for throat pain, marked strain, dizziness, chest discomfort, or shortness of breath. The optional meter shows input level only and does not record or grade your voice.</div>
  </div>`;
}

function sessionSpeech() {
  return `<div class="session-instruction">
    <span class="exercise-icon">${icons.message}</span>
    <span class="task-kicker">WHAT TO SAY NOW</span>
    <h3>Say the sentence 5 times</h3>
    <p>Say it once, pause, then mark one round complete. You do not need to say all five without resting.</p>
    <div class="session-guide-grid">
      <div class="say-card">
        <span>SAY THIS SENTENCE</span>
        <strong>"Please give me a moment."</strong>
        <small>Use a comfortable pace and make the key words clear.</small>
        <button class="guide-audio-button" data-action="play-session-guide" data-guide="speech">${icons.speaker}Hear an example</button>
      </div>
      <div class="do-card">
        <span>FOR EACH ROUND</span>
        <ol><li>Pause and take a comfortable breath.</li><li>Say the full sentence one time.</li><li>Tap the completed button below.</li></ol>
      </div>
    </div>
    ${sessionDoseStatus(speechReps, 5, "speaking round", "5 of 5 means five spoken repetitions are complete. It is not a test score.")}
    <button class="primary-button session-complete-button ${speechReps >= 5 ? "complete" : ""}" data-action="add-speech-rep" ${speechReps >= 5 ? "disabled" : ""}>${speechReps >= 5 ? icons.check + "All 5 speaking rounds complete" : `I said it once - complete round ${speechReps + 1}`}</button>
    <div class="session-safety"><strong>Rest or stop</strong> if fatigue or speaking effort increases. Communication success matters more than speed.</div>
  </div>`;
}

function sessionSwallow() {
  return `<div class="session-instruction">
    <span class="exercise-icon">${icons.shield}</span>
    <span class="task-kicker">WHAT TO DO NOW</span>
    <h3>Swallow your saliva 3 times</h3>
    <p>A "dry swallow" means swallowing saliva only. Do not use water, food, pills, or any texture for this exercise.</p>
    <div class="session-guide-grid">
      <div class="say-card no-quote">
        <span>DRY SWALLOW ONLY</span>
        <strong>No food. No drink.</strong>
        <small>Sit upright and pause between each swallow.</small>
        <button class="guide-audio-button" data-action="play-session-guide" data-guide="swallow">${icons.speaker}Hear the safety steps</button>
      </div>
      <div class="do-card">
        <span>FOR EACH ROUND</span>
        <ol><li>Sit fully upright.</li><li>Swallow your saliva one time.</li><li>Pause and check for symptoms before tapping complete.</li></ol>
      </div>
    </div>
    ${sessionDoseStatus(swallowReps, 3, "dry swallow", "3 of 3 is the number of completed swallows, not a score or swallowing grade.")}
    <button class="primary-button session-complete-button ${swallowReps >= 3 ? "complete" : ""}" data-action="add-swallow-rep" ${swallowReps >= 3 ? "disabled" : ""}>${swallowReps >= 3 ? icons.check + "All 3 dry swallows complete" : `I swallowed saliva once - complete round ${swallowReps + 1}`}</button>
    <div class="session-safety"><strong>Stop immediately</strong> for coughing, choking, wet or gurgly voice, breathing change, pain, or chest discomfort. Silent aspiration cannot be ruled out by this app.</div>
  </div>`;
}

function sessionDoseStatus(completed, total, label, explanation) {
  const next = Math.min(completed + 1, total);
  return `<div class="dose-status" aria-live="polite">
    <div><span>${completed >= total ? "PRESCRIBED DOSE COMPLETE" : "NEXT"}</span><strong>${completed >= total ? `${total} of ${total} complete` : `${label} ${next} of ${total}`}</strong><small>${explanation}</small></div>
    <div class="round-dots">${Array.from({ length: total }, (_, index) => `<i class="${index < completed ? "done" : index === completed ? "current" : ""}">${index < completed ? icons.check : index + 1}</i>`).join("")}</div>
  </div>`;
}

function sessionElapsedSeconds() {
  if (!sessionStartedAt) return sessionSeconds;
  return Math.max(sessionSeconds, Math.floor((Date.now() - sessionStartedAt) / 1000));
}

function formatSessionClock(seconds) {
  return `${String(Math.floor(seconds / 60)).padStart(2,"0")}:${String(seconds % 60).padStart(2,"0")}`;
}

function sessionCheckout() {
  const symptomOptions = [
    ["cough", "Coughing or throat clearing"],
    ["wet voice", "Wet or gurgly voice"],
    ["pain", "Pain"],
    ["breathing change", "Breathing change"]
  ];
  return `<div class="session-instruction">
    <span class="exercise-icon">${icons.chart}</span>
    <h3>Post-session symptom check</h3>
    <p>Your answers become part of the structured home-practice note.</p>
    <div class="session-rating"><span>Overall effort: ${sessionDraft.effort}/5</span><div class="rating-row">${[0,1,2,3,4,5].map((value) => `<label><input type="radio" name="session-effort" value="${value}" ${value === sessionDraft.effort ? "checked" : ""}><span>${value}</span></label>`).join("")}</div></div>
    <div class="session-rating"><span>Discomfort or pain: ${sessionDraft.discomfort}/5</span><div class="rating-row">${[0,1,2,3,4,5].map((value) => `<label><input type="radio" name="session-discomfort" value="${value}" ${value === sessionDraft.discomfort ? "checked" : ""}><span>${value}</span></label>`).join("")}</div></div>
    <div class="preflight-list">${symptomOptions.map(([value,label]) => `<label><input type="checkbox" name="session-symptom" value="${value}" ${sessionDraft.symptoms.includes(value) ? "checked" : ""}>${label} occurred during or after practice.</label>`).join("")}</div>
    <div class="session-summary">
      <div class="summary-metric"><span>Guided session time</span><strong>${formatSessionClock(sessionElapsedSeconds())}</strong></div>
      <div class="summary-metric"><span>Voice practice</span><strong>${voiceReps} of 5 rounds</strong></div>
      <div class="summary-metric"><span>Speech practice</span><strong>${speechReps} of 5 rounds</strong></div>
      <div class="summary-metric"><span>Dry swallow</span><strong>${swallowReps} of 3 rounds</strong></div>
    </div>
  </div>`;
}

function sessionNext() {
  if (sessionStep === 0) {
    const checks = [...modalLayer.querySelectorAll('[name="preflight"]')];
    if (!checks.length || checks.some((item) => !item.checked)) {
      showToast("Confirm every safety item", "Exit and contact the care team if any statement is not true.");
      return;
    }
  }
  if (sessionStep === 1 && voiceReps < 5) {
    showToast("Finish the prescribed voice rounds", `${voiceReps} of 5 are complete. Stop the session if symptoms or fatigue prevent completion.`);
    return;
  }
  if (sessionStep === 1) stopMicrophone();
  if (sessionStep === 2 && speechReps < 5) {
    showToast("Finish the prescribed speaking rounds", `${speechReps} of 5 are complete. Each round is one full sentence.`);
    return;
  }
  if (sessionStep === 3 && swallowReps < 3) {
    showToast("Finish the prescribed dry swallows", `${swallowReps} of 3 are complete. Stop the session if any warning symptom occurs.`);
    return;
  }
  sessionStep = Math.min(4, sessionStep + 1);
  renderSessionModal();
}

function sessionBack() {
  stopMicrophone();
  window.speechSynthesis?.cancel();
  sessionStep = Math.max(0, sessionStep - 1);
  renderSessionModal();
}

function playSessionGuide(guide) {
  const guides = {
    voice: {
      lang: "en-US",
      rate: .88,
      text: "Take one comfortable breath. Then say ah gently for three to five seconds. Rest, and tap the completed button."
    },
    speech: {
      lang: "en-US",
      rate: .76,
      text: "Please give me a moment."
    },
    swallow: {
      lang: "en-US",
      rate: .88,
      text: "Sit fully upright. Swallow your saliva one time. Do not use food or drink. Pause and check for symptoms before continuing."
    }
  };
  const instruction = guides[guide];
  if (!instruction || !("speechSynthesis" in window)) {
    showToast("Audio guidance unavailable", "Follow the written steps shown on screen.");
    return;
  }
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(instruction.text);
  utterance.lang = instruction.lang;
  utterance.rate = instruction.rate;
  window.speechSynthesis.speak(utterance);
}

function rerenderSessionAtCurrentScroll() {
  const scrollTop = modalLayer.querySelector(".modal")?.scrollTop || 0;
  renderSessionModal();
  requestAnimationFrame(() => {
    const modal = modalLayer.querySelector(".modal");
    if (modal) modal.scrollTop = scrollTop;
  });
}

function completeVoiceRepetition() {
  stopMicrophone();
  voiceReps = Math.min(5, voiceReps + 1);
  rerenderSessionAtCurrentScroll();
}

async function toggleMicrophone() {
  if (micStream) {
    stopMicrophone();
    const label = document.querySelector("#mic-label");
    if (label) label.textContent = "Microphone stopped";
    return;
  }
  try {
    micStream = await navigator.mediaDevices.getUserMedia({ audio: true });
    audioContext = new (window.AudioContext || window.webkitAudioContext)();
    analyser = audioContext.createAnalyser();
    analyser.fftSize = 256;
    const source = audioContext.createMediaStreamSource(micStream);
    source.connect(analyser);
    const data = new Uint8Array(analyser.frequencyBinCount);
    if (!sessionTimerId) sessionTimerId = setInterval(() => {
      sessionSeconds = sessionElapsedSeconds();
      const timer = document.querySelector("#session-timer");
      if (timer) timer.textContent = formatSessionClock(sessionSeconds);
    }, 1000);
    const draw = () => {
      if (!analyser) return;
      analyser.getByteTimeDomainData(data);
      const average = data.reduce((sum, value) => sum + Math.abs(value - 128), 0) / data.length;
      const level = Math.min(1, average / 28);
      document.querySelectorAll(".mic-meter i").forEach((bar, index) => {
        const variance = .45 + ((index * 7) % 10) / 18;
        bar.style.setProperty("--level", Math.max(.04, level * variance));
      });
      micAnimation = requestAnimationFrame(draw);
    };
    draw();
    document.querySelector("#mic-label").textContent = "Live level only - audio is not saved";
    const button = modalLayer.querySelector('[data-action="toggle-mic"]');
    if (button) button.innerHTML = `${icons.mic}Stop live voice meter`;
  } catch {
    showToast("Microphone unavailable", "Continue with the exercise manually or check browser permission.");
    const label = document.querySelector("#mic-label");
    if (label) label.textContent = "Manual practice mode";
  }
}

function stopMicrophone() {
  if (micAnimation) cancelAnimationFrame(micAnimation);
  micAnimation = null;
  clearInterval(sessionTimerId);
  sessionTimerId = null;
  if (micStream) micStream.getTracks().forEach((track) => track.stop());
  micStream = null;
  analyser = null;
  if (audioContext) audioContext.close().catch(() => {});
  audioContext = null;
}

function saveSession() {
  sessionSeconds = sessionElapsedSeconds();
  const effort = Number(modalLayer.querySelector('[name="session-effort"]:checked')?.value ?? sessionDraft.effort);
  const discomfort = Number(modalLayer.querySelector('[name="session-discomfort"]:checked')?.value ?? sessionDraft.discomfort);
  const symptoms = [...modalLayer.querySelectorAll('[name="session-symptom"]:checked')].map((item) => item.value);
  state.sessionLogs.unshift({
    at: new Date().toISOString(),
    duration: sessionSeconds,
    voiceReps,
    speechReps,
    swallowReps,
    effort,
    discomfort,
    symptoms,
    planReviewedAt: state.carePlan.reviewedAt
  });
  const concerning = symptoms.length || discomfort >= 3 || effort >= 5;
  if (concerning) state.requests.unshift({ type: "post-session symptom review", at: new Date().toISOString(), status: "queued" });
  saveState(concerning ? "Session saved with clinician review flag" : "Prescribed home session completed");
  closeModal();
  navigate("progress");
  showToast(concerning ? "Session saved and flagged" : "Session documented", concerning ? "Pause further therapy until your care team reviews the symptoms." : "Your structured home-practice note is ready.");
  if (concerning) setTimeout(() => openSafetyCenter("general"), 600);
}

function openAppointment() {
  const body = `<div class="order-banner">${icons.shield}<div><strong>Live SLP review</strong><small>Tuesday, June 16 at 10:30 AM - 35 minutes</small></div><em>VIDEO</em></div>
    <div class="form-section"><h3>Before the visit</h3><div class="consent-list">
      <div class="consent-item"><strong>Complete a clinical check-in</strong><small>Report changes in swallowing, respiratory status, voice, or communication.</small></div>
      <div class="consent-item"><strong>Use a quiet, well-lit space</strong><small>Have a stable chair and your current care-plan instructions available.</small></div>
      <div class="consent-item"><strong>Do not prepare food or liquids unless instructed</strong><small>The clinician will tell you in advance if any materials are needed.</small></div>
    </div></div>`;
  openModal(modalFrame("Appointment preparation", "Your visit is scheduled in this demo record.", body, `<span></span><button class="primary-button" data-action="close-modal">Done</button>`));
}

function requestReview(type, message) {
  state.requests.unshift({ type, at: new Date().toISOString(), status: "queued" });
  state.messages.push({ from: "You", text: message, at: new Date().toISOString(), mine: true });
  saveState(`${type} queued`);
  showToast("Request queued", "It appears in care-team messages in this local demo.");
}

function openProfileEditor() {
  const body = `<div class="field-grid">
    <div class="field"><label for="edit-name">Full name</label><input id="edit-name" value="${escapeHtml(state.profile.name)}"></div>
    <div class="field"><label for="edit-language">Primary language</label><input id="edit-language" value="${escapeHtml(state.profile.language)}"></div>
    <div class="field"><label for="edit-contact">Emergency contact</label><input id="edit-contact" value="${escapeHtml(state.profile.emergencyContact)}"></div>
    <div class="field"><label for="edit-phone">Emergency phone</label><input id="edit-phone" value="${escapeHtml(state.profile.emergencyPhone)}"></div>
  </div>`;
  openModal(modalFrame("Edit contact details", "Clinical diagnoses and orders remain clinician locked.", body, `<button class="quiet-button" data-action="close-modal">Cancel</button><button class="primary-button" data-action="save-profile">Save changes</button>`));
}

function handleClick(event) {
  const routeTarget = event.target.closest("[data-route]");
  if (routeTarget) {
    navigate(routeTarget.dataset.route);
    return;
  }
  const target = event.target.closest("[data-action]");
  if (!target) return;
  const action = target.dataset.action;
  const actions = {
    "open-safety": () => openSafetyCenter(),
    "close-modal": closeModal,
    "go-checkin": () => navigate("checkin"),
    "open-session": openSession,
    "speech-lab-guide": openSpeechGuide,
    "start-speech-test": () => {
      speechBatteryQueue = [];
      startSpeechTest(target.dataset.task);
    },
    "start-speech-battery": () => {
      speechBatteryQueue = Object.keys(speechTasks).slice(1);
      startSpeechTest(Object.keys(speechTasks)[0]);
    },
    "begin-speech-recording": beginSpeechRecording,
    "stop-speech-recording": stopSpeechRecording,
    "use-demo-signal": useDemoSignal,
    "retry-speech-test": renderSpeechRecorder,
    "show-spectrogram": () => {
      document.querySelectorAll(".visualization-tabs button").forEach((button) => button.classList.toggle("active", button === target));
      const label = document.querySelector("#visual-label");
      if (label && currentSpeechAnalysis?.metrics) label.textContent = `Spectrogram - 0-${Math.min(8000, currentSpeechAnalysis.metrics.sampleRate / 2).toFixed(0)} Hz`;
      drawSpeechSpectrogram(currentSpeechAnalysis);
    },
    "show-waveform": () => {
      document.querySelectorAll(".visualization-tabs button").forEach((button) => button.classList.toggle("active", button === target));
      const label = document.querySelector("#visual-label");
      if (label) label.textContent = "Waveform - normalized amplitude";
      drawSpeechWaveform(currentSpeechAnalysis);
    },
    "open-speech-report": () => openStoredSpeechReport(target.dataset.id),
    "download-speech-recording": downloadSpeechRecording,
    "next-speech-test": () => {
      const nextTask = speechBatteryQueue.shift();
      if (nextTask) startSpeechTest(nextTask);
      else {
        closeModal();
        navigate("speechlab");
      }
    },
    "close-speech-report": () => {
      closeModal();
      navigate("speechlab");
    },
    "onboarding-next": onboardingNext,
    "onboarding-back": () => { state.onboardingStep = Math.max(0, state.onboardingStep - 1); showOnboarding(); },
    "session-next": sessionNext,
    "session-back": sessionBack,
    "play-session-guide": () => playSessionGuide(target.dataset.guide),
    "toggle-mic": toggleMicrophone,
    "add-voice-rep": completeVoiceRepetition,
    "add-speech-rep": () => { speechReps = Math.min(5, speechReps + 1); rerenderSessionAtCurrentScroll(); },
    "add-swallow-rep": () => { swallowReps = Math.min(3, swallowReps + 1); rerenderSessionAtCurrentScroll(); },
    "save-session": saveSession,
    "appointment-details": openAppointment,
    "request-plan-review": () => requestReview("care plan review", "I would like my clinician to review the current home program and safety orders."),
    "request-progress-review": () => requestReview("progress review", "Please review my recent home-practice effort and symptom records."),
    "request-ent-review": () => requestReview("ENT review", "I would like the care team to review whether an ENT follow-up is needed."),
    "message-maya": () => { navigate("team"); setTimeout(() => document.querySelector('[name="message"]')?.focus(), 100); },
    "edit-profile": openProfileEditor,
    "save-profile": () => {
      state.profile.name = modalLayer.querySelector("#edit-name").value.trim() || state.profile.name;
      state.profile.language = modalLayer.querySelector("#edit-language").value.trim() || state.profile.language;
      state.profile.emergencyContact = modalLayer.querySelector("#edit-contact").value.trim();
      state.profile.emergencyPhone = modalLayer.querySelector("#edit-phone").value.trim();
      saveState("Patient contact details updated");
      closeModal();
      navigate("profile");
      showToast("Profile updated", "The local demo record has been saved.");
    },
    "reset-demo": () => {
      if (window.confirm("Reset all SpeakUp demo data in this browser?")) {
        localStorage.removeItem(STORAGE_KEY);
        state = clone(defaultState);
        navigate("dashboard");
        showOnboarding();
      }
    },
    "copy-emergency": async () => {
      const text = `SpeakUp emergency summary for ${state.profile.name}. Condition: ${state.profile.condition}. Emergency contact: ${state.profile.emergencyContact}, ${state.profile.emergencyPhone}.`;
      try { await navigator.clipboard.writeText(text); showToast("Emergency details copied", "Share them with emergency personnel if appropriate."); }
      catch { showToast("Copy unavailable", "Use the patient profile to read the details."); }
    }
  };
  if (actions[action]) actions[action]();
}

document.addEventListener("click", handleClick);

document.addEventListener("submit", (event) => {
  if (event.target.id === "checkin-form") {
    event.preventDefault();
    submitCheckin(event.target);
  }
  if (event.target.id === "message-form") {
    event.preventDefault();
    const field = event.target.elements.message;
    const text = field.value.trim();
    if (!text) return;
    state.messages.push({ from: "You", text, at: new Date().toISOString(), mine: true });
    saveState("Care-team message queued");
    renderTeam();
    showToast("Message queued", "This static demo does not transmit data to a real clinician.");
  }
});

document.addEventListener("change", (event) => {
  if (event.target.name === "session-effort") sessionDraft.effort = Number(event.target.value);
  if (event.target.name === "session-discomfort") sessionDraft.discomfort = Number(event.target.value);
  if (event.target.name === "session-symptom") {
    sessionDraft.symptoms = [...modalLayer.querySelectorAll('[name="session-symptom"]:checked')].map((item) => item.value);
  }
  if (event.target.id === "speech-effort-rating" && currentSpeechReportId) {
    const summary = state.speechAssessments.find((item) => item.id === currentSpeechReportId);
    if (summary) {
      summary.selfEffort = Number(event.target.value);
      saveState();
      showToast("Speaking effort saved", "The rating is linked to this acoustic profile.");
    }
  }
});

modalLayer.addEventListener("click", (event) => {
  if (event.target === modalLayer && modalLayer.dataset.dismissible !== "false") closeModal();
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && modalLayer.classList.contains("open") && modalLayer.dataset.dismissible !== "false") closeModal();
});

updateShell();
navigate("dashboard", false);
if (!state.onboardingComplete) setTimeout(showOnboarding, 150);
