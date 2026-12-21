"use client";

import { useEffect, useRef, useState } from "react";

type Plate = { plate_text: string; detection_confidence: number; ocr_confidence: number | null; bbox: number[]; status: string; cropped_image: string | null };
type Result = { success: boolean; results: Plate[]; annotated_image: string; processing_time_ms: number };
const percent = (value: number | null) => value === null ? "Unavailable" : (value * 100).toFixed(1) + "%";

function Icon({ kind = "scan" }: { kind?: string }) {
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">{kind === "upload" ? <><path d="M12 16V3m-5 5 5-5 5 5M4 15v5h16v-5" /></> : <><path d="M8 3H3v5m13-5h5v5M3 16v5h5m13-5v5h-5M2 12h20"/><rect x="7" y="8" width="10" height="8" rx="2"/></>}</svg>;
}

export default function Home() {
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState("");
  const [result, setResult] = useState<Result | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [drag, setDrag] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const controller = useRef<AbortController | null>(null);
  useEffect(() => {
    if (!file) { setPreview(""); return; }
    const url = URL.createObjectURL(file); setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);
  useEffect(() => () => controller.current?.abort(), []);

  function choose(selected?: File) {
    if (busy || !selected) return;
    setResult(null); setError(""); setFile(null);
    if (!/\.(png|jpe?g|bmp)$/i.test(selected.name)) { setError("Choose a JPG, PNG or BMP image."); return; }
    if (selected.size > 12 * 1024 * 1024) { setError("Your image must be smaller than 12 MB."); return; }
    if (!selected.size) { setError("This file is empty. Choose another image."); return; }
    setFile(selected);
  }
  async function detect() {
    if (!file || busy) return;
    const base = (process.env.NEXT_PUBLIC_API_BASE_URL || "https://shashuep-vnds-free.hf.space").replace(/\/$/, "");
    if (!base) { setError("The recognition service has not been configured."); return; }
    setBusy(true); setError(""); setResult(null);
    const abort = new AbortController(); controller.current = abort;
    const timeout = setTimeout(() => abort.abort(), 120000);
    try {
      const bytes = new Uint8Array(await file.arrayBuffer());
      let binary = ""; bytes.forEach(b => binary += String.fromCharCode(b));
      const payload = { data: [{ url: `data:${file.type || "image/jpeg"};base64,${btoa(binary)}` }] };
      const response = await fetch(base + "/gradio_api/call/predict", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload), signal: abort.signal });
      const queued = await response.json();
      if (!response.ok || !queued?.event_id) throw new Error("The recognition service rejected the image.");
      const stream = await fetch(base + "/gradio_api/call/predict/" + queued.event_id, { signal: abort.signal });
      const text = await stream.text();
      const line = text.split("\n").find(x => x.startsWith("data:"));
      const values = line ? JSON.parse(line.slice(5)) : null;
      const parsed = values?.[2] ? JSON.parse(values[2]) : null;
      if (!parsed?.success) throw new Error("Recognition failed. Please try again.");
      const annotated = values?.[0]?.url || values?.[0];
      setResult({ success: true, results: parsed.results, annotated_image: annotated, processing_time_ms: 0 });
    } catch (e) {
      setError(e instanceof Error && e.name === "AbortError" ? "The request timed out. Please try again." : e instanceof TypeError ? "Cannot reach the recognition service. Please try again shortly." : e instanceof Error ? e.message : "Unable to process this image.");
    } finally { clearTimeout(timeout); setBusy(false); controller.current = null; }
  }
  return <>
    <header className="nav"><a href="#" className="brand"><span className="brand-icon"><Icon/></span>EDGE<span className="brand-light">SYSTEMS</span></a><nav><a href="#how">How it works</a><a href="#workspace" className="nav-link">Open workspace <span>↗</span></a></nav></header>
    <main>
      <section className="hero"><div className="eyebrow"><span className="dot"/> VEHICLE NUMBER PLATE RECOGNITION</div><h1>From a vehicle image.<br/><span>To a registration number.</span></h1><p>Locate the plate. Read the details. Turn a vehicle photo into<br className="desktop-break"/> an annotated image and clear recognition results.</p><div className="hero-meta"><span>YOLOv8 detection</span><i/><span>PaddleOCR recognition</span><i/><span>Image-based analysis</span></div></section>
      <section className="workspace" id="workspace" aria-label="Plate recognition workspace">
        <div className="workspace-head"><div><span className="eyebrow">THE WORKSPACE</span><h2>Let’s read your plate.</h2></div><span className="session-label"><span className="dot"/> {busy ? "PROCESSING" : "IMAGE INFERENCE"}</span></div>
        <div className="workspace-grid">
          <section className="input-panel"><div className="panel-title"><span className="step">01</span><h3>Upload an image</h3></div>
            <input ref={input} className="file-input" type="file" accept=".png,.jpg,.jpeg,.bmp" aria-label="Choose vehicle image" disabled={busy} onChange={e => { choose(e.target.files?.[0]); e.target.value = ""; }}/>
            <div className={"dropzone " + (drag ? "drag " : "") + (preview ? "has-image" : "")} onDragOver={e => {e.preventDefault(); if (!busy) setDrag(true);}} onDragLeave={() => setDrag(false)} onDrop={e => {e.preventDefault(); setDrag(false); choose(e.dataTransfer.files[0]);}}>
              {preview ? <><img className="preview" src={preview} alt="Vehicle image ready for recognition" onError={() => {setError("This file cannot be displayed as an image."); setFile(null);}}/><span className="image-tag">ORIGINAL IMAGE</span></> : <><span className="upload-icon"><Icon kind="upload"/></span><h4>Drop your vehicle image here</h4><p>or choose a file from your device</p><button className="browse" onClick={() => input.current?.click()}>Browse files <span>↗</span></button><small>JPG, PNG or BMP · Up to 12 MB</small></>}
            </div>
            {file && <div className="file-row"><span title={file.name}>{file.name}</span><button disabled={busy} onClick={() => input.current?.click()}>Change</button></div>}
            <button className="detect" disabled={!file || busy} onClick={detect}>{busy ? <><span className="spinner"/> Reading your image…</> : <><Icon/> Detect Number Plate <span className="arrow">→</span></>}</button>
            <p className="privacy">Images are processed for this request and are not permanently saved.</p>
            {error && <p className="error" role="alert">{error}</p>}
          </section>
          <section className="result-panel" aria-busy={busy}><div className="panel-title"><span className="step">02</span><h3>Recognition results</h3>{result && <span className="time">{result.processing_time_ms.toFixed(0)} ms</span>}</div>
            <div aria-live="polite">
              {!result ? <div className="empty-state"><span className={"result-icon " + (busy ? "pulsing" : "")}><Icon/></span><h4>{busy ? "Looking for the details" : "Your results will appear here"}</h4><p>{busy ? "Detecting plate regions and reading registration text." : "Upload a vehicle image and run detection to see the plate, text and confidence scores."}</p><div className="empty-tags"><span>Plate detection</span><span>Text recognition</span></div></div> : <>
                <div className="annotated"><img src={result.annotated_image} alt="Vehicle with detected number plate regions"/><span className="image-tag">ANNOTATED RESULT</span></div>
                {result.results.length === 0 ? <div className="notice"><h4>No plate detected</h4><p>Try a closer, well-lit image with the full plate visible.</p></div> : result.results.map((plate, index) => <article className="plate" key={index}><div className="plate-top"><span className="eyebrow">PLATE {String(index + 1).padStart(2, "0")}</span><span className={"status " + (plate.status !== "ok" ? "warning" : "")}>{plate.status === "ok" ? "TEXT RECOGNIZED" : "UNREADABLE"}</span></div><div className="plate-identity"><div><small>REGISTRATION NUMBER</small><h4>{plate.plate_text || "Could not read text"}</h4></div>{plate.cropped_image && <img src={plate.cropped_image} alt={"Detected plate crop " + (index+1)}/>}</div><div className="scores"><div><span>YOLO confidence</span><strong>{percent(plate.detection_confidence)}</strong></div><div><span>OCR confidence</span><strong>{percent(plate.ocr_confidence)}</strong></div></div>{plate.status !== "ok" && <p className="hint">A plate region was found, but its registration could not be read. Try a sharper image.</p>}</article>)}
                <p className="result-note">Confidence scores describe this prediction. Review the visible plate before using the recognized text.</p>
              </>}
            </div>
          </section>
        </div>
      </section>
      <section id="how" className="how"><div className="how-intro"><span className="eyebrow">BEHIND THE RESULT</span><h2>One image.<br/>Three clear steps.</h2></div><div><span className="how-number">01 / LOCATE</span><h3>Find the plate</h3><p>The trained YOLOv8 model locates number plate regions in your vehicle image.</p></div><div><span className="how-number">02 / READ</span><h3>Extract the text</h3><p>OpenCV prepares each crop. PaddleOCR reads the characters in the plate.</p></div><div><span className="how-number">03 / REVIEW</span><h3>See the evidence</h3><p>Review the original crop, detected region and separate confidence scores together.</p></div></section>
    </main>
    <footer><a className="brand" href="#">EDGE<span className="brand-light">SYSTEMS</span></a><span>Vehicle Number Plate Detection System</span><span>Built for exploration. Designed for clarity.</span></footer>
  </>;
}
