import { useState } from 'react';

const ErrorMessage = ({ message }) => (
  <div className="bg-red-500/10 text-red-500 px-4 py-2 rounded-sm relative" role="alert">
    <strong className="font-bold">Error: </strong>
    <span className="block sm:inline">{message}</span>
  </div>
);

function App() {
  const [audioFile, setAudioFile] = useState(null);
  const [text, setText] = useState('नमस्ते, आप कैसे हैं?');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const [outputAudioUrl, setOutputAudioUrl] = useState(null);

  const handleFileChange = (event) => {
    const file = event.target.files[0];
    if (file && (file.type === 'audio/wav' || file.type === 'audio/mpeg')) {
      setAudioFile(file);
      setError(null);
    } else {
      setAudioFile(null);
      setError('Please upload a valid .wav or .mp3 audio file.');
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (!audioFile) {
      setError('Please upload a reference audio file.');
      return;
    }
    if (!text.trim()) {
      setError('Please enter some text to synthesize.');
      return;
    }

    setIsLoading(true);
    setError(null);
    setOutputAudioUrl(null);

    const formData = new FormData();
    formData.append('audio_file', audioFile);
    formData.append('text', text);

    try {
      const response = await fetch('http://127.0.0.1:8000/synthesize/', {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.detail || `HTTP error! Status: ${response.status}`);
      }

      const audioBlob = await response.blob();
      const audioUrl = URL.createObjectURL(audioBlob);
      setOutputAudioUrl(audioUrl);
    } catch (err) {
      console.error('Fetch error:', err);
      setError(err.message || 'An unknown error occurred. Check the console and ensure the backend server is running.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="bg-neutral-950 min-h-screen flex items-center justify-center font-sans">
      <div className="w-full max-w-2xl bg-neutral-900 rounded border border-neutral-800 p-6 space-y-3">
        <form onSubmit={handleSubmit} className="space-y-3">
          <div>
            <label htmlFor="audio-upload" className="block text-sm font-medium text-neutral-300 mb-2">
              1. Upload Reference Audio (.wav, .mp3)
            </label>
            <input
              id="audio-upload"
              type="file"
              accept="audio/wav, audio/mpeg"
              onChange={handleFileChange}
              className="block w-full text-sm text-neutral-400 file:mr-4 file:py-2 file:px-4 file:border-0 file:text-sm file:font-semibold file:bg-neutral-800 file:text-neutral-300 hover:file:bg-neutral-700 border cursor-pointer rounded-sm overflow-hidden border-neutral-700"
            />
            {audioFile && (
              <p className="text-sm text-neutral-500 mt-2">
                Selected: <span className="font-medium">{audioFile.name}</span>
              </p>
            )}
          </div>

          <div>
            <label htmlFor="text-input" className="block text-sm font-medium text-neutral-300 mb-2">
              2. Enter Hindi Text
            </label>
            <textarea
              id="text-input"
              value={text}
              onChange={(e) => setText(e.target.value)}
              rows="4"
              className="w-full px-3 py-2 border border-neutral-700 rounded-sm focus:ring-2 focus:ring-neutral-400 focus:outline-0 transition-shadow duration-200"
              placeholder="यहाँ हिंदी टेक्स्ट लिखें..."
            />
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="w-full flex justify-center py-2 px-4 border border-neutral-800 rounded-sm shadow-sm text-sm font-medium text-white bg-neutral-800 hover:bg-neutral-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-neutral-500 disabled:bg-neutral-900 disabled:cursor-not-allowed transition-colors"
          >
            {isLoading ? '...' : 'Generate Speech'}
          </button>
        </form>

        {error && <ErrorMessage message={error} />}

        {outputAudioUrl && (
          <div className="bg-green-500/10 p-4 rounded-sm">
            <audio controls src={outputAudioUrl} className="w-full">
              Your browser does not support the audio element.
            </audio>
            <a
              href={outputAudioUrl}
              download="generated_hindi_speech.wav"
              className="mt-4 text-sm block py-2.5 cursor-pointer text-center rounded-sm bg-green-700 text-white hover:bg-green-800 font-medium"
            >
              Download Audio File
            </a>
          </div>
        )}
      </div>
    </div>
  );
}

export default App;
