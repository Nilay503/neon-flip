import json
import os
from flask import Flask, render_template, request, jsonify

app = Flask(__name__)
SCORE_FILE = 'scores.json'

def load_scores():
    if not os.path.exists(SCORE_FILE):
        return []
    with open(SCORE_FILE, 'r') as f:
        return json.load(f)

def save_score(name, score):
    scores = load_scores()
    scores.append({'name': name, 'score': score})
    # Sort by score (highest first) and keep top 10
    scores = sorted(scores, key=lambda x: x['score'], reverse=True)[:10]
    with open(SCORE_FILE, 'w') as f:
        json.dump(scores, f)
    return scores

@app.route('/')
def index():
    return render_template('index.html')

@app.route('/api/leaderboard', methods=['GET'])
def get_leaderboard():
    return jsonify(load_scores())

@app.route('/api/submit', methods=['POST'])
def submit_score():
    data = request.json
    name = data.get('name', 'Anonymous')
    score = data.get('score', 0)
    new_top_10 = save_score(name, score)
    return jsonify(new_top_10)

if __name__ == '__main__':
    # host='0.0.0.0' allows you to access this from your phone on the same Wi-Fi
    app.run(host='0.0.0.0', port=5000, debug=True)