<script>
  let { dataPath } = $props();
  let copied = $state(false);
  const url = location.origin + location.pathname.replace(/\/?$/, '/');

  async function copy() {
    try { await navigator.clipboard.writeText(url); copied = true; setTimeout(() => (copied = false), 1500); }
    catch { /* clipboard unavailable — the field is selectable */ }
  }
</script>

<p class="hint">This network has no accounts or passwords: <strong>the link is the key</strong>. Anyone you send it to can view and edit the register, and see each other's changes live.</p>

<div class="inline-form">
  <input readonly value={url} onfocus={(e) => e.target.select()}>
  <button class="btn" type="button" onclick={copy}>{copied ? 'Copied ✓' : 'Copy link'}</button>
</div>

<p class="hint" style="margin-top:16px">Treat it like a shared document link: don't post it publicly, and bookmark it — there is no other way back to this network.</p>

<h3 class="section-title" style="margin-top:28px">For automation</h3>
<p class="hint">The register is an HTML document with microdata. Fetch <a href={dataPath} class="mono">{dataPath}</a> with <span class="mono">Accept: application/ld+json</span> to get every allocation as JSON-LD, or subscribe to it with <span class="mono">Accept: text/event-stream</span> for live changes.</p>
