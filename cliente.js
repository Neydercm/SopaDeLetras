// cliente.js - Lógica del cliente para Sopa de Letras Multijugador

// ==================== VARIABLES GLOBALES ====================
const socket = io();
let players = [];
let currentGame = null;
let selectedCells = [];
let showSolution = false;
let timerInterval = null;

// ==================== CONFIGURACIÓN INICIAL ====================

/**
 * Agrega un nuevo jugador a la lista
 */
function addPlayer() {
    const input = document.getElementById('playerNameInput');
    const name = input.value.trim();
    
    if (!name) {
        alert('Por favor ingresa un nombre');
        return;
    }

    if (players.some(p => p.name === name)) {
        alert('Ese nombre ya existe');
        return;
    }

    players.push({ 
        id: 'player_' + Date.now(), 
        name 
    });
    
    input.value = '';
    renderPlayerList();
    
    // Habilitar botón si hay 2+ jugadores
    document.getElementById('startBtn').disabled = players.length < 2;
}

/**
 * Elimina un jugador de la lista
 */
function removePlayer(index) {
    players.splice(index, 1);
    renderPlayerList();
    document.getElementById('startBtn').disabled = players.length < 2;
}

/**
 * Renderiza la lista de jugadores en la pantalla de configuración
 */
function renderPlayerList() {
    const list = document.getElementById('playerList');
    
    if (players.length === 0) {
        list.innerHTML = '<p style="text-align: center; color: #999;">Agrega al menos 2 jugadores</p>';
        return;
    }

    list.innerHTML = players.map((p, i) => 
        `<div class="player-item">
            <span><strong>${i + 1}.</strong> ${p.name}</span>
            <button onclick="removePlayer(${i})">✗</button>
        </div>`
    ).join('');
}

/**
 * Inicia el torneo enviando la lista de jugadores al servidor
 */
function startTournament() {
    console.log('[CLIENTE] Iniciando torneo con jugadores:', players);
    socket.emit('start_tournament', { players });
    
    // Cambiar de pantalla
    document.getElementById('setupScreen').style.display = 'none';
    document.getElementById('gameScreen').style.display = 'block';
}

// ==================== EVENTOS DEL SERVIDOR ====================

/**
 * Evento: Torneo iniciado
 */
socket.on('tournament_started', (data) => {
    console.log('[CLIENTE] Torneo iniciado:', data);
    currentGame = data.currentGame;
    
    document.getElementById('totalPlayers').textContent = data.totalPlayers;
    document.getElementById('currentTurn').textContent = data.currentPlayerIndex + 1;
    document.getElementById('currentPlayerName').textContent = data.currentPlayer.name;
    
    renderBoard();
    renderWords();
    renderPlayersStatus(data.tournamentState);
    startTimer();
    showMessage('¡Comienza ' + data.currentPlayer.name + '!', 'info');
});

/**
 * Evento: Palabra verificada
 */
socket.on('word_checked', (data) => {
    if (data.success) {
        currentGame.foundWords = data.foundWords;
        selectedCells = [];
        renderBoard();
        renderWords();
        updateProgress();
        showMessage(data.message, 'success');
    } else {
        showMessage(data.message, 'error');
    }
});

/**
 * Evento: Jugador terminó su turno
 */
socket.on('player_finished', (data) => {
    console.log('[CLIENTE] Jugador terminó, siguiente:', data);
    
    if (data.hasNext) {
        // Pasar al siguiente jugador
        currentGame = data.nextGame;
        selectedCells = [];
        showSolution = false;
        
        document.getElementById('currentTurn').textContent = data.nextPlayerIndex + 1;
        document.getElementById('currentPlayerName').textContent = data.nextPlayer.name;
        
        renderBoard();
        renderWords();
        renderPlayersStatus(data.tournamentState);
        startTimer();
        showMessage('¡Turno de ' + data.nextPlayer.name + '!', 'info');
    } else {
        // Mostrar ranking final
        stopTimer();
        showRanking(data.ranking);
    }
});

/**
 * Evento: Actualización del tiempo
 */
socket.on('time_update', (data) => {
    document.getElementById('timer').textContent = data.time.toFixed(1);
});

// ==================== RENDERIZADO DEL TABLERO ====================

/**
 * Renderiza el tablero completo del jugador actual
 */
function renderBoard() {
    const boardDiv = document.getElementById('board');
    boardDiv.innerHTML = '';
    
    currentGame.board.forEach((row, i) => {
        const rowDiv = document.createElement('div');
        rowDiv.className = 'row';
        
        row.forEach((cell, j) => {
            const cellDiv = document.createElement('div');
            cellDiv.className = 'cell';
            cellDiv.textContent = cell;
            cellDiv.onclick = () => toggleCell(i, j);
            cellDiv.setAttribute('tabindex', '0');
            
            // Aplicar clases de estado
            if (selectedCells.some(c => c.row === i && c.col === j)) {
                cellDiv.classList.add('selected');
            }
            
            if (showSolution && isSolutionCell(i, j)) {
                cellDiv.classList.add('solution');
            }
            
            // Permitir selección con teclado
            cellDiv.onkeypress = (e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                    toggleCell(i, j);
                }
            };
            
            rowDiv.appendChild(cellDiv);
        });
        
        boardDiv.appendChild(rowDiv);
    });
}

/**
 * Renderiza la lista de palabras y el progreso
 */
function renderWords() {
    const wordsDiv = document.getElementById('wordsList');
    const foundCount = document.getElementById('foundCount');
    const totalWords = document.getElementById('totalWords');
    
    foundCount.textContent = currentGame.foundWords.length;
    totalWords.textContent = currentGame.words.length;
    
    wordsDiv.innerHTML = currentGame.words.map(word => {
        const found = currentGame.foundWords.includes(word);
        return `<div class="word ${found ? 'found' : 'pending'}">${word}</div>`;
    }).join('');
    
    updateProgress();
}

/**
 * Renderiza el estado de todos los jugadores
 */
function renderPlayersStatus(tournamentState) {
    const statusDiv = document.getElementById('playersStatus');
    
    statusDiv.innerHTML = tournamentState.players.map((player, index) => {
        let className = 'player-status waiting';
        let status = '⏳ Esperando';
        
        if (index === tournamentState.currentPlayerIndex) {
            className = 'player-status active';
            status = '▶️ Jugando';
        } else if (player.completed) {
            className = 'player-status completed';
            status = '✅ Completado';
        }
        
        return `<div class="${className}">
            <span>${player.name}</span>
            <span>${status}</span>
        </div>`;
    }).join('');
}

// ==================== INTERACCIÓN CON EL TABLERO ====================

/**
 * Selecciona o deselecciona una celda
 */
function toggleCell(row, col) {
    const idx = selectedCells.findIndex(c => c.row === row && c.col === col);
    
    if (idx >= 0) {
        selectedCells.splice(idx, 1);
    } else {
        selectedCells.push({ row, col });
    }
    
    renderBoard();
}

/**
 * Verifica si la palabra seleccionada es correcta
 */
function checkWord() {
    if (selectedCells.length === 0) {
        showMessage('Selecciona algunas letras primero', 'error');
        return;
    }
    
    socket.emit('check_word', {
        tournamentId: currentGame.tournamentId,
        playerId: currentGame.playerId,
        selectedCells
    });
}

/**
 * Limpia la selección actual
 */
function clearSelection() {
    selectedCells = [];
    renderBoard();
    showMessage('Selección limpiada', 'info');
}

/**
 * Muestra u oculta la solución
 */
function toggleSolution() {
    showSolution = !showSolution;
    renderBoard();
    showMessage(showSolution ? 'Mostrando solución' : 'Solución oculta', 'info');
}

/**
 * Verifica si una celda es parte de alguna solución
 */
function isSolutionCell(row, col) {
    if (!currentGame.solutions) return false;
    
    return Object.values(currentGame.solutions).some(positions => 
        positions.some(pos => pos[0] === row && pos[1] === col)
    );
}

/**
 * Actualiza la barra de progreso
 */
function updateProgress() {
    const progress = (currentGame.foundWords.length / currentGame.words.length) * 100;
    document.getElementById('progressBar').style.width = progress + '%';
}

// ==================== TEMPORIZADOR ====================

/**
 * Inicia el temporizador del jugador actual
 */
function startTimer() {
    stopTimer();
    
    timerInterval = setInterval(() => {
        if (currentGame) {
            socket.emit('get_time', { 
                tournamentId: currentGame.tournamentId,
                playerId: currentGame.playerId 
            });
        }
    }, 100);
}

/**
 * Detiene el temporizador
 */
function stopTimer() {
    if (timerInterval) {
        clearInterval(timerInterval);
        timerInterval = null;
    }
}

// ==================== MENSAJES Y RANKING ====================

/**
 * Muestra un mensaje temporal al usuario
 */
function showMessage(text, type) {
    const msgDiv = document.getElementById('message');
    msgDiv.className = 'message ' + type;
    msgDiv.textContent = text;
    
    // Ocultar después de 5 segundos
    setTimeout(() => {
        msgDiv.className = 'message';
        msgDiv.textContent = '';
    }, 5000);
}

/**
 * Muestra la pantalla de ranking final
 */
function showRanking(ranking) {
    document.getElementById('gameScreen').style.display = 'none';
    document.getElementById('rankingScreen').style.display = 'block';
    
    const tbody = document.getElementById('rankingBody');
    tbody.innerHTML = ranking.map(player => `
        <tr class="rank-${player.position}">
            <td class="medal">${player.medal} #${player.position}</td>
            <td><strong>${player.playerName}</strong></td>
            <td>${player.time}s</td>
            <td>${player.foundWords}/${player.totalWords}</td>
        </tr>
    `).join('');
}

// ==================== EVENT LISTENERS ====================

/**
 * Permitir agregar jugador con Enter
 */
document.getElementById('playerNameInput').addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
        addPlayer();
    }
});

/**
 * Manejar desconexión
 */
socket.on('disconnect', () => {
    console.log('[CLIENTE] Desconectado del servidor');
    showMessage('Conexión perdida con el servidor', 'error');
});

/**
 * Manejar reconexión
 */
socket.on('connect', () => {
    console.log('[CLIENTE] Conectado al servidor');
});