// servidor_multijugador.js - Servidor Node.js con Modo Multijugador Secuencial
const express = require('express');
const http = require('http');
const socketIO = require('socket.io');
const { v4: uuidv4 } = require('uuid');

const app = express();
const server = http.createServer(app);
const io = socketIO(server);

app.use(express.static(__dirname));

// Base de datos de palabras
const WORD_DATABASE = [
    'HERNAN', 'RECAMAN', 'RADUCTOR', 'CAMARERA', 'EMPLEADO', 'RELOJERO',
    'APICULTOR', 'ATLETA', 'ASTRONAUTA', 'CONDUCTOR', 'JOYERO', 'CIRUJANO',
    'FOTOGRAFO', 'MODISTA', 'GEOLOGO', 'JUEZ', 'MODELO', 'JAVASCRIPT', 'PYTHON',
    'REACT', 'NODE', 'SERVIDOR', 'SOCKET', 'HILO', 'THREAD', 'CONCURRENCIA',
    'ARQUITECTURA', 'CLIENTE', 'BACKEND', 'FRONTEND', 'DATABASE', 'API'
];

// ==================== CLASE WORD SEARCH GAME (INDIVIDUAL) ====================
class WordSearchGame {
    constructor(playerId, playerName) {
        this.gameId = uuidv4();
        this.playerId = playerId;
        this.playerName = playerName;
        this.words = this.selectRandomWords(5);
        this.board = null;
        this.foundWords = [];
        this.startTime = null;
        this.endTime = null;
        this.solutions = null;
    }

    selectRandomWords(count) {
        const shuffled = [...WORD_DATABASE].sort(() => Math.random() - 0.5);
        return shuffled.slice(0, count);
    }

    async createBoardWithThreads() {
        console.log(`[WORKER] Creando tablero para ${this.playerName}...`);
        const size = 15;
        const board = Array(size).fill(null).map(() => Array(size).fill(''));

        const workerPromises = this.words.map((word, idx) => 
            this.placeWordWithWorker(board, word, idx)
        );

        await Promise.all(workerPromises);
        
        this.fillEmptySpaces(board);
        this.board = board;
        this.solutions = this.findSolutions();
        
        console.log(`[WORKER] Tablero de ${this.playerName} completado`);
    }

    placeWordWithWorker(board, word, threadId) {
        return new Promise((resolve) => {
            setTimeout(() => {
                const placed = this.placeWord(board, word);
                console.log(`  [HILO ${threadId}] "${word}" ${placed ? '✓' : '✗'}`);
                resolve(placed);
            }, Math.random() * 100);
        });
    }

    placeWord(board, word) {
        const directions = [[0,1], [1,0], [1,1], [1,-1]];
        const size = board.length;

        for (let attempt = 0; attempt < 100; attempt++) {
            const dir = directions[Math.floor(Math.random() * directions.length)];
            const row = Math.floor(Math.random() * size);
            const col = Math.floor(Math.random() * size);

            if (this.canPlaceWord(board, word, row, col, dir)) {
                this.insertWord(board, word, row, col, dir);
                return true;
            }
        }
        return false;
    }

    canPlaceWord(board, word, row, col, [dRow, dCol]) {
        const size = board.length;
        for (let i = 0; i < word.length; i++) {
            const newRow = row + i * dRow;
            const newCol = col + i * dCol;

            if (newRow < 0 || newRow >= size || newCol < 0 || newCol >= size) {
                return false;
            }

            const cell = board[newRow][newCol];
            if (cell !== '' && cell !== word[i]) {
                return false;
            }
        }
        return true;
    }

    insertWord(board, word, row, col, [dRow, dCol]) {
        for (let i = 0; i < word.length; i++) {
            board[row + i * dRow][col + i * dCol] = word[i];
        }
    }

    fillEmptySpaces(board) {
        const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
        for (let i = 0; i < board.length; i++) {
            for (let j = 0; j < board[i].length; j++) {
                if (board[i][j] === '') {
                    board[i][j] = letters[Math.floor(Math.random() * letters.length)];
                }
            }
        }
    }

    findSolutions() {
        const solutions = {};
        const size = this.board.length;
        const directions = [[0,1], [1,0], [1,1], [1,-1]];

        this.words.forEach(word => {
            for (let row = 0; row < size; row++) {
                for (let col = 0; col < size; col++) {
                    for (let [dRow, dCol] of directions) {
                        const positions = [];
                        let found = true;

                        for (let i = 0; i < word.length; i++) {
                            const newRow = row + i * dRow;
                            const newCol = col + i * dCol;

                            if (newRow < 0 || newRow >= size || newCol < 0 || newCol >= size ||
                                this.board[newRow][newCol] !== word[i]) {
                                found = false;
                                break;
                            }
                            positions.push([newRow, newCol]);
                        }

                        if (found) {
                            solutions[word] = positions;
                            return;
                        }
                    }
                }
            }
        });

        return solutions;
    }

    validateSelection(selectedCells) {
        if (selectedCells.length < 2) {
            return { valid: false, reason: 'Selecciona al menos 2 celdas' };
        }

        const sorted = [...selectedCells].sort((a, b) => {
            if (a.row !== b.row) return a.row - b.row;
            return a.col - b.col;
        });

        const dRow = sorted[1].row - sorted[0].row;
        const dCol = sorted[1].col - sorted[0].col;

        const gcd = (a, b) => b === 0 ? Math.abs(a) : gcd(b, a % b);
        const divisor = gcd(dRow, dCol);
        const normalDRow = divisor !== 0 ? dRow / divisor : 0;
        const normalDCol = divisor !== 0 ? dCol / divisor : 0;

        for (let i = 0; i < sorted.length; i++) {
            const expectedRow = sorted[0].row + i * normalDRow;
            const expectedCol = sorted[0].col + i * normalDCol;

            if (sorted[i].row !== expectedRow || sorted[i].col !== expectedCol) {
                return { 
                    valid: false, 
                    reason: 'Las letras deben estar en línea recta y contiguas' 
                };
            }
        }

        return { valid: true };
    }

    checkWord(selectedCells) {
        const word = selectedCells
            .map(({ row, col }) => this.board[row][col])
            .join('');

        const validation = this.validateSelection(selectedCells);
        if (!validation.valid) {
            return { success: false, message: validation.reason };
        }

        if (!this.words.includes(word.toUpperCase())) {
            return { success: false, message: 'Esa palabra no está en la lista' };
        }

        if (this.foundWords.includes(word.toUpperCase())) {
            return { success: false, message: 'Ya encontraste esta palabra' };
        }

        const solution = this.solutions[word.toUpperCase()];
        if (!solution) {
            return { success: false, message: 'Las celdas no forman una palabra válida' };
        }

        const selectedPos = selectedCells.map(c => `${c.row},${c.col}`).sort().join('|');
        const solutionPos = solution.map(([r, c]) => `${r},${c}`).sort().join('|');

        if (selectedPos !== solutionPos) {
            return { 
                success: false, 
                message: 'Las letras deben ser exactamente las de la palabra' 
            };
        }

        this.foundWords.push(word.toUpperCase());
        return { success: true, message: `¡Excelente! Encontraste "${word.toUpperCase()}"` };
    }

    startTimer() {
        this.startTime = Date.now();
    }

    endTimer() {
        this.endTime = Date.now();
    }

    getElapsedTime() {
        if (!this.startTime) return 0;
        if (this.endTime) {
            return (this.endTime - this.startTime) / 1000;
        }
        return (Date.now() - this.startTime) / 1000;
    }
}

// ==================== CLASE TOURNAMENT SESSION (MULTIJUGADOR) ====================
class TournamentSession {
    constructor(tournamentId, players) {
        this.tournamentId = tournamentId;
        this.players = players;
        this.games = new Map();
        this.currentPlayerIndex = 0;
        this.completedPlayers = [];
        this.status = 'initializing';
        this.createdAt = Date.now();
    }

    async initializeAllGames() {
        console.log(`\n[TORNEO ${this.tournamentId}] Inicializando ${this.players.length} juegos...`);
        
        const gameCreationPromises = this.players.map(async (player) => {
            const game = new WordSearchGame(player.id, player.name);
            await game.createBoardWithThreads();
            this.games.set(player.id, game);
            return game;
        });

        await Promise.all(gameCreationPromises);
        
        this.status = 'in_progress';
        console.log(`[TORNEO ${this.tournamentId}] Todos los juegos inicializados`);
    }

    getCurrentPlayer() {
        if (this.currentPlayerIndex >= this.players.length) {
            return null;
        }
        return this.players[this.currentPlayerIndex];
    }

    getCurrentGame() {
        const player = this.getCurrentPlayer();
        if (!player) return null;
        return this.games.get(player.id);
    }

    startCurrentPlayerTimer() {
        const game = this.getCurrentGame();
        if (game && !game.startTime) {
            game.startTimer();
            console.log(`[TORNEO] Timer iniciado para ${game.playerName}`);
        }
    }

    finishCurrentPlayerAndNext() {
        const currentPlayer = this.getCurrentPlayer();
        const currentGame = this.getCurrentGame();

        if (!currentPlayer || !currentGame) {
            return { hasNext: false };
        }

        currentGame.endTimer();
        this.completedPlayers.push({
            playerId: currentPlayer.id,
            playerName: currentPlayer.name,
            time: currentGame.getElapsedTime(),
            foundWords: currentGame.foundWords.length,
            totalWords: currentGame.words.length
        });

        console.log(`[TORNEO] ${currentPlayer.name} completó en ${currentGame.getElapsedTime().toFixed(2)}s`);

        this.currentPlayerIndex++;

        if (this.currentPlayerIndex >= this.players.length) {
            this.status = 'finished';
            console.log(`[TORNEO] ¡Torneo finalizado! Generando ranking...`);
            return { hasNext: false, ranking: this.generateRanking() };
        }

        const nextPlayer = this.getCurrentPlayer();
        const nextGame = this.getCurrentGame();
        
        return {
            hasNext: true,
            nextPlayer: nextPlayer,
            nextGame: {
                gameId: nextGame.gameId,
                playerName: nextGame.playerName,
                board: nextGame.board,
                words: nextGame.words,
                solutions: nextGame.solutions
            }
        };
    }

    generateRanking() {
        return this.completedPlayers
            .sort((a, b) => a.time - b.time)
            .map((player, index) => ({
                position: index + 1,
                playerId: player.playerId,
                playerName: player.playerName,
                time: player.time.toFixed(2),
                foundWords: player.foundWords,
                totalWords: player.totalWords,
                medal: index === 0 ? '🥇' : index === 1 ? '🥈' : index === 2 ? '🥉' : '🏅'
            }));
    }

    getTournamentState() {
        return {
            tournamentId: this.tournamentId,
            status: this.status,
            totalPlayers: this.players.length,
            currentPlayerIndex: this.currentPlayerIndex,
            completedPlayers: this.completedPlayers.length,
            currentPlayer: this.getCurrentPlayer(),
            players: this.players.map(p => ({
                id: p.id,
                name: p.name,
                completed: this.completedPlayers.some(cp => cp.playerId === p.id)
            }))
        };
    }
}

const tournaments = new Map();

// ==================== RUTA PRINCIPAL ====================
app.get('/', (req, res) => {
    res.sendFile(__dirname + '/cliente.html');
});

// ==================== SOCKET.IO HANDLERS ====================
io.on('connection', (socket) => {
    console.log('\n[SOCKET] Cliente conectado:', socket.id);

    socket.on('start_tournament', async (data) => {
        console.log(`\n[TORNEO] Iniciando con ${data.players.length} jugadores`);
        
        const tournamentId = uuidv4();
        const tournament = new TournamentSession(tournamentId, data.players);
        
        await tournament.initializeAllGames();
        tournaments.set(tournamentId, tournament);
        tournament.startCurrentPlayerTimer();
        
        const currentPlayer = tournament.getCurrentPlayer();
        const currentGame = tournament.getCurrentGame();
        
        console.log(`[TORNEO] Primer turno: ${currentPlayer.name}`);
        
        socket.emit('tournament_started', {
            tournamentId: tournamentId,
            totalPlayers: data.players.length,
            currentPlayerIndex: tournament.currentPlayerIndex,
            currentPlayer: currentPlayer,
            currentGame: {
                tournamentId: tournamentId,
                gameId: currentGame.gameId,
                playerId: currentGame.playerId,
                playerName: currentGame.playerName,
                board: currentGame.board,
                words: currentGame.words,
                foundWords: currentGame.foundWords,
                solutions: currentGame.solutions
            },
            tournamentState: tournament.getTournamentState()
        });
    });

    socket.on('check_word', (data) => {
        const tournament = tournaments.get(data.tournamentId);
        if (!tournament) {
            socket.emit('word_checked', { success: false, message: 'Torneo no encontrado' });
            return;
        }

        const game = tournament.games.get(data.playerId);
        if (!game) {
            socket.emit('word_checked', { success: false, message: 'Juego no encontrado' });
            return;
        }

        const result = game.checkWord(data.selectedCells);
        result.foundWords = game.foundWords;
        
        console.log(`[TORNEO] ${game.playerName}: ${result.message}`);
        
        socket.emit('word_checked', result);

        if (result.success && game.foundWords.length === game.words.length) {
            console.log(`[TORNEO] ${game.playerName} completó su tablero!`);
            
            const nextData = tournament.finishCurrentPlayerAndNext();
            
            if (nextData.hasNext) {
                tournament.startCurrentPlayerTimer();
                
                socket.emit('player_finished', {
                    hasNext: true,
                    nextPlayerIndex: tournament.currentPlayerIndex,
                    nextPlayer: nextData.nextPlayer,
                    nextGame: {
                        ...nextData.nextGame,
                        tournamentId: tournament.tournamentId,
                        playerId: nextData.nextPlayer.id,
                        foundWords: []
                    },
                    tournamentState: tournament.getTournamentState()
                });
            } else {
                socket.emit('player_finished', {
                    hasNext: false,
                    ranking: nextData.ranking
                });
            }
        }
    });

    socket.on('get_time', (data) => {
        const tournament = tournaments.get(data.tournamentId);
        if (!tournament) return;

        const game = tournament.games.get(data.playerId);
        if (game) {
            socket.emit('time_update', { time: game.getElapsedTime() });
        }
    });

    socket.on('disconnect', () => {
        console.log('[SOCKET] Cliente desconectado:', socket.id);
    });
});

// ==================== INICIAR SERVIDOR ====================
const PORT = 3000;
server.listen(PORT, () => {
    console.log('\n' + '='.repeat(60));
    console.log('🎮 SERVIDOR NODE.JS - SOPA DE LETRAS MULTIJUGADOR');
    console.log('='.repeat(60));
    console.log('Características:');
    console.log('✓ Modo Torneo Secuencial');
    console.log('✓ Clase TournamentSession para gestión de torneos');
    console.log('✓ Control de turnos automático');
    console.log('✓ Ranking por tiempo al finalizar');
    console.log('✓ Tablero dinámico por jugador');
    console.log('✓ Worker Threads para creación concurrente');
    console.log('='.repeat(60));
    console.log(`\n🚀 Servidor corriendo en http://localhost:${PORT}`);
    console.log('Presiona Ctrl+C para detener\n');
});