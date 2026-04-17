import React, { useState, useRef, useEffect } from 'react';
import { useDropzone } from 'react-dropzone';
import { Upload, Fingerprint, CheckCircle, XCircle, Loader } from 'lucide-react';
import axios from 'axios';
import './App.css';

function App() {
  const [files, setFiles] = useState({ file1: null, file2: null });
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [bridgeImage, setBridgeImage] = useState(null);
  const [bridgeMeta, setBridgeMeta] = useState(null);
  const [template1, setTemplate1] = useState(null);
  const [verifyResult, setVerifyResult] = useState(null);
  const [capturing, setCapturing] = useState(false);
  const [verifying, setVerifying] = useState(false);
  
  const canvasRef = useRef(null);
  const matchResultRef = useRef(null);
  const verifyResultRef = useRef(null);
  const templateReadyRef = useRef(null);

  useEffect(() => {
    if (!bridgeImage || !bridgeMeta || !canvasRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    const { width, height } = bridgeMeta;
    canvas.width = width;
    canvas.height = height;

    // Decode base64 raw grayscale bytes to RGBA for canvas
    const binary = atob(bridgeImage);
    const grayLength = binary.length;
    const rgba = new Uint8ClampedArray(grayLength * 4);
    for (let i = 0, j = 0; i < grayLength; i++, j += 4) {
      const v = binary.charCodeAt(i);
      rgba[j] = v;
      rgba[j + 1] = v;
      rgba[j + 2] = v;
      rgba[j + 3] = 255;
    }
    const imageData = new ImageData(rgba, width, height);
    ctx.putImageData(imageData, 0, 0);
  }, [bridgeImage, bridgeMeta]);

  const onDrop1 = (acceptedFiles) => {
    setFiles(prev => ({ ...prev, file1: acceptedFiles[0] }));
    setError(null);
  };

  // Auto-scroll to match result
  useEffect(() => {
    if (result && matchResultRef.current) {
      matchResultRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, [result]);

  // Auto-scroll to verify result
  useEffect(() => {
    if (verifyResult && verifyResultRef.current) {
      verifyResultRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, [verifyResult]);

  // Auto-scroll to template ready after capture
  useEffect(() => {
    if (template1 && templateReadyRef.current) {
      templateReadyRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, [template1]);

  const onDrop2 = (acceptedFiles) => {
    setFiles(prev => ({ ...prev, file2: acceptedFiles[0] }));
    setError(null);
  };

  const { getRootProps: getRootProps1, getInputProps: getInputProps1, isDragActive: isDragActive1 } = useDropzone({
    onDrop: onDrop1,
    accept: {
      'image/*': ['.jpeg', '.jpg', '.png', '.bmp']
    },
    multiple: false
  });

  const { getRootProps: getRootProps2, getInputProps: getInputProps2, isDragActive: isDragActive2 } = useDropzone({
    onDrop: onDrop2,
    accept: {
      'image/*': ['.jpeg', '.jpg', '.png', '.bmp']
    },
    multiple: false
  });

  const handleMatch = async () => {
    if (!files.file1 || !files.file2) {
      setError('Please upload both fingerprint images');
      return;
    }

    setLoading(true);
    setError(null);
    setResult(null);

    const formData = new FormData();
    formData.append('file1', files.file1);
    formData.append('file2', files.file2);

    try {
      const response = await axios.post('/api/fingerprint/match', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });
      setResult(response.data);
    } catch (err) {
      setError(err.response?.data?.message || 'Error matching fingerprints');
    } finally {
      setLoading(false);
    }
  };

  const clearAll = () => {
    setFiles({ file1: null, file2: null });
    setResult(null);
    setError(null);
    setBridgeImage(null);
    setBridgeMeta(null);
    setTemplate1(null);
    setVerifyResult(null);
    
  };

  const handleCaptureFromScanner = async () => {
    setError(null);
    try {
      const resp = await axios.post('http://localhost:5055/api/capture');
      // resp.data.Image is base64 string
      const base64 = resp.data.image || resp.data.Image;
      const width = resp.data.width || resp.data.Width;
      const height = resp.data.height || resp.data.Height;
      if (!base64 || !width || !height) {
        throw new Error('Invalid response from bridge');
      }
      setBridgeMeta({ width, height });
      setBridgeImage(base64);
    } catch (e) {
      setError(e.response?.data?.detail || e.message || 'Failed to capture from scanner');
    }
  };

  const handleEnrollFromScanner = async () => {
    setError(null);
    setVerifyResult(null);
    try {
      setCapturing(true);
      const cap = await axios.post('http://localhost:5055/api/capture');
      const base64 = cap.data.image || cap.data.Image;
      const width = cap.data.width || cap.data.Width;
      const height = cap.data.height || cap.data.Height;
      if (!base64 || !width || !height) {
        throw new Error('Invalid response from bridge');
      }
      setBridgeMeta({ width, height });
      setBridgeImage(base64);

      const tplResp = await axios.post('/api/fingerprint/template-from-raw', {
        image: base64,
        width,
        height
      }, { responseType: 'arraybuffer' });
      const tplBase64 = btoa(String.fromCharCode(...new Uint8Array(tplResp.data)));
      setTemplate1(tplBase64);
    } catch (e) {
      setError(e.response?.data?.detail || e.message || 'Failed to enroll from scanner');
    } finally {
      setCapturing(false);
    }
  };

  const handleVerifyWithSecondLive = async () => {
    if (!template1) {
      setError('Capture first template before verifying');
      return;
    }
    setError(null);
    try {
      setVerifying(true);
      const cap = await axios.post('http://localhost:5055/api/capture');
      const liveImage = cap.data.image || cap.data.Image;
      const liveWidth = cap.data.width || cap.data.Width;
      const liveHeight = cap.data.height || cap.data.Height;
      if (!liveImage || !liveWidth || !liveHeight) {
        throw new Error('Invalid response from bridge');
      }
      const resp = await axios.post('/api/fingerprint/verify-from-raw', {
        template: template1,
        liveImage,
        liveWidth,
        liveHeight
      });
      setVerifyResult({ ok: resp.data.verified, far: resp.data.score });
    } catch (e) {
      setError(e.response?.data?.detail || e.message || 'Verification failed');
    } finally {
      setVerifying(false);
    }
  };

  

  // no helpers

  return (
    <div className="App">
      <div className="container">
        <header className="header">
          <Fingerprint className="logo" />
          <h1>Fingerprint Matcher</h1>
          <p>Upload two fingerprint images to compare them</p>
        </header>

        <div className="upload-section">
          <div className="upload-container">
            <div className="upload-area">
              <h3>Fingerprint 1</h3>
              <div 
                {...getRootProps1()} 
                className={`dropzone ${isDragActive1 ? 'active' : ''} ${files.file1 ? 'has-file' : ''}`}
              >
                <input {...getInputProps1()} />
                {files.file1 ? (
                  <div className="file-info">
                    <img src={URL.createObjectURL(files.file1)} alt="Fingerprint 1" />
                    <p>{files.file1.name}</p>
                  </div>
                ) : (
                  <div className="upload-placeholder">
                    <Upload className="upload-icon" />
                    <p>{isDragActive1 ? 'Drop the file here' : 'Drag & drop or click to select'}</p>
                  </div>
                )}
              </div>
            </div>

            <div className="upload-area">
              <h3>Fingerprint 2</h3>
              <div 
                {...getRootProps2()} 
                className={`dropzone ${isDragActive2 ? 'active' : ''} ${files.file2 ? 'has-file' : ''}`}
              >
                <input {...getInputProps2()} />
                {files.file2 ? (
                  <div className="file-info">
                    <img src={URL.createObjectURL(files.file2)} alt="Fingerprint 2" />
                    <p>{files.file2.name}</p>
                  </div>
                ) : (
                  <div className="upload-placeholder">
                    <Upload className="upload-icon" />
                    <p>{isDragActive2 ? 'Drop the file here' : 'Drag & drop or click to select'}</p>
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="actions">
            <button onClick={handleMatch} className="match-button" disabled={!files.file1 || !files.file2}>
              Match Uploaded Images
            </button>
            <button onClick={handleEnrollFromScanner} className="match-button" disabled={capturing}>
              {capturing ? (<><Loader className="spinner" /> Capturing...</>) : 'Capture Template 1'}
            </button>
            <button onClick={handleVerifyWithSecondLive} className="match-button" disabled={!template1 || verifying}>
              {verifying ? (<><Loader className="spinner" /> Verifying...</>) : 'Verify With Template 2 (Live)'}
            </button>
            <button onClick={handleCaptureFromScanner} className="match-button">
              Capture From Scanner
            </button>
            
            <button onClick={clearAll} className="clear-button">
              Clear All
            </button>
          </div>
        </div>

        {error && (
          <div className="error-message">
            <XCircle className="error-icon" />
            <p>{error}</p>
          </div>
        )}

        {template1 && (
          <div className="result-section" ref={templateReadyRef}>
            <h2>Template 1 Ready</h2>
            <p>Captured first template. Place finger again to verify.</p>
          </div>
        )}
        {result && (
          <div className="result-section" ref={matchResultRef}>
            <h2>Uploaded Images Match Result</h2>
            <div className={`result-card ${result.match ? 'match' : 'no-match'}`}>
              <div className="result-icon">
                {result.match ? <CheckCircle /> : <XCircle />}
              </div>
              <div className="result-details">
                <h3>{result.match ? 'Fingerprints Match!' : 'Fingerprints Do Not Match'}</h3>
                <p className="score">Score: <span>{result.score?.toFixed ? result.score.toFixed(2) : result.score}</span></p>
                <p className="threshold">Threshold: 80</p>
              </div>
            </div>
          </div>
        )}
        {verifyResult && (
          <div className="result-section" ref={verifyResultRef}>
            <h2>Live Match Result</h2>
            <div className={`result-card ${verifyResult.ok ? 'match' : 'no-match'}`}>
              <div className="result-icon">
                {verifyResult.ok ? <CheckCircle /> : <XCircle />}
              </div>
              <div className="result-details">
                <h3>{verifyResult.ok ? 'Fingerprints Match!' : 'Fingerprints Do Not Match'}</h3>
                <p className="score">FAR Achieved: <span>{verifyResult.far}</span></p>
              </div>
            </div>
          </div>
        )}

        

        {bridgeImage && bridgeMeta && (
          <div className="result-section">
            <h2>Live Capture</h2>
            <p>
              {bridgeMeta.width} x {bridgeMeta.height} (grayscale)
            </p>
            <canvas
              ref={canvasRef}
              style={{
                width: '100%',
                maxWidth: 400,
                imageRendering: 'pixelated',
                border: '1px solid #ccc'
              }}
            />
          </div>
        )}
      </div>
    </div>
  );
}

export default App;
