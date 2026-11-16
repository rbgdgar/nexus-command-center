import { useEffect, useState } from "react";
import { requestJson, requestMedia } from "../api/client.js";
import ProviderFields from "../components/ProviderFields.jsx";
import StatePill from "../components/StatePill.jsx";

function MediaPage({ providers, jobs, models, onRefresh, onError }) {
  const configured = providers.filter((provider) => provider.configured && provider.allowed);
  const visionModels = models.filter((model) => model.configured && model.allowed && model.capabilities?.includes("vision"));
  const [working, setWorking] = useState("");
  const [analysis, setAnalysis] = useState("");
  const [preview, setPreview] = useState(null);

  useEffect(() => () => {
    if (preview?.url) URL.revokeObjectURL(preview.url);
  }, [preview]);

  async function analyzeImage(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const [provider, ...modelParts] = String(form.get("vision_model") || "").split(":");
    form.delete("vision_model");
    if (provider) form.set("provider", provider);
    if (modelParts.length) form.set("model", modelParts.join(":"));
    setWorking("Understanding image...");
    try {
      const result = await requestJson("/api/media/understand", { method: "POST", body: form });
      setAnalysis(`${result.response}\n\n${result.provider} · ${result.model}`);
    } catch (error) {
      onError("Image understanding failed", error);
    } finally { setWorking(""); }
  }

  async function generate(event, kind) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const body = Object.fromEntries(form);
    if (kind === "images") {
      body.width = Number(body.width);
      body.height = Number(body.height);
    } else {
      body.duration = Number(body.duration);
    }
    setWorking(kind === "images" ? "Generating image..." : "Submitting video...");
    try {
      const job = await requestJson(`/api/media/${kind}`, {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
      });
      await onRefresh();
      if (job.asset_url) await openAsset(job);
    } catch (error) {
      onError(`${kind === "images" ? "Image" : "Video"} generation failed`, error);
    } finally { setWorking(""); }
  }

  async function openAsset(job) {
    setWorking("Loading protected media...");
    try {
      const url = await requestMedia(job.asset_url);
      setPreview({ url, kind: job.kind, prompt: job.prompt });
    } catch (error) {
      onError("Unable to load media", error);
    } finally { setWorking(""); }
  }

  const defaultProvider = configured[0];
  return (
    <>
      <header className="header"><div><h1>Media studio</h1><p className="description">Understand images with vision models, or create images and asynchronous videos through configured providers.</p></div><button className="page-action" onClick={() => void onRefresh()}>Refresh jobs</button></header>
      {working && <p className="media-working">{working}</p>}
      <section className="media-grid">
        <form className="media-form" onSubmit={analyzeImage}>
          <h2>Image to text</h2>
          <label className="field"><span>Image</span><input name="image" type="file" accept="image/png,image/jpeg,image/webp" required /></label>
          <label className="field"><span>Question</span><textarea name="prompt" defaultValue="Describe this image and extract all visible text." /></label>
          <label className="field"><span>Vision model</span><select name="vision_model" required defaultValue={visionModels[0] ? `${visionModels[0].provider}:${visionModels[0].model}` : ""}>
            {visionModels.length === 0 && <option value="">No configured vision model</option>}
            {visionModels.map((model) => <option key={`${model.provider}:${model.model}`} value={`${model.provider}:${model.model}`}>{model.label} · {model.cost_tier}</option>)}
          </select></label>
          <button disabled={!visionModels.length || Boolean(working)}>Understand image</button>
          {analysis && <pre className="media-analysis">{analysis}</pre>}
        </form>
        <form className="media-form" onSubmit={(event) => generate(event, "images")}>
          <h2>Image generator</h2>
          <label className="field"><span>Image description</span><textarea name="prompt" required /></label>
          <ProviderFields providers={configured} kind="image" />
          <div className="media-size"><label className="field"><span>Width, px</span><select name="width" defaultValue="1024"><option>512</option><option>768</option><option>1024</option><option>1280</option><option>1536</option></select></label><label className="field"><span>Height, px</span><select name="height" defaultValue="1024"><option>512</option><option>768</option><option>1024</option><option>1280</option><option>1536</option></select></label></div>
          <button disabled={!defaultProvider || Boolean(working)}>Generate image</button>
          {!configured.length && <p>Add a Pollinations key for free credits, or explicitly enable a paid provider.</p>}
        </form>
        <form className="media-form" onSubmit={(event) => generate(event, "videos")}>
          <h2>Video generator</h2>
          <label className="field"><span>Video description</span><textarea name="prompt" required /></label>
          <ProviderFields providers={configured} kind="video" />
          <div className="media-size"><label className="field"><span>Length, seconds</span><input name="duration" type="number" min="2" max="20" defaultValue="4" /></label><label className="field"><span>Shape</span><select name="aspect_ratio" defaultValue="16:9"><option>16:9</option><option>9:16</option></select></label></div>
          <button disabled={!defaultProvider || Boolean(working)}>Queue video</button>
          <p>Video generation runs in the background; refresh jobs to see completion.</p>
        </form>
      </section>
      {preview && <section className="media-preview"><h2>Protected preview</h2><p>{preview.prompt}</p>{preview.kind === "video" ? <video src={preview.url} controls /> : <img src={preview.url} alt={preview.prompt} />}</section>}
      <h2 className="section-title">Generation jobs</h2>
      <section className="media-jobs">
        {jobs.map((job) => <article key={job.id}><div><strong>{job.kind} · {job.model}</strong><StatePill state={job.status} /></div><p>{job.prompt}</p>{job.error && <code>{job.error}</code>}{job.asset_url && <button onClick={() => void openAsset(job)}>Open protected asset</button>}</article>)}
        {!jobs.length && <p className="empty-state">Nothing generated yet. Images and videos you create appear here.</p>}
      </section>
    </>
  );
}

export default MediaPage;
