import { useState } from "react";

function ProviderFields({ providers, kind }) {
  const options = providers.flatMap((provider) => (kind === "image" ? provider.image_models : provider.video_models).map((model) => ({ provider: provider.provider, model, cost: provider.cost_tier })));
  const first = options[0];
  const [selection, setSelection] = useState(first ? `${first.provider}:${first.model}` : "");
  const [provider, ...modelParts] = selection.split(":");
  return <><label className="field"><span>Provider and model</span><select value={selection} onChange={(event) => setSelection(event.target.value)} disabled={!options.length}>{!options.length && <option value="">No configured provider</option>}{options.map((item) => <option key={`${item.provider}:${item.model}`} value={`${item.provider}:${item.model}`}>{item.provider} · {item.model} · {item.cost}</option>)}</select></label><input type="hidden" name="provider" value={provider} /><input type="hidden" name="model" value={modelParts.join(":")} /></>;
}

export default ProviderFields;
