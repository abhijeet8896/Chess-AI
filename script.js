// static/script.js
document.addEventListener('DOMContentLoaded', initGame);

function initGame() {
    let selectedSquare = null;
    let currentFEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
    let gameOver = false;

    const board = document.getElementById('board');
    const statusElement = document.getElementById('status');
    const newGameBtn = document.getElementById('newGameBtn');

    newGameBtn.addEventListener('click', startNewGame);

    renderBoard(currentFEN);
    board.addEventListener('click', handleSquareClick);

    function renderBoard(fen) {
        board.innerHTML = '';
        const [position, turn] = fen.split(' ');
        const rows = position.split('/');

        rows.forEach((row, i) => {
            let colIndex = 0;
            row.split('').forEach(c => {
                if (isNaN(c)) {
                    createSquare(c, i, colIndex++);
                } else {
                    Array(parseInt(c)).fill().forEach(() => createSquare(null, i, colIndex++));
                }
            });
        });
    }

    function createSquare(piece, row, col) {
        const square = document.createElement('div');
        square.className = `square ${(row + col) % 2 ? 'dark' : 'light'}`;
        square.dataset.pos = `${String.fromCharCode(97 + col)}${8 - row}`;
        square.textContent = getPieceSymbol(piece);
        square.addEventListener('click', () => handleSquareClick(square));
        return board.appendChild(square);
    }

    function getPieceSymbol(piece) {
        const symbols = {
            'r': '♜', 'n': '♞', 'b': '♝', 'q': '♛', 'k': '♚', 'p': '♟',
            'R': '♖', 'N': '♘', 'B': '♗', 'Q': '♕', 'K': '♔', 'P': '♙'
        };
        return symbols[piece] || '';
    }

    function handleSquareClick(square) {
        // Prevent moves if game is over
        if (gameOver) return;

        if (selectedSquare === square) {
            square.classList.remove('selected');
            selectedSquare = null;
        } else if (selectedSquare) {
            makeMove(selectedSquare.dataset.pos + square.dataset.pos);
            selectedSquare.classList.remove('selected');
            selectedSquare = null;
        } else if (square.textContent && isValidPiece(square.textContent)) {
            selectedSquare = square;
            square.classList.add('selected');
        }
    }

    function isValidPiece(piece) {
        const isWhiteTurn = currentFEN.split(' ')[1] === 'w';
        return isWhiteTurn === (piece === piece.toUpperCase());
    }

    function makeMove(move) {
        fetch('/move', {
            method: 'POST',
            headers: {'Content-Type': 'application/json'},
            body: JSON.stringify({move: move.toLowerCase()})
        })
        .then(response => response.json())
        .then(data => {
            if (data.error) {
                alert(data.error);
                return;
            }
            currentFEN = data.fen;
            renderBoard(data.fen);
            updateStatus(data);
        })
        .catch(error => {
            console.error('Error:', error);
            alert('An error occurred while making the move.');
        });
    }

    function updateStatus(data) {
        if (data.is_game_over) {
            gameOver = true;
            statusElement.textContent = `Game Over: ${data.result}`;
            newGameBtn.disabled = false;
        } else {
            statusElement.textContent = `${data.fen.split(' ')[1] === 'w' ? 'White' : 'Black'}'s turn`;
        }
    }

    function startNewGame() {
        gameOver = false;
        newGameBtn.disabled = true;
        
        fetch('/new_game', {method: 'POST'})
        .then(response => response.json())
        .then(data => {
            currentFEN = data.fen;
            renderBoard(data.fen);
            updateStatus(data);
            newGameBtn.disabled = false;
        })
        .catch(error => {
            console.error('Error starting new game:', error);
            alert('Failed to start a new game.');
        });
    }

    // Initialize first game
    startNewGame();
}