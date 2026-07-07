// Lógica principal de la aplicación: Contador de Puntos Interactivo (Rediseñado)

// ==========================================
// ESTADO DE LA APLICACIÓN
// ==========================================
let state = {
  teams: [],
  gameMode: 'no-limit', // 'no-limit' o 'target-score'
  targetScore: 10
};

const DEFAULT_COLORS = [
  '#6366f1', // Índigo
  '#ec4899', // Rosa
  '#10b981', // Esmeralda
  '#f59e0b', // Ámbar
  '#06b6d4', // Cian
  '#a855f7', // Púrpura
  '#f43f5e', // Rosa Intenso
  '#3b82f6', // Azul Brillante
  '#14b8a6', // Turquesa
  '#eab308'  // Amarillo
];

// Bandera para evitar disparos múltiples de confeti
let victoryCelebrated = false;

// ==========================================
// AUDIO SYNTHESIZER (Web Audio API)
// ==========================================
let audioCtx = null;

function initAudio() {
  if (!audioCtx) {
    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  }
}

function playSound(type) {
  try {
    initAudio();
    if (!audioCtx) return;

    if (audioCtx.state === 'suspended') {
      audioCtx.resume();
    }

    const osc = audioCtx.createOscillator();
    const gainNode = audioCtx.createGain();

    osc.connect(gainNode);
    gainNode.connect(audioCtx.destination);

    const now = audioCtx.currentTime;

    if (type === 'increment') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(440, now);
      osc.frequency.exponentialRampToValueAtTime(880, now + 0.08);
      gainNode.gain.setValueAtTime(0.08, now);
      gainNode.gain.linearRampToValueAtTime(0.001, now + 0.1);
      osc.start(now);
      osc.stop(now + 0.1);
    } else if (type === 'decrement') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(330, now);
      osc.frequency.exponentialRampToValueAtTime(220, now + 0.08);
      gainNode.gain.setValueAtTime(0.08, now);
      gainNode.gain.linearRampToValueAtTime(0.001, now + 0.1);
      osc.start(now);
      osc.stop(now + 0.1);
    } else if (type === 'reset') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(300, now);
      osc.frequency.linearRampToValueAtTime(120, now + 0.3);
      gainNode.gain.setValueAtTime(0.06, now);
      gainNode.gain.linearRampToValueAtTime(0.001, now + 0.3);
      osc.start(now);
      osc.stop(now + 0.3);
    } else if (type === 'victory') {
      const notes = [261.63, 329.63, 392.00, 523.25, 659.25, 783.99, 1046.50];
      notes.forEach((freq, idx) => {
        const noteOsc = audioCtx.createOscillator();
        const noteGain = audioCtx.createGain();
        noteOsc.connect(noteGain);
        noteGain.connect(audioCtx.destination);

        noteOsc.type = 'triangle';
        noteOsc.frequency.setValueAtTime(freq, now + idx * 0.08);
        noteGain.gain.setValueAtTime(0.08, now + idx * 0.08);
        noteGain.gain.linearRampToValueAtTime(0.001, now + idx * 0.08 + 0.35);

        noteOsc.start(now + idx * 0.08);
        noteOsc.stop(now + idx * 0.08 + 0.35);
      });
    } else if (type === 'add_team') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(523.25, now);
      osc.frequency.setValueAtTime(659.25, now + 0.05);
      gainNode.gain.setValueAtTime(0.05, now);
      gainNode.gain.linearRampToValueAtTime(0.001, now + 0.12);
      osc.start(now);
      osc.stop(now + 0.12);
    } else if (type === 'delete_team') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(293.66, now);
      osc.frequency.setValueAtTime(220.00, now + 0.05);
      gainNode.gain.setValueAtTime(0.06, now);
      gainNode.gain.linearRampToValueAtTime(0.001, now + 0.12);
      osc.start(now);
      osc.stop(now + 0.12);
    }
  } catch (e) {
    console.warn("Audio Context bloqueado o no soportado:", e);
  }
}

// ==========================================
// CONFETTI CELEBRATION (HTML5 Canvas)
// ==========================================
class ConfettiParticle {
  constructor(canvasWidth, canvasHeight, colors) {
    this.canvasWidth = canvasWidth;
    this.canvasHeight = canvasHeight;
    this.colors = colors;
    this.reset();
    this.y = Math.random() * -canvasHeight - 20;
  }

  reset() {
    this.x = Math.random() * this.canvasWidth;
    this.y = Math.random() * -50 - 20;
    this.size = Math.random() * 8 + 6;
    this.color = this.colors[Math.floor(Math.random() * this.colors.length)];
    this.speedX = Math.random() * 4 - 2;
    this.speedY = Math.random() * 3 + 4;
    this.rotation = Math.random() * 360;
    this.rotationSpeed = Math.random() * 4 - 2;
  }

  update() {
    this.x += this.speedX;
    this.y += this.speedY;
    this.rotation += this.rotationSpeed;
    this.speedX += Math.sin(this.y / 30) * 0.05;

    if (this.y > this.canvasHeight) {
      this.reset();
    }
  }

  draw(ctx) {
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate((this.rotation * Math.PI) / 180);
    ctx.fillStyle = this.color;

    if (Math.random() > 0.5) {
      ctx.fillRect(-this.size / 2, -this.size / 2, this.size, this.size);
    } else {
      ctx.beginPath();
      ctx.arc(0, 0, this.size / 2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}

let confettiActive = false;
let confettiParticles = [];
let confettiAnimId = null;

function startConfetti(teamColors = []) {
  const canvas = document.getElementById('confetti-canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');

  const resizeCanvas = () => {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
  };
  resizeCanvas();
  window.addEventListener('resize', resizeCanvas);

  const colors = teamColors.length > 0 ? teamColors : DEFAULT_COLORS;

  confettiParticles = [];
  for (let i = 0; i < 180; i++) {
    confettiParticles.push(new ConfettiParticle(canvas.width, canvas.height, colors));
  }

  confettiActive = true;

  function loop() {
    if (!confettiActive) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      return;
    }

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    confettiParticles.forEach(p => {
      p.update();
      p.draw(ctx);
    });

    confettiAnimId = requestAnimationFrame(loop);
  }

  if (confettiAnimId) cancelAnimationFrame(confettiAnimId);
  loop();

  setTimeout(stopConfetti, 6000);
}

function stopConfetti() {
  confettiActive = false;
}

// Convertidor Hex a RGBA para brillo CSS
function hexToRgba(hex, alpha) {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

// ==========================================
// PERSISTENCIA Y LOCALSTORAGE
// ==========================================
// Obtiene un color que no esté siendo usado por ningún equipo en el tablero
function getUnusedColor() {
  const usedColors = state.teams.map(t => t.color.toLowerCase());
  const unusedColors = DEFAULT_COLORS.filter(c => !usedColors.includes(c.toLowerCase()));
  if (unusedColors.length > 0) {
    return unusedColors[Math.floor(Math.random() * unusedColors.length)];
  }
  return DEFAULT_COLORS[Math.floor(Math.random() * DEFAULT_COLORS.length)];
}

// Asegura que no existan colores duplicados en el estado cargado
function sanitizeColors() {
  const used = new Set();
  state.teams.forEach(team => {
    let col = team.color ? team.color.toLowerCase() : '';
    if (!col || used.has(col)) {
      const unused = DEFAULT_COLORS.find(c => !used.has(c.toLowerCase()));
      team.color = unused || DEFAULT_COLORS[Math.floor(Math.random() * DEFAULT_COLORS.length)];
      col = team.color.toLowerCase();
    }
    used.add(col);
  });
}

function saveState() {
  localStorage.setItem('contador_state_v2', JSON.stringify(state));
}

function loadState() {
  const saved = localStorage.getItem('contador_state_v2');
  if (saved) {
    try {
      state = JSON.parse(saved);
      // Validaciones e integridad
      if (!Array.isArray(state.teams)) state.teams = [];
      if (state.teams.length > 9) {
        state.teams = state.teams.slice(0, 9);
      }
      sanitizeColors();
      if (state.gameMode !== 'no-limit' && state.gameMode !== 'target-score') state.gameMode = 'no-limit';
      if (typeof state.targetScore !== 'number') state.targetScore = 10;
    } catch (e) {
      console.error("Error al cargar estado, usando valores iniciales", e);
      setupDefaultState();
    }
  } else {
    setupDefaultState();
  }
}

function setupDefaultState() {
  state.teams = [
    { id: 't1', name: 'Equipo Alfa', score: 0, color: '#6366f1' },
    { id: 't2', name: 'Equipo Beta', score: 0, color: '#ec4899' }
  ];
  state.gameMode = 'no-limit';
  state.targetScore = 10;
  saveState();
}

// Comprueba si la partida tiene un ganador bloqueado en modo "meta"
function checkGameOver() {
  if (state.gameMode === 'target-score') {
    return state.teams.some(t => t.score >= state.targetScore);
  }
  return false;
}

// ==========================================
// INTERFAZ Y RENDERIZADO
// ==========================================
function renderScoreboard() {
  const grid = document.getElementById('scoreboard-grid');
  if (!grid) return;

  // Limpiar tarjetas viejas
  grid.innerHTML = '';

  const count = state.teams.length;

  // Desactivar botón global de añadir equipo en el sidebar si se llega al límite de 9
  const addBtn = document.getElementById('add-team-btn');
  if (addBtn) {
    addBtn.disabled = count >= 9;
  }

  // Evaluar líder
  let maxScore = -Infinity;
  let leaderId = null;

  state.teams.forEach(t => {
    if (t.score > maxScore) {
      maxScore = t.score;
      leaderId = t.id;
    }
  });

  if (maxScore <= 0) {
    leaderId = null;
  }

  const isGameOver = checkGameOver();

  // Inyectar tarjetas
  state.teams.forEach(team => {
    const card = document.createElement('article');
    card.className = `team-card ${team.id === leaderId ? 'is-leader' : ''}`;
    card.id = `card-${team.id}`;
    
    card.style.setProperty('--team-theme-color', team.color);
    card.style.setProperty('--team-theme-color-glow', hexToRgba(team.color, 0.22));

    card.innerHTML = `
      <!-- Corona de Líder -->
      <div class="leader-badge" aria-label="Líder actual">👑 <span class="leader-text">Líder</span></div>
      
      <!-- Botón de Borrar Tarjeta -->
      <div class="card-header-actions">
        <button class="action-icon-btn delete-team-btn" data-id="${team.id}" title="Eliminar equipo" aria-label="Eliminar equipo ${team.name}">
          ✕
        </button>
      </div>

      <!-- Nombre (Doble clic/Clic editar) -->
      <div class="team-name-container">
        <h3 class="team-name-text" data-id="${team.id}" title="Doble clic para editar">${team.name}</h3>
        <input type="text" class="team-name-input" data-id="${team.id}" value="${team.name}" maxlength="24">
      </div>

      <!-- Puntuación Central -->
      <div class="score-display-wrapper">
        <span class="score-number" id="score-val-${team.id}">${team.score}</span>
      </div>

      <!-- Botones +1 / -1 -->
      <div class="score-controls-grid">
        <button class="btn-score btn-minus change-score-btn" data-id="${team.id}" data-delta="-1" 
                ${isGameOver ? 'disabled' : ''} aria-label="Restar 1 punto a ${team.name}">-</button>
        <button class="btn-score btn-plus change-score-btn" data-id="${team.id}" data-delta="1" 
                ${isGameOver ? 'disabled' : ''} aria-label="Sumar 1 punto a ${team.name}">+1</button>
      </div>
    `;

    grid.appendChild(card);
  });

  // Agregar ranuras vacías estéticas sin botón hasta completar 9
  for (let i = count; i < 9; i++) {
    const emptyCard = document.createElement('div');
    emptyCard.className = 'team-card empty-card-slot';
    grid.appendChild(emptyCard);
  }

  // Verificar la condición de victoria para efectos
  checkVictoryCondition();
  
  // Agregar eventos a los elementos recién creados
  attachCardEventListeners();
}

// Evalúa si un equipo alcanza la meta y lanza confeti/sonido
function checkVictoryCondition() {
  if (state.gameMode !== 'target-score' || victoryCelebrated) return;

  const winners = state.teams.filter(t => t.score >= state.targetScore);
  
  if (winners.length > 0) {
    winners.sort((a, b) => b.score - a.score);
    const winner = winners[0];
    
    victoryCelebrated = true;
    
    // Disparar confeti y sonido
    startConfetti([winner.color, '#ffffff', '#ffd700']);
    playSound('victory');
    
    showToast(`🏆 ¡Felicidades! "${winner.name}" ha ganado la partida al alcanzar ${winner.score} puntos.`, 'victory');
  }
}

// Asignar los event listeners locales a las tarjetas
function attachCardEventListeners() {
  // Ajustar puntaje
  document.querySelectorAll('.change-score-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      // Si el botón está desactivado, no procesar
      if (btn.disabled) return;
      
      const id = btn.getAttribute('data-id');
      const delta = parseInt(btn.getAttribute('data-delta'));
      changeScore(id, delta);
    });
  });

  // Eliminar equipo
  document.querySelectorAll('.delete-team-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const id = btn.getAttribute('data-id');
      deleteTeam(id);
    });
  });

  // Edición de nombre al hacer doble clic o clic regular en el texto
  document.querySelectorAll('.team-name-text').forEach(textElem => {
    const id = textElem.getAttribute('data-id');
    const container = textElem.parentElement;
    const inputElem = container.querySelector('.team-name-input');

    const enableEdit = () => {
      textElem.style.display = 'none';
      inputElem.style.display = 'block';
      inputElem.focus();
      inputElem.select();
    };

    textElem.addEventListener('dblclick', enableEdit);
    textElem.addEventListener('click', enableEdit);

    inputElem.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        commitNameChange(id, inputElem.value.trim());
      } else if (e.key === 'Escape') {
        inputElem.value = textElem.textContent;
        inputElem.style.display = 'none';
        textElem.style.display = 'block';
      }
    });

    inputElem.addEventListener('blur', () => {
      commitNameChange(id, inputElem.value.trim());
    });
  });
}

// ==========================================
// OPERACIONES DE JUEGO (ACCIONES)
// ==========================================

function changeScore(teamId, delta) {
  // Si la partida terminó en modo Meta, bloquear
  if (checkGameOver()) {
    showToast("La partida ha terminado. Reinicia los puntos para seguir sumando.");
    return;
  }

  const team = state.teams.find(t => t.id === teamId);
  if (!team) return;

  const oldScore = team.score;
  const newScore = Math.max(0, oldScore + delta);
  
  if (oldScore === newScore) return;

  team.score = newScore;
  
  // Guardar estado
  saveState();
  
  // Sonido
  playSound(delta > 0 ? 'increment' : 'decrement');

  // Actualizar marcador individual y bubble popup
  const card = document.getElementById(`card-${teamId}`);
  if (card) {
    const scoreVal = document.getElementById(`score-val-${teamId}`);
    if (scoreVal) {
      scoreVal.textContent = newScore;
      scoreVal.style.animation = 'none';
      void scoreVal.offsetWidth;
      scoreVal.style.animation = 'pop-score 0.25s cubic-bezier(0.175, 0.885, 0.32, 1.275) forwards';
    }
    createPointBubble(card, delta);
  }

  // Si llega a la meta, refrescar de inmediato para bloquear e iniciar confeti
  if (state.gameMode === 'target-score' && newScore >= state.targetScore) {
    renderScoreboard();
  } else {
    // Retrasar refresco de clasificación para apreciar la animación
    setTimeout(renderScoreboard, 350);
  }
}

function createPointBubble(card, delta) {
  const display = card.querySelector('.score-display-wrapper');
  if (!display) return;

  const bubble = document.createElement('div');
  bubble.className = `point-bubble ${delta > 0 ? 'positive' : 'negative'}`;
  bubble.textContent = `${delta > 0 ? '+' : ''}${delta}`;
  
  bubble.style.left = '50%';
  bubble.style.top = '45%';
  bubble.style.transform = 'translate(-50%, -50%)';

  display.appendChild(bubble);

  bubble.addEventListener('animationend', () => {
    bubble.remove();
  });
}

function commitNameChange(teamId, newName) {
  const team = state.teams.find(t => t.id === teamId);
  if (!team) return;

  const textElem = document.querySelector(`.team-name-text[data-id="${teamId}"]`);
  const inputElem = document.querySelector(`.team-name-input[data-id="${teamId}"]`);
  if (!textElem || !inputElem) return;

  if (!newName || newName === team.name) {
    inputElem.value = team.name;
    inputElem.style.display = 'none';
    textElem.style.display = 'block';
    return;
  }

  team.name = newName;
  saveState();

  textElem.textContent = newName;
  inputElem.style.display = 'none';
  textElem.style.display = 'block';

  showToast(`Nombre actualizado a "${newName}".`);
}

function addTeam() {
  if (state.teams.length >= 9) {
    showToast("Se ha alcanzado el límite máximo de 9 equipos.");
    return;
  }

  const newId = 'team-' + Date.now();
  const nextNum = state.teams.length + 1;
  const newName = `Equipo ${nextNum}`;
  
  // Asignar color del set predefinido que no esté duplicado
  const newColor = getUnusedColor();

  state.teams.push({
    id: newId,
    name: newName,
    score: 0,
    color: newColor
  });

  saveState();
  playSound('add_team');
  renderScoreboard();
  showToast(`"${newName}" añadido.`);
}

function deleteTeam(teamId) {
  const teamIndex = state.teams.findIndex(t => t.id === teamId);
  if (teamIndex === -1) return;

  const teamName = state.teams[teamIndex].name;
  const card = document.getElementById(`card-${teamId}`);
  if (card) {
    card.style.transform = 'scale(0.8)';
    card.style.opacity = '0';
    card.style.transition = 'all 0.25s ease';
  }

  setTimeout(() => {
    state.teams.splice(teamIndex, 1);
    
    // Si al borrar se remueve el único que ganaba, restaurar bandera
    if (state.gameMode === 'target-score') {
      const anyWinner = state.teams.some(t => t.score >= state.targetScore);
      if (!anyWinner) {
        victoryCelebrated = false;
      }
    }

    saveState();
    playSound('delete_team');
    renderScoreboard();
    showToast(`"${teamName}" eliminado.`);
  }, 250);
}

function resetAllScores() {
  if (state.teams.length === 0) return;
  
  state.teams.forEach(t => t.score = 0);
  victoryCelebrated = false;
  saveState();
  playSound('reset');
  renderScoreboard();
  showToast('Puntuaciones reiniciadas.');
}

// ==========================================
// TOAST NOTIFICATIONS (MENSAJES)
// ==========================================
let toastTimeout = null;

function showToast(message, type = 'info') {
  const toast = document.getElementById('toast');
  const toastMessage = document.getElementById('toast-message');
  const toastIcon = document.getElementById('toast-icon');
  if (!toast || !toastMessage || !toastIcon) return;

  toastIcon.textContent = type === 'victory' ? '🏆' : 'ℹ️';
  toastMessage.textContent = message;
  toast.classList.add('show');
  toast.setAttribute('aria-hidden', 'false');

  if (toastTimeout) clearTimeout(toastTimeout);

  toastTimeout = setTimeout(() => {
    toast.classList.remove('show');
    toast.setAttribute('aria-hidden', 'true');
  }, 3500);
}

// ==========================================
// EVENT LISTENERS GLOBALES E INICIALIZACIÓN
// ==========================================
document.addEventListener('DOMContentLoaded', () => {
  // Cargar estado de almacenamiento
  loadState();

  // Configurar los selectores de modo según el estado guardado
  const radioNoLimit = document.getElementById('mode-no-limit');
  const radioTargetScore = document.getElementById('mode-target-score');
  const targetScoreInput = document.getElementById('target-score');
  const targetScoreContainer = document.getElementById('target-score-container');

  if (radioNoLimit && radioTargetScore) {
    if (state.gameMode === 'target-score') {
      radioTargetScore.checked = true;
      if (targetScoreContainer) targetScoreContainer.style.display = 'block';
    } else {
      radioNoLimit.checked = true;
      if (targetScoreContainer) targetScoreContainer.style.display = 'none';
    }

    // Listener para cambiar a Sin Límite
    radioNoLimit.addEventListener('change', () => {
      initAudio();
      state.gameMode = 'no-limit';
      if (targetScoreContainer) targetScoreContainer.style.display = 'none';
      victoryCelebrated = false; // Reset bandera
      saveState();
      renderScoreboard();
      showToast('Modo "Sin límite" activado.');
    });

    // Listener para cambiar a Meta de Puntos
    radioTargetScore.addEventListener('change', () => {
      initAudio();
      state.gameMode = 'target-score';
      if (targetScoreContainer) targetScoreContainer.style.display = 'block';
      victoryCelebrated = false;
      saveState();
      renderScoreboard();
      showToast('Modo "Meta de puntos" activado.');
    });
  }

  // Escuchar entrada de la meta numérica
  if (targetScoreInput) {
    targetScoreInput.value = state.targetScore;
    targetScoreInput.addEventListener('input', (e) => {
      const val = parseInt(e.target.value);
      if (!isNaN(val) && val > 0) {
        state.targetScore = val;
      } else {
        state.targetScore = 1; // Mínimo seguro
      }
      victoryCelebrated = false; 
      saveState();
      renderScoreboard();
    });
  }

  // Inicializar Interfaz
  renderScoreboard();

  // Agregar Equipo (Botón Global Sidebar)
  const addTeamBtn = document.getElementById('add-team-btn');
  if (addTeamBtn) {
    addTeamBtn.addEventListener('click', () => {
      initAudio();
      addTeam();
    });
  }

  // El botón rápido en el tablero ha sido eliminado

  // Reiniciar Puntuaciones Globales
  const resetScoresBtn = document.getElementById('reset-scores-btn');
  if (resetScoresBtn) {
    resetScoresBtn.addEventListener('click', () => {
      initAudio();
      resetAllScores();
    });
  }
});
