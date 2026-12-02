// =========================================================================
// 1. NAVIGATIE CONTROLLER
// =========================================================================
const appNav = {
    openApp(tab = 'passer') {
        document.getElementById('landing-view').classList.add('hidden');
        const appView = document.getElementById('app-view');
        appView.classList.remove('hidden');
        appView.classList.add('flex');
        this.switchTab(tab);
    },

    showLanding() {
        metroGame.stop();
        document.getElementById('app-view').classList.add('hidden');
        document.getElementById('app-view').classList.remove('flex');
        document.getElementById('landing-view').classList.remove('hidden');
    },

    switchTab(tab) {
        const passerPanel = document.getElementById('panel-passer');
        const metroPanel = document.getElementById('panel-metro');
        const tabPasser = document.getElementById('tab-passer');
        const tabMetro = document.getElementById('tab-metro');

        if (tab === 'passer') {
            metroGame.stop();
            passerPanel.classList.remove('hidden');
            metroPanel.classList.add('hidden');
            metroPanel.classList.remove('flex');
            tabPasser.className = 'px-4 py-1.5 rounded-lg text-sm font-semibold bg-indigo-600 text-white transition cursor-pointer';
            tabMetro.className = 'px-4 py-1.5 rounded-lg text-sm font-semibold text-gray-300 hover:text-white transition cursor-pointer';
            requestAnimationFrame(() => compassApp.resizeCanvases());
        } else {
            passerPanel.classList.add('hidden');
            metroPanel.classList.remove('hidden');
            metroPanel.classList.add('flex');
            tabMetro.className = 'px-4 py-1.5 rounded-lg text-sm font-semibold bg-indigo-600 text-white transition cursor-pointer';
            tabPasser.className = 'px-4 py-1.5 rounded-lg text-sm font-semibold text-gray-300 hover:text-white transition cursor-pointer';
            requestAnimationFrame(() => metroGame.resize());
        }
    }
};

// =========================================================================
// 2. VIRTUELE PASSER ENGINE
// =========================================================================
class CompassApp {
    constructor() {
        this.bgCanvas = document.getElementById('bg-canvas');
        this.drawCanvas = document.getElementById('draw-canvas');
        this.uiCanvas = document.getElementById('ui-canvas');
        this.bgCtx = this.bgCanvas.getContext('2d');
        this.drawCtx = this.drawCanvas.getContext('2d');
        this.uiCtx = this.uiCanvas.getContext('2d');

        this.gridSize = 40;
        this.bgMode = 'axes';
        this.snapToGrid = true;
        this.lockRadius = false;
        this.color = '#818cf8';
        this.lineWidth = 3;

        this.needle = { x: 0, y: 0 };
        this.pencil = { x: 120, y: 0 };
        this.dragging = null;
        this.lastAngle = null;
        this.history = [];
        this.initialized = false;

        this.bindEvents();
    }

    resizeCanvases() {
        const wrapper = document.getElementById('canvas-wrapper');
        const w = wrapper.clientWidth;
        const h = wrapper.clientHeight;
        if (w === 0 || h === 0) return;

        let tempImg = null;
        if (this.initialized && this.drawCanvas.width > 0 && this.drawCanvas.height > 0) {
            tempImg = this.drawCtx.getImageData(0, 0, this.drawCanvas.width, this.drawCanvas.height);
        }

        [this.bgCanvas, this.drawCanvas, this.uiCanvas].forEach(c => {
            c.width = w;
            c.height = h;
        });

        this.origin = {
            x: Math.round((w / 2) / this.gridSize) * this.gridSize,
            y: Math.round((h / 2) / this.gridSize) * this.gridSize
        };

        if (!this.initialized) {
            this.needle = { x: this.origin.x, y: this.origin.y };
            this.pencil = { x: this.origin.x + 3 * this.gridSize, y: this.origin.y };
            this.initialized = true;
            this.saveHistoryState();
        } else if (tempImg) {
            this.drawCtx.putImageData(tempImg, 0, 0);
        }

        this.drawBackground();
        this.renderCompass();
        this.updateStats();
    }

    saveHistoryState() {
        if (this.drawCanvas.width === 0 || this.drawCanvas.height === 0) return;
        if (this.history.length > 20) this.history.shift();
        this.history.push(this.drawCtx.getImageData(0, 0, this.drawCanvas.width, this.drawCanvas.height));
    }

    undo() {
        if (this.history.length > 1) {
            this.history.pop();
            this.drawCtx.putImageData(this.history[this.history.length - 1], 0, 0);
        }
    }

    clear() {
        this.drawCtx.clearRect(0, 0, this.drawCanvas.width, this.drawCanvas.height);
        this.saveHistoryState();
    }

    setBgMode(mode) {
        this.bgMode = mode;
        document.querySelectorAll('.bg-mode-btn').forEach(btn => {
            const active = btn.dataset.bg === mode;
            btn.className = active
                ? 'bg-mode-btn px-3 py-2 rounded-xl text-xs font-semibold bg-indigo-600 text-white border border-indigo-400/50 cursor-pointer'
                : 'bg-mode-btn px-3 py-2 rounded-xl text-xs font-semibold bg-white/5 text-gray-300 border border-white/10 hover:bg-white/10 cursor-pointer';
        });
        this.drawBackground();
    }

    setColor(hex) {
        this.color = hex;
        this.renderCompass();
    }

    toggleLockRadius(locked) {
        this.lockRadius = locked;
    }

    setRadiusUnits(units) {
        document.getElementById('radius-slider-val').textContent = units.toFixed(1);
        const angle = Math.atan2(this.pencil.y - this.needle.y, this.pencil.x - this.needle.x);
        const rPx = units * this.gridSize;
        this.pencil.x = this.needle.x + Math.cos(angle) * rPx;
        this.pencil.y = this.needle.y + Math.sin(angle) * rPx;
        this.renderCompass();
        this.updateStats();
    }

    drawBackground() {
        const ctx = this.bgCtx;
        const w = this.bgCanvas.width;
        const h = this.bgCanvas.height;
        ctx.clearRect(0, 0, w, h);

        if (this.bgMode === 'blank') return;

        ctx.strokeStyle = 'rgba(255, 255, 255, 0.07)';
        ctx.lineWidth = 1;

        if (this.bgMode === 'lines') {
            for (let y = this.origin.y % this.gridSize; y < h; y += this.gridSize) {
                ctx.beginPath();
                ctx.moveTo(0, y);
                ctx.lineTo(w, y);
                ctx.stroke();
            }
            return;
        }

        for (let x = this.origin.x % this.gridSize; x < w; x += this.gridSize) {
            ctx.beginPath();
            ctx.moveTo(x, 0);
            ctx.lineTo(x, h);
            ctx.stroke();
        }
        for (let y = this.origin.y % this.gridSize; y < h; y += this.gridSize) {
            ctx.beginPath();
            ctx.moveTo(0, y);
            ctx.lineTo(w, y);
            ctx.stroke();
        }

        if (this.bgMode === 'axes') {
            ctx.strokeStyle = 'rgba(129, 140, 248, 0.55)';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(0, this.origin.y);
            ctx.lineTo(w, this.origin.y);
            ctx.stroke();

            ctx.beginPath();
            ctx.moveTo(this.origin.x, 0);
            ctx.lineTo(this.origin.x, h);
            ctx.stroke();

            ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
            ctx.font = '11px monospace';
            for (let x = this.origin.x % this.gridSize; x < w; x += this.gridSize) {
                const val = Math.round((x - this.origin.x) / this.gridSize);
                if (val !== 0) ctx.fillText(val, x - 4, this.origin.y + 14);
            }
            for (let y = this.origin.y % this.gridSize; y < h; y += this.gridSize) {
                const val = Math.round((this.origin.y - y) / this.gridSize);
                if (val !== 0) ctx.fillText(val, this.origin.x + 6, y + 4);
            }
        }
    }

    renderCompass() {
        const ctx = this.uiCtx;
        ctx.clearRect(0, 0, this.uiCanvas.width, this.uiCanvas.height);

        const nx = this.needle.x;
        const ny = this.needle.y;
        const px = this.pencil.x;
        const py = this.pencil.y;

        const midX = (nx + px) / 2;
        const midY = (ny + py) / 2;
        const dx = px - nx;
        const dy = py - ny;
        const dist = Math.hypot(dx, dy);
        const angle = Math.atan2(dy, dx);

        const heightOffset = Math.max(90, dist * 0.65);
        const hingeX = midX + Math.sin(angle) * heightOffset;
        const hingeY = midY - Math.cos(angle) * heightOffset;

        ctx.save();
        ctx.setLineDash([4, 4]);
        ctx.strokeStyle = 'rgba(255,255,255,0.22)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(nx, ny);
        ctx.lineTo(px, py);
        ctx.stroke();
        ctx.restore();

        ctx.lineCap = 'round';
        ctx.lineWidth = 6;
        ctx.strokeStyle = '#94a3b8';
        ctx.beginPath();
        ctx.moveTo(hingeX, hingeY);
        ctx.lineTo(nx, ny);
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(hingeX, hingeY);
        ctx.lineTo(px, py);
        ctx.stroke();

        ctx.fillStyle = '#475569';
        ctx.beginPath();
        ctx.arc(hingeX, hingeY, 10, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#cbd5e1';
        ctx.lineWidth = 2;
        ctx.stroke();

        ctx.fillStyle = '#f43f5e';
        ctx.beginPath();
        ctx.arc(nx, ny, 7, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        ctx.stroke();

        ctx.fillStyle = this.color;
        ctx.beginPath();
        ctx.arc(px, py, 9, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        ctx.stroke();
    }

    drawFullCircle() {
        const r = Math.hypot(this.pencil.x - this.needle.x, this.pencil.y - this.needle.y);
        this.drawCtx.save();
        this.drawCtx.strokeStyle = this.color;
        this.drawCtx.lineWidth = this.lineWidth;
        this.drawCtx.beginPath();
        this.drawCtx.arc(this.needle.x, this.needle.y, r, 0, Math.PI * 2);
        this.drawCtx.stroke();
        this.drawCtx.restore();
        this.saveHistoryState();
    }

    exportPNG() {
        const temp = document.createElement('canvas');
        temp.width = this.drawCanvas.width;
        temp.height = this.drawCanvas.height;
        const tCtx = temp.getContext('2d');
        tCtx.fillStyle = '#09090E';
        tCtx.fillRect(0, 0, temp.width, temp.height);
        tCtx.drawImage(this.bgCanvas, 0, 0);
        tCtx.drawImage(this.drawCanvas, 0, 0);

        const link = document.createElement('a');
        link.download = 'fiowis-passer-tekening.png';
        link.href = temp.toDataURL('image/png');
        link.click();
    }

    updateStats() {
        const cx = ((this.needle.x - this.origin.x) / this.gridSize).toFixed(1);
        const cy = ((this.origin.y - this.needle.y) / this.gridSize).toFixed(1);
        const r = (Math.hypot(this.pencil.x - this.needle.x, this.pencil.y - this.needle.y) / this.gridSize).toFixed(1);
        const d = (r * 2).toFixed(1);

        document.getElementById('stat-center').textContent = `(${cx}, ${cy})`;
        document.getElementById('stat-radius').textContent = `${r} cm`;
        document.getElementById('stat-diameter').textContent = `${d} cm`;
        document.getElementById('radius-slider').value = Math.min(8, Math.max(1, parseFloat(r)));
        document.getElementById('radius-slider-val').textContent = r;
    }

    bindEvents() {
        window.addEventListener('resize', () => {
            this.resizeCanvases();
            metroGame.resize();
        });

        const getPos = (e) => {
            const rect = this.uiCanvas.getBoundingClientRect();
            return { x: e.clientX - rect.left, y: e.clientY - rect.top };
        };

        this.uiCanvas.addEventListener('pointerdown', (e) => {
            const pos = getPos(e);
            if (Math.hypot(pos.x - this.needle.x, pos.y - this.needle.y) < 18) {
                this.dragging = 'needle';
                this.uiCanvas.setPointerCapture(e.pointerId);
            } else if (Math.hypot(pos.x - this.pencil.x, pos.y - this.pencil.y) < 22) {
                this.dragging = 'pencil';
                this.lastAngle = Math.atan2(this.pencil.y - this.needle.y, this.pencil.x - this.needle.x);
                this.uiCanvas.setPointerCapture(e.pointerId);
            }
        });

        this.uiCanvas.addEventListener('pointermove', (e) => {
            if (!this.dragging) return;
            const pos = getPos(e);

            if (this.dragging === 'needle') {
                const dx = this.pencil.x - this.needle.x;
                const dy = this.pencil.y - this.needle.y;

                let nx = pos.x;
                let ny = pos.y;
                if (this.snapToGrid) {
                    nx = Math.round((nx - this.origin.x) / (this.gridSize / 2)) * (this.gridSize / 2) + this.origin.x;
                    ny = Math.round((ny - this.origin.y) / (this.gridSize / 2)) * (this.gridSize / 2) + this.origin.y;
                }
                this.needle.x = nx;
                this.needle.y = ny;
                this.pencil.x = nx + dx;
                this.pencil.y = ny + dy;
            } else if (this.dragging === 'pencil') {
                const newAngle = Math.atan2(pos.y - this.needle.y, pos.x - this.needle.x);
                let radius = Math.hypot(this.pencil.x - this.needle.x, this.pencil.y - this.needle.y);

                if (!this.lockRadius) {
                    radius = Math.max(20, Math.hypot(pos.x - this.needle.x, pos.y - this.needle.y));
                }

                this.drawCtx.save();
                this.drawCtx.strokeStyle = this.color;
                this.drawCtx.lineWidth = this.lineWidth;
                this.drawCtx.lineCap = 'round';
                this.drawCtx.beginPath();
                const diff = newAngle - this.lastAngle;
                const anticlockwise = (diff < 0 && diff > -Math.PI) || diff > Math.PI;
                this.drawCtx.arc(this.needle.x, this.needle.y, radius, this.lastAngle, newAngle, anticlockwise);
                this.drawCtx.stroke();
                this.drawCtx.restore();

                this.pencil.x = this.needle.x + Math.cos(newAngle) * radius;
                this.pencil.y = this.needle.y + Math.sin(newAngle) * radius;
                this.lastAngle = newAngle;
            }

            this.renderCompass();
            this.updateStats();
        });

        this.uiCanvas.addEventListener('pointerup', () => {
            if (this.dragging === 'pencil') this.saveHistoryState();
            this.dragging = null;
        });
    }
}

// =========================================================================
// 3. METRO RUNNER GAME ENGINE
// =========================================================================
class MetroRunnerGame {
    constructor() {
        this.canvas = document.getElementById('metro-canvas');
        this.ctx = this.canvas.getContext('2d');
        this.running = false;
        this.lane = 1;
        this.playerX = 0.5;
        this.score = 0;
        this.streak = 0;
        this.lives = 3;
        this.speed = 0.0042;
        this.trackOffset = 0;
        this.topic = 'circles';
        this.gate = null;
        this.flashColor = null;
        this.flashTimer = 0;
        this.animId = null;

        window.addEventListener('keydown', (e) => {
            if (!this.running) return;
            if (e.key === 'ArrowLeft' || e.key.toLowerCase() === 'a') this.moveLeft();
            if (e.key === 'ArrowRight' || e.key.toLowerCase() === 'd') this.moveRight();
        });
    }

    resize() {
        const wrap = document.getElementById('metro-wrapper');
        if (!wrap) return;
        this.canvas.width = wrap.clientWidth;
        this.canvas.height = wrap.clientHeight;
        if (!this.running) this.renderStaticPreview();
    }

    setTopic(topic) {
        this.topic = topic;
        if (this.running) this.spawnGate();
    }

    moveLeft() {
        if (this.lane > 0) this.lane--;
    }

    moveRight() {
        if (this.lane < 2) this.lane++;
    }

    start() {
        this.resize();
        this.score = 0;
        this.streak = 0;
        this.lives = 3;
        this.lane = 1;
        this.playerX = 0.5;
        this.speed = 0.0042;
        this.running = true;

        document.getElementById('metro-overlay').classList.add('hidden');
        this.updateHUD();
        this.spawnGate();
        this.loop();
    }

    stop() {
        this.running = false;
        if (this.animId) cancelAnimationFrame(this.animId);
    }

    generateMathProblem() {
        const useCircles = this.topic === 'circles' || (this.topic === 'mixed' && Math.random() > 0.5);
        let qText = '';
        let correct = 0;

        if (useCircles) {
            const r = Math.floor(Math.random() * 14) + 2;
            if (Math.random() > 0.45) {
                qText = `Straal r = ${r} cm → Diameter d = ?`;
                correct = r * 2;
            } else {
                const d = r * 2;
                qText = `Diameter d = ${d} cm → Straal r = ?`;
                correct = r;
            }
        } else {
            const mode = Math.floor(Math.random() * 3);
            if (mode === 0) {
                const a = Math.floor(Math.random() * 11) + 2;
                const b = Math.floor(Math.random() * 11) + 2;
                qText = `${a} × ${b} = ?`;
                correct = a * b;
            } else if (mode === 1) {
                const a = Math.floor(Math.random() * 40) + 15;
                const b = Math.floor(Math.random() * 35) + 10;
                qText = `${a} + ${b} = ?`;
                correct = a + b;
            } else {
                const a = Math.floor(Math.random() * 50) + 30;
                const b = Math.floor(Math.random() * 25) + 5;
                qText = `${a} − ${b} = ?`;
                correct = a - b;
            }
        }

        const options = new Set([correct]);
        while (options.size < 3) {
            const delta = (Math.floor(Math.random() * 5) + 1) * (Math.random() > 0.5 ? 1 : -1);
            const candidate = Math.max(1, correct + delta);
            options.add(candidate);
        }

        const shuffled = Array.from(options).sort(() => Math.random() - 0.5);
        return {
            question: qText,
            answers: shuffled,
            correctLane: shuffled.indexOf(correct)
        };
    }

    spawnGate() {
        const problem = this.generateMathProblem();
        document.getElementById('metro-question').textContent = problem.question;
        this.gate = {
            z: 0.02,
            answers: problem.answers,
            correctLane: problem.correctLane
        };
    }

    updateHUD() {
        document.getElementById('metro-score').textContent = this.score;
        document.getElementById('metro-lives').textContent = '❤️'.repeat(Math.max(0, this.lives)) || '💀';
        document.getElementById('streak-count').textContent = this.streak;
    }

    getLaneX(laneIndex, z, w) {
        const horizonX = w * 0.5;
        const bottomSpread = w * 0.28;
        const targetX = horizonX + (laneIndex - 1) * bottomSpread;
        return horizonX + (targetX - horizonX) * z;
    }

    renderStaticPreview() {
        const w = this.canvas.width;
        const h = this.canvas.height;
        this.ctx.fillStyle = '#07070C';
        this.ctx.fillRect(0, 0, w, h);
        this.drawTracks(w, h);
    }

    drawTracks(w, h) {
        const horizonY = h * 0.24;

        const grad = this.ctx.createLinearGradient(0, 0, 0, h);
        grad.addColorStop(0, '#0f172a');
        grad.addColorStop(0.25, '#1e1b4b');
        grad.addColorStop(1, '#050509');
        this.ctx.fillStyle = grad;
        this.ctx.fillRect(0, 0, w, h);

        for (let l = 0; l < 3; l++) {
            const topX = this.getLaneX(l, 0.05, w);
            const botX = this.getLaneX(l, 1.0, w);

            this.ctx.strokeStyle = 'rgba(129, 140, 248, 0.35)';
            this.ctx.lineWidth = 3;
            this.ctx.beginPath();
            this.ctx.moveTo(topX - 6, horizonY);
            this.ctx.lineTo(botX - 36, h);
            this.ctx.stroke();

            this.ctx.beginPath();
            this.ctx.moveTo(topX + 6, horizonY);
            this.ctx.lineTo(botX + 36, h);
            this.ctx.stroke();
        }

        for (let i = 0; i < 12; i++) {
            const z = ((i / 12) + this.trackOffset) % 1;
            const y = horizonY + (h - horizonY) * (z * z);
            const span = w * 0.44 * z;
            this.ctx.strokeStyle = `rgba(255,255,255,${0.04 + z * 0.14})`;
            this.ctx.lineWidth = 1 + z * 3;
            this.ctx.beginPath();
            this.ctx.moveTo(w * 0.5 - span, y);
            this.ctx.lineTo(w * 0.5 + span, y);
            this.ctx.stroke();
        }
    }

    loop() {
        if (!this.running) return;
        const ctx = this.ctx;
        const w = this.canvas.width;
        const h = this.canvas.height;
        const horizonY = h * 0.24;

        this.trackOffset = (this.trackOffset + this.speed * 2.2) % 1;
        this.drawTracks(w, h);

        if (this.gate) {
            this.gate.z += this.speed;
            const z = this.gate.z;
            const persp = z * z;
            const y = horizonY + (h - horizonY) * persp;
            const boxW = Math.max(36, 130 * persp);
            const boxH = Math.max(24, 68 * persp);

            for (let l = 0; l < 3; l++) {
                const lx = this.getLaneX(l, persp, w);
                ctx.save();
                ctx.fillStyle = 'rgba(79, 70, 229, 0.85)';
                ctx.strokeStyle = '#a5b4fc';
                ctx.lineWidth = 2;
                ctx.beginPath();
                ctx.roundRect(lx - boxW / 2, y - boxH, boxW, boxH, 10 * persp);
                ctx.fill();
                ctx.stroke();

                ctx.fillStyle = '#ffffff';
                ctx.font = `bold ${Math.max(11, Math.round(24 * persp))}px sans-serif`;
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                ctx.fillText(this.gate.answers[l], lx, y - boxH / 2);
                ctx.restore();
            }

            if (this.gate.z >= 0.92) {
                if (this.lane === this.gate.correctLane) {
                    this.score += 15 + this.streak * 2;
                    this.streak += 1;
                    this.speed = Math.min(0.011, this.speed + 0.00025);
                    this.flashColor = 'rgba(16, 185, 129, 0.25)';
                    this.flashTimer = 10;

                    const badge = document.getElementById('streak-badge');
                    badge.classList.remove('piep-badge-pop');
                    void badge.offsetWidth;
                    badge.classList.add('piep-badge-pop');
                } else {
                    this.lives -= 1;
                    this.streak = 0;
                    this.flashColor = 'rgba(244, 63, 94, 0.35)';
                    this.flashTimer = 14;
                }

                this.updateHUD();

                if (this.lives <= 0) {
                    this.running = false;
                    document.getElementById('metro-overlay-title').textContent = `Game Over! Score: ${this.score}`;
                    document.getElementById('metro-overlay-sub').textContent = 'Je levens zijn op. Klik hieronder om nog een ronde te sprinten!';
                    document.getElementById('metro-overlay').classList.remove('hidden');
                    return;
                }

                this.spawnGate();
            }
        }

        const targetNormX = [0.22, 0.5, 0.78][this.lane];
        this.playerX += (targetNormX - this.playerX) * 0.22;
        const px = this.playerX * w;
        const py = h - 42;

        ctx.fillStyle = 'rgba(0,0,0,0.5)';
        ctx.beginPath();
        ctx.ellipse(px, py + 22, 24, 8, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#facc15';
        ctx.beginPath();
        ctx.arc(px, py, 20, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 3;
        ctx.stroke();

        ctx.fillStyle = '#6366f1';
        ctx.fillRect(px - 14, py - 18, 28, 8);

        if (this.flashTimer > 0) {
            ctx.fillStyle = this.flashColor;
            ctx.fillRect(0, 0, w, h);
            this.flashTimer--;
        }

        this.animId = requestAnimationFrame(() => this.loop());
    }
}

// =========================================================================
// 4. EASTER EGG & INITIALISATIE
// =========================================================================
function triggerChickEgg(btn) {
    const colors = ['#facc15', '#818cf8', '#34d399', '#f472b6'];
    for (let i = 0; i < 14; i++) {
        const piece = document.createElement('span');
        piece.className = 'confetti-piece';
        piece.style.backgroundColor = colors[i % colors.length];
        piece.style.left = (Math.random() * 40 - 10) + 'px';
        piece.style.top = '10px';
        btn.appendChild(piece);
        setTimeout(() => piece.remove(), 1400);
    }
}

const compassApp = new CompassApp();
const metroGame = new MetroRunnerGame();