import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import api from '../api/axios';

function Dashboard() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [sets, setSets] = useState([]);
  const [title, setTitle] = useState('');
  const [file, setFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchSets();
  }, []);

  useEffect(() => {
    const hasProcessing = sets.some(s => s.status === 'processing');
    if (hasProcessing) {
      const interval = setInterval(async () => {
        const response = await api.get('/flashcard-sets');
        setSets(response.data);
      }, 3000);

      return () => clearInterval(interval);
    }
  }, [sets]);

  const fetchSets = async () => {
    try {
      const response = await api.get('/flashcard-sets');
      setSets(response.data);
    } catch (err) {
      console.error('Failed to fetch sets:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleUpload = async (e) => {
    e.preventDefault();
    if (!file) return;

    setError('');
    setUploading(true);

    const formData = new FormData();
    formData.append('title', title);
    formData.append('file', file);

    try {
      const response = await api.post('/flashcard-sets', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setSets([response.data.set, ...sets]);
      setTitle('');
      setFile(null);
      e.target.reset();
    } catch (err) {
      setError(err.response?.data?.message || 'Upload failed.');
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async (id) => {
    if (!confirm('Delete this flashcard set?')) return;
    try {
      await api.delete(`/flashcard-sets/${id}`);
      setSets(sets.filter((s) => s.id !== id));
    } catch (err) {
      console.error('Delete failed:', err);
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <div className="dashboard">
      <header className="dashboard-header">
        <h1>📚 Flashcard Study App</h1>
        <div className="user-info">
          <span>Welcome, {user?.name}!</span>
          <button onClick={handleLogout}>Logout</button>
        </div>
      </header>

      <div className="dashboard-content">
        <div className="upload-card">
          <h2>Create Flashcard Set</h2>
          <form onSubmit={handleUpload}>
            <input
              type="text"
              placeholder="Title (e.g. Biology Chapter 1)"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
            />
            <input
              type="file"
              accept=".txt,.pdf,.docx,.pptx"
              onChange={(e) => setFile(e.target.files[0])}
              required
            />
            {error && <p className="error">{error}</p>}
            <button type="submit" disabled={uploading}>
              {uploading ? 'Uploading...' : 'Upload & Generate'}
            </button>
          </form>
        </div>

        <div className="sets-section">
          <h2>Your Flashcard Sets</h2>
          {loading ? (
            <p className="subtle">Loading...</p>
          ) : sets.length === 0 ? (
            <p className="subtle">No flashcard sets yet. Upload a file to get started!</p>
          ) : (
            <div className="sets-grid">
              {sets.map((set) => (
                <div key={set.id} className="set-card">
                  <div className="set-card-info">
                    <h3>{set.title}</h3>
                    <span className={`status status-${set.status}`}>
                      {set.status}
                    </span>
                    <p>{set.flashcards?.length ?? 0} flashcards</p>
                  </div>
                  <div className="set-card-actions">
                    <button
                      className="btn-study"
                      onClick={() => navigate(`/sets/${set.id}`)}
                    >
                      View
                    </button>
                    <button
                      className="btn-delete"
                      onClick={() => handleDelete(set.id)}
                    >
                      Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default Dashboard;