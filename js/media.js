/* js/media.js — Voice recording, audio playback */
'use strict';

(function () {
  const SSSJ = window.SSSJ;

  // Audio store: nodeId → base64
  SSSJ.audioStore = {};

  const panel       = document.getElementById('voice-recording-panel');
  const statusEl    = document.getElementById('voice-status');
  const timerEl     = document.getElementById('voice-timer');
  const startBtn    = document.getElementById('voice-start');
  const stopBtn     = document.getElementById('voice-stop');
  const insertBtn   = document.getElementById('voice-insert');
  const cancelBtn   = document.getElementById('voice-cancel');

  let mediaRecorder = null;
  let chunks        = [];
  let timerInterval = null;
  let elapsed       = 0;
  let recordedBlob  = null;

  function openVoicePanel() {
    panel.hidden = false;
    resetPanel();
  }
  SSSJ.openVoicePanel = openVoicePanel;

  function resetPanel() {
    statusEl.textContent  = 'Ready to record';
    timerEl.textContent   = '0:00';
    startBtn.disabled     = false;
    stopBtn.disabled      = true;
    insertBtn.disabled    = true;
    recordedBlob          = null;
    chunks                = [];
    elapsed               = 0;
  }

  startBtn.addEventListener('click', async () => {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      alert('Your browser does not support audio recording.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaRecorder = new MediaRecorder(stream);
      chunks = [];

      mediaRecorder.ondataavailable = e => {
        if (e.data.size > 0) chunks.push(e.data);
      };

      mediaRecorder.onstop = () => {
        recordedBlob = new Blob(chunks, { type: 'audio/webm' });
        statusEl.textContent = 'Recording complete. Preview or insert.';
        insertBtn.disabled = false;
        // Stop mic tracks
        stream.getTracks().forEach(t => t.stop());
      };

      mediaRecorder.start(250);
      startBtn.disabled  = true;
      stopBtn.disabled   = false;
      statusEl.textContent = '● Recording…';

      elapsed = 0;
      clearInterval(timerInterval);
      timerInterval = setInterval(() => {
        elapsed++;
        const m = Math.floor(elapsed / 60);
        const s = elapsed % 60;
        timerEl.textContent = `${m}:${s.toString().padStart(2, '0')}`;
      }, 1000);

    } catch (err) {
      alert('Could not access microphone: ' + err.message);
    }
  });

  stopBtn.addEventListener('click', () => {
    if (mediaRecorder && mediaRecorder.state !== 'inactive') {
      mediaRecorder.stop();
    }
    stopBtn.disabled = true;
    clearInterval(timerInterval);
  });

  insertBtn.addEventListener('click', async () => {
    if (!recordedBlob) return;
    const id = 'audio-' + Date.now() + '-' + Math.random().toString(36).slice(2);

    // Convert blob to base64
    const reader = new FileReader();
    reader.onload = (e) => {
      const src = e.target.result;
      SSSJ.audioStore[id] = src;
      // Insert voice_clip node
      const node = SSSJ.schema.nodes.voice_clip.create({ src, 'data-id': id });
      SSSJ.insertNode(node);
    };
    reader.readAsDataURL(recordedBlob);

    panel.hidden = true;
    resetPanel();
  });

  cancelBtn.addEventListener('click', () => {
    if (mediaRecorder && mediaRecorder.state !== 'inactive') {
      mediaRecorder.stop();
    }
    clearInterval(timerInterval);
    panel.hidden = true;
    resetPanel();
  });

  // Close on outside click
  document.addEventListener('mousedown', e => {
    if (!panel.hidden && !panel.contains(e.target) && e.target.id !== 'btn-voice-memo') {
      // Only close if not recording
      if (!mediaRecorder || mediaRecorder.state === 'inactive') {
        panel.hidden = true;
        resetPanel();
      }
    }
  });

  console.log('[SSSj] Media module ready.');

})();
