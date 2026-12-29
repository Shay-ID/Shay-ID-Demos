"use client";

import { useEffect, useRef, useState } from "react";

const MODEL_ID = "onnx-community/Kokoro-82M-v1.0-ONNX";
const WIDTH = 720;
const HEIGHT = 1280;
const FPS = 24;

function wrapText(context, text, maxWidth) {
  const words = String(text || "").split(/\s+/);
  const lines = [];
  let line = "";
  for (const word of words) {
    const candidate = line ? line + " " + word : word;
    if (context.measureText(candidate).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else line = candidate;
  }
  if (line) lines.push(line);
  return lines;
}

function makeAudioBuffer(context, chunks) {
  const total = chunks.reduce((sum, item) => sum + item.audio.length, 0);
  const output = context.createBuffer(1, total, chunks[0].sampleRate);
  const channel = output.getChannelData(0);
  let offset = 0;
  for (const item of chunks) {
    channel.set(item.audio, offset);
    offset += item.audio.length;
  }
  return output;
}

export default function LocalVideoRenderer({ jobId, assets }) {
  const [status, setStatus] = useState("idle");
  const [progress, setProgress] = useState("");
  const [error, setError] = useState("");
  const [videoUrl, setVideoUrl] = useState("");
  const [videoType, setVideoType] = useState("");
  const [modelReady, setModelReady] = useState(false);
  const workerRef = useRef(null);

  useEffect(() => () => {
    if (videoUrl) URL.revokeObjectURL(videoUrl);
  }, [videoUrl]);

  async function renderVideo() {
    if (status === "working" || !Array.isArray(assets) || assets.length < 4 || assets.length > 8) return;
    setStatus("working");
    setError("");
    setProgress("Loading local speech model. First use downloads model files to this browser.");
    try {
      const { KokoroTTS } = await import(/* webpackIgnore: true */ "https://esm.sh/kokoro-js@1.2.1?bundle");
      const tts = await KokoroTTS.from_pretrained(MODEL_ID, { dtype: "q8", device: "wasm" });
      setModelReady(true);

      const audioChunks = [];
      for (let index = 0; index < assets.length; index++) {
        const narration = String(assets[index].narration || "").trim();
        if (!narration) throw new Error("Scene " + (index + 1) + " has no narration text.");
        setProgress("Creating narration " + (index + 1) + " of " + assets.length + " on this device…");
        const generated = await tts.generate(narration, { voice: "af_heart" });
        if (!generated?.audio || !generated?.sampling_rate) throw new Error("Local speech generation returned an unsupported audio format.");
        audioChunks.push({ audio: generated.audio, sampleRate: generated.sampling_rate });
      }

      setProgress("Preparing scene artwork…");
      const images = await Promise.all(assets.map((asset, index) => new Promise((resolve, reject) => {
        const image = new Image();
        image.crossOrigin = "anonymous";
        image.onload = () => resolve(image);
        image.onerror = () => reject(new Error("Could not load scene image " + (index + 1) + ". Refresh the approval page and try again."));
        image.src = asset.preview_url;
      })));

      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextClass) throw new Error("This browser does not support local audio rendering.");
      const audioContext = new AudioContextClass({ sampleRate: audioChunks[0].sampleRate });
      await audioContext.resume();
      const audioBuffer = makeAudioBuffer(audioContext, audioChunks);
      const audioSource = audioContext.createBufferSource();
      const audioDestination = audioContext.createMediaStreamDestination();
      audioSource.buffer = audioBuffer;
      audioSource.connect(audioDestination);

      const canvas = document.createElement("canvas");
      canvas.width = WIDTH;
      canvas.height = HEIGHT;
      const context = canvas.getContext("2d", { alpha: false });
      if (!context) throw new Error("Canvas rendering is unavailable.");
      const canvasStream = canvas.captureStream(FPS);
      const combined = new MediaStream([
        ...canvasStream.getVideoTracks(),
        ...audioDestination.stream.getAudioTracks()
      ]);
      const mimeType = ["video/webm;codecs=vp9,opus", "video/webm;codecs=vp8,opus", "video/webm"].find(type => MediaRecorder.isTypeSupported(type));
      if (!mimeType) throw new Error("This browser cannot record a WebM video with audio.");
      const recorder = new MediaRecorder(combined, { mimeType, videoBitsPerSecond: 2500000, audioBitsPerSecond: 128000 });
      const parts = [];
      const finished = new Promise((resolve, reject) => {
        recorder.ondataavailable = event => { if (event.data?.size) parts.push(event.data); };
        recorder.onerror = () => reject(new Error("Browser video recording failed."));
        recorder.onstop = () => resolve(new Blob(parts, { type: mimeType }));
      });

      const sceneDurations = audioChunks.map(item => item.audio.length / item.sampleRate);
      const starts = [];
      let elapsed = 0;
      for (const duration of sceneDurations) { starts.push(elapsed); elapsed += duration; }

      const creditDuration = assets.some(asset => asset.visual_source?.type === "licensed_source") ? 8 : 0;
      const totalDuration = elapsed + creditDuration;

      function drawFrame(time) {
        const seconds = Math.min(time, totalDuration);
        if (seconds >= elapsed && creditDuration > 0) {
          context.fillStyle = "#070b16";
          context.fillRect(0, 0, WIDTH, HEIGHT);
          context.fillStyle = "#a7d8ff";
          context.font = "600 22px Arial";
          context.fillText("EXEMPLIQ  /  IMAGE CREDITS", 48, 88);
          context.fillStyle = "#ffffff";
          context.font = "700 38px Arial";
          context.fillText("Visual sources & licences", 48, 170);
          context.font = "400 19px Arial";
          let y = 235;
          for (const asset of assets.filter(item => item.visual_source?.type === "licensed_source")) {
            const source = asset.visual_source;
            const credit = (source.title || asset.title) + " · " + (source.artist || "Artist not listed") + " · " + source.license;
            const lines = wrapText(context, credit, WIDTH - 96);
            for (const line of lines) {
              if (y > HEIGHT - 150) break;
              context.fillStyle = "#f4f6fb";
              context.fillText(line, 48, y);
              y += 28;
            }
            if (y <= HEIGHT - 150 && source.source_page) {
              for (const line of wrapText(context, source.source_page, WIDTH - 96)) {
                if (y > HEIGHT - 150) break;
                context.fillStyle = "#8bc8ff";
                context.font = "400 15px Arial";
                context.fillText(line, 48, y);
                context.font = "400 19px Arial";
                y += 23;
              }
            }
            y += 20;
          }
          context.fillStyle = "#a7d8ff";
          context.font = "400 18px Arial";
          context.fillText("Licence details are retained with the production record.", 48, HEIGHT - 80);
          return;
        }
        let sceneIndex = starts.findIndex((start, index) => seconds < start + sceneDurations[index]);
        if (sceneIndex < 0) sceneIndex = assets.length - 1;
        const sceneStart = starts[sceneIndex];
        const local = Math.max(0, seconds - sceneStart);
        const sceneDuration = sceneDurations[sceneIndex];
        const image = images[sceneIndex];

        context.fillStyle = "#070b16";
        context.fillRect(0, 0, WIDTH, HEIGHT);
        const scale = Math.max(WIDTH / image.width, HEIGHT / image.height) * (1.02 + Math.min(local / Math.max(sceneDuration, 1), 1) * 0.06);
        const drawWidth = image.width * scale;
        const drawHeight = image.height * scale;
        const drift = Math.min(local / Math.max(sceneDuration, 1), 1) * 18;
        context.drawImage(image, (WIDTH - drawWidth) / 2 - drift, (HEIGHT - drawHeight) / 2, drawWidth, drawHeight);
        const gradient = context.createLinearGradient(0, HEIGHT * 0.42, 0, HEIGHT);
        gradient.addColorStop(0, "rgba(3,7,18,0)");
        gradient.addColorStop(0.42, "rgba(3,7,18,0.62)");
        gradient.addColorStop(1, "rgba(3,7,18,0.96)");
        context.fillStyle = gradient;
        context.fillRect(0, 0, WIDTH, HEIGHT);

        context.fillStyle = "#a7d8ff";
        context.font = "600 22px Arial";
        context.fillText("EXEMPLIQ  /  SCIENCE IN 90 SECONDS", 48, 88);
        context.fillStyle = "#ffffff";
        context.font = "700 42px Arial";
        const titleLines = wrapText(context, assets[sceneIndex].title || "The science behind the story", WIDTH - 96).slice(0, 2);
        titleLines.forEach((line, index) => context.fillText(line, 48, HEIGHT - 310 + index * 52));
        context.fillStyle = "#f4f6fb";
        context.font = "400 29px Arial";
        const narrationLines = wrapText(context, assets[sceneIndex].narration || "", WIDTH - 96).slice(0, 5);
        narrationLines.forEach((line, index) => context.fillText(line, 48, HEIGHT - 190 + index * 39));
        context.fillStyle = "rgba(255,255,255,0.75)";
        context.fillRect(48, HEIGHT - 48, WIDTH - 96, 5);
        context.fillStyle = "#8bc8ff";
        context.fillRect(48, HEIGHT - 48, (WIDTH - 96) * (seconds / elapsed), 5);
      }

      setProgress("Rendering narrated video locally. Keep this tab open…");
      recorder.start(500);
      audioSource.start();
      const startedAt = performance.now();
      await new Promise(resolve => {
        function frame(now) {
          const seconds = (now - startedAt) / 1000;
          drawFrame(seconds);
          setProgress("Rendering video · " + Math.min(100, Math.round(seconds / totalDuration * 100)) + "%");
          if (seconds < totalDuration) requestAnimationFrame(frame);
          else resolve();
        }
        requestAnimationFrame(frame);
      });
      await new Promise(resolve => setTimeout(resolve, 300));
      recorder.stop();
      const blob = await finished;
      combined.getTracks().forEach(track => track.stop());
      await audioContext.close();
      if (!blob.size) throw new Error("The browser produced an empty video file.");
      const url = URL.createObjectURL(blob);
      setVideoUrl(url);
      setVideoType(mimeType);
      setStatus("ready");
      setProgress("Narrated WebM draft created on this device. Review it before approval.");
    } catch (cause) {
      setStatus("error");
      setError(cause?.message || "Local video rendering failed.");
      setProgress("");
    }
  }

  if (!Array.isArray(assets) || assets.length < 4 || assets.length > 8) return null;
  return (
    <div className="local-renderer">
      <div className="local-renderer-copy">
        <strong>Local narrated video renderer</strong>
        <span>No paid TTS or rendering API. Speech and video are processed in this browser. First use downloads approximately 300 MB of model files; performance depends on this device.</span>
      </div>
      {status !== "ready" && <button type="button" onClick={renderVideo} disabled={status === "working"}>{status === "working" ? "Rendering locally…" : "Create narrated video on this device"}</button>}
      {progress && <p className="render-progress" role="status">{progress}</p>}
      {error && <p className="job-error" role="alert">{error}</p>}
      {videoUrl && <div className="rendered-video">
        <video controls playsInline preload="metadata" src={videoUrl}>Narrated video preview</video>
        <a href={videoUrl} download={"exempliq-" + jobId + ".webm"}>Download narrated WebM</a>
        <span>WebM format · locally rendered · not yet published</span>
      </div>}
      {modelReady && status === "ready" && <span className="render-progress">The speech model is loaded for this browser session.</span>}
    </div>
  );
}
