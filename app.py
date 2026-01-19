import chess
from flask import Flask, jsonify, request, render_template
import random

app = Flask(__name__)
board = chess.Board()

# Piece values for evaluation
PIECE_VALUES = {
    chess.PAWN: 100,
    chess.KNIGHT: 320,
    chess.BISHOP: 330,
    chess.ROOK: 500,
    chess.QUEEN: 900,
    chess.KING: 20000
}

@app.route('/')
def index():
    return render_template('index.html')

@app.route('/new_game', methods=['POST'])
def new_game():
    global board
    board = chess.Board()
    return jsonify({'fen': board.fen(), 'is_game_over': board.is_game_over()})

@app.route('/move', methods=['POST'])
def make_move():
    global board
    data = request.get_json()

    if board.is_game_over():
        return jsonify({
            'error': 'Game is already over',
            'fen': board.fen(),
            'is_game_over': True,
            'result': board.result()
        })

    try:
        move = chess.Move.from_uci(data['move'])

        if move not in board.legal_moves:
            return jsonify({
                'error': 'Illegal move',
                'fen': board.fen()
            }), 400

        board.push(move)

        if board.is_game_over():
            return jsonify({
                'fen': board.fen(),
                'is_game_over': True,
                'result': board.result()
            })

        ai_move = get_ai_move(board)
        board.push(ai_move)

        if board.is_game_over():
            return jsonify({
                'fen': board.fen(),
                'is_game_over': True,
                'result': board.result()
            })

        return jsonify({
            'fen': board.fen(),
            'is_game_over': False
        })

    except Exception as e:
        return jsonify({
            'error': f'Invalid move: {str(e)}',
            'fen': board.fen()
        }), 400

def get_ai_move(board, depth=3):
    ai_color = board.turn
    best_move = None
    best_value = float('-inf') if ai_color == chess.WHITE else float('inf')
    legal_moves = list(board.legal_moves)
    random.shuffle(legal_moves)  # Randomize to avoid repetition in equal evaluations

    for move in legal_moves:
        board.push(move)
        current_turn = board.turn
        maximizing = current_turn == chess.WHITE
        move_value = minimax(board, depth-1, float('-inf'), float('inf'), maximizing)
        board.pop()

        if ai_color == chess.WHITE:
            if move_value > best_value:
                best_value = move_value
                best_move = move
        else:
            if move_value < best_value:
                best_value = move_value
                best_move = move

    return best_move if best_move is not None else random.choice(legal_moves)

def minimax(board, depth, alpha, beta, maximizing_player):
    if depth == 0 or board.is_game_over():
        return evaluate_board(board)

    legal_moves = list(board.legal_moves)

    if maximizing_player:
        max_eval = float('-inf')
        for move in legal_moves:
            board.push(move)
            eval_score = minimax(board, depth-1, alpha, beta, False)
            board.pop()
            max_eval = max(max_eval, eval_score)
            alpha = max(alpha, eval_score)
            if beta <= alpha:
                break
        return max_eval
    else:
        min_eval = float('inf')
        for move in legal_moves:
            board.push(move)
            eval_score = minimax(board, depth-1, alpha, beta, True)
            board.pop()
            min_eval = min(min_eval, eval_score)
            beta = min(beta, eval_score)
            if beta <= alpha:
                break
        return min_eval

def evaluate_board(board):
    if board.is_checkmate():
        return -10000 if board.turn == chess.WHITE else 10000
    if board.is_stalemate() or board.is_insufficient_material():
        return 0

    total_score = 0
    for square in chess.SQUARES:
        piece = board.piece_at(square)
        if piece:
            multiplier = 1 if piece.color == chess.WHITE else -1
            total_score += multiplier * PIECE_VALUES[piece.piece_type]

    return total_score

if __name__ == '__main__':
    app.run(debug=True)