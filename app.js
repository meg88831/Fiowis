// Globale foutafhandeling zodat de app stabiel blijft
window.addEventListener('error', (e) => {
    console.warn('Afgevangen melding:', e.message);
});

// =====================================================================
// 1. LANDINGSPAGINA & HOOFDNAVIGATIE
// =====================================================================
let currentView = 'dashboard';
let userXP = 120;
let studyStreak = 2;
let totalGamePoints = 0.0;
let subwayBestCoins = 0;
const TARGET_POINTS_FOR_SUBWAY = 10.0;

function enterFiowisApp(targetView = 'dashboard') {
    document.getElementById('landingPage').classList.add('hidden');
    const appShell = document.getElementById('appShell');
    appShell.classList.remove('hidden');
    appShell.classList.add('flex');
    window.scrollTo({ top: 0, behavior: 'instant' });
    navigateTo(targetView);
}

function showLandingPage() {
    stopQuestionTimer();
    stopSubwayRunner();
    const appShell = document.getElementById('appShell');
    appShell.classList.add('hidden');
    appShell.classList.remove('flex');
    document.getElementById('landingPage').classList.remove('hidden');
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

function navigateTo(viewName) {
    try {
        currentView = viewName;

        ['dashboard', 'opdrachten', 'tools', '3d', 'gamen', 'pomodoro'].forEach(v => {
            const el = document.getElementById(`view-${v}`);
            if (el) el.classList.add('hidden');
        });

        const target = document.getElementById(`view-${viewName}`);
        if (target) target.classList.remove('hidden');

        // Update desktop navigatie-pills
        document.querySelectorAll('.nav-pill').forEach(btn => {
            btn.classList.remove('bg-fiowis-primary', 'text-white');
            btn.classList.add('text-gray-300');
        });
        const activeNav = document.getElementById(`nav-btn-${viewName}`);
        if (activeNav) {
            activeNav.classList.add('bg-fiowis-primary', 'text-white');
            activeNav.classList.remove('text-gray-300');
        }

        // Update mobiele navigatie-pills
        document.querySelectorAll('.m-nav-pill').forEach(btn => {
            btn.classList.remove('bg-fiowis-primary', 'text-white');
            btn.classList.add('text-gray-300');
        });
        const activeMNav = document.getElementById(`m-nav-${viewName}`);
        if (activeMNav) {
            activeMNav.classList.add('bg-fiowis-primary', 'text-white');
            activeMNav.classList.remove('text-gray-300');
        }

        if (viewName === 'tools') {
            closeAllToolWidgets();
            switchTool(currentToolTab || 'passer');
        }
        if (viewName === 'opdrachten') {
            closeAllToolWidgets();
        }
        if (viewName === '3d') {
            setTimeout(() => { init3DScene(); resize3DScene(); }, 30);
        }
        if (viewName === 'gamen') {
            const subwayVisible = !document.getElementById('subway-game-wrapper')?.classList.contains('hidden');
            if (!subwayVisible) {
                openChapterSelection();
            }
        }
        if (viewName !== 'gamen') {
            stopQuestionTimer();
            stopSubwayRunner();
        }

        window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
        console.warn('Navigatiefout opgevangen:', err);
    }
}

function addXP(amount) {
    userXP += amount;
    const el = document.getElementById('header-xp');
    if (el) el.textContent = `${userXP} XP`;
}

function showModal(title, message, iconClass = 'fa-solid fa-circle-info') {
    document.getElementById('modalTitle').textContent = title;
    document.getElementById('modalMessage').textContent = message;
    document.getElementById('modalIcon').innerHTML = `<i class="${iconClass}"></i>`;
    document.getElementById('customModal').classList.remove('hidden');
}

function closeModal() {
    document.getElementById('customModal').classList.add('hidden');
}

function updateStreakUI() {
    const badgeText = document.getElementById('streakCountText');
    const detailText = document.getElementById('pomoStreakDetail');
    if (badgeText) badgeText.textContent = `${studyStreak}d`;
    if (detailText) detailText.textContent = `${studyStreak} dagen`;
}

// =====================================================================
// 2. EXTRA OPDRACHTEN LOGICA
// =====================================================================
let currentPracticeCategory = 'algebra';
let currentPracticeIndex = 0;
let practiceScore = 0;

const PRACTICE_QUESTIONS = {
    algebra: [
        {
            q: "Los op: 4x + 6 = 26",
            hint: "Tip: Haal eerst 6 van beide kanten af.",
            prefix: "x =",
            ans: ["5"],
            steps: [
                "1. Haal 6 van beide kanten af: 4x = 26 − 6 = 20",
                "2. Deel beide kanten door 4: x = 20 / 4",
                "3. Antwoord: x = 5"
            ]
        },
        {
            q: "Werk de haakjes weg en herleid: 3(2x − 4) + 5x",
            hint: "Tip: Vermenigvuldig eerst 3 met 2x en met −4.",
            prefix: "Uitkomst:",
            ans: ["11x-12", "11x - 12"],
            steps: [
                "1. Werk de haakjes weg: 3 · 2x − 3 · 4 = 6x − 12",
                "2. Tel de gelijksoortige termen op: 6x + 5x − 12 = 11x − 12"
            ]
        },
        {
            q: "Los op met de balansmethode: 7x − 9 = 3x + 11",
            hint: "Tip: Haal eerst 3x van beide kanten af.",
            prefix: "x =",
            ans: ["5"],
            steps: [
                "1. Haal 3x van beide kanten af: 4x − 9 = 11",
                "2. Tel aan beide kanten 9 op: 4x = 20",
                "3. Deel door 4: x = 5"
            ]
        },
        {
            q: "Herleid: (a + 4)(a + 6)",
            hint: "Tip: Gebruik de papegaaienbek (elk deel met elk deel vermenigvuldigen).",
            prefix: "Uitkomst:",
            ans: ["a^2+10a+24", "a²+10a+24", "a² + 10a + 24"],
            steps: [
                "1. Vermenigvuldig: a·a + a·6 + 4·a + 4·6 = a² + 6a + 4a + 24",
                "2. Neem samen: a² + 10a + 24"
            ]
        }
    ],
    meetkunde: [
        {
            q: "Bereken de oppervlakte van een driehoek met zijde 12 cm en bijbehorende hoogte 7 cm.",
            hint: "Tip: Oppervlakte driehoek = 0,5 × zijde × hoogte.",
            prefix: "Opp =",
            ans: ["42", "42cm2", "42cm²"],
            steps: [
                "1. Formule: Oppervlakte = 0,5 × zijde × bijbehorende hoogte",
                "2. Invullen: 0,5 × 12 × 7 = 6 × 7 = 42 cm²"
            ]
        },
        {
            q: "In driehoek ABC is ∠A = 48° en ∠B = 67°. Hoe groot is ∠C (in graden)?",
            hint: "Tip: De drie hoeken van een driehoek zijn samen altijd 180°.",
            prefix: "∠C =",
            ans: ["65", "65°"],
            steps: [
                "1. Hoekensom driehoek = 180°",
                "2. ∠C = 180° − 48° − 67° = 65°"
            ]
        },
        {
            q: "Een balk is 10 cm lang, 4 cm breed en 3 cm hoog. Wat is de totale oppervlakte (in cm²)?",
            hint: "Tip: Een balk heeft 6 rechthoekige grensvlakken (2 van elk formaat).",
            prefix: "Opp =",
            ans: ["164", "164cm2", "164cm²"],
            steps: [
                "1. Onder & boven: 2 × (10 × 4) = 80 cm²",
                "2. Voor & achter: 2 × (10 × 3) = 60 cm²",
                "3. Links & rechts: 2 × (4 × 3) = 24 cm²",
                "4. Totaal: 80 + 60 + 24 = 164 cm²"
            ]
        },
        {
            q: "Een parallellogram heeft zijde 9 cm en bijbehorende hoogte 6 cm. Wat is de oppervlakte?",
            hint: "Tip: Oppervlakte parallellogram = zijde × bijbehorende hoogte.",
            prefix: "Opp =",
            ans: ["54", "54cm2", "54cm²"],
            steps: [
                "1. Formule: Oppervlakte = zijde × bijbehorende hoogte",
                "2. Berekening: 9 × 6 = 54 cm²"
            ]
        }
    ],
    breuken: [
        {
            q: "Een jas van €80 krijgt 25% korting. Wat is de nieuwe prijs in euro's?",
            hint: "Tip: 25% korting betekent dat je nog 75% (0,75) betaalt.",
            prefix: "€",
            ans: ["60", "60,00", "60.00"],
            steps: [
                "1. Factor bij 25% korting: 1 − 0,25 = 0,75",
                "2. Nieuwe prijs: 0,75 × €80 = €60"
            ]
        },
        {
            q: "De prijs van een kaartje stijgt van €20 naar €25. Hoeveel procent is de toename?",
            hint: "Tip: (nieuw − oud) / oud × 100%.",
            prefix: "Toename:",
            ans: ["25", "25%"],
            steps: [
                "1. Verschil: 25 − 20 = €5",
                "2. Percentage: (5 / 20) × 100% = 0,25 × 100% = 25%"
            ]
        },
        {
            q: "Bereken: 2/3 + 1/6 (schrijf als vereenvoudigde breuk, bijv. 5/6)",
            hint: "Tip: Maak de breuken eerst gelijknamig (noemer 6).",
            prefix: "Uitkomst:",
            ans: ["5/6"],
            steps: [
                "1. Maak gelijknamig: 2/3 = 4/6",
                "2. Tel op: 4/6 + 1/6 = 5/6"
            ]
        },
        {
            q: "In een cirkeldiagram kiest 40% voor voetbal. Hoeveel graden is deze sectorhoek?",
            hint: "Tip: Een hele cirkel is 360°.",
            prefix: "Hoek:",
            ans: ["144", "144°"],
            steps: [
                "1. Bereken 40% van 360°: 0,40 × 360° = 144°"
            ]
        }
    ]
};

function setPracticeCategory(cat) {
    currentPracticeCategory = PRACTICE_QUESTIONS[cat] ? cat : 'algebra';
    currentPracticeIndex = 0;

    ['algebra', 'meetkunde', 'breuken'].forEach(c => {
        const btn = document.getElementById(`cat-btn-${c}`);
        if (!btn) return;
        btn.className = (c === currentPracticeCategory)
            ? "cat-btn px-5 py-2.5 rounded-full text-xs sm:text-sm font-bold bg-fiowis-primary text-white transition-all"
            : "cat-btn px-5 py-2.5 rounded-full text-xs sm:text-sm font-bold bg-white/5 text-gray-300 hover:bg-white/10 transition-all";
    });

    loadPracticeQuestion();
}

function loadPracticeQuestion() {
    const list = PRACTICE_QUESTIONS[currentPracticeCategory] || PRACTICE_QUESTIONS.algebra;
    const item = list[currentPracticeIndex % list.length];
    const catLabel = currentPracticeCategory.charAt(0).toUpperCase() + currentPracticeCategory.slice(1);

    document.getElementById('practice-badge').textContent = `${catLabel} • Opdracht ${(currentPracticeIndex % list.length) + 1}/${list.length}`;
    document.getElementById('practice-question').textContent = item.q;
    document.getElementById('practice-hint').textContent = item.hint;
    document.getElementById('practice-prefix').textContent = item.prefix;
    document.getElementById('practice-input').value = '';
    document.getElementById('practice-feedback').classList.add('hidden');
}

function checkPracticeAnswer(e) {
    if (e) e.preventDefault();
    const list = PRACTICE_QUESTIONS[currentPracticeCategory] || PRACTICE_QUESTIONS.algebra;
    const item = list[currentPracticeIndex % list.length];
    const inputEl = document.getElementById('practice-input');
    const feedbackEl = document.getElementById('practice-feedback');
    const iconEl = document.getElementById('feedback-icon');
    const titleEl = document.getElementById('feedback-title');
    const stepsEl = document.getElementById('feedback-steps');

    const raw = (inputEl?.value || '').trim().toLowerCase().replace(/\s+/g, '');
    if (!raw) return;

    const normalizedAnswers = item.ans.map(a => a.toLowerCase().replace(/\s+/g, ''));
    const isCorrect = normalizedAnswers.includes(raw);

    feedbackEl.classList.remove('hidden', 'bg-emerald-500/10', 'border-emerald-500/40', 'bg-rose-500/10', 'border-rose-500/40');

    if (isCorrect) {
        practiceScore++;
        addXP(15);
        document.getElementById('practice-score').textContent = practiceScore;

        feedbackEl.classList.add('bg-emerald-500/10', 'border-emerald-500/40');
        iconEl.className = "w-8 h-8 rounded-full flex items-center justify-center text-sm bg-emerald-500/20 text-emerald-400";
        iconEl.innerHTML = '<i class="fa-solid fa-check"></i>';
        titleEl.className = "font-bold text-base text-emerald-300";
        titleEl.textContent = "Helemaal goed! (+15 XP)";
    } else {
        feedbackEl.classList.add('bg-rose-500/10', 'border-rose-500/40');
        iconEl.className = "w-8 h-8 rounded-full flex items-center justify-center text-sm bg-rose-500/20 text-rose-400";
        iconEl.innerHTML = '<i class="fa-solid fa-xmark"></i>';
        titleEl.className = "font-bold text-base text-rose-300";
        titleEl.textContent = `Niet helemaal — het juiste antwoord is ${item.ans[0]}`;
    }

    stepsEl.innerHTML = item.steps.map(s => `<p>${s}</p>`).join('');
}

function nextPracticeQuestion() {
    const list = PRACTICE_QUESTIONS[currentPracticeCategory] || PRACTICE_QUESTIONS.algebra;
    currentPracticeIndex = (currentPracticeIndex + 1) % list.length;
    loadPracticeQuestion();
}

function askTutorAboutCurrentPractice() {
    const list = PRACTICE_QUESTIONS[currentPracticeCategory] || PRACTICE_QUESTIONS.algebra;
    const item = list[currentPracticeIndex % list.length];
    openTutorModal();
    sendSuggestedQuestion(`Kun je deze opdracht uitleggen: ${item.q}`);
}

// =====================================================================
// 3. WISKUNDE TOOLS (PASSER, GRAFIEKENPLOTTER, ABC, PYTHAGORAS)
// =====================================================================
let currentToolTab = 'passer';

function switchTool(toolName) {
    currentToolTab = toolName;
    ['passer', 'graph', 'abc', 'pythagoras'].forEach(t => {
        const panel = document.getElementById(`tool-panel-${t}`);
        const tab = document.getElementById(`tool-tab-${t}`);
        if (panel) panel.classList.add('hidden');
        if (tab) {
            tab.className = "px-4 py-2.5 rounded-full text-xs sm:text-sm font-bold bg-white/5 text-gray-300 hover:bg-white/10 transition-all";
        }
    });

    const activePanel = document.getElementById(`tool-panel-${toolName}`);
    const activeTab = document.getElementById(`tool-tab-${toolName}`);
    if (activePanel) activePanel.classList.remove('hidden');
    if (activeTab) {
        activeTab.className = "px-4 py-2.5 rounded-full text-xs sm:text-sm font-bold bg-fiowis-primary text-white transition-all";
    }

    if (toolName === 'graph') setTimeout(drawGraph, 40);
    if (toolName === 'passer') setTimeout(() => { resizeCompassCanvas(); renderCompassCanvas(); }, 40);
}

// --- 3A. Virtuele Passer ---
const PX_PER_CM = 30;
const compassToolState = {
    zoom: 1.0,
    anchored: false,
    anchorX: 0,
    anchorY: 0,
    radiusCm: 4.0,
    color: '#38bdf8',
    thickness: 3,
    currentAngleRad: 0,
    isDraggingArm: false,
    lastAngleRad: null,
    drawnArcs: [],
    activeArc: null,
    animatingCircle: false
};

function getPasserCanvasMetrics() {
    const canvas = document.getElementById('compassCanvas');
    const scale = PX_PER_CM * compassToolState.zoom;
    return { canvas, scale, originX: canvas.width / 2, originY: canvas.height / 2 };
}

function resizeCompassCanvas() {
    const container = document.getElementById('canvasContainer');
    const canvas = document.getElementById('compassCanvas');
    if (!container || !canvas) return;
    canvas.width = container.clientWidth || 700;
    canvas.height = container.clientHeight || 440;
    renderCompassCanvas();
}

function updateCompassCalculations() {
    const r = compassToolState.radiusCm;
    document.getElementById('calcPerimeter').textContent = `${(2 * Math.PI * r).toFixed(1)} cm`;
    document.getElementById('calcArea').textContent = `${(Math.PI * r * r).toFixed(1)} cm²`;
    const deg = Math.round(((compassToolState.currentAngleRad * 180 / Math.PI) % 360 + 360) % 360);
    document.getElementById('calcAngle').textContent = `${deg}°`;
    document.getElementById('needleCoordDisplay').textContent = `(${compassToolState.anchorX.toFixed(1)}, ${compassToolState.anchorY.toFixed(1)})`;
}

function updateCompassRadius(sliderVal) {
    const cm = Math.max(0.5, Math.min(20, parseFloat(sliderVal) / PX_PER_CM));
    compassToolState.radiusCm = Math.round(cm * 10) / 10;
    document.getElementById('compassRadiusInput').value = compassToolState.radiusCm.toFixed(1);
    updateCompassCalculations();
    renderCompassCanvas();
}

function updateCompassRadiusCm(cmVal) {
    let cm = parseFloat(cmVal);
    if (isNaN(cm)) return;
    cm = Math.max(0.5, Math.min(20, cm));
    compassToolState.radiusCm = cm;
    document.getElementById('compassRadius').value = Math.round(cm * PX_PER_CM);
    updateCompassCalculations();
    renderCompassCanvas();
}

function setCompassColor(hex) {
    compassToolState.color = hex;
    renderCompassCanvas();
}

function changePasserZoom(delta) {
    compassToolState.zoom = Math.max(0.4, Math.min(2.5, Math.round((compassToolState.zoom + delta) * 10) / 10));
    document.getElementById('passerZoomDisplay').textContent = `${Math.round(compassToolState.zoom * 100)}%`;
    renderCompassCanvas();
}

function resetPasserZoom() {
    compassToolState.zoom = 1.0;
    document.getElementById('passerZoomDisplay').textContent = '100%';
    renderCompassCanvas();
}

function unanchorCompass() {
    compassToolState.anchored = false;
    compassToolState.isDraggingArm = false;
    compassToolState.activeArc = null;
    document.getElementById('unanchorBtn').classList.add('hidden');
    document.getElementById('passerStatusBadge').innerHTML = `<i class="fa-solid fa-hand-pointer mr-1.5"></i> Klik op het assenstelsel om de passer te verankeren!`;
    renderCompassCanvas();
}

function clearCompassCanvas() {
    compassToolState.drawnArcs = [];
    compassToolState.activeArc = null;
    renderCompassCanvas();
}

function autoDrawFullCircle() {
    if (!compassToolState.anchored) {
        compassToolState.anchored = true;
        compassToolState.anchorX = 0;
        compassToolState.anchorY = 0;
        document.getElementById('unanchorBtn').classList.remove('hidden');
        document.getElementById('passerStatusBadge').innerHTML = `<i class="fa-solid fa-rotate mr-1.5"></i> Sleep rond het middelpunt om een boog te tekenen!`;
    }
    if (compassToolState.animatingCircle) return;
    compassToolState.animatingCircle = true;

    const startAng = compassToolState.currentAngleRad;
    let progress = 0;
    const newArc = {
        cxCm: compassToolState.anchorX,
        cyCm: compassToolState.anchorY,
        rCm: compassToolState.radiusCm,
        startAngle: startAng,
        endAngle: startAng,
        anticlockwise: false,
        color: compassToolState.color,
        thickness: compassToolState.thickness
    };
    compassToolState.drawnArcs.push(newArc);

    function step() {
        progress += 0.16;
        if (progress >= Math.PI * 2) {
            newArc.endAngle = startAng + Math.PI * 2;
            compassToolState.currentAngleRad = startAng;
            compassToolState.animatingCircle = false;
            updateCompassCalculations();
            renderCompassCanvas();
            return;
        }
        newArc.endAngle = startAng + progress;
        compassToolState.currentAngleRad = newArc.endAngle;
        updateCompassCalculations();
        renderCompassCanvas();
        requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
}

function renderCompassCanvas() {
    const canvas = document.getElementById('compassCanvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const { scale, originX, originY } = getPasserCanvasMetrics();

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Raster & Assen
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.06)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = originX % scale; x < canvas.width; x += scale) {
        ctx.moveTo(x, 0); ctx.lineTo(x, canvas.height);
    }
    for (let y = originY % scale; y < canvas.height; y += scale) {
        ctx.moveTo(0, y); ctx.lineTo(canvas.width, y);
    }
    ctx.stroke();

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, originY); ctx.lineTo(canvas.width, originY);
    ctx.moveTo(originX, 0); ctx.lineTo(originX, canvas.height);
    ctx.stroke();

    ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
    ctx.font = '11px Inter, sans-serif';
    for (let i = -15; i <= 15; i++) {
        if (i === 0) continue;
        const px = originX + i * scale;
        const py = originY - i * scale;
        if (px > 12 && px < canvas.width - 12) ctx.fillText(String(i), px - 4, originY + 14);
        if (py > 12 && py < canvas.height - 12) ctx.fillText(String(i), originX + 6, py + 4);
    }

    // Getekende bogen
    const allArcs = compassToolState.activeArc ? [...compassToolState.drawnArcs, compassToolState.activeArc] : compassToolState.drawnArcs;
    allArcs.forEach(arc => {
        const cx = originX + arc.cxCm * scale;
        const cy = originY - arc.cyCm * scale;
        ctx.save();
        ctx.strokeStyle = arc.color;
        ctx.lineWidth = arc.thickness;
        ctx.beginPath();
        ctx.arc(cx, cy, arc.rCm * scale, arc.startAngle, arc.endAngle, arc.anticlockwise);
        ctx.stroke();
        ctx.fillStyle = arc.color;
        ctx.beginPath();
        ctx.arc(cx, cy, 3, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    });

    // Virtuele Passer
    if (compassToolState.anchored) {
        const nx = originX + compassToolState.anchorX * scale;
        const ny = originY - compassToolState.anchorY * scale;
        const rPx = compassToolState.radiusCm * scale;
        const px = nx + Math.cos(compassToolState.currentAngleRad) * rPx;
        const py = ny + Math.sin(compassToolState.currentAngleRad) * rPx;

        ctx.save();
        ctx.strokeStyle = 'rgba(255,255,255,0.4)';
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.moveTo(nx, ny); ctx.lineTo(px, py);
        ctx.stroke();
        ctx.setLineDash([]);

        ctx.fillStyle = '#38bdf8';
        ctx.font = 'bold 12px Inter, sans-serif';
        ctx.fillText(`r = ${compassToolState.radiusCm.toFixed(1)} cm`, (nx + px) / 2 + 6, (ny + py) / 2 - 8);

        const hingeX = (nx + px) / 2;
        const hingeY = (ny + py) / 2 - Math.max(85, rPx * 0.7);

        ctx.strokeStyle = '#cbd5e1';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.moveTo(hingeX, hingeY); ctx.lineTo(nx, ny);
        ctx.moveTo(hingeX, hingeY); ctx.lineTo(px, py);
        ctx.stroke();

        ctx.fillStyle = '#7c5dfa';
        ctx.beginPath();
        ctx.arc(hingeX, hingeY, 8, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#ef4444';
        ctx.beginPath();
        ctx.arc(nx, ny, 5, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = compassToolState.color;
        ctx.beginPath();
        ctx.arc(px, py, 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    }
}

function setupCompassEvents() {
    const canvas = document.getElementById('compassCanvas');
    if (!canvas) return;

    const getPos = (e) => {
        const rect = canvas.getBoundingClientRect();
        const clientX = e.touches ? e.touches[0].clientX : e.clientX;
        const clientY = e.touches ? e.touches[0].clientY : e.clientY;
        return {
            x: (clientX - rect.left) * (canvas.width / rect.width),
            y: (clientY - rect.top) * (canvas.height / rect.height)
        };
    };

    const handleDown = (e) => {
        const pos = getPos(e);
        const { scale, originX, originY } = getPasserCanvasMetrics();

        if (!compassToolState.anchored) {
            compassToolState.anchorX = Math.round(((pos.x - originX) / scale) * 2) / 2;
            compassToolState.anchorY = Math.round(((originY - pos.y) / scale) * 2) / 2;
            compassToolState.anchored = true;
            compassToolState.currentAngleRad = 0;
            document.getElementById('unanchorBtn').classList.remove('hidden');
            document.getElementById('passerStatusBadge').innerHTML = `<i class="fa-solid fa-rotate mr-1.5"></i> Sleep rond het middelpunt om een boog te tekenen!`;
            updateCompassCalculations();
            renderCompassCanvas();
        } else {
            const nx = originX + compassToolState.anchorX * scale;
            const ny = originY - compassToolState.anchorY * scale;
            const angle = Math.atan2(pos.y - ny, pos.x - nx);
            compassToolState.isDraggingArm = true;
            compassToolState.currentAngleRad = angle;
            compassToolState.lastAngleRad = angle;
            compassToolState.activeArc = {
                cxCm: compassToolState.anchorX,
                cyCm: compassToolState.anchorY,
                rCm: compassToolState.radiusCm,
                startAngle: angle,
                endAngle: angle,
                anticlockwise: false,
                color: compassToolState.color,
                thickness: compassToolState.thickness
            };
            renderCompassCanvas();
        }
    };

    const handleMove = (e) => {
        if (!compassToolState.anchored || !compassToolState.isDraggingArm) return;
        if (e.cancelable) e.preventDefault();
        const pos = getPos(e);
        const { scale, originX, originY } = getPasserCanvasMetrics();
        const nx = originX + compassToolState.anchorX * scale;
        const ny = originY - compassToolState.anchorY * scale;

        const newAngle = Math.atan2(pos.y - ny, pos.x - nx);
        let delta = newAngle - compassToolState.lastAngleRad;
        if (delta > Math.PI) delta -= Math.PI * 2;
        if (delta < -Math.PI) delta += Math.PI * 2;

        compassToolState.currentAngleRad += delta;
        compassToolState.lastAngleRad = newAngle;

        if (compassToolState.activeArc) {
            compassToolState.activeArc.endAngle = compassToolState.currentAngleRad;
            compassToolState.activeArc.anticlockwise = compassToolState.activeArc.endAngle < compassToolState.activeArc.startAngle;
        }
        updateCompassCalculations();
        renderCompassCanvas();
    };

    const handleUp = () => {
        if (compassToolState.isDraggingArm && compassToolState.activeArc) {
            if (Math.abs(compassToolState.activeArc.endAngle - compassToolState.activeArc.startAngle) > 0.02) {
                compassToolState.drawnArcs.push(compassToolState.activeArc);
            }
            compassToolState.activeArc = null;
        }
        compassToolState.isDraggingArm = false;
        renderCompassCanvas();
    };

    canvas.addEventListener('mousedown', handleDown);
    window.addEventListener('mousemove', handleMove);
    window.addEventListener('mouseup', handleUp);
    canvas.addEventListener('touchstart', handleDown, { passive: false });
    window.addEventListener('touchmove', handleMove, { passive: false });
    window.addEventListener('touchend', handleUp);
}

// --- 3B. Grafiekenplotter, ABC & Pythagoras ---
function buildSafeMathFn(expr) {
    try {
        let cleaned = String(expr || '')
            .toLowerCase()
            .replace(/,/g, '.')
            .replace(/\^/g, '**')
            .replace(/(\d)([a-z(])/g, '$1*$2')
            .replace(/\b(sin|cos|tan|sqrt|abs|log|exp)\b/g, 'Math.$1')
            .replace(/\bpi\b/g, 'Math.PI');

        if (!/^[0-9x+\-*/().\sMathPIsincotaqrlgexp]+$/.test(cleaned)) return null;
        return new Function('x', `return (${cleaned});`);
    } catch (_) {
        return null;
    }
}

function setGraphPreset(formula) {
    const input = document.getElementById('graph-formula');
    if (input) {
        input.value = formula;
        drawGraph();
    }
}

function drawGraph() {
    const canvas = document.getElementById('graph-canvas');
    const input = document.getElementById('graph-formula');
    const errEl = document.getElementById('graph-error');
    if (!canvas || !input) return;

    const rect = canvas.parentElement.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(rect.width * dpr);
    canvas.height = Math.round(rect.height * dpr);

    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.scale(dpr, dpr);

    const w = rect.width;
    const h = rect.height;
    const cx = w / 2;
    const cy = h / 2;
    const scale = Math.min(w, h) / 16;

    ctx.fillStyle = '#0B0B12';
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.06)';
    ctx.lineWidth = 1;
    for (let gx = cx % scale; gx < w; gx += scale) {
        ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, h); ctx.stroke();
    }
    for (let gy = cy % scale; gy < h; gy += scale) {
        ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(w, gy); ctx.stroke();
    }

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, cy); ctx.lineTo(w, cy);
    ctx.moveTo(cx, 0); ctx.lineTo(cx, h);
    ctx.stroke();

    const fn = buildSafeMathFn(input.value);
    if (!fn) {
        if (errEl) {
            errEl.textContent = "Ongeldige formule. Gebruik bijvoorbeeld: 2*x + 1 of 0.5*x^2 - 3";
            errEl.classList.remove('hidden');
        }
        return;
    }
    if (errEl) errEl.classList.add('hidden');

    ctx.strokeStyle = '#8B5CF6';
    ctx.lineWidth = 3;
    ctx.beginPath();
    let started = false;
    for (let px = 0; px <= w; px += 2) {
        const xVal = (px - cx) / scale;
        let yVal;
        try { yVal = fn(xVal); } catch (_) { yVal = NaN; }
        if (typeof yVal === 'number' && isFinite(yVal)) {
            const py = cy - yVal * scale;
            if (py >= -h && py <= h * 2) {
                if (!started) { ctx.moveTo(px, py); started = true; }
                else { ctx.lineTo(px, py); }
            } else { started = false; }
        } else { started = false; }
    }
    ctx.stroke();
}

function solveABC() {
    const a = parseFloat(document.getElementById('abc-a')?.value);
    const b = parseFloat(document.getElementById('abc-b')?.value);
    const c = parseFloat(document.getElementById('abc-c')?.value);
    const resEl = document.getElementById('abc-result');
    if (!resEl) return;

    if (isNaN(a) || isNaN(b) || isNaN(c)) {
        resEl.innerHTML = `<p class="text-sm text-gray-400">Vul geldige getallen in voor a, b en c.</p>`;
        return;
    }
    if (a === 0) {
        resEl.innerHTML = `<p class="text-sm text-amber-400">Als a = 0 is het geen kwadratische vergelijking.</p>`;
        return;
    }

    const D = b * b - 4 * a * c;
    let html = `<p class="text-sm text-gray-300"><strong>Discriminant (D):</strong> b² − 4ac = (${b})² − 4 · ${a} · ${c} = <span class="text-indigo-300 font-bold">${Number(D.toFixed(4))}</span></p>`;

    if (D < 0) {
        html += `<p class="text-sm text-rose-400 font-semibold">Omdat D &lt; 0 zijn er <strong>geen oplossingen</strong>.</p>`;
    } else if (D === 0) {
        const x = -b / (2 * a);
        html += `<p class="text-sm text-emerald-400 font-semibold">Omdat D = 0 is er <strong>1 oplossing</strong>: x = ${Number(x.toFixed(4))}</p>`;
    } else {
        const x1 = (-b - Math.sqrt(D)) / (2 * a);
        const x2 = (-b + Math.sqrt(D)) / (2 * a);
        html += `<p class="text-sm text-emerald-400 font-semibold">Omdat D &gt; 0 zijn er <strong>2 oplossingen</strong>: x₁ = ${Number(x1.toFixed(4))} en x₂ = ${Number(x2.toFixed(4))}</p>`;
    }
    resEl.innerHTML = html;
}

function solvePythagoras() {
    const aRaw = document.getElementById('pyth-a')?.value.trim();
    const bRaw = document.getElementById('pyth-b')?.value.trim();
    const cRaw = document.getElementById('pyth-c')?.value.trim();
    const resEl = document.getElementById('pyth-result');
    if (!resEl) return;

    const a = aRaw !== '' ? parseFloat(aRaw) : null;
    const b = bRaw !== '' ? parseFloat(bRaw) : null;
    const c = cRaw !== '' ? parseFloat(cRaw) : null;

    const filledCount = [a, b, c].filter(v => v !== null && !isNaN(v) && v > 0).length;
    if (filledCount !== 2) {
        resEl.innerHTML = `<p class="text-sm text-gray-400">Vul precies <strong>twee</strong> positieve zijden in en laat de onbekende zijde leeg.</p>`;
        return;
    }

    if (c === null) {
        const ansC = Math.sqrt(a * a + b * b);
        resEl.innerHTML = `
            <p class="text-sm text-gray-300">1. c² = a² + b² = ${a}² + ${b}² = ${Number((a * a + b * b).toFixed(4))}</p>
            <p class="text-sm text-emerald-400 font-bold">2. Schuine zijde c = √${Number((a * a + b * b).toFixed(4))} ≈ ${Number(ansC.toFixed(2))}</p>`;
    } else if (a === null) {
        if (c <= b) { resEl.innerHTML = `<p class="text-sm text-rose-400">Schuine zijde c moet langer zijn dan b.</p>`; return; }
        const diff = c * c - b * b;
        resEl.innerHTML = `
            <p class="text-sm text-gray-300">1. a² = c² − b² = ${c}² − ${b}² = ${Number(diff.toFixed(4))}</p>
            <p class="text-sm text-emerald-400 font-bold">2. Rechthoekszijde a = √${Number(diff.toFixed(4))} ≈ ${Number(Math.sqrt(diff).toFixed(2))}</p>`;
    } else if (b === null) {
        if (c <= a) { resEl.innerHTML = `<p class="text-sm text-rose-400">Schuine zijde c moet langer zijn dan a.</p>`; return; }
        const diff = c * c - a * a;
        resEl.innerHTML = `
            <p class="text-sm text-gray-300">1. b² = c² − a² = ${c}² − ${a}² = ${Number(diff.toFixed(4))}</p>
            <p class="text-sm text-emerald-400 font-bold">2. Rechthoekszijde b = √${Number(diff.toFixed(4))} ≈ ${Number(Math.sqrt(diff).toFixed(2))}</p>`;
    }
}

// =====================================================================
// 4. INTERACTIEVE 3D FIGUREN (THREE.JS)
// =====================================================================
let scene3D, camera3D, renderer3D, controls3D, mesh3D, wireframeMesh3D;
let current3DShape = 'cube';
let is3DWireframe = false;
let threeInitialized = false;

function init3DScene() {
    const container = document.getElementById('threeContainer');
    if (!container || threeInitialized || typeof THREE === 'undefined') return;

    const width = container.clientWidth || 640;
    const height = container.clientHeight || 400;

    scene3D = new THREE.Scene();
    scene3D.background = new THREE.Color(0x0b0b14);

    camera3D = new THREE.PerspectiveCamera(45, width / height, 0.1, 1000);
    camera3D.position.set(8, 7, 10);

    renderer3D = new THREE.WebGLRenderer({ antialias: true });
    renderer3D.setSize(width, height);
    renderer3D.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    container.innerHTML = '';
    container.appendChild(renderer3D.domElement);

    if (typeof THREE.OrbitControls !== 'undefined') {
        controls3D = new THREE.OrbitControls(camera3D, renderer3D.domElement);
        controls3D.enableDamping = true;
        controls3D.dampingFactor = 0.06;
    }

    scene3D.add(new THREE.AmbientLight(0xffffff, 0.65));
    const dirLight = new THREE.DirectionalLight(0xffffff, 0.85);
    dirLight.position.set(10, 15, 10);
    scene3D.add(dirLight);

    const gridHelper = new THREE.GridHelper(16, 16, 0x7c5dfa, 0x1e1e2e);
    gridHelper.position.y = -3;
    scene3D.add(gridHelper);

    threeInitialized = true;
    build3DMesh();
    animate3D();
}

function resize3DScene() {
    const container = document.getElementById('threeContainer');
    if (!container || !renderer3D || !camera3D) return;
    const w = container.clientWidth || 640;
    const h = container.clientHeight || 400;
    camera3D.aspect = w / h;
    camera3D.updateProjectionMatrix();
    renderer3D.setSize(w, h);
}

function animate3D() {
    if (!threeInitialized) return;
    requestAnimationFrame(animate3D);
    if (controls3D) controls3D.update();
    if (