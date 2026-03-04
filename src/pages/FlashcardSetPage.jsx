import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../api/axios';

function FlashcardSetPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [set, setSet] = useState(null);
  const [loading, setLoading] = useState(true);
  const [regenerating, setRegenerating] = useState(false);
  const [studyMode, setStudyMode] = useState(false);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);

  useEffect(() => {
    fetchSet();
  }, [id]);

  useEffect(() => {
    if (set?.status === 'processing') {
      const interval = setInterval(async () => {
        try {
          const response = await api.get(`/flashcard-sets/${id}`);
          setSet(response.data);
          if (response.data.status !== 'processing') {
            clearInterval(interval);
          }
        } catch (err) {
          console.error('Polling error:', err);
          clearInterval(interval);
        }
      }, 2000);

      return () => clearInterval(interval);
    }
  }, [set?.status]);

  const fetchSet = async () => {
    try {
      const response = await api.get(`/flashcard-sets/${id}`);
      setSet(response.data);
    } catch (err) {
      console.error('Failed to fetch set:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleRegenerate = async () => {
    if (!confirm('Regenerate flashcards? Current cards will be deleted.')) return;
    setRegenerating(true);
    try {
      await api.post(`/flashcard-sets/${id}/regenerate`);
      setSet(prev => ({ ...prev, status: 'processing', flashcards: [] }));
    } catch (err) {
      console.error('Regenerate failed:', err);
    } finally {
      setRegenerating(false);
    }
  };

  const handleNext = () => {
    setFlipped(false);
    setTimeout(() => {
      setCurrentIndex((prev) => (prev + 1) % set.flashcards.length);
    }, 150);
  };

  const handlePrev = () => {
    setFlipped(false);
    setTimeout(() => {
      setCurrentIndex((prev) =>
        prev === 0 ? set.flashcards.length - 1 : prev - 1
      );
    }, 150);
  };

  if (loading) return <div className="loading">Loading...</div>;
  if (!set) return <div className="loading">Set not found.</div>;

  const flashcards = set.flashcards ?? [];

  return (
    <div className="dashboard">
      <header className="dashboard-header">
        <h1>📚 Flashcard Study App</h1>
        <button className="btn-back" onClick={() => navigate('/dashboard')}>
          ← Back
        </button>
      </header>

      <div className="dashboard-content">
        <div className="set-header">
          <h2>{set.title}</h2>
          <span className={`status status-${set.status}`}>{set.status}</span>
        </div>

        {set.status === 'processing' ? (
          <div className="empty-state">
            <p>⏳ Flashcards are being generated, please wait...</p>
          </div>
        ) : flashcards.length === 0 ? (
          <div className="empty-state">
            <p>❌ No flashcards found for this set.</p>
          </div>
        ) : studyMode ? (
          <div className="study-mode">
            <div className="study-progress">
              {currentIndex + 1} / {flashcards.length}
            </div>

            <div
              className={`flip-card ${flipped ? 'flipped' : ''}`}
              onClick={() => setFlipped(!flipped)}
            >
              <div className="flip-card-inner">
                <div className="flip-card-front">
                  <span className="card-label">Question</span>
                  <p>{flashcards[currentIndex].question}</p>
                </div>
                <div className="flip-card-back">
                  <span className="card-label">Answer</span>
                  <p>{flashcards[currentIndex].answer}</p>
                </div>
              </div>
            </div>

            <p className="flip-hint">Click card to flip</p>

            <div className="study-controls">
              <button className="btn-nav" onClick={handlePrev}>← Prev</button>
              <button
                className="btn-exit"
                onClick={() => {
                  setStudyMode(false);
                  setCurrentIndex(0);
                  setFlipped(false);
                }}
              >
                Exit Study Mode
              </button>
              <button className="btn-nav" onClick={handleNext}>Next →</button>
            </div>
          </div>
        ) : (
          <div>
            <div className="set-actions">
              <button className="btn-study" onClick={() => setStudyMode(true)}>
                🎯 Start Study Mode
              </button>
              <button
                className="btn-regenerate"
                onClick={handleRegenerate}
                disabled={regenerating}
              >
                {regenerating ? '⏳ Regenerating...' : '🔄 Regenerate'}
              </button>
            </div>

            <div className="flashcards-list">
              {flashcards.map((card, index) => (
                <div key={card.id} className="flashcard-item">
                  <div className="flashcard-number">#{index + 1}</div>
                  <div className="flashcard-content">
                    <div className="flashcard-question">
                      <span className="card-label">Q</span>
                      <p>{card.question}</p>
                    </div>
                    <div className="flashcard-answer">
                      <span className="card-label">A</span>
                      <p>{card.answer}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default FlashcardSetPage;