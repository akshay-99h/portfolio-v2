"use client";

import { Download, Pause, Play, RotateCcw, Square } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { downloadFile } from "../download";
import { createRenderer } from "./map";
import s from "./playback.module.css";
import { lastStop, positionAt, stops, tripDuration } from "./trip";

function videoFormat() {
  if (
    typeof MediaRecorder === "undefined" ||
    !HTMLCanvasElement.prototype.captureStream
  )
    return "";
  return (
    ["video/webm;codecs=vp8", "video/mp4", "video/webm"].find((type) =>
      MediaRecorder.isTypeSupported(type),
    ) ?? ""
  );
}

export function RoutePlaybackSample() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const draw = useRef<ReturnType<typeof createRenderer>>(null);
  const recording = useRef<MediaRecorder | null>(null);
  const [progress, setProgress] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [follow, setFollow] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [format, setFormat] = useState("");
  const [exporting, setExporting] = useState(false);
  const [notice, setNotice] = useState("");
  const point = positionAt(progress);
  const duration = tripDuration / speed;
  const replay = progress === lastStop;

  useEffect(() => {
    if (canvas.current) draw.current = createRenderer(canvas.current);
    if (!draw.current) setNotice("This browser could not draw the route.");
    else setFormat(videoFormat());
    return () => {
      draw.current = null;
      const recorder = recording.current;
      recording.current = null;
      if (recorder?.state === "recording") recorder.stop();
      for (const track of recorder?.stream.getTracks() ?? []) track.stop();
    };
  }, []);

  useEffect(() => {
    draw.current?.(progress, follow);
    if (progress !== lastStop || !playing) return;
    setPlaying(false);
    const recorder = recording.current;
    if (recorder?.state === "recording") recorder.stop();
  }, [progress, follow, playing]);

  useEffect(() => {
    if (!playing) return;
    let frame = 0;
    let then = performance.now();
    function tick(now: number) {
      const delta = Math.min(100, Math.max(0, now - then));
      then = now;
      setProgress((value) =>
        Math.min(lastStop, value + (delta * lastStop) / duration),
      );
      frame = requestAnimationFrame(tick);
    }
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [playing, duration]);

  function seek(step: number) {
    setPlaying(false);
    setProgress(step);
  }

  function cancelExport(message: string) {
    const recorder = recording.current;
    recording.current = null;
    if (recorder?.state === "recording") recorder.stop();
    for (const track of recorder?.stream.getTracks() ?? []) track.stop();
    setExporting(false);
    setPlaying(false);
    setNotice(message);
  }

  function saveFilm() {
    const surface = canvas.current;
    if (!surface || exporting || !draw.current) return;
    if (!format) {
      surface.toBlob((blob) => {
        if (blob) downloadFile(blob, "roamline-2026.png");
        else setNotice("Unable to save this frame.");
      });
      return;
    }
    let stream: MediaStream | undefined;
    try {
      draw.current(0, follow);
      stream = surface.captureStream(30);
      const recorder = new MediaRecorder(stream, { mimeType: format });
      recording.current = recorder;
      const chunks: Blob[] = [];
      recorder.ondataavailable = ({ data }) => {
        if (data.size) chunks.push(data);
      };
      recorder.onerror = () => {
        if (recording.current === recorder)
          cancelExport("Video export failed. Try saving a frame instead.");
        setFormat("");
      };
      recorder.onstop = () => {
        for (const track of recorder.stream.getTracks()) track.stop();
        if (recording.current !== recorder) return;
        recording.current = null;
        setExporting(false);
        if (!chunks.length) {
          setFormat("");
          setNotice("Video export is unavailable. You can still save a frame.");
          return;
        }
        const extension = format.includes("mp4") ? "mp4" : "webm";
        downloadFile(
          new Blob(chunks, { type: format }),
          `roamline-2026.${extension}`,
        );
        setNotice("Your film is ready. Check your downloads.");
      };
      recorder.start();
      setProgress(0);
      setExporting(true);
      setPlaying(true);
      setNotice("Recording the trip. Keep this tab open.");
    } catch {
      for (const track of stream?.getTracks() ?? []) track.stop();
      setFormat("");
      cancelExport("Video export is unavailable. You can still save a frame.");
    }
  }

  return (
    <section className={s.player} aria-labelledby="journey-heading">
      <div className={s.stage}>
        <canvas
          ref={canvas}
          width={1600}
          height={1040}
          role="img"
          aria-label="Route from Greater Noida to Dubai via Jaipur, Mumbai and Kochi"
        />
        <div className={s.transport}>
          <button
            type="button"
            disabled={exporting}
            className={s.play}
            aria-label={playing ? "Pause" : replay ? "Replay" : "Play"}
            onClick={() => {
              if (replay) setProgress(0);
              setPlaying(!playing);
            }}
          >
            {playing ? (
              <Pause size={18} />
            ) : replay ? (
              <RotateCcw size={18} />
            ) : (
              <Play size={18} />
            )}
          </button>
          <input
            aria-label="Scrub through stops"
            type="range"
            min="0"
            max={lastStop}
            step="0.01"
            disabled={exporting}
            value={progress}
            aria-valuetext={point.label}
            onChange={(event) => seek(event.target.valueAsNumber)}
          />
          <select
            aria-label="Playback speed"
            disabled={exporting}
            value={speed}
            onChange={(event) => setSpeed(Number(event.target.value))}
          >
            {[0.5, 1, 2].map((rate) => (
              <option key={rate} value={rate}>
                {rate}×
              </option>
            ))}
          </select>
        </div>
        <div className={s.meta}>
          <strong>{point.label}</strong>
          <span>{Math.round(point.distance).toLocaleString("en-US")} km</span>
        </div>
      </div>
      <div className={s.itinerary}>
        <h2 id="journey-heading">
          Roamline <span>/ 2026</span>
        </h2>
        <ol>
          {stops.map((stop, i) => (
            <li key={stop.name}>
              <button
                type="button"
                disabled={exporting}
                aria-current={point.current === i ? "step" : undefined}
                onClick={() => seek(i)}
              >
                {stop.name}
                <span>{stop.date}</span>
              </button>
            </li>
          ))}
        </ol>
        <label>
          <input
            type="checkbox"
            checked={follow}
            disabled={exporting}
            onChange={(e) => setFollow(e.target.checked)}
          />{" "}
          Follow route
        </label>
        <button
          type="button"
          className={s.export}
          onClick={
            exporting ? () => cancelExport("Export cancelled.") : saveFilm
          }
        >
          {exporting ? (
            <>
              <Square size={15} /> Cancel export
            </>
          ) : (
            <>
              <Download size={17} />{" "}
              {format ? `Export film · ${duration / 1000}s` : "Save frame"}
            </>
          )}
        </button>
        <output>{notice}</output>
      </div>
    </section>
  );
}
