function VoiceSettings({ playback, setPlayback }) {
  return (
    <>
      <header className="header"><div><p className="eyebrow">LOCAL-FIRST AUDIO</p><h2>Voice Settings</h2><p className="description">Push-to-talk by default, with an explicitly launched offline wake-word companion.</p></div></header>
      <section className="voice-settings">
        <label><input type="checkbox" checked={playback} onChange={(event) => setPlayback(event.target.checked)} /> Speak NEXUS responses using browser speech synthesis</label>
        <p>Speech-to-text audio is sent only to the local NEXUS backend. Configure <code>NEXUS_VOICE_STT_PROVIDER=faster-whisper</code> for local transcription.</p>
        <div className="wakeword-card">
          <div><span className="status-dot ready" /><strong>Optional offline companion</strong></div>
          <p>The companion listens only after you launch it with <code>--enable</code>. It uses the allow-listed <code>hey_jarvis</code> ONNX model at 16 kHz, retains no microphone frames, uploads no audio, and never runs a command.</p>
          <code>.venv\Scripts\python.exe scripts\nexus_wakeword.py --enable --open-command-center</code>
        </div>
      </section>
    </>
  );
}

export default VoiceSettings;
