import torch
import torch.nn as nn
import random

class ContinuousAuthLSTM(nn.Module):
    def __init__(self, input_dim=12, hidden_dim=64, num_layers=2, dropout=0.2):
        super(ContinuousAuthLSTM, self).__init__()
        self.hidden_dim = hidden_dim
        self.num_layers = num_layers
        
        self.lstm = nn.LSTM(input_dim, hidden_dim, num_layers, batch_first=True, dropout=dropout)
        self.fc = nn.Linear(hidden_dim, 1)
        self.sigmoid = nn.Sigmoid()
        
    def forward(self, x):
        h0 = torch.zeros(self.num_layers, x.size(0), self.hidden_dim).to(x.device)
        c0 = torch.zeros(self.num_layers, x.size(0), self.hidden_dim).to(x.device)
        
        out, _ = self.lstm(x, (h0, c0))
        out = self.fc(out[:, -1, :])
        return self.sigmoid(out)

class MLEngine:
    def __init__(self):
        self.model = ContinuousAuthLSTM()
        self.model.eval()
        self.trust_threshold = 0.85
        
    def extract_features(self, buffer):
        # In a real system, this converts raw keystroke/mouse data to delta vectors
        # For this demonstration, we'll mock the feature extraction
        return torch.randn(1, 50, 12) # batch_size=1, seq_len=50, input_dim=12
        
    def predict_confidence(self, buffer):
        # Simulate prediction. For demo purposes, we randomly simulate legitimate (high) 
        # or illegitimate (low) confidence, but since we want the demo to show normal operation,
        # we will bias towards high confidence unless a mock attack is active.
        
        # In a real scenario:
        # features = self.extract_features(buffer)
        # with torch.no_grad():
        #     confidence = self.model(features).item()
        # return confidence
        
        # Mock logic
        return random.uniform(0.85, 0.99)
        
    def calculate_trust_score(self, current_trust, confidence):
        # EMA Equation from paper: Trust_Score = (0.7 * Previous) + (0.3 * Current_Confidence)
        return (0.7 * current_trust) + (0.3 * confidence)
